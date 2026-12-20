<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
class Order extends Model
{
    protected $guarded = [];
    protected $hidden = ['track_token'];
    protected function casts(): array { return ['total' => 'integer']; }
    public function table(): BelongsTo { return $this->belongsTo(DiningTable::class, 'dining_table_id'); }
    public function items(): HasMany { return $this->hasMany(OrderItem::class); }
}
