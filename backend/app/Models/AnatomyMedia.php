<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;

class AnatomyMedia extends Model
{
    /** @use HasFactory<\Database\Factories\AnatomyMediaFactory> */
    use HasFactory, HasUuids;
    protected $fillable = ['structure_id','type','url','license','attribution','is_primary'];
}
