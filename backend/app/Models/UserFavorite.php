<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserFavorite extends Model
{
    protected $fillable = ['kind', 'item_key'];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
