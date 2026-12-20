<?php
use App\Http\Controllers\AuthController;
use App\Http\Controllers\TableGoController;
use Illuminate\Support\Facades\Route;

Route::get('/', [TableGoController::class, 'home']);
Route::post('/orders', [TableGoController::class, 'placeOrder']);
Route::get('/track/{token}', [TableGoController::class, 'track']);

Route::middleware('guest')->group(function () {
    Route::get('/login', [AuthController::class, 'show'])->name('login');
    Route::post('/login', [AuthController::class, 'login']);
});
Route::middleware('auth')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/admin', [TableGoController::class, 'admin']);
    Route::get('/admin/{section}', [TableGoController::class, 'admin'])
        ->whereIn('section', ['orders', 'menu', 'tables', 'reports', 'settings']);
    Route::post('/admin/orders/{order}/status', [TableGoController::class, 'updateOrderStatus']);
    Route::post('/admin/categories', [TableGoController::class, 'saveCategory']);
    Route::put('/admin/categories/{category}', [TableGoController::class, 'saveCategory']);
    Route::delete('/admin/categories/{category}', [TableGoController::class, 'deleteCategory']);
    Route::post('/admin/menu-items', [TableGoController::class, 'saveMenuItem']);
    Route::put('/admin/menu-items/{item}', [TableGoController::class, 'saveMenuItem']);
    Route::delete('/admin/menu-items/{item}', [TableGoController::class, 'deleteMenuItem']);
    Route::post('/admin/tables', [TableGoController::class, 'saveTable']);
    Route::put('/admin/tables/{table}', [TableGoController::class, 'saveTable']);
    Route::delete('/admin/tables/{table}', [TableGoController::class, 'deleteTable']);
    Route::put('/admin/settings', [TableGoController::class, 'updateSettings']);
    Route::post('/admin/accounts', [TableGoController::class, 'saveAccount']);
    Route::delete('/admin/accounts/{user}', [TableGoController::class, 'deleteAccount']);
    Route::put('/admin/password', [TableGoController::class, 'changePassword']);
});
