<?php

namespace Tests\Feature;

use App\Enums\WorkspaceRole;
use App\Models\User;
use App\Models\Workspace;
use App\Support\ActiveWorkspaceStore;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class WorkspacePageTest extends TestCase
{
    use RefreshDatabase;

    public function test_authenticated_user_can_create_workspace_via_web(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->post(route('workspaces.store'), ['domain' => 'https://www.acme-co.test'])
            ->assertRedirect();

        $this->assertDatabaseHas('workspace_user', [
            'user_id' => $user->id,
            'role' => WorkspaceRole::Owner->value,
        ]);

        $this->assertDatabaseHas('workspaces', [
            'name' => 'acme-co.test',
            'website' => 'https://acme-co.test',
        ]);

        $this->assertDatabaseHas('seo_sites', [
            'domain' => 'acme-co.test',
        ]);

        $this->actingAs($user)
            ->get(route('settings.index', ['tab' => 'workspace']))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Settings/Index')
                ->has('workspaces', 1)
                ->where('workspaces.0.name', 'acme-co.test')
                ->where('workspaces.0.role', 'owner'));
    }

    public function test_team_member_cannot_create_workspace(): void
    {
        $owner = User::factory()->create();
        $member = User::factory()->create();
        $workspace = Workspace::factory()->create(['name' => 'Agency HQ']);
        $workspace->users()->attach($owner->id, ['role' => WorkspaceRole::Owner->value]);
        $workspace->users()->attach($member->id, ['role' => WorkspaceRole::Admin->value]);

        $this->actingAs($member)
            ->withSession(['active_workspace_id' => $workspace->id])
            ->post(route('workspaces.store'), ['domain' => 'https://sneaky-brand.test'])
            ->assertSessionHasErrors('domain');

        $this->assertDatabaseMissing('workspaces', [
            'name' => 'sneaky-brand.test',
        ]);

        $this->actingAs($member)
            ->withSession(['active_workspace_id' => $workspace->id])
            ->get(route('seo.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('can_create_workspace', false));
    }

    public function test_non_member_cannot_switch_to_foreign_workspace(): void
    {
        $owner = User::factory()->create();
        $stranger = User::factory()->create();

        $workspace = Workspace::factory()->create();
        $workspace->users()->attach($owner->id, ['role' => WorkspaceRole::Owner->value]);

        $this->actingAs($stranger)
            ->post(route('workspaces.switch', $workspace))
            ->assertForbidden();
    }

    public function test_workspace_switch_clears_compose_ai_flash(): void
    {
        $user = User::factory()->create();
        $a = Workspace::factory()->create(['name' => 'Alpha']);
        $b = Workspace::factory()->create(['name' => 'Beta']);
        $a->users()->attach($user->id, ['role' => WorkspaceRole::Owner->value]);
        $b->users()->attach($user->id, ['role' => WorkspaceRole::Owner->value]);

        $this->actingAs($user)
            ->withSession([
                'active_workspace_id' => $a->id,
                'ai_compose' => [
                    'title' => 'Old brand title',
                    'body' => 'Old brand caption',
                    'platforms' => ['instagram'],
                ],
                'ai_prompt' => 'old prompt about Alpha services',
                'ai_offer' => 'Book Alpha',
            ])
            ->from(route('social.index', ['view' => 'compose']))
            ->post(route('workspaces.switch', $b), ['redirect' => 'back'])
            ->assertRedirect(route('social.index', ['view' => 'compose']));

        $this->assertSame($b->id, session('active_workspace_id'));
        $this->assertNull(session('ai_compose'));
        $this->assertNull(session('ai_prompt'));
        $this->assertNull(session('ai_offer'));
    }

    public function test_workspace_switch_from_resource_edit_redirects_to_module_index(): void
    {
        $user = User::factory()->create();
        $a = Workspace::factory()->create(['name' => 'Alpha']);
        $b = Workspace::factory()->create(['name' => 'Beta']);
        $a->users()->attach($user->id, ['role' => WorkspaceRole::Owner->value]);
        $b->users()->attach($user->id, ['role' => WorkspaceRole::Owner->value]);

        $cardId = '2188e95a-47ce-4848-b7dc-e7a8ec7f915f';

        $this->actingAs($user)
            ->withSession(['active_workspace_id' => $a->id])
            ->from('/studio/cards/'.$cardId.'/edit')
            ->post(route('workspaces.switch', $b), ['redirect' => 'back'])
            ->assertRedirect(route('studio.cards.index'));

        $this->assertSame($b->id, session('active_workspace_id'));
    }

    public function test_workspace_switch_is_remembered_after_session_reset(): void
    {
        $user = User::factory()->create();
        $a = Workspace::factory()->create(['name' => 'Alpha']);
        $b = Workspace::factory()->create(['name' => 'Beta']);
        $a->users()->attach($user->id, ['role' => WorkspaceRole::Owner->value]);
        $b->users()->attach($user->id, ['role' => WorkspaceRole::Owner->value]);

        $this->actingAs($user)
            ->withSession(['active_workspace_id' => $a->id])
            ->post(route('workspaces.switch', $b), ['redirect' => 'back'])
            ->assertRedirect()
            ->assertPlainCookie(ActiveWorkspaceStore::COOKIE, $user->id.'|'.$b->id);

        $this->flushSession();

        $this->actingAs($user)
            ->withUnencryptedCookie(ActiveWorkspaceStore::COOKIE, $user->id.'|'.$b->id)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('activeWorkspace.id', $b->id)
                ->where('activeWorkspace.name', 'Beta'));

        $this->assertSame($b->id, session('active_workspace_id'));
    }

    public function test_login_restores_remembered_workspace(): void
    {
        $user = User::factory()->create([
            'email' => 'owner@example.test',
            'password' => 'Password1!',
        ]);
        $a = Workspace::factory()->create(['name' => 'Alpha']);
        $b = Workspace::factory()->create(['name' => 'Zulu']);
        $a->users()->attach($user->id, ['role' => WorkspaceRole::Owner->value]);
        $b->users()->attach($user->id, ['role' => WorkspaceRole::Owner->value]);

        $this->withUnencryptedCookie(ActiveWorkspaceStore::COOKIE, $user->id.'|'.$b->id)
            ->post('/login', [
                'email' => 'owner@example.test',
                'password' => 'Password1!',
            ])
            ->assertRedirect();

        $this->assertSame($b->id, session('active_workspace_id'));
    }
}
