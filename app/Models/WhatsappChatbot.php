<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WhatsappChatbot extends Model
{
    use HasUuids;

    protected $fillable = [
        'workspace_id',
        'public_key',
        'enabled',
        'mode',
        'name',
        'fallback',
        'rules',
        'flows',
        'catalog_base_url',
        'catalog_api_key',
    ];

    protected function casts(): array
    {
        return [
            'enabled' => 'boolean',
            'rules' => 'array',
            'flows' => 'array',
        ];
    }

    public function workspace(): BelongsTo
    {
        return $this->belongsTo(Workspace::class);
    }
}
