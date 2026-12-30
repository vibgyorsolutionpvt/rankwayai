<?php

namespace App\Http\Controllers;

use App\Models\ActivityLog;
use App\Models\CreditRecharge;
use App\Models\PlatformSetting;
use App\Models\SocialComposePromptHistory;
use App\Models\User;
use App\Models\UserLoginLog;
use App\Models\Workspace;
use App\Models\WorkspaceSubscription;
use App\Services\Access\ModuleAccess;
use App\Services\Admin\UserSimulator;
use App\Services\Ai\AiProviderRouter;
use App\Services\Billing\BillingService;
use App\Services\Billing\PlanCatalog;
use App\Services\Workspaces\ProvisionClientWorkspace;
use App\Services\Workspaces\VisibleWorkspaceService;
use App\Support\ActivityLabels;
use App\Support\NavModules;
use App\Support\PublicId;
use App\Support\SocialPlatforms;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class PlatformAdminController extends Controller
{
    public function dashboard(Request $request, ModuleAccess $modules): Response
    {
        $groupedKeys = collect(NavModules::menuGroups())
            ->flatMap(fn (array $group) => $group['children'])
            ->all();

        return Inertia::render('Admin/Dashboard', [
            'stats' => $this->stats(),
            'menus' => collect($modules->platformMenuStates())
                ->reject(fn (array $menu) => in_array($menu['key'], [
                    ...$groupedKeys,
                    ...array_keys(NavModules::menuGroups()),
                ], true))
                ->values(),
            'menuGroups' => $modules->platformMenuGroups(),
            'socialPlatforms' => SocialPlatforms::platformStates(),
            'recentUsers' => User::query()
                ->orderByDesc('created_at')
                ->limit(8)
                ->get()
                ->map(fn (User $user) => $this->userPayload($user)),
            'recentWorkspaces' => Workspace::query()
                ->with('subscription')
                ->withCount('users')
                ->orderByDesc('created_at')
                ->limit(8)
                ->get()
                ->map(fn (Workspace $workspace) => $this->workspacePayload($workspace)),
        ]);
    }

    public function users(Request $request): Response
    {
        $q = trim((string) $request->query('q', ''));
        $role = (string) $request->query('role', 'all');
        $status = (string) $request->query('status', 'all');
        if (! in_array($role, ['all', 'client', 'admin'], true)) {
            $role = 'all';
        }
        if (! in_array($status, ['all', 'active', 'disabled'], true)) {
            $status = 'all';
        }

        $users = User::query()
            ->withCount('workspaces')
            ->when($q !== '', function ($query) use ($q) {
                $query->where(function ($builder) use ($q) {
                    $builder
                        ->where('name', 'like', '%'.$q.'%')
                        ->orWhere('email', 'like', '%'.$q.'%');
                });
            })
            ->when($role === 'admin', fn ($query) => $query->where('is_superadmin', true))
            ->when($role === 'client', fn ($query) => $query->where('is_superadmin', false))
            ->when($status === 'active', fn ($query) => $query->where('is_active', true))
            ->when($status === 'disabled', fn ($query) => $query->where('is_active', false))
            ->orderByDesc('is_superadmin')
            ->orderBy('name')
            ->paginate(30)
            ->withQueryString()
            ->through(fn (User $user) => $this->userPayload($user));

        return Inertia::render('Admin/Users', [
            'stats' => $this->stats(),
            'users' => $users,
            'filters' => ['q' => $q, 'role' => $role, 'status' => $status],
        ]);
    }

    public function storeUser(Request $request, ProvisionClientWorkspace $provision): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:190', 'unique:users,email'],
            'password' => ['required', Password::defaults()],
            'workspace_name' => ['nullable', 'string', 'max:160'],
        ]);

        $user = User::query()->create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => Hash::make($data['password']),
            'email_verified_at' => now(),
            'is_superadmin' => false,
            'is_active' => true,
        ]);

        $workspaceName = trim((string) ($data['workspace_name'] ?? ''));
        if ($workspaceName !== '') {
            $provision->createOwned($user, $workspaceName);
        }

        return back()->with(
            'success',
            $workspaceName !== '' ? 'User created with a workspace' : 'User created'
        );
    }

    public function updateUser(Request $request, User $user): RedirectResponse
    {
        if ($request->exists('is_superadmin')) {
            return back()->with('error', 'Super admin access cannot be changed from the panel.');
        }

        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:120'],
            'password' => ['nullable', Password::defaults()],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        if (array_key_exists('is_active', $data)) {
            if ($user->is_superadmin) {
                return back()->with('error', 'Super admin account cannot be disabled.');
            }
            if ($user->id === $request->user()->id) {
                return back()->with('error', 'You cannot disable your own account.');
            }
            $user->is_active = (bool) $data['is_active'];
        }

        if (! empty($data['name'])) {
            $user->name = $data['name'];
        }

        if (! empty($data['password'])) {
            $user->password = Hash::make($data['password']);
        }

        $user->save();

        return back()->with('success', 'User updated');
    }

    public function simulateUser(Request $request, User $user, UserSimulator $simulator): RedirectResponse
    {
        return $simulator->start($request, $user);
    }

    public function leaveSimulation(Request $request, UserSimulator $simulator): RedirectResponse
    {
        return $simulator->stop($request);
    }

    public function workspaces(Request $request): Response
    {
        $q = trim((string) $request->query('q', ''));
        $plan = (string) $request->query('plan', 'all');
        $status = (string) $request->query('status', 'all');
        if ($plan !== 'all' && ! in_array($plan, PlanCatalog::planIds(), true)) {
            $plan = 'all';
        }
        if (! in_array($status, ['all', 'active', 'trialing', 'past_due', 'canceled'], true)) {
            $status = 'all';
        }

        $workspaces = Workspace::query()
            ->with('subscription')
            ->withCount('users')
            ->when($q !== '', function ($query) use ($q) {
                $query->where(function ($builder) use ($q) {
                    $builder
                        ->where('name', 'like', '%'.$q.'%')
                        ->orWhere('slug', 'like', '%'.$q.'%');
                });
            })
            ->when($plan !== 'all', fn ($query) => $query->whereHas('subscription', fn ($sub) => $sub->where('plan', $plan)))
            ->when($status !== 'all', fn ($query) => $query->whereHas('subscription', fn ($sub) => $sub->where('status', $status)))
            ->orderBy('name')
            ->paginate(30)
            ->withQueryString()
            ->through(fn (Workspace $workspace) => $this->workspacePayload($workspace));

        return Inertia::render('Admin/Workspaces', [
            'stats' => $this->stats(),
            'workspacePage' => $workspaces,
            'filters' => ['q' => $q, 'plan' => $plan, 'status' => $status],
            'plans' => PlanCatalog::planIds(),
            'intervals' => PlanCatalog::intervals(),
            'markets' => [PlanCatalog::MARKET_IN, PlanCatalog::MARKET_GLOBAL],
        ]);
    }

    public function updateWorkspace(
        Request $request,
        Workspace $workspace,
        BillingService $billing
    ): RedirectResponse {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:160'],
            'plan' => ['sometimes', 'string', Rule::in(PlanCatalog::planIds())],
            'status' => ['sometimes', 'string', Rule::in(['active', 'trialing', 'past_due', 'canceled'])],
            'billing_market' => ['sometimes', 'string', Rule::in([PlanCatalog::MARKET_IN, PlanCatalog::MARKET_GLOBAL])],
            'billing_interval' => ['sometimes', 'string', Rule::in(PlanCatalog::intervals())],
        ]);

        if (! empty($data['name']) && $data['name'] !== $workspace->name) {
            $workspace->update(['name' => $data['name']]);
        }

        if (isset($data['plan']) || isset($data['status']) || isset($data['billing_market']) || isset($data['billing_interval'])) {
            $sub = $billing->subscription($workspace);
            $plan = $data['plan'] ?? $sub->plan ?? 'free';
            $status = $data['status'] ?? $sub->status ?? 'active';
            $market = $data['billing_market'] ?? $sub->billing_market ?? PlanCatalog::MARKET_IN;
            $interval = $data['billing_interval'] ?? $sub->billing_interval ?? PlanCatalog::INTERVAL_MONTH;

            $billing->changePlan(
                $workspace,
                $plan,
                $status,
                $market,
                'manual',
                $interval
            );
        }

        return back()->with('success', 'Workspace updated');
    }

    public function enterWorkspace(Request $request, Workspace $workspace): RedirectResponse
    {
        $request->session()->put('impersonate_workspace_id', $workspace->id);
        $request->session()->put('active_workspace_id', $workspace->id);

        ActivityLog::record($workspace, $request->user(), 'admin.impersonate', [
            'workspace' => $workspace->name,
        ]);

        return redirect()
            ->route('dashboard')
            ->with('success', 'Viewing workspace: '.$workspace->name);
    }

    public function leaveWorkspace(Request $request): RedirectResponse
    {
        $request->session()->forget('impersonate_workspace_id');

        return redirect()
            ->route('admin.workspaces')
            ->with('success', 'Back to platform admin');
    }

    public function billing(Request $request): Response
    {
        $q = trim((string) $request->query('q', ''));
        $plan = (string) $request->query('plan', 'all');
        $status = (string) $request->query('status', 'all');
        $rechargeStatus = (string) $request->query('recharge_status', 'all');
        if ($plan !== 'all' && ! in_array($plan, PlanCatalog::planIds(), true)) {
            $plan = 'all';
        }
        if (! in_array($status, ['all', 'active', 'trialing', 'past_due', 'canceled'], true)) {
            $status = 'all';
        }
        if (! in_array($rechargeStatus, ['all', 'pending', 'paid', 'failed'], true)) {
            $rechargeStatus = 'all';
        }

        $subscriptions = WorkspaceSubscription::query()
            ->with('workspace:id,name,slug')
            ->when($q !== '', function ($query) use ($q) {
                $query->whereHas('workspace', function ($workspace) use ($q) {
                    $workspace->where('name', 'like', '%'.$q.'%')->orWhere('slug', 'like', '%'.$q.'%');
                });
            })
            ->when($plan !== 'all', fn ($query) => $query->where('plan', $plan))
            ->when($status !== 'all', fn ($query) => $query->where('status', $status))
            ->orderByDesc('updated_at')
            ->paginate(25, ['*'], 'subscriptions_page')
            ->withQueryString()
            ->through(fn (WorkspaceSubscription $sub) => [
                'id' => $sub->id,
                'workspace' => $sub->workspace?->name,
                'slug' => $sub->workspace?->slug,
                'plan' => $sub->plan,
                'status' => $sub->status,
                'billing_market' => $sub->billing_market,
                'billing_interval' => $sub->billing_interval,
                'billing_provider' => $sub->billing_provider,
                'mrr_amount' => $sub->mrr_amount,
                'billing_currency' => $sub->billing_currency,
                'current_period_ends_at' => $sub->current_period_ends_at?->toDateString(),
            ]);

        $recharges = CreditRecharge::query()
            ->with('workspace:id,name')
            ->when($q !== '', function ($query) use ($q) {
                $query->whereHas('workspace', fn ($workspace) => $workspace->where('name', 'like', '%'.$q.'%'));
            })
            ->when($rechargeStatus !== 'all', fn ($query) => $query->where('status', $rechargeStatus))
            ->orderByDesc('id')
            ->paginate(25, ['*'], 'recharges_page')
            ->withQueryString()
            ->through(fn (CreditRecharge $row) => [
                'id' => $row->id,
                'workspace' => $row->workspace?->name,
                'credits' => $row->credits,
                'amount' => $row->amount,
                'currency' => $row->currency,
                'status' => $row->status,
                'provider' => $row->provider,
                'created_at' => $row->created_at?->toDateTimeString(),
            ]);

        $planCounts = WorkspaceSubscription::query()
            ->select('plan', DB::raw('count(*) as total'))
            ->groupBy('plan')
            ->pluck('total', 'plan');

        return Inertia::render('Admin/Billing', [
            'stats' => [
                ...$this->stats(),
                'paid_workspaces' => WorkspaceSubscription::query()->where('plan', '!=', 'free')->count(),
                'pending_recharges' => CreditRecharge::query()->where('status', 'pending')->count(),
                'plan_counts' => $planCounts,
            ],
            'subscriptions' => $subscriptions,
            'recharges' => $recharges,
            'filters' => [
                'q' => $q,
                'plan' => $plan,
                'status' => $status,
                'recharge_status' => $rechargeStatus,
            ],
            'plans' => PlanCatalog::planIds(),
        ]);
    }

    public function activity(Request $request): Response
    {
        $q = trim((string) $request->query('q', ''));
        $tab = (string) $request->query('tab', 'actions');
        if (! in_array($tab, ['actions', 'logins'], true)) {
            $tab = 'actions';
        }
        $userId = PublicId::normalize($request->query('user_id', 0));
        $workspaceId = PublicId::normalize($request->query('workspace_id', 0));
        $group = (string) $request->query('group', 'all');
        if (! in_array($group, ['all', 'seo', 'social', 'blog', 'media', 'brand', 'billing', 'workspace', 'settings', 'admin', 'other'], true)) {
            $group = 'all';
        }
        $period = (string) $request->query('period', 'all');
        if (! in_array($period, ['all', 'today', '7d', '30d'], true)) {
            $period = 'all';
        }
        $kind = (string) $request->query('kind', 'all');
        if (! in_array($kind, ['all', 'live', 'simulated'], true)) {
            $kind = 'all';
        }
        $since = match ($period) {
            'today' => now()->startOfDay(),
            '7d' => now()->subDays(7),
            '30d' => now()->subDays(30),
            default => null,
        };

        $logs = ActivityLog::query()
            ->with(['user:id,name,email', 'workspace:id,name,slug'])
            ->when($userId > 0, fn ($query) => $query->where('user_id', $userId))
            ->when($workspaceId > 0, fn ($query) => $query->where('workspace_id', $workspaceId))
            ->when($group !== 'all', fn ($query) => ActivityLabels::applyGroupFilter($query, $group))
            ->when($since, fn ($query) => $query->where('created_at', '>=', $since))
            ->when($q !== '', function ($query) use ($q) {
                $query->where(function ($builder) use ($q) {
                    $builder
                        ->where('action', 'like', '%'.$q.'%')
                        ->orWhereHas('user', fn ($u) => $u->where('email', 'like', '%'.$q.'%')->orWhere('name', 'like', '%'.$q.'%'))
                        ->orWhereHas('workspace', fn ($w) => $w->where('name', 'like', '%'.$q.'%'));
                });
            })
            ->orderByDesc('id')
            ->paginate(40, ['*'], 'actions_page')
            ->withQueryString()
            ->through(fn (ActivityLog $log) => [
                'id' => $log->id,
                'action' => $log->action,
                'label' => ActivityLabels::forAction($log->action),
                'group' => ActivityLabels::group($log->action),
                'user' => $log->user?->name,
                'email' => $log->user?->email,
                'user_id' => $log->user_id,
                'workspace' => $log->workspace?->name,
                'workspace_id' => $log->workspace_id,
                'meta' => $log->meta,
                'created_at' => $log->created_at?->toDateTimeString(),
            ]);

        $loginLogs = UserLoginLog::query()
            ->with(['user:id,name,email', 'simulator:id,name,email'])
            ->when($userId > 0, fn ($query) => $query->where('user_id', $userId))
            ->when($kind === 'simulated', fn ($query) => $query->where('simulated', true))
            ->when($kind === 'live', fn ($query) => $query->where('simulated', false))
            ->when($since, fn ($query) => $query->where('logged_in_at', '>=', $since))
            ->when($q !== '', function ($query) use ($q) {
                $query->where(function ($builder) use ($q) {
                    $builder
                        ->where('ip_address', 'like', '%'.$q.'%')
                        ->orWhereHas('user', fn ($u) => $u->where('email', 'like', '%'.$q.'%')->orWhere('name', 'like', '%'.$q.'%'));
                });
            })
            ->orderByDesc('logged_in_at')
            ->paginate(40, ['*'], 'logins_page')
            ->withQueryString()
            ->through(fn (UserLoginLog $log) => [
                'id' => $log->id,
                'user' => $log->user?->name,
                'email' => $log->user?->email,
                'user_id' => $log->user_id,
                'ip_address' => $log->ip_address,
                'channel' => $log->channel,
                'simulated' => (bool) $log->simulated,
                'simulated_by' => $log->simulator?->name,
                'logged_in_at' => $log->logged_in_at?->toDateTimeString(),
                'logged_out_at' => $log->logged_out_at?->toDateTimeString(),
            ]);

        $actorIds = ActivityLog::query()
            ->whereNotNull('user_id')
            ->orderByDesc('id')
            ->limit(400)
            ->pluck('user_id')
            ->merge(
                UserLoginLog::query()
                    ->whereNotNull('user_id')
                    ->orderByDesc('id')
                    ->limit(200)
                    ->pluck('user_id')
            )
            ->when($userId > 0, fn ($ids) => $ids->push($userId))
            ->unique()
            ->filter()
            ->values();

        return Inertia::render('Admin/Activity', [
            'stats' => $this->stats(),
            'logs' => $logs,
            'loginLogs' => $loginLogs,
            'filterOptions' => [
                'users' => User::query()
                    ->whereIn('id', $actorIds)
                    ->orderBy('name')
                    ->get(['id', 'name', 'email'])
                    ->map(fn (User $user) => [
                        'id' => $user->id,
                        'name' => $user->name,
                        'email' => $user->email,
                    ]),
                'workspaces' => Workspace::query()
                    ->orderBy('name')
                    ->limit(200)
                    ->get(['id', 'name'])
                    ->map(fn (Workspace $workspace) => [
                        'id' => $workspace->id,
                        'name' => $workspace->name,
                    ]),
            ],
            'filters' => [
                'q' => $q,
                'tab' => $tab,
                'user_id' => $userId > 0 ? $userId : null,
                'workspace_id' => $workspaceId > 0 ? $workspaceId : null,
                'group' => $group,
                'period' => $period,
                'kind' => $kind,
            ],
        ]);
    }

    public function system(): Response
    {
        return Inertia::render('Admin/System', [
            'stats' => $this->stats(),
            'settings' => [
                'contact_email' => PlatformSetting::getValue(
                    'contact_email',
                    (string) config('seo.marketing.contact_email', 'contact@rankwayai.com')
                ),
                'contact_phone' => PlatformSetting::getValue(
                    'contact_phone',
                    (string) config('seo.marketing.contact_phone', '+91 9889995999')
                ),
            ],
            'runtime' => [
                'app_name' => config('app.name'),
                'app_url' => config('app.url'),
                'app_env' => config('app.env'),
                'queue' => config('queue.default'),
                'mail_from' => config('mail.from.address'),
                'media_disk' => config('media.disk'),
                'public_url' => config('seo.marketing.public_url'),
                'php' => PHP_VERSION,
                'laravel' => app()->version(),
            ],
        ]);
    }

    public function updateSystem(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'contact_email' => ['required', 'email', 'max:190'],
            'contact_phone' => ['required', 'string', 'max:40'],
        ]);

        PlatformSetting::setValue('contact_email', $data['contact_email']);
        PlatformSetting::setValue('contact_phone', $data['contact_phone']);

        return back()->with('success', 'System contact settings saved');
    }

    public function jobs(Request $request): Response
    {
        $q = trim((string) $request->query('q', ''));
        $queue = trim((string) $request->query('queue', 'all'));
        if ($queue === '') {
            $queue = 'all';
        }

        $pendingQuery = DB::table('jobs')->orderByDesc('id');
        $failedQuery = DB::table('failed_jobs')->orderByDesc('id');

        if ($q !== '') {
            $pendingQuery->where('payload', 'like', '%'.$q.'%');
            $failedQuery->where(function ($query) use ($q) {
                $query->where('payload', 'like', '%'.$q.'%')
                    ->orWhere('exception', 'like', '%'.$q.'%');
            });
        }
        if ($queue !== 'all') {
            $pendingQuery->where('queue', $queue);
            $failedQuery->where('queue', $queue);
        }

        $pending = $pendingQuery
            ->paginate(25, ['*'], 'pending_page')
            ->withQueryString()
            ->through(fn ($job) => [
                'id' => $job->id,
                'queue' => $job->queue,
                'attempts' => $job->attempts,
                'available_at' => date('Y-m-d H:i:s', $job->available_at),
                'payload_summary' => $this->jobDisplayName($job->payload ?? ''),
            ]);

        $failed = $failedQuery
            ->paginate(25, ['*'], 'failed_page')
            ->withQueryString()
            ->through(fn ($job) => [
                'id' => $job->id,
                'uuid' => $job->uuid,
                'queue' => $job->queue,
                'failed_at' => $job->failed_at,
                'exception' => Str::limit((string) $job->exception, 280),
                'payload_summary' => $this->jobDisplayName($job->payload ?? ''),
            ]);

        $queues = DB::table('jobs')->distinct()->pluck('queue')
            ->merge(DB::table('failed_jobs')->distinct()->pluck('queue'))
            ->filter()
            ->unique()
            ->sort()
            ->values()
            ->all();

        return Inertia::render('Admin/Jobs', [
            'stats' => [
                ...$this->stats(),
                'pending_jobs' => DB::table('jobs')->count(),
                'failed_jobs' => DB::table('failed_jobs')->count(),
            ],
            'pending' => $pending,
            'failed' => $failed,
            'queues' => $queues,
            'filters' => ['q' => $q, 'queue' => $queue],
        ]);
    }

    public function retryFailedJob(string $uuid): RedirectResponse
    {
        Artisan::call('queue:retry', ['id' => [$uuid]]);

        return back()->with('success', 'Failed job queued for retry');
    }

    public function flushFailedJobs(): RedirectResponse
    {
        Artisan::call('queue:flush');

        return back()->with('success', 'Failed jobs cleared');
    }

    public function updateMenu(Request $request, string $key, ModuleAccess $modules): RedirectResponse
    {
        abort_unless($modules->supportsPlatformMenu($key), 404);

        $data = $request->validate([
            'enabled' => ['required', 'boolean'],
        ]);

        $modules->setPlatformMenu($key, (bool) $data['enabled']);

        return back()->with(
            'success',
            ($data['enabled'] ? 'Enabled' : 'Disabled').' '.$key.' for all clients'
        );
    }

    public function updateSocialPlatform(Request $request, string $key): RedirectResponse
    {
        abort_unless(in_array($key, SocialPlatforms::keys(), true), 404);

        $data = $request->validate([
            'enabled' => ['required', 'boolean'],
        ]);

        SocialPlatforms::setPlatformEnabled($key, (bool) $data['enabled']);

        $label = SocialPlatforms::catalog()[$key]['label'] ?? $key;

        return back()->with(
            'success',
            ($data['enabled'] ? 'Enabled' : 'Disabled').' '.$label.' for all clients'
        );
    }

    public function home(
        Request $request,
        UserSimulator $simulator
    ): RedirectResponse {
        if ($simulator->isSimulating($request)) {
            return redirect()->route('dashboard');
        }

        if ($request->user()?->is_superadmin) {
            if ($request->session()->get('impersonate_workspace_id')) {
                return redirect()->route('dashboard');
            }

            return redirect()->route('admin.dashboard');
        }

        $user = $request->user();
        $activeId = PublicId::normalize($request->session()->get('active_workspace_id'));
        $workspace = null;
        if ($user) {
            $visible = app(VisibleWorkspaceService::class)->forUser($user);
            if ($activeId) {
                $workspace = $visible->firstWhere('id', $activeId);
            }
            $workspace ??= $visible->first();

            if ($workspace) {
                \App\Support\ActiveWorkspaceStore::remember($request, $workspace->id);
            } else {
                $request->session()->forget('active_workspace_id');

                return redirect()->route('workspaces.index');
            }
        }

        return redirect()->route('dashboard');
    }

    /** @return array{users:int,clients:int,workspaces:int,superadmins:int,active_users?:int} */
    private function stats(): array
    {
        return [
            'users' => User::query()->count(),
            'clients' => User::query()->where('is_superadmin', false)->count(),
            'workspaces' => Workspace::query()->count(),
            'superadmins' => User::query()->where('is_superadmin', true)->count(),
            'active_users' => User::query()->where('is_active', true)->count(),
        ];
    }

    /** @return array<string, mixed> */
    private function userPayload(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'is_superadmin' => (bool) $user->is_superadmin,
            'is_active' => (bool) ($user->is_active ?? true),
            'workspaces_count' => $user->workspaces_count ?? $user->workspaces()->count(),
            'email_verified_at' => $user->email_verified_at?->toDateString(),
            'created_at' => $user->created_at?->toDateString(),
        ];
    }

    /** @return array<string, mixed> */
    private function workspacePayload(Workspace $workspace): array
    {
        $sub = $workspace->subscription;

        return [
            'id' => $workspace->id,
            'name' => $workspace->name,
            'slug' => $workspace->slug,
            'members_count' => $workspace->users_count ?? $workspace->users()->count(),
            'created_at' => $workspace->created_at?->toDateString(),
            'plan' => $sub?->plan ?? 'free',
            'status' => $sub?->status ?? 'active',
            'billing_market' => $sub?->billing_market ?? PlanCatalog::MARKET_IN,
            'billing_interval' => $sub?->billing_interval ?? PlanCatalog::INTERVAL_MONTH,
            'billing_provider' => $sub?->billing_provider ?? 'manual',
            'current_period_ends_at' => $sub?->current_period_ends_at?->toDateString(),
        ];
    }

    public function aiLogs(Request $request, AiProviderRouter $router): Response
    {
        $q = trim((string) $request->query('q', ''));
        $provider = trim((string) $request->query('provider', 'all'));
        $status = trim((string) $request->query('status', 'all'));
        $period = trim((string) $request->query('period', '7d'));
        $workspaceId = PublicId::normalize($request->query('workspace_id', 0));
        $selectedId = PublicId::normalize($request->query('id', 0));

        $since = match ($period) {
            'today' => now()->startOfDay(),
            '30d' => now()->subDays(30),
            'all' => null,
            default => now()->subDays(7),
        };

        $base = SocialComposePromptHistory::query()
            ->with(['workspace:id,name', 'user:id,name,email'])
            ->when($since, fn ($query) => $query->where('created_at', '>=', $since))
            ->when($workspaceId > 0, fn ($query) => $query->where('workspace_id', $workspaceId))
            ->when($provider !== 'all' && $provider !== '', fn ($query) => $query->where('provider', $provider))
            ->when($status === 'ok', fn ($query) => $query->where('ok', true)->where('provider', '!=', 'template'))
            ->when($status === 'failed', fn ($query) => $query->where(function ($builder) {
                $builder->where('ok', false)->orWhere('provider', 'template');
            }))
            ->when($status === 'template', fn ($query) => $query->where('provider', 'template'))
            ->when($q !== '', function ($query) use ($q) {
                $query->where(function ($builder) use ($q) {
                    $builder
                        ->where('prompt', 'like', '%'.$q.'%')
                        ->orWhere('error', 'like', '%'.$q.'%')
                        ->orWhere('model', 'like', '%'.$q.'%')
                        ->orWhere('response_text', 'like', '%'.$q.'%');
                });
            });

        $summaryQuery = clone $base;
        $summary = [
            'total' => (clone $summaryQuery)->count(),
            'live_ok' => (clone $summaryQuery)->where('ok', true)->where('provider', '!=', 'template')->count(),
            'template' => (clone $summaryQuery)->where('provider', 'template')->count(),
            'failed' => (clone $summaryQuery)->where('ok', false)->count(),
            'tokens' => (int) (clone $summaryQuery)->sum('tokens'),
        ];

        $logs = (clone $base)
            ->orderByDesc('id')
            ->paginate(25)
            ->withQueryString()
            ->through(fn (SocialComposePromptHistory $row) => $this->aiLogListPayload($row));

        $selected = null;
        if ($selectedId > 0) {
            $row = SocialComposePromptHistory::query()
                ->with(['workspace:id,name', 'user:id,name,email'])
                ->find($selectedId);
            if ($row) {
                $selected = $this->aiLogDetailPayload($row);
            }
        }

        $providerOptions = collect($router->status())
            ->pluck('id')
            ->merge(
                SocialComposePromptHistory::query()
                    ->whereNotNull('provider')
                    ->distinct()
                    ->orderBy('provider')
                    ->pluck('provider')
            )
            ->push('template')
            ->unique()
            ->values()
            ->all();

        return Inertia::render('Admin/AiLogs', [
            'stats' => $this->stats(),
            'summary' => $summary,
            'logs' => $logs,
            'selected' => $selected,
            'providers' => $router->status(),
            'providerOptions' => $providerOptions,
            'filterOptions' => [
                'workspaces' => Workspace::query()
                    ->orderBy('name')
                    ->limit(200)
                    ->get(['id', 'name'])
                    ->map(fn (Workspace $workspace) => [
                        'id' => $workspace->id,
                        'name' => $workspace->name,
                    ]),
            ],
            'filters' => [
                'q' => $q,
                'provider' => $provider,
                'status' => $status,
                'period' => $period,
                'workspace_id' => $workspaceId > 0 ? $workspaceId : null,
                'id' => $selectedId > 0 ? $selectedId : null,
            ],
        ]);
    }

    public function aiLogShow(SocialComposePromptHistory $history): RedirectResponse
    {
        return redirect()->route('admin.ai-logs', ['id' => $history->id]);
    }

    public function clearAiFailover(AiProviderRouter $router): RedirectResponse
    {
        $router->clearFailoverState();

        return back()->with('success', 'AI sticky provider + cooldowns cleared. Next compose will prefer OpenAI again.');
    }

    /** @return array<string, mixed> */
    private function aiLogListPayload(SocialComposePromptHistory $row): array
    {
        $attempts = is_array($row->attempts) ? $row->attempts : [];
        $draft = is_array($row->draft) ? $row->draft : [];

        return [
            'id' => $row->id,
            'created_at' => $row->created_at?->toDateTimeString(),
            'workspace' => $row->workspace?->name,
            'workspace_id' => $row->workspace_id,
            'user' => $row->user?->name,
            'user_email' => $row->user?->email,
            'prompt' => $row->prompt,
            'provider' => $row->provider ?: '—',
            'model' => $row->model,
            'http_status' => $row->http_status,
            'tokens' => $row->tokens,
            'ok' => (bool) $row->ok,
            'is_template' => ($row->provider ?? '') === 'template',
            'error' => $row->error,
            'attempt_count' => count($attempts),
            'attempt_chain' => collect($attempts)
                ->map(function (array $attempt) {
                    $provider = (string) ($attempt['provider'] ?? '?');
                    $status = $attempt['http_status'] ?? null;

                    return $status ? "{$provider} HTTP {$status}" : $provider;
                })
                ->values()
                ->all(),
            'draft_title' => (string) ($draft['title'] ?? ''),
            'draft_preview' => mb_substr(trim((string) ($draft['body'] ?? '')), 0, 120),
        ];
    }

    /** @return array<string, mixed> */
    private function aiLogDetailPayload(SocialComposePromptHistory $row): array
    {
        $list = $this->aiLogListPayload($row);
        $draft = is_array($row->draft) ? $row->draft : [];

        return array_merge($list, [
            'offer' => $row->offer,
            'api_url' => $row->api_url,
            'request_payload' => $row->request_payload,
            'response_payload' => $row->response_payload,
            'response_text' => $row->response_text,
            'attempts' => $row->attempts,
            'draft' => $draft,
            'audit' => is_array($draft['audit'] ?? null) ? $draft['audit'] : null,
        ]);
    }

    private function jobDisplayName(string $payload): string
    {
        $data = json_decode($payload, true);
        $command = $data['displayName']
            ?? $data['data']['commandName']
            ?? null;

        if (is_string($command) && $command !== '') {
            return class_basename($command);
        }

        return 'Job';
    }
}
