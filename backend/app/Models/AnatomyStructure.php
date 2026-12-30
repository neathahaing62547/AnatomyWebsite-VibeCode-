<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;

class AnatomyStructure extends Model
{
    use HasFactory, HasUuids;
    protected $fillable = ['system_id','parent_id','slug','object_id','scientific_name','structure_type','is_visible','exploded_y'];
    protected $casts = ['is_visible' => 'boolean'];
    public function system() { return $this->belongsTo(AnatomySystem::class, 'system_id'); }
    public function parent() { return $this->belongsTo(self::class, 'parent_id'); }
    public function children() { return $this->hasMany(self::class, 'parent_id'); }
    public function translations() { return $this->hasMany(AnatomyTranslation::class, 'structure_id'); }
    public function media() { return $this->hasMany(AnatomyMedia::class, 'structure_id'); }
    public function related() { return $this->belongsToMany(self::class, 'anatomy_relations', 'structure_id', 'related_structure_id')->withPivot('relationship_type'); }
}
