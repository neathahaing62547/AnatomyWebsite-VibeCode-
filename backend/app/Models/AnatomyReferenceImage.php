<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AnatomyReferenceImage extends Model
{
    protected $fillable = [
        'image_id', 'system_slug', 'title', 'view', 'image_path',
        'source_website', 'source_url', 'attribution', 'license',
    ];
}
