<?php
namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\DiningTable;
use App\Models\MenuItem;
use App\Models\Order;
use App\Models\Setting;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Inertia\Inertia;

class TableGoController extends Controller
{
    private function restaurant(): array
    {
        return [
            'name' => Setting::get('restaurant_name', 'Dapur Nusantara'),
            'tagline' => Setting::get('restaurant_tagline', 'Fresh from our kitchen, straight to your table.'),
            'cover_url' => Setting::get('restaurant_cover_url', ''),
            'address' => Setting::get('restaurant_address', ''),
            'phone' => Setting::get('restaurant_phone', ''),
        ];
    }

    private function menuPayload(): array
    {
        return Category::orderBy('sort')->orderBy('id')->with('items')->get()
            ->map(fn ($c) => [
                'id' => $c->id, 'name' => $c->name,
                'items' => $c->items->map(fn ($i) => [
                    'id' => $i->id, 'category_id' => $i->category_id, 'name' => $i->name,
                    'description' => $i->description, 'price' => $i->price,
                    'image_url' => $i->image_url, 'available' => $i->available,
                ])->values(),
            ])->values()->all();
    }

    private function orderPayload(Order $o, bool $withToken = false): array
    {
        $o->loadMissing(['items', 'table']);
        $data = [
            'id' => $o->id, 'code' => $o->code, 'customer_name' => $o->customer_name,
            'status' => $o->status, 'total' => $o->total,
            'table_name' => $o->table?->name, 'table_code' => $o->table?->code,
            'created_at' => $o->created_at?->toIso8601String(),
            'items' => $o->items->map(fn ($i) => [
                'id' => $i->id, 'name' => $i->name, 'price' => $i->price,
                'qty' => $i->qty, 'note' => $i->note,
            ])->values(),
        ];
        if ($withToken) $data['track_token'] = $o->track_token;
        return $data;
    }

    public function home(Request $request)
    {
        return Inertia::render('Customer', [
            'restaurant' => $this->restaurant(),
            'categories' => $this->menuPayload(),
            'tables' => DiningTable::orderBy('sort')->orderBy('id')->get(['id', 'name', 'code', 'seats']),
            'lockedTable' => $request->query('meja'),
        ]);
    }

    public function placeOrder(Request $request)
    {
        $data = $request->validate([
            'table_code' => 'required|string|exists:dining_tables,code',
            'customer_name' => 'required|string|max:80',
            'items' => 'required|array|min:1',
            'items.*.menu_item_id' => 'required|integer|exists:menu_items,id',
            'items.*.qty' => 'required|integer|min:1|max:99',
            'items.*.note' => 'nullable|string|max:120',
        ]);
        $table = DiningTable::where('code', $data['table_code'])->firstOrFail();
        $order = DB::transaction(function () use ($data, $table) {
            $order = Order::create([
                'code' => 'TG-' . now()->format('ymd') . '-' . strtoupper(Str::random(4)),
                'dining_table_id' => $table->id,
                'customer_name' => $data['customer_name'],
                'status' => 'new', 'total' => 0,
                'track_token' => Str::random(48),
            ]);
            $total = 0;
            foreach ($data['items'] as $line) {
                $item = MenuItem::where('available', true)->findOrFail($line['menu_item_id']);
                $order->items()->create([
                    'menu_item_id' => $item->id, 'name' => $item->name,
                    'price' => $item->price, 'qty' => $line['qty'],
                    'note' => $line['note'] ?? null,
                ]);
                $total += $item->price * $line['qty'];
            }
            $order->update(['total' => $total]);
            return $order;
        });
        return response()->json($this->orderPayload($order, true));
    }

    public function track(Request $request, string $token)
    {
        $order = Order::where('track_token', $token)->firstOrFail();
        return response()->json($this->orderPayload($order));
    }

    private function validOrders()
    {
        return Order::where('status', '!=', 'cancelled');
    }

