<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;

class AnatomySystem extends Model
{
    use HasFactory, HasUuids;
    protected $fillable = ['slug', 'icon'];
    public function structures() { return $this->hasMany(AnatomyStructure::class, 'system_id'); }
}
