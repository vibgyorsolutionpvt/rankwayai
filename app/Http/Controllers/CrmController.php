<?php

namespace App\Http\Controllers;

use App\Enums\WorkspaceRole;
use App\Http\Controllers\Concerns\ResolvesWorkspace;
use App\Models\CrmLead;
use App\Models\CrmLeadAttachment;
use App\Models\User;
use App\Models\WhatsappConversation;
use App\Models\Workspace;
use App\Services\Crm\LeadScoringService;
use App\Services\WhatsApp\WhatsAppConversationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class CrmController extends Controller
{
    use ResolvesWorkspace;

    public function index(Request $request): Response
    {
        $workspace = $this->workspace($request);
        $q = trim((string) $request->query('q', ''));
        $stage = (string) $request->query('stage', 'all');
        if (! in_array($stage, ['all', 'new', 'contacted', 'qualified', 'won', 'lost'], true)) {
            $stage = 'all';
        }

        $base = CrmLead::query()
            ->where('workspace_id', $workspace->id)
            ->when($stage !== 'all', fn ($query) => $query->where('stage', $stage))
            ->when($q !== '', function ($query) use ($q) {
                $query->where(function ($builder) use ($q) {
                    $builder
                        ->where('name', 'like', '%'.$q.'%')
                        ->orWhere('email', 'like', '%'.$q.'%')
                        ->orWhere('phone', 'like', '%'.$q.'%')
                        ->orWhere('company', 'like', '%'.$q.'%')
                        ->orWhere('looking_for', 'like', '%'.$q.'%');
                });
            });

        $boardLeads = (clone $base)->latest()->get();
        $page = (clone $base)->latest()->paginate(30)->withQueryString();
        $boardCards = $this->leadCards($workspace, $boardLeads, $request->user());
        $pageCards = $this->leadCards($workspace, $page->getCollection(), $request->user());
        $page->setCollection($pageCards);

        $byStage = collect(['new', 'contacted', 'qualified', 'won', 'lost'])
            ->mapWithKeys(fn ($stageName) => [
                $stageName => $boardCards->where('stage', $stageName)->values(),
            ]);

        $allLeads = CrmLead::query()->where('workspace_id', $workspace->id)->get();

        return Inertia::render('Crm/Index', [
            'workspace' => ['id' => $workspace->id, 'name' => $workspace->name],
            'canAssign' => $this->canAssignLead($request->user(), $workspace),
            'members' => $this->memberOptions($workspace),
            'customFieldDefinitions' => $workspace->crm_lead_custom_fields ?? [],
            'leads' => $page,
            'byStage' => $byStage,
            'filters' => ['q' => $q, 'stage' => $stage],
            'counts' => [
                'total' => $allLeads->count(),
                'pipeline_value' => $allLeads->whereIn('stage', ['new', 'contacted', 'qualified'])->sum('value_cents'),
                'won' => $allLeads->where('stage', 'won')->count(),
                'hot' => $allLeads->where('score_band', 'hot')->count(),
                'follow_ups_due' => $allLeads->filter(function (CrmLead $lead) {
                    return $lead->follow_up_due_at
                        && $lead->follow_up_due_at->lte(now()->addDay())
                        && in_array($lead->stage, ['new', 'contacted', 'qualified'], true);
                })->count(),
            ],
        ]);
    }

    public function show(Request $request, CrmLead $lead): Response
    {
        $workspace = $this->workspace($request);
        abort_unless($lead->workspace_id === $workspace->id, 404);

        $activities = $lead->activities()
            ->with('user:id,name')
            ->limit(100)
            ->get()
            ->map(fn ($a) => $a->toClientArray());

        $conversations = $this->whatsappChats($workspace, $lead)
            ->map(fn (WhatsappConversation $c) => $c->toClientArray());

        $attachments = $lead->attachments()
            ->with('uploader:id,name')
            ->limit(60)
            ->get()
            ->map(fn (CrmLeadAttachment $a) => $a->toClientArray());

        return Inertia::render('Crm/Show', [
            'workspace' => ['id' => $workspace->id, 'name' => $workspace->name],
            'canEdit' => $lead->canBeEditedBy($request->user(), $workspace),
            'canAssign' => $this->canAssignLead($request->user(), $workspace),
            'members' => $this->memberOptions($workspace),
            'lead' => $lead->toClientArray(),
            'activities' => $activities,
            'conversations' => $conversations,
            'attachments' => $attachments,
            'customFieldDefinitions' => $workspace->crm_lead_custom_fields ?? [],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $workspace = $this->workspace($request);
        $this->authorize('update', $workspace);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['nullable', 'email', 'max:160'],
            'phone' => ['nullable', 'string', 'max:32'],
            'company' => ['nullable', 'string', 'max:120'],
            'looking_for' => ['nullable', 'string', 'max:120'],
            'requirement' => ['nullable', 'string', 'max:2000'],
            'timeline' => ['nullable', 'string', 'max:120'],
            'budget' => ['nullable', 'string', 'max:120'],
            'stage' => ['nullable', 'in:new,contacted,qualified,won,lost'],
            'source' => ['nullable', 'string', 'max:60'],
            'value_cents' => ['nullable', 'integer', 'min:0', 'max:100000000'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'custom_fields' => ['nullable', 'array'],
            'custom_fields.*' => ['nullable', 'string', 'max:1000'],
        ]);
        $customFields = $this->validatedCustomFieldValues($data['custom_fields'] ?? [], $workspace);

        $lead = CrmLead::query()->create([
            'workspace_id' => $workspace->id,
            'name' => $data['name'],
            'email' => $data['email'] ?? null,
            'phone' => $data['phone'] ?? null,
            'company' => $data['company'] ?? null,
            'looking_for' => $data['looking_for'] ?? null,
            'requirement' => $data['requirement'] ?? null,
            'timeline' => $data['timeline'] ?? null,
            'budget' => $data['budget'] ?? null,
            'stage' => $data['stage'] ?? 'new',
            'source' => $data['source'] ?? 'manual',
            'value_cents' => $data['value_cents'] ?? 0,
            'notes' => $data['notes'] ?? null,
            'custom_fields' => $customFields,
            'created_by' => $request->user()->id,
        ]);

        $lead->logActivity(
            'created',
            'Lead created'.($data['notes'] ?? null ? ': '.$data['notes'] : ''),
            $request->user(),
            ['source' => $lead->source]
        );

        return redirect()->route('crm.show', $lead)->with('success', 'Lead added');
    }

    public function update(Request $request, CrmLead $lead): RedirectResponse
    {
        $workspace = $this->workspace($request);
        $this->authorize('update', $workspace);
        abort_unless($lead->workspace_id === $workspace->id, 404);

        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:120'],
            'email' => ['nullable', 'email', 'max:160'],
            'phone' => ['nullable', 'string', 'max:32'],
            'company' => ['nullable', 'string', 'max:120'],
            'looking_for' => ['nullable', 'string', 'max:120'],
            'requirement' => ['nullable', 'string', 'max:2000'],
            'timeline' => ['nullable', 'string', 'max:120'],
            'budget' => ['nullable', 'string', 'max:120'],
            'assigned_user_id' => ['nullable', 'uuid'],
            'stage' => ['sometimes', 'in:new,contacted,qualified,won,lost'],
            'source' => ['nullable', 'string', 'max:60'],
            'value_cents' => ['nullable', 'integer', 'min:0', 'max:100000000'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'custom_fields' => ['sometimes', 'array'],
            'custom_fields.*' => ['nullable', 'string', 'max:1000'],
        ]);

        $this->assertCanEdit($request, $lead);
        if (array_key_exists('assigned_user_id', $data)) {
            abort_unless($this->canAssignLead($request->user(), $workspace), 403);
            if (filled($data['assigned_user_id'])) {
                abort_unless($workspace->hasMember(User::query()->findOrFail($data['assigned_user_id'])), 422);
            }
        } else {
            unset($data['assigned_user_id']);
        }

        $fromStage = $lead->stage;
        if (array_key_exists('custom_fields', $data)) {
            $data['custom_fields'] = array_merge(
                $lead->custom_fields ?? [],
                $this->validatedCustomFieldValues($data['custom_fields'], $workspace),
            );
        }
        $lead->update($data);

        if (isset($data['stage']) && $data['stage'] !== $fromStage) {
            $lead->logActivity(
                'stage_change',
                'Stage moved from '.ucfirst($fromStage).' → '.ucfirst($data['stage']),
                $request->user(),
                ['from' => $fromStage, 'to' => $data['stage']]
            );

            if (in_array($data['stage'], ['contacted', 'qualified', 'won'], true)) {
                $lead->forceFill(['last_contacted_at' => now()])->save();
            }
        }

        return back()->with('success', 'Lead updated');
    }

    /**
     * @param  array<string, mixed>  $values
     * @return array<string, string>
     */
    private function validatedCustomFieldValues(array $values, Workspace $workspace): array
    {
        $allowedKeys = collect($workspace->crm_lead_custom_fields ?? [])
            ->pluck('key')
            ->all();
        $unknownKeys = array_diff(array_keys($values), $allowedKeys);
        if ($unknownKeys !== []) {
            throw ValidationException::withMessages([
                'custom_fields' => 'Only custom fields defined in workspace settings can be saved.',
            ]);
        }

        return collect($values)
            ->map(fn ($value) => trim((string) ($value ?? '')))
            ->all();
    }

    /**
     * @param  Collection<int, CrmLead>  $leads
     * @return Collection<int, array<string, mixed>>
     */
    private function leadCards(Workspace $workspace, Collection $leads, User $user): Collection
    {
        $chats = WhatsappConversation::query()
            ->where('workspace_id', $workspace->id)
            ->where('channel', 'whatsapp')
            ->where(function ($query) use ($leads) {
                $query->whereIn('crm_lead_id', $leads->pluck('id'));
                $phones = $leads->pluck('phone')->filter()->flatMap(
                    fn ($phone) => [$phone, ltrim((string) $phone, '+')]
                )->unique()->values();
                if ($phones->isNotEmpty()) {
                    $query->orWhereIn('phone', $phones);
                }
            })
            ->get(['id', 'crm_lead_id', 'phone']);

        return $leads->map(function (CrmLead $lead) use ($chats, $user, $workspace) {
            $chat = $chats->first(fn (WhatsappConversation $chat) => $chat->crm_lead_id === $lead->id
                || $chat->phone === $lead->phone
                || $chat->phone === ltrim((string) $lead->phone, '+'));

            return array_merge($lead->toClientArray(), [
                'whatsapp_conversation_id' => $chat?->id,
                'can_edit' => $lead->canBeEditedBy($user, $workspace),
            ]);
        })->values();
    }

    /**
     * @return Collection<int, WhatsappConversation>
     */
    private function whatsappChats(Workspace $workspace, CrmLead $lead): Collection
    {
        return WhatsappConversation::query()
            ->where('workspace_id', $workspace->id)
            ->where('channel', 'whatsapp')
            ->where(function ($query) use ($lead) {
                $query->where('crm_lead_id', $lead->id);
                if (filled($lead->phone)) {
                    $query->orWhere('phone', $lead->phone)
                        ->orWhere('phone', ltrim((string) $lead->phone, '+'));
                }
            })
            ->orderByDesc('last_message_at')
            ->limit(20)
            ->get();
    }

    private function whatsappDraft(CrmLead $lead): string
    {
        $note = trim((string) preg_replace('/^Website chat:\s*/', '', (string) $lead->notes));
        $lines = array_filter([
            filled($lead->name) ? 'Name: '.$lead->name : null,
            filled($lead->phone) ? 'Phone: '.$lead->phone : null,
            filled($lead->company) ? 'Company: '.$lead->company : null,
            filled($lead->looking_for) ? 'Looking for: '.$lead->looking_for : null,
            filled($lead->requirement) ? 'Requirement: '.$lead->requirement : null,
            filled($lead->timeline) ? 'Timeline: '.$lead->timeline : null,
            filled($lead->budget) ? 'Budget: '.$lead->budget : null,
            $note !== '' ? $note : null,
        ]);

        return Str::limit(implode("\n", $lines), 1000, '');
    }

    private function assertCanEdit(Request $request, CrmLead $lead): void
    {
        abort_unless($lead->canBeEditedBy($request->user(), $this->workspace($request)), 403);
    }

    private function canAssignLead(User $user, Workspace $workspace): bool
    {
        if ($user->is_superadmin) {
            return true;
        }

        return in_array($workspace->roleFor($user), [WorkspaceRole::Owner, WorkspaceRole::Admin], true);
    }

    /**
     * @return list<array{id:string, name:string}>
     */
    private function memberOptions(Workspace $workspace): array
    {
        return $workspace->users()
            ->orderBy('name')
            ->get(['users.id', 'users.name'])
            ->map(fn (User $member) => ['id' => $member->id, 'name' => $member->name])
            ->all();
    }

    public function destroy(Request $request, CrmLead $lead): RedirectResponse
    {
        $workspace = $this->workspace($request);
        $this->authorize('update', $workspace);
        abort_unless($lead->workspace_id === $workspace->id, 404);

        $this->assertCanEdit($request, $lead);
        $lead->delete();

        return redirect()->route('crm.index')->with('success', 'Lead removed');
    }

    public function storeNote(Request $request, CrmLead $lead): RedirectResponse
    {
        $workspace = $this->workspace($request);
        $this->authorize('update', $workspace);
        abort_unless($lead->workspace_id === $workspace->id, 404);
        $this->assertCanEdit($request, $lead);

        $data = $request->validate([
            'body' => ['nullable', 'string', 'max:5000'],
            'files' => ['nullable', 'array', 'max:10'],
            'files.*' => [
                'file',
                'max:10240',
                'mimes:pdf,xls,xlsx,csv,jpg,jpeg,png,gif,webp',
            ],
        ]);

        $body = trim((string) ($data['body'] ?? ''));
        $files = $request->file('files', []) ?: [];

        if ($body === '' && $files === []) {
            return back()->with('error', 'Add a note or attach at least one file.');
        }

        $saved = $this->storeLeadFiles($workspace->id, $lead, $files, $request->user()?->id);
        $attachmentMeta = collect($saved)->map(fn (CrmLeadAttachment $a) => [
            'id' => $a->id,
            'name' => $a->original_name,
            'kind' => $a->kind,
            'url' => $a->url(),
            'size' => $a->size,
        ])->all();

        if ($body === '') {
            $names = collect($saved)->pluck('original_name')->implode(', ');
            $body = count($saved) === 1
                ? 'Attached '.$names
                : 'Attached '.count($saved).' files: '.$names;
        }

        $lead->logActivity(
            'note',
            $body,
            $request->user(),
            $attachmentMeta === [] ? null : ['attachments' => $attachmentMeta]
        );
        $lead->forceFill(['last_contacted_at' => now()])->save();

        return back()->with('success', $attachmentMeta === [] ? 'Note added' : 'Note saved with files');
    }

    public function openWhatsApp(Request $request, CrmLead $lead, WhatsAppConversationService $conversations): RedirectResponse
    {
        $workspace = $this->workspace($request);
        $this->authorize('update', $workspace);
        abort_unless($lead->workspace_id === $workspace->id, 404);

        if (blank($lead->phone)) {
            return back()->with('error', 'Add a phone number on this lead first.');
        }

        $existing = $this->whatsappChats($workspace, $lead)->first();
        $conversation = $existing ?: $conversations->findOrCreate(
            $workspace,
            $lead->phone,
            $lead->name,
            $lead->id
        );
        if (! $existing) {
            session()->flash('whatsapp_draft', $this->whatsappDraft($lead));
        }
        if (! $conversation->isVisibleTo($request->user(), $workspace)) {
            return back()->with('error', 'This lead’s WhatsApp chat is assigned to '.($conversation->assignee?->name ?? 'another team member').'.');
        }
        $conversations->assignIfUnassigned($conversation, $request->user());

        if ($conversation->crm_lead_id !== $lead->id) {
            $conversation->forceFill(['crm_lead_id' => $lead->id])->save();
        }

        $lead->logActivity(
            'whatsapp',
            'Opened WhatsApp conversation with '.$conversation->phone,
            $request->user(),
            ['conversation_id' => $conversation->id]
        );

        return redirect()->route('whatsapp.index', [
            'view' => 'conversations',
            'conversation' => $conversation->id,
        ]);
    }

    public function downloadAttachment(Request $request, CrmLead $lead, CrmLeadAttachment $attachment): StreamedResponse
    {
        $workspace = $this->workspace($request);
        abort_unless($lead->workspace_id === $workspace->id, 404);
        abort_unless($attachment->workspace_id === $workspace->id && $attachment->crm_lead_id === $lead->id, 404);
        abort_unless(Storage::disk($attachment->disk)->exists($attachment->path), 404);

        return Storage::disk($attachment->disk)->download(
            $attachment->path,
            $attachment->original_name
        );
    }

    public function destroyAttachment(Request $request, CrmLead $lead, CrmLeadAttachment $attachment): RedirectResponse
    {
        $workspace = $this->workspace($request);
        $this->authorize('update', $workspace);
        abort_unless($lead->workspace_id === $workspace->id, 404);
        abort_unless($attachment->workspace_id === $workspace->id && $attachment->crm_lead_id === $lead->id, 404);
        $this->assertCanEdit($request, $lead);

        $name = $attachment->original_name;
        $kind = $attachment->kind;
        Storage::disk($attachment->disk)->delete($attachment->path);
        $attachment->delete();

        $lead->logActivity(
            'file',
            'Removed '.$name,
            $request->user(),
            ['kind' => $kind]
        );

        return back()->with('success', 'File removed');
    }

    public function score(Request $request, CrmLead $lead, LeadScoringService $scoring): RedirectResponse
    {
        $workspace = $this->workspace($request);
        $this->authorize('update', $workspace);
        abort_unless($lead->workspace_id === $workspace->id, 404);
        $this->assertCanEdit($request, $lead);

        $result = $scoring->score($lead, $request->user()?->id);

        return back()->with(
            ($result['ok'] ?? false) ? 'success' : 'error',
            $result['message'] ?? 'Could not set priority.'
        );
    }

    public function suggestFollowUp(Request $request, CrmLead $lead, LeadScoringService $scoring): RedirectResponse
    {
        $workspace = $this->workspace($request);
        $this->authorize('update', $workspace);
        abort_unless($lead->workspace_id === $workspace->id, 404);
        $this->assertCanEdit($request, $lead);

        $result = $scoring->suggestFollowUp($lead, $request->user()?->id);

        return back()->with(
            ($result['ok'] ?? false) ? 'success' : 'error',
            $result['message'] ?? 'Could not suggest follow-up.'
        );
    }

    /**
     * @param  array<int, UploadedFile>  $files
     * @return list<CrmLeadAttachment>
     */
    private function storeLeadFiles(string $workspaceId, CrmLead $lead, array $files, ?string $userId): array
    {
        if ($files === []) {
            return [];
        }

        $disk = config('media.disk', 'public');
        $saved = [];

        foreach ($files as $file) {
            $path = $file->store('crm/'.$workspaceId.'/'.$lead->id, $disk);
            $extension = strtolower($file->getClientOriginalExtension() ?: '');
            $mime = $file->getMimeType();
            $kind = CrmLeadAttachment::kindFromMime($mime, $extension);

            $saved[] = CrmLeadAttachment::query()->create([
                'workspace_id' => $workspaceId,
                'crm_lead_id' => $lead->id,
                'uploaded_by' => $userId,
                'disk' => $disk,
                'path' => $path,
                'original_name' => $file->getClientOriginalName(),
                'mime_type' => $mime,
                'size' => $file->getSize() ?: 0,
                'kind' => $kind,
            ]);
        }

        return $saved;
    }
}
