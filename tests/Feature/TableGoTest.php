<?php
namespace Tests\Feature;

use App\Models\Category;
use App\Models\DiningTable;
use App\Models\MenuItem;
use App\Models\Order;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TableGoTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    private function makeMenu(): array
    {
        $cat = Category::create(['name' => 'Mains']);
        $item = MenuItem::create(['category_id' => $cat->id, 'name' => 'Nasi Goreng', 'price' => 35000, 'available' => true]);
        $table = DiningTable::create(['name' => 'Table 1', 'code' => 'meja-1']);
        return [$cat, $item, $table];
    }

    public function test_clean_install_seeds_staff_accounts_only(): void
    {
        $this->assertDatabaseHas('users', ['username' => 'admin', 'role' => 'admin']);
        $this->assertDatabaseHas('users', ['username' => 'kasir', 'role' => 'cashier']);
        $this->assertDatabaseHas('users', ['username' => 'dapur', 'role' => 'kitchen']);
        $this->assertDatabaseCount('menu_items', 0);
        $this->assertDatabaseCount('orders', 0);
    }

    public function test_admin_logs_in_straight_to_dashboard(): void
    {
        $this->post('/login', ['username' => 'admin', 'password' => 'admin'])
            ->assertRedirect('/admin');
        $this->get('/admin')->assertOk();
        foreach (['orders', 'menu', 'tables', 'reports', 'settings'] as $section) {
            $this->get('/admin/' . $section)->assertOk();
        }
    }

    public function test_guest_cannot_open_admin(): void
    {
        $this->get('/admin')->assertRedirect('/login');
    }

    public function test_customer_orders_without_account_and_tracks_status(): void
    {
        [, $item] = $this->makeMenu();
        $res = $this->postJson('/orders', [
            'table_code' => 'meja-1', 'customer_name' => 'Budi',
            'items' => [['menu_item_id' => $item->id, 'qty' => 2, 'note' => 'less spicy']],
        ])->assertOk()->json();
        $this->assertSame('new', $res['status']);
        $this->assertSame(70000, $res['total']);
        $this->getJson('/track/' . $res['track_token'])->assertOk()
            ->assertJsonPath('status', 'new')
            ->assertJsonPath('table_code', 'meja-1');
    }

    public function test_order_flow_three_stages(): void
    {
        [, $item] = $this->makeMenu();
        $this->postJson('/orders', [
            'table_code' => 'meja-1', 'customer_name' => 'Sari',
            'items' => [['menu_item_id' => $item->id, 'qty' => 1]],
        ])->assertOk();
        $order = Order::first();
        $this->post('/login', ['username' => 'dapur', 'password' => 'dapur']);
        $this->post('/admin/orders/' . $order->id . '/status', ['status' => 'cooking']);
        $this->assertSame('cooking', $order->fresh()->status);
        $this->post('/admin/orders/' . $order->id . '/status', ['status' => 'completed']);
        $this->assertSame('completed', $order->fresh()->status);
        $this->post('/admin/orders/' . $order->id . '/status', ['status' => 'served'])
            ->assertSessionHasErrors('status');
    }

    public function test_admin_manages_menu_and_tables(): void
    {
        $this->post('/login', ['username' => 'admin', 'password' => 'admin']);
        $this->post('/admin/categories', ['name' => 'Drinks']);
        $cat = Category::first();
        $this->post('/admin/menu-items', ['category_id' => $cat->id, 'name' => 'Es Teh', 'price' => 8000, 'available' => true]);
        $this->assertDatabaseHas('menu_items', ['name' => 'Es Teh', 'price' => 8000]);
        $this->post('/admin/tables', ['name' => 'Table 9']);
        $this->assertDatabaseHas('dining_tables', ['name' => 'Table 9', 'code' => 'meja-1']);
        $this->put('/admin/settings', ['restaurant_name' => 'Warung Baru']);
        $this->assertDatabaseHas('settings', ['key' => 'restaurant_name', 'value' => 'Warung Baru']);
    }

    public function test_orders_paginate_twenty_per_page_with_status_filter(): void
    {
        [, , $table] = $this->makeMenu();
        for ($i = 0; $i < 25; $i++) {
            Order::create(['code' => 'TG-' . $i, 'dining_table_id' => $table->id, 'customer_name' => 'Guest ' . $i,
                'status' => 'completed', 'total' => 10000, 'track_token' => 'token-' . $i]);
        }
        $this->post('/login', ['username' => 'admin', 'password' => 'admin']);
        $this->get('/admin/orders?status=completed')
            ->assertOk()
            ->assertInertia(fn ($page) => $page->where('orders_page.total', 25)
                ->where('orders_page.last_page', 2)
                ->has('orders_page.data', 20));
        $this->get('/admin/orders?status=completed&page=2')
            ->assertOk()
            ->assertInertia(fn ($page) => $page->where('orders_page.current_page', 2)
                ->has('orders_page.data', 5));
    }

    public function test_customer_home_loads_with_table_parameter(): void
    {
        $this->makeMenu();
        $this->get('/?meja=meja-1')->assertOk();
        $this->get('/')->assertOk();
    }
}