    private function adminData(Request $request, string $section = 'dashboard'): array
    {
        $today = Carbon::today();
        $weekStart = Carbon::now()->startOfWeek(Carbon::MONDAY);
        $last7 = collect(range(6, 0))->map(fn ($d) => Carbon::today()->subDays($d));
        $dayStats = fn ($date) => [
            'label' => $date->format('D'),
            'revenue' => (int) $this->validOrders()->whereDate('created_at', $date)->sum('total'),
            'orders' => $this->validOrders()->whereDate('created_at', $date)->count(),
            'is_today' => $date->isToday(),
        ];
        $weekDays = collect(range(0, 6))->map(function ($d) use ($weekStart, $dayStats) {
            $date = $weekStart->copy()->addDays($d);
            return $dayStats($date) + ['is_today' => $date->isToday(), 'is_future' => $date->isFuture()];
        });
        $todayOrders = Order::whereDate('created_at', $today);
        $categorySales = DB::table('order_items')
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->leftJoin('menu_items', 'menu_items.id', '=', 'order_items.menu_item_id')
            ->leftJoin('categories', 'categories.id', '=', 'menu_items.category_id')
            ->where('orders.status', '!=', 'cancelled')
            ->where('orders.created_at', '>=', $weekStart)
            ->groupBy('categories.name')
            ->selectRaw("COALESCE(categories.name, 'Other') as name, SUM(order_items.qty) as qty, SUM(order_items.price * order_items.qty) as revenue")
            ->orderByDesc('revenue')->get();
        $bestSellers = DB::table('order_items')
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->where('orders.status', '!=', 'cancelled')
            ->where('orders.created_at', '>=', $weekStart)
            ->groupBy('order_items.name')
            ->selectRaw('order_items.name as name, SUM(order_items.qty) as qty, SUM(order_items.price * order_items.qty) as revenue')
            ->orderByDesc('qty')->limit(5)->get();

        $orderFilter = in_array($request->query('status'), ['active', 'new', 'cooking', 'completed', 'cancelled', 'all'], true)
            ? $request->query('status') : 'active';
        $ordersQuery = Order::with(['items', 'table'])->latest();
        if ($orderFilter === 'active') {
            $ordersQuery->whereIn('status', ['new', 'cooking']);
        } elseif ($orderFilter !== 'all') {
            $ordersQuery->where('status', $orderFilter);
        }
        $ordersPage = $section === 'orders' ? $ordersQuery->paginate(20)->withQueryString() : null;

        return [
            'order_filter' => $orderFilter,
            'orders_page' => $ordersPage ? [
                'data' => collect($ordersPage->items())->map(fn ($o) => $this->orderPayload($o))->values(),
                'current_page' => $ordersPage->currentPage(),
                'last_page' => $ordersPage->lastPage(),
                'total' => $ordersPage->total(),
                'prev_page_url' => $ordersPage->previousPageUrl(),
                'next_page_url' => $ordersPage->nextPageUrl(),
            ] : null,
            'user' => ['name' => $request->user()->name, 'username' => $request->user()->username, 'role' => $request->user()->role],
            'restaurant' => $this->restaurant(),
            'categories' => $this->menuPayload(),
            'tables' => DiningTable::orderBy('sort')->orderBy('id')->get(['id', 'name', 'code', 'seats']),
            'orders' => Order::with(['items', 'table'])->latest()->limit(100)->get()
                ->map(fn ($o) => $this->orderPayload($o))->values(),
            'accounts' => User::orderBy('id')->get(['id', 'name', 'username', 'role']),
            'stats' => [
                'today_orders' => (clone $todayOrders)->where('status', '!=', 'cancelled')->count(),
                'today_revenue' => (int) (clone $todayOrders)->where('status', '!=', 'cancelled')->sum('total'),
                'today_new' => (clone $todayOrders)->where('status', 'new')->count(),
                'today_cooking' => (clone $todayOrders)->where('status', 'cooking')->count(),
                'today_completed' => (clone $todayOrders)->where('status', 'completed')->count(),
                'today_cancelled' => (clone $todayOrders)->where('status', 'cancelled')->count(),
                'active_new' => Order::where('status', 'new')->count(),
                'active_cooking' => Order::where('status', 'cooking')->count(),
                'last7' => $last7->map($dayStats)->values(),
                'week_days' => $weekDays->values(),
                'week_revenue' => (int) $weekDays->sum('revenue'),
                'week_orders' => (int) $weekDays->sum('orders'),
                'category_sales' => $categorySales,
                'best_sellers' => $bestSellers,
            ],
        ];
    }

