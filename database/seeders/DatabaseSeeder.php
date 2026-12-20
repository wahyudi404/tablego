<?php
namespace Database\Seeders;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
 public function run(): void
 {
  // Clean install: staff accounts and restaurant settings only.
  User::updateOrCreate(['username'=>'admin'],['name'=>'Admin','role'=>'admin','password'=>Hash::make('admin')]);
  User::updateOrCreate(['username'=>'kasir'],['name'=>'Cashier','role'=>'cashier','password'=>Hash::make('kasir')]);
  User::updateOrCreate(['username'=>'dapur'],['name'=>'Kitchen','role'=>'kitchen','password'=>Hash::make('dapur')]);
  Setting::put('restaurant_name', Setting::get('restaurant_name','Dapur Nusantara'));
  Setting::put('restaurant_tagline', Setting::get('restaurant_tagline','Fresh from our kitchen, straight to your table.'));
 }
}
