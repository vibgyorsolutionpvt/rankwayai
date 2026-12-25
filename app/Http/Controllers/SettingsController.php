<?php

namespace App\Http\Controllers;

use App\Enums\WorkspaceRole;
use App\Http\Controllers\Concerns\ResolvesWorkspace;
use App\Models\User;
use App\Models\Workspace;
use App\Services\Access\ModuleAccess;
use App\Services\Audit\TeamActivityService;
use App\Services\Billing\BillingService;
use App\Services\Channels\ChannelCampaignService;
use App\Services\Integrations\IntegrationCatalog;
use App\Services\Integrations\WorkspaceIntegrationService;
use App\Services\Workspaces\AgencyTeamService;
use App\Services\Workspaces\VisibleWorkspaceService;
use App\Support\BusinessTypes;
use App\Support\NavModules;
use App\Support\PublicId;
use App\Support\SocialPlatforms;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SettingsController extends Controller
{
    use ResolvesWorkspace;

    public function index(
        Request $request,
        WorkspaceIntegrationService $integrations,
        BillingService $billing,
        ModuleAccess $modules,
        TeamActivityService $teamActivity,
        AgencyTeamService $agencyTeam,
        ChannelCampaignService $channels,
    ): Response|RedirectResponse {
        $tab = $request->string('tab')->toString();
        if ($tab === 'business') {
            return redirect()->route('business.edit');
        }
        if (! in_array($tab, ['providers', 'workspace', 'account', 'billing'], true)) {
            $tab = 'providers';
        }

        $historyTab = (string) $request->query('history_tab', 'actions');
        if (! in_array($historyTab, ['actions', 'logins'], true)) {
            $historyTab = 'actions';
        }
        $historyUserId = PublicId::normalize($request->query('history_user', 0));

        $workspace = $this->workspace($request);

        $workspaces = app(VisibleWorkspaceService::class)
            ->forUser($request->user())
            ->map(function (Workspace $item) {
                $links = $item->social_links ?? [];

                return [
                    'id' => $item->id,
                    'name' => $item->name,
                    'slug' => $item->slug,
                    'role' => $item->pivot->role,
                    'business_type' => $item->business_type
                        ?? BusinessTypes::inferFromIndustry($item->industry),
                    'industry' => $item->resolvedIndustry(),
                    'tagline' => $item->tagline,
                    'description' => $item->description,
                    'city' => $item->resolvedCity(),
                    'state' => $item->state,
                    'country' => $item->country,
                    'postal_code' => $item->postal_code,
                    'address' => $item->address,
                    'phone' => $item->resolvedPhone(),
                    'whatsapp' => $item->whatsapp ?: $item->resolvedPhone(),
                    'email' => $item->resolvedEmail(),
                    'website' => $item->resolvedWebsite(),
                    'services_text' => implode("\n", $item->services ?? []),
                    'products_text' => implode("\n", $item->products ?? []),
                    'target_audience' => $item->target_audience,
                    'working_hours' => $item->working_hours,
                    'social_links' => [
                        'facebook' => $links['facebook'] ?? '',
                        'instagram' => $links['instagram'] ?? '',
                        'linkedin' => $links['linkedin'] ?? '',
                        'youtube' => $links['youtube'] ?? '',
                        'x' => $links['x'] ?? '',
                        'threads' => $links['threads'] ?? '',
                    ],
                ];
            });

        $activeId = PublicId::normalize($request->session()->get('active_workspace_id'));
        $active = $workspaces->firstWhere('id', $activeId) ?? $workspaces->first();

        $members = [];
        $moduleCatalog = null;
        $socialPlatformCatalog = null;
        $teamHistory = null;
        $canViewTeamHistory = false;
        $agencyTeamData = null;
        $crmLeadCustomFields = [];
        if ($active) {
            \App\Support\ActiveWorkspaceStore::remember($request, $active['id']);
            $activeModel = Workspace::query()->findOrFail($active['id']);
            $crmLeadCustomFields = $activeModel->crm_lead_custom_fields ?? [];
            $canViewTeamHistory = $request->user()->can('manageMembers', $activeModel);
            $members = $activeModel->users()->orderBy('name')->get()->map(fn (User $user) => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->pivot->role,
                'enabled_modules' => $modules->normalizeModuleKeys($user->pivot->enabled_modules ?? null),
            ]);

            $global = $modules->globallyEnabledKeys();
            $workspaceKeys = $modules->workspaceEnabledKeys($activeModel);
            $moduleCatalog = [
                'keys' => NavModules::keys(),
                'workspace_modules' => $modules->normalizeModuleKeys($activeModel->enabled_modules),
                'groups' => collect(NavModules::menuGroups())
                    ->map(fn (array $group, string $key) => [
                        'key' => $key,
                        'label' => $group['label'],
                        'tone' => $group['tone'],
                        'globally_enabled' => $modules->isPlatformMenuEnabled($key),
                        'children' => $group['children'],
                    ])
                    ->values()
                    ->all(),
                'items' => collect(NavModules::catalog())
                    ->map(fn (array $meta, string $key) => [
                        'key' => $key,
                        'label' => $meta['label'],
                        'tone' => $meta['tone'],
                        'globally_enabled' => in_array($key, $global, true),
                        'workspace_enabled' => in_array($key, $workspaceKeys, true),
                    ])
                    ->values()
                    ->all(),
            ];

            $globalPlatforms = SocialPlatforms::globallyEnabledKeys();
            $enabledPlatforms = SocialPlatforms::enabled($activeModel->enabled_social_platforms);
            $socialPlatformCatalog = [
                'workspace_platforms' => $activeModel->enabled_social_platforms,
                'items' => collect(SocialPlatforms::catalog())
                    ->map(fn (array $meta, string $key) => [
                        'key' => $key,
                        'label' => $meta['label'],
                        'tone' => $meta['tone'],
                        'globally_enabled' => in_array($key, $globalPlatforms, true),
                        'enabled' => in_array($key, $enabledPlatforms, true),
                    ])
                    ->values()
                    ->all(),
            ];

            if ($canViewTeamHistory && $tab === 'workspace') {
                $teamHistory = $teamActivity->forWorkspace(
                    $activeModel,
                    $historyUserId > 0 ? $historyUserId : null
                );
            }

            $ownedWorkspaces = $agencyTeam->ownedWorkspaces($request->user());
            if ($ownedWorkspaces->isNotEmpty()) {
                $agencyTeamData = [
                    'owned_workspaces' => $ownedWorkspaces->map(fn (Workspace $w) => [
                        'id' => $w->id,
                        'name' => $w->name,
                    ])->values()->all(),
                    'members' => $agencyTeam->roster($request->user()),
                ];
            }
        }

        $subscription = $billing->subscription($workspace);

        $category = $request->string('category')->toString();
        if ($category === '' || ! array_key_exists($category, IntegrationCatalog::categories())) {
            $category = 'social';
        }

        $configure = $request->string('configure')->toString();
        if ($configure !== '' && ! IntegrationCatalog::find($configure)) {
            $configure = '';
        }

        return Inertia::render('Settings/Index', [
            'tab' => $tab,
            'provider_category' => $category,
            'configure_provider' => $configure ?: null,
            'workspace' => ['id' => $workspace->id, 'name' => $workspace->name],
            'categories' => IntegrationCatalog::categories(),
            'integrations' => $integrations->dashboard($workspace),
            'email_delivery' => $channels->emailDefault($workspace),
            'email_providers' => $channels->emailDeliveryProviders($workspace),
            'workspaces' => $workspaces,
            'activeWorkspace' => $active,
            'crmLeadCustomFields' => $crmLeadCustomFields,
            'members' => $members,
            'roles' => WorkspaceRole::values(),
            'moduleCatalog' => $moduleCatalog,
            'socialPlatformCatalog' => $socialPlatformCatalog,
            'canViewTeamHistory' => $canViewTeamHistory,
            'teamHistory' => $teamHistory,
            'agencyTeam' => $agencyTeamData,
            'historyFilters' => [
                'tab' => $historyTab,
                'user_id' => $historyUserId > 0 ? $historyUserId : null,
            ],
            'billing' => [
                'plan' => $subscription->plan,
                'seats' => (int) $subscription->seats,
                'status' => $subscription->status,
                'billing_currency' => $subscription->billing_currency,
                'mrr_amount' => $subscription->mrr_amount ?? $subscription->mrr_usd,
                'billing_interval' => $subscription->billing_interval ?? 'month',
            ],
            'account' => [
                'name' => $request->user()->name,
                'email' => $request->user()->email,
            ],
        ]);
    }
}
