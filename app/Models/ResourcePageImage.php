<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ResourcePageImage extends Model
{
    use HasFactory;

    protected $fillable = [
        'resource_id',
        'page_number',
        'image_path',
        'file_size',
    ];

    // ── Relationships ────────────────────────────────────────────────────────

    public function resource()
    {
        return $this->belongsTo(Resource::class);
    }
}
