<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Ta2AnatomyRecord extends Model
{
    protected $table = 'ta2_anatomy_records';
    protected $primaryKey = 'ta2_id';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'ta2_id', 'english_name', 'latin_name', 'french_name', 'spanish_name',
        'portuguese_name', 'italian_name', 'parsi_name', 'translations',
        'parent_ta2_id', 'category', 'system', 'blender_object_name',
        'glb_model_path', 'match_status', 'match_metadata',
    ];

    protected function casts(): array
    {
        return ['translations' => 'array', 'match_metadata' => 'array'];
    }

    public function parent()
    {
        return $this->belongsTo(self::class, 'parent_ta2_id', 'ta2_id');
    }

    public function children()
    {
        return $this->hasMany(self::class, 'parent_ta2_id', 'ta2_id');
    }
}
