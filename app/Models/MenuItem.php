<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
class MenuItem extends Model
{
    protected $guarded = [];
    protected function casts(): array { return ['available' => 'boolean', 'price' => 'integer']; }
    public function category(): BelongsTo { return $this->belongsTo(Category::class); }
}
