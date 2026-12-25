<?php

namespace Tests\Feature;

use App\Enums\WorkspaceRole;
use App\Models\CrmLead;
use App\Models\CrmLeadActivity;
use App\Models\CrmLeadAttachment;
use App\Models\User;
use App\Models\WhatsappConversation;
use App\Models\Workspace;
use App\Services\Access\ModuleAccess;
use App\Services\Billing\BillingService;
use App\Services\Channels\ChannelTemplateService;
use App\Services\WhatsApp\MetaWhatsAppCloudService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CrmLeadDetailTest extends TestCase
{
    use RefreshDatabase;

    private function memberWithWorkspace(): array
    {
        app(ModuleAccess::class)->setPlatformMenu('leads', true);
        $user = User::factory()->create();
        $workspace = Workspace::factory()->create();
        $workspace->users()->attach($user->id, ['role' => WorkspaceRole::Owner->value]);
        app(BillingService::class)->changePlan($workspace, 'starter', 'active');

        return [$user, $workspace];
    }

    public function test_manual_lead_stores_requirement_timeline_and_budget(): void
    {
        [$user, $workspace] = $this->memberWithWorkspace();

        $this->actingAs($user)
            ->withSession(['active_workspace_id' => $workspace->id])
            ->post(route('crm.store'), [
                'name' => 'Anil',
                'phone' => '+919889995999',
                'company' => 'Vibgyor',
                'looking_for' => 'Mobile app',
                'requirement' => 'Cab booking app',
                'timeline' => '2 months',
                'budget' => '2 lakh',
                'notes' => 'Call after 6',
            ])
            ->assertRedirect();

        $lead = CrmLead::query()->where('workspace_id', $workspace->id)->first();
        $this->assertNotNull($lead);
        $this->assertSame('Mobile app', $lead->looking_for);
        $this->assertSame('Cab booking app', $lead->requirement);
        $this->assertSame('2 months', $lead->timeline);
        $this->assertSame('2 lakh', $lead->budget);
        $this->assertSame('Vibgyor', $lead->company);
    }

    public function test_only_admin_assignee_or_manual_creator_can_edit_a_lead(): void
    {
        [$owner, $workspace] = $this->memberWithWorkspace();
        $creator = User::factory()->create();
        $other = User::factory()->create();
        $workspace->users()->attach($creator->id, ['role' => WorkspaceRole::Editor->value]);
        $workspace->users()->attach($other->id, ['role' => WorkspaceRole::Editor->value]);

        $this->actingAs($creator)
            ->withSession(['active_workspace_id' => $workspace->id])
            ->post(route('crm.store'), [
                'name' => 'Manual lead',
                'phone' => '+919800000001',
            ])
            ->assertRedirect();

        $manual = CrmLead::query()->where('name', 'Manual lead')->first();
        $this->assertSame($creator->id, $manual->created_by);

        $this->actingAs($creator)
            ->withSession(['active_workspace_id' => $workspace->id])
            ->patch(route('crm.update', $manual), ['stage' => 'contacted'])
            ->assertRedirect();
        $this->assertSame('contacted', $manual->fresh()->stage);

        $this->actingAs($other)
            ->withSession(['active_workspace_id' => $workspace->id])
            ->patch(route('crm.update', $manual), ['stage' => 'qualified'])
            ->assertForbidden();

        $website = CrmLead::query()->create([
            'workspace_id' => $workspace->id,
            'name' => 'Website lead',
            'phone' => '+919800000002',
            'stage' => 'new',
            'source' => 'website',
            'created_by' => $creator->id,
        ]);

        $this->actingAs($creator)
            ->withSession(['active_workspace_id' => $workspace->id])
            ->patch(route('crm.update', $website), ['stage' => 'contacted'])
            ->assertForbidden();

        $this->actingAs($owner)
            ->withSession(['active_workspace_id' => $workspace->id])
            ->patch(route('crm.update', $website), ['assigned_user_id' => $other->id])
            ->assertRedirect();

        $this->actingAs($other)
            ->withSession(['active_workspace_id' => $workspace->id])
            ->patch(route('crm.update', $website), ['stage' => 'qualified'])
            ->assertRedirect();
        $this->assertSame('qualified', $website->fresh()->stage);
    }

    public function test_lead_show_notes_and_stage_timeline(): void
    {
        [$user, $workspace] = $this->memberWithWorkspace();

        $this->actingAs($user)
            ->withSession(['active_workspace_id' => $workspace->id])
            ->post(route('crm.store'), [
                'name' => 'Asha',
                'email' => 'asha@example.com',
                'phone' => '+919876543210',
                'value_cents' => 50000,
            ])
            ->assertRedirect();

        $lead = CrmLead::query()->first();
        $this->assertNotNull($lead);
        $this->assertSame(1, CrmLeadActivity::query()->where('type', 'created')->count());

        $this->actingAs($user)
            ->withSession(['active_workspace_id' => $workspace->id])
            ->get(route('crm.show', $lead))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Crm/Show')
                ->where('lead.name', 'Asha')
                ->has('activities', 1)
                ->has('attachments'));

        $this->actingAs($user)
            ->withSession(['active_workspace_id' => $workspace->id])
            ->post(route('crm.notes.store', $lead), ['body' => 'Called; interested in Pro plan.'])
            ->assertRedirect();

        $this->actingAs($user)
            ->withSession(['active_workspace_id' => $workspace->id])
            ->patch(route('crm.update', $lead), ['stage' => 'contacted'])
            ->assertRedirect();

        $this->assertSame(3, CrmLeadActivity::query()->where('crm_lead_id', $lead->id)->count());
        $this->assertDatabaseHas('crm_lead_activities', [
            'crm_lead_id' => $lead->id,
            'type' => 'note',
            'body' => 'Called; interested in Pro plan.',
        ]);
        $this->assertSame('contacted', $lead->fresh()->stage);
    }

    public function test_workspace_custom_lead_fields_are_saved_and_rendered_in_whatsapp_templates(): void
    {
        [$user, $workspace] = $this->memberWithWorkspace();

        $this->actingAs($user)
            ->withSession(['active_workspace_id' => $workspace->id])
            ->put(route('workspaces.crm-lead-fields.update', $workspace), [
                'fields' => [
                    ['key' => 'client', 'label' => 'Client'],
                ],
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $workspace->refresh();
        $this->assertSame(
            [['key' => 'client', 'label' => 'Client']],
            $workspace->crm_lead_custom_fields,
        );

        $this->actingAs($user)
            ->withSession(['active_workspace_id' => $workspace->id])
            ->post(route('crm.store'), [
                'name' => 'Asha',
                'custom_fields' => ['client' => 'Acme Ltd'],
            ])
            ->assertRedirect();

        $lead = CrmLead::query()->latest('id')->firstOrFail();
        $this->assertSame(['client' => 'Acme Ltd'], $lead->custom_fields);

        $templateService = app(ChannelTemplateService::class);
        $this->assertSame(
            'Hello Acme Ltd',
            $templateService->render('Hello {{client}}', $workspace, $lead),
        );
        $this->assertSame(
            ['Acme Ltd'],
            app(MetaWhatsAppCloudService::class)
                ->resolveBodyParamValues('Hello {{client}}', $templateService->tokens($workspace, null, $lead)),
        );

        $this->actingAs($user)
            ->withSession(['active_workspace_id' => $workspace->id])
            ->get(route('whatsapp.index', ['view' => 'templates']))
            ->assertInertia(fn ($page) => $page
                ->where('placeholders.5.token', '{{client}}')
                ->where('placeholders.5.label', 'Client'));
    }

    public function test_custom_lead_fields_cannot_overwrite_built_in_placeholders(): void
    {
        [$user, $workspace] = $this->memberWithWorkspace();

        $this->actingAs($user)
            ->withSession(['active_workspace_id' => $workspace->id])
            ->put(route('workspaces.crm-lead-fields.update', $workspace), [
                'fields' => [
                    ['key' => 'name', 'label' => 'Different name'],
                ],
            ])
            ->assertSessionHasErrors('fields.0.key');

        $this->assertNull($workspace->fresh()->crm_lead_custom_fields);
    }

    public function test_open_whatsapp_links_conversation_to_lead(): void
    {
        [$user, $workspace] = $this->memberWithWorkspace();

        $lead = CrmLead::query()->create([
            'workspace_id' => $workspace->id,
            'name' => 'Ravi',
            'phone' => '+919111111111',
            'stage' => 'new',
            'source' => 'website',
            'notes' => "Website chat: Looking for: Mobile app\nApp mein kya chahiye? Cab",
        ]);

        WhatsappConversation::query()->create([
            'workspace_id' => $workspace->id,
            'phone' => 'w'.str_repeat('b', 20),
            'channel' => 'web',
            'crm_lead_id' => $lead->id,
            'contact_name' => 'Ravi',
            'status' => 'open',
        ]);

        $this->actingAs($user)
            ->withSession(['active_workspace_id' => $workspace->id])
            ->get(route('crm.show', $lead))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->has('conversations', 0));

        $this->actingAs($user)
            ->withSession(['active_workspace_id' => $workspace->id])
            ->post(route('crm.whatsapp.open', $lead))
            ->assertRedirect(route('whatsapp.index', [
                'view' => 'conversations',
                'conversation' => WhatsappConversation::query()->where('channel', 'whatsapp')->first()->id,
            ]))
            ->assertSessionHas('whatsapp_draft', fn ($draft) => str_contains($draft, 'Ravi') && str_contains($draft, 'Cab'));

        $conversation = WhatsappConversation::query()->where('channel', 'whatsapp')->first();
        $this->assertNotNull($conversation);
        $this->assertSame($lead->id, $conversation->crm_lead_id);
        $this->assertSame('+919111111111', $conversation->phone);
        $this->assertSame(1, WhatsappConversation::query()->where('channel', 'whatsapp')->count());

        $this->actingAs($user)
            ->withSession(['active_workspace_id' => $workspace->id])
            ->get(route('whatsapp.index', [
                'view' => 'conversations',
                'conversation' => $conversation->id,
            ]))
            ->assertInertia(fn ($page) => $page
                ->where('replyDraft', fn ($draft) => str_contains($draft, 'Name: Ravi') && str_contains($draft, 'Cab')));

        $this->actingAs($user)
            ->withSession(['active_workspace_id' => $workspace->id])
            ->post(route('crm.whatsapp.open', $lead))
            ->assertRedirect(route('whatsapp.index', [
                'view' => 'conversations',
                'conversation' => $conversation->id,
            ]))
            ->assertSessionMissing('whatsapp_draft');
        $this->assertSame(1, WhatsappConversation::query()->where('channel', 'whatsapp')->count());
    }

    public function test_lead_can_upload_download_and_remove_pdf_xls_images(): void
    {
        Storage::fake('public');
        [$user, $workspace] = $this->memberWithWorkspace();

        $lead = CrmLead::query()->create([
            'workspace_id' => $workspace->id,
            'name' => 'Meera',
            'email' => 'meera@example.com',
            'stage' => 'qualified',
            'source' => 'manual',
        ]);

        $this->actingAs($user)
            ->withSession(['active_workspace_id' => $workspace->id])
            ->post(route('crm.notes.store', $lead), [
                'body' => 'Sharing proposal pack',
                'files' => [
                    UploadedFile::fake()->create('proposal.pdf', 120, 'application/pdf'),
                    UploadedFile::fake()->create('pricing.xlsx', 80, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'),
                    UploadedFile::fake()->image('site.jpg', 200, 120),
                ],
            ])
            ->assertRedirect();

        $this->assertSame(3, CrmLeadAttachment::query()->where('crm_lead_id', $lead->id)->count());
        $this->assertDatabaseHas('crm_lead_attachments', [
            'crm_lead_id' => $lead->id,
            'original_name' => 'proposal.pdf',
            'kind' => 'pdf',
        ]);
        $this->assertDatabaseHas('crm_lead_attachments', [
            'crm_lead_id' => $lead->id,
            'original_name' => 'pricing.xlsx',
            'kind' => 'spreadsheet',
        ]);
        $this->assertDatabaseHas('crm_lead_attachments', [
            'crm_lead_id' => $lead->id,
            'original_name' => 'site.jpg',
            'kind' => 'image',
        ]);

        $note = CrmLeadActivity::query()->where('type', 'note')->latest('id')->first();
        $this->assertSame('Sharing proposal pack', $note->body);
        $this->assertCount(3, $note->meta['attachments'] ?? []);

        $pdf = CrmLeadAttachment::query()->where('kind', 'pdf')->first();
        $this->actingAs($user)
            ->withSession(['active_workspace_id' => $workspace->id])
            ->get(route('crm.attachments.download', [$lead, $pdf]))
            ->assertOk();

        $this->actingAs($user)
            ->withSession(['active_workspace_id' => $workspace->id])
            ->delete(route('crm.attachments.destroy', [$lead, $pdf]))
            ->assertRedirect();

        $this->assertDatabaseMissing('crm_lead_attachments', ['id' => $pdf->id]);
    }
}
