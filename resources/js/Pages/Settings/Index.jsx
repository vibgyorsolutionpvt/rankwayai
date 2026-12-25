import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import HelpGuide, { HELP } from '@/Components/HelpGuide';
import PrimaryButton from '@/Components/PrimaryButton';
import ProvidersPanel from '@/Pages/Settings/ProvidersPanel';
import AgencyTeamPanel from '@/Pages/Settings/AgencyTeamPanel';
import WorkspacePanel from '@/Pages/Settings/WorkspacePanel';
import { Head, router, usePage } from '@inertiajs/react';

const TABS = [
    { id: 'providers', label: 'Providers', help: HELP.integrations },
    { id: 'workspace', label: 'Workspace', help: HELP.workspaces },
    { id: 'account', label: 'Account', help: HELP.settings },
    { id: 'billing', label: 'Billing', help: HELP.billing },
];

function formatMoney(amount, currency) {
    const n = Number(amount || 0);
    if (currency === 'INR') {
        return `₹${n.toLocaleString('en-IN')}`;
    }
    if (amount == null) {
        return '—';
    }
    return `$${n}`;
}

export default function Index({
    tab = 'providers',
    provider_category = 'social',
    configure_provider = null,
    workspace,
    categories = {},
    integrations = [],
    email_delivery = null,
    email_providers = [],
    workspaces = [],
    activeWorkspace,
    members = [],
    roles = [],
    moduleCatalog = null,
    socialPlatformCatalog = null,
    crmLeadCustomFields = [],
    canViewTeamHistory = false,
    teamHistory = null,
    agencyTeam = null,
    historyFilters = {},
    billing = {},
    account = {},
}) {
    const canManageBilling = Boolean(usePage().props.can_manage_billing);
    const visitTab = (id) => {
        router.get(
            route('settings.index'),
            { tab: id },
            { preserveState: true, replace: true, preserveScroll: true },
        );
    };

    const activeHelp = TABS.find((t) => t.id === tab)?.help || HELP.settings;

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <div className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">
                        {tab === 'account' || tab === 'billing'
                            ? 'Your account'
                            : workspace?.name || 'Workspace'}
                    </div>
                    <div className="flex items-center gap-1.5">
                        <h2 className="font-display text-2xl font-bold text-ink">Settings</h2>
                        <HelpGuide help={activeHelp} />
                    </div>
                </div>
            }
        >
            <Head title="Settings" />

            <div className="app-page space-y-3">
                <section className="app-tabs rounded-[10px] border border-line bg-white px-2 shadow-[0_1px_2px_rgba(16,24,40,0.05)]">
                    {TABS.map((t) => (
                        <button
                            key={t.id}
                            type="button"
                            onClick={() => visitTab(t.id)}
                            className={`-mb-px border-b-2 px-3 py-2.5 text-[13px] font-medium transition ${
                                tab === t.id
                                    ? 'border-ink text-ink'
                                    : 'border-transparent text-ink-muted hover:text-ink'
                            }`}
                        >
                            {t.label}
                        </button>
                    ))}
                </section>

                <div className="app-card p-4">
                {tab === 'providers' ? (
                    <div className="space-y-3">
                        <div className="flex items-start gap-1.5">
                            <div>
                                <div className="flex items-center gap-1.5">
                                    <div className="text-sm font-semibold text-ink">
                                        Connect your providers
                                    </div>
                                    <HelpGuide help={HELP.integrations} />
                                </div>
                                <p className="mt-1 max-w-3xl text-sm text-ink-muted">
                                    API keys stay in this workspace. Tap the help icon on a provider
                                    to see where the key comes from.
                                </p>
                            </div>
                        </div>
                        <ProvidersPanel
                            categories={categories}
                            integrations={integrations}
                            emailDelivery={email_delivery}
                            emailProviders={email_providers}
                            initialCategory={provider_category}
                            initialConfigure={configure_provider}
                        />
                    </div>
                ) : null}

                {tab === 'workspace' ? (
                    <div className="space-y-4">
                        {agencyTeam ? (
                            <AgencyTeamPanel agencyTeam={agencyTeam} roles={roles} />
                        ) : null}
                        <WorkspacePanel
                        workspaces={workspaces}
                        activeWorkspace={activeWorkspace}
                        members={members}
                        roles={roles}
                        moduleCatalog={moduleCatalog}
                        socialPlatformCatalog={socialPlatformCatalog}
                        crmLeadCustomFields={crmLeadCustomFields}
                        canViewTeamHistory={canViewTeamHistory}
                        teamHistory={teamHistory}
                        historyFilters={historyFilters}
                    />
                    </div>
                ) : null}

                {tab === 'account' ? (
                    <section className="atlas-panel overflow-hidden">
                        <div className="border-b border-line px-4 py-3.5">
                            <h3 className="font-display text-base font-bold text-ink">
                                Your account
                            </h3>
                            <p className="mt-0.5 text-sm text-ink-muted">
                                Profile and password for this login.
                            </p>
                        </div>
                        <div className="space-y-4 p-4">
                            <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                    <div className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                                        Name
                                    </div>
                                    <div className="mt-1 font-semibold text-ink">
                                        {account.name || '—'}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                                        Email
                                    </div>
                                    <div className="mt-1 font-semibold text-ink">
                                        {account.email || '—'}
                                    </div>
                                </div>
                            </div>
                            <PrimaryButton
                                type="button"
                                onClick={() => router.visit(route('profile.edit'))}
                            >
                                Edit profile & password
                            </PrimaryButton>
                        </div>
                    </section>
                ) : null}

                {tab === 'billing' ? (
                    <section className="atlas-panel overflow-hidden">
                        <div className="border-b border-line px-4 py-3.5">
                            <h3 className="font-display text-base font-bold text-ink">
                                Plan & billing
                            </h3>
                            <p className="mt-0.5 text-sm text-ink-muted">
                                Current plan for {workspace?.name}. Manage upgrades and AI credits
                                on the billing page.
                            </p>
                        </div>
                        <div className="space-y-4 p-4">
                            <div className="grid gap-3 sm:grid-cols-3">
                                <div>
                                    <div className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                                        Plan
                                    </div>
                                    <div className="mt-1 font-display text-2xl font-bold capitalize text-ink">
                                        {billing.plan || 'free'}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                                        Seats
                                    </div>
                                    <div className="mt-1 font-display text-2xl font-bold text-ink">
                                        {billing.seats ?? '—'}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                                        Charge
                                    </div>
                                    <div className="mt-1 font-display text-2xl font-bold text-ink">
                                        {formatMoney(
                                            billing.mrr_amount,
                                            billing.billing_currency,
                                        )}
                                        <span className="ms-1 text-sm font-medium text-ink-muted">
                                            /{billing.billing_interval === 'year' ? 'yr' : 'mo'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                            {canManageBilling ? (
                                <PrimaryButton
                                    type="button"
                                    onClick={() => router.visit(route('billing.index'))}
                                >
                                    Open billing
                                </PrimaryButton>
                            ) : (
                                <p className="text-xs text-ink-muted">
                                    Only the account owner can change the plan.
                                </p>
                            )}
                        </div>
                    </section>
                ) : null}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