    public function admin(Request $request, string $section = 'dashboard')
    {
        return Inertia::render('Admin', ['section' => $section] + $this->adminData($request, $section));
    }

    public function updateOrderStatus(Request $request, Order $order)
    {
        $data = $request->validate(['status' => 'required|in:new,cooking,completed,cancelled']);
        $order->update(['status' => $data['status']]);
        return back();
    }

    public function saveCategory(Request $request, ?Category $category = null)
    {
        $data = $request->validate(['name' => 'required|string|max:60']);
        $category ? $category->update($data) : Category::create($data + ['sort' => Category::count()]);
        return back();
    }

    public function deleteCategory(Category $category) { $category->delete(); return back(); }

    public function saveMenuItem(Request $request, ?MenuItem $item = null)
    {
        $data = $request->validate([
            'category_id' => 'required|exists:categories,id',
            'name' => 'required|string|max:100',
            'description' => 'nullable|string|max:255',
            'price' => 'required|integer|min:0',
            'image_url' => 'nullable|url|max:500',
            'available' => 'boolean',
        ]);
        $data['available'] = $request->boolean('available', true);
        $item ? $item->update($data) : MenuItem::create($data + ['sort' => MenuItem::count()]);
        return back();
    }

    public function deleteMenuItem(MenuItem $item) { $item->delete(); return back(); }

    public function saveTable(Request $request, ?DiningTable $table = null)
    {
        $data = $request->validate(['name' => 'required|string|max:60', 'seats' => 'nullable|integer|min:1|max:20']);
        $data['seats'] = $data['seats'] ?? 4;
        if ($table) {
            $table->update($data);
        } else {
            $n = DiningTable::count() + 1;
            while (DiningTable::where('code', 'meja-' . $n)->exists()) $n++;
            DiningTable::create($data + ['code' => 'meja-' . $n, 'sort' => $n]);
        }
        return back();
    }

    public function deleteTable(DiningTable $table) { $table->delete(); return back(); }

    public function updateSettings(Request $request)
    {
        abort_unless($request->user()->role === 'admin', 403);
        $data = $request->validate([
            'restaurant_name' => 'required|string|max:80',
            'restaurant_tagline' => 'nullable|string|max:160',
            'restaurant_cover_url' => 'nullable|url|max:500',
            'restaurant_address' => 'nullable|string|max:160',
            'restaurant_phone' => 'nullable|string|max:40',
        ]);
        foreach ($data as $k => $v) Setting::put($k, $v ?? '');
        return back();
    }

    public function saveAccount(Request $request)
    {
        abort_unless($request->user()->role === 'admin', 403);
        $data = $request->validate([
            'name' => 'required|string|max:80',
            'username' => 'required|string|max:40|unique:users,username',
            'role' => 'required|in:admin,cashier,kitchen',
            'password' => 'required|string|min:4',
        ]);
        User::create($data + ['password' => Hash::make($data['password'])]);
        return back();
    }

    public function deleteAccount(Request $request, User $user)
    {
        abort_unless($request->user()->role === 'admin' && $user->id !== $request->user()->id, 403);
        $user->delete();
        return back();
    }

    public function changePassword(Request $request)
    {
        $data = $request->validate([
            'current_password' => 'required|string',
            'password' => 'required|string|min:4|confirmed',
        ]);
        abort_unless(Hash::check($data['current_password'], $request->user()->password), 422);
        $request->user()->update(['password' => Hash::make($data['password'])]);
        return back();
    }
}
