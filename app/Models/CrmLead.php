<?php

namespace App\Models;

use App\Enums\WorkspaceRole;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CrmLead extends Model
{
    use HasUuids;

    protected $fillable = [
        'workspace_id',
        'created_by',
        'assigned_user_id',
        'name',
        'email',
        'phone',
        'company',
        'looking_for',
        'requirement',
        'timeline',
        'budget',
        'stage',
        'source',
        'value_cents',
        'notes',
        'custom_fields',
        'last_contacted_at',
        'score',
        'score_band',
        'score_reason',
        'score_source',
        'scored_at',
        'next_action',
        'follow_up_suggestion',
        'follow_up_due_at',
    ];

    protected function casts(): array
    {
        return [
            'last_contacted_at' => 'datetime',
            'scored_at' => 'datetime',
            'follow_up_due_at' => 'datetime',
            'value_cents' => 'integer',
            'score' => 'integer',
            'custom_fields' => 'array',
        ];
    }

    public function workspace(): BelongsTo
    {
        return $this->belongsTo(Workspace::class);
    }

    public function canBeEditedBy(User $user, Workspace $workspace): bool
    {
        if ($user->is_superadmin) {
            return true;
        }

        $role = $workspace->roleFor($user);
        if (in_array($role, [WorkspaceRole::Owner, WorkspaceRole::Admin], true)) {
            return true;
        }

        if ($this->assigned_user_id !== null && $this->assigned_user_id === $user->id) {
            return true;
        }

        return $this->source === 'manual' && $this->created_by === $user->id;
    }

    public function activities(): HasMany
    {
        return $this->hasMany(CrmLeadActivity::class)->latest();
    }

    public function quotations(): HasMany
    {
        return $this->hasMany(CrmQuotation::class)->latest();
    }

    public function studioQuotations(): HasMany
    {
        return $this->hasMany(Quotation::class)->latest();
    }

    public function attachments(): HasMany
    {
        return $this->hasMany(CrmLeadAttachment::class)->latest();
    }

    public function whatsappConversations(): HasMany
    {
        return $this->hasMany(WhatsappConversation::class)->orderByDesc('last_message_at');
    }

    public function groups(): BelongsToMany
    {
        return $this->belongsToMany(CrmLeadGroup::class, 'crm_lead_group_members')
            ->using(CrmLeadGroupMember::class)
            ->withTimestamps();
    }

    /**
     * @param  array<string, mixed>|null  $meta
     */
    public function logActivity(string $type, string $body, ?User $user = null, ?array $meta = null): CrmLeadActivity
    {
        return $this->activities()->create([
            'workspace_id' => $this->workspace_id,
            'user_id' => $user?->id,
            'type' => $type,
            'body' => $body,
            'meta' => $meta,
        ]);
    }

    public function destinationFor(string $channel): ?string
    {
        return match ($channel) {
            'whatsapp', 'rcs', 'sms' => $this->phone,
            'email' => $this->email,
            default => null,
        };
    }

    /**
     * @return array<string, mixed>
     */
    public function toClientArray(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'created_by' => $this->created_by,
            'assigned_user_id' => $this->assigned_user_id,
            'email' => $this->email,
            'phone' => $this->phone,
            'company' => $this->company,
            'looking_for' => $this->looking_for,
            'requirement' => $this->requirement,
            'timeline' => $this->timeline,
            'budget' => $this->budget,
            'stage' => $this->stage,
            'source' => $this->source,
            'value_cents' => $this->value_cents,
            'notes' => $this->notes,
            'custom_fields' => $this->custom_fields ?? [],
            'last_contacted_at' => $this->last_contacted_at?->timezone(config('app.timezone'))->format('d M Y, g:i A'),
            'created_at' => $this->created_at?->timezone(config('app.timezone'))->format('d M Y'),
            'score' => $this->score,
            'score_band' => $this->score_band,
            'score_reason' => $this->score_reason,
            'score_source' => $this->score_source,
            'scored_at' => $this->scored_at?->timezone(config('app.timezone'))->format('d M Y, g:i A'),
            'next_action' => $this->next_action,
            'follow_up_suggestion' => $this->follow_up_suggestion,
            'follow_up_due_at' => $this->follow_up_due_at?->timezone(config('app.timezone'))->format('d M Y, g:i A'),
        ];
    }
}
