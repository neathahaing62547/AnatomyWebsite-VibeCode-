<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;

class AnatomyTranslation extends Model
{
    /** @use HasFactory<\Database\Factories\AnatomyTranslationFactory> */
    use HasFactory, HasUuids;
    protected $fillable = ['structure_id','locale','name','scientific_name','description','function','location','educational_notes'];
}
