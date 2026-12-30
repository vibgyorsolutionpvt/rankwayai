import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import DateTimePicker from '@/Components/DateTimePicker';
import HelpGuide, { HELP, SEO_HELP } from '@/Components/HelpGuide';
import InputLabel from '@/Components/InputLabel';
import PaginationBar from '@/Components/PaginationBar';
import PanelTitle from '@/Components/PanelTitle';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import SelectMenu from '@/Components/SelectMenu';
import TextInput from '@/Components/TextInput';
import Toggle from '@/Components/Toggle';
import { confirmAsk } from '@/Components/ConfirmProvider';
import { writeActiveWorkspaceId } from '@/lib/activeWorkspaceStorage';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';

const TABS = [
    { id: 'rank', label: 'Rank' },
    { id: 'speed', label: 'Speed' },
    { id: 'fix', label: 'Fix' },
    { id: 'keywords', label: 'Keywords' },
    { id: 'business', label: 'Business profile' },
    { id: 'grow', label: 'Grow' },
    { id: 'map', label: 'Site map' },
];

function serpPageLabel(position) {
    const p = Number(position);
    if (!p || p <= 0) {
        return '—';
    }
    return `Page ${Math.max(1, Math.ceil(p / 10))}`;
}

/** GSC avg position with 1–9 impressions is not a live Google rank you can search and see. */
const GSC_MIN_IMPRESSIONS_FOR_PAGE = 10;

function gscHasEnoughImpressions(row) {
    return Number(row?.impressions || 0) >= GSC_MIN_IMPRESSIONS_FOR_PAGE;
}

function gscAvgPageBadge(row) {
    if (!gscHasEnoughImpressions(row)) {
        return {
            label: 'Rare — not live rank',
            className: 'bg-mist text-ink-muted',
        };
    }

    const page = row.google_page || (row.position ? Math.max(1, Math.ceil(Number(row.position) / 10)) : null);
    const isPage1 = page === 1 || (row.position && row.position <= 10);
    const isPage2 = page === 2 || (row.position && row.position <= 20);

    return {
        label: page ? `Avg page ${page}` : serpPageLabel(row.position),
        className: isPage1
            ? 'bg-emerald-50 text-emerald-800'
            : isPage2
              ? 'bg-amber-50 text-amber-900'
              : 'bg-mist text-ink-muted',
    };
}

function shortPagePath(url) {
    if (!url) {
        return '—';
    }
    try {
        const u = new URL(url);
        return u.pathname === '/' ? u.host + '/' : u.pathname + u.search;
    } catch {
        return String(url).replace(/^https?:\/\//, '');
    }
}

const GSC_QUERIES_PER_PAGE = 10;

function formatRetryWait(seconds) {
    if (!seconds || seconds <= 0) {
        return null;
    }
    const mins = Math.max(1, Math.ceil(seconds / 60));
    return mins === 1 ? '1 minute' : `${mins} minutes`;
}

function ClientPager({ page, totalPages, onChange }) {
    if (totalPages <= 1) {
        return null;
    }

    const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

    return (
        <div className="flex flex-wrap items-center justify-center gap-1.5 border-t border-line px-4 py-3">
            <button
                type="button"
                disabled={page <= 1}
                onClick={() => onChange(page - 1)}
                className="min-w-9 rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink-muted transition hover:border-signal/40 hover:text-ink disabled:opacity-40"
            >
                Prev
            </button>
            {pages.map((n) => (
                <button
                    key={n}
                    type="button"
                    onClick={() => onChange(n)}
                    className={
                        'min-w-9 rounded-lg px-3 py-1.5 text-xs font-semibold transition ' +
                        (n === page
                            ? 'bg-ink text-white shadow-sm'
                            : 'border border-line bg-white text-ink-muted hover:border-signal/40 hover:text-ink')
                    }
                >
                    {n}
                </button>
            ))}
            <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => onChange(page + 1)}
                className="min-w-9 rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink-muted transition hover:border-signal/40 hover:text-ink disabled:opacity-40"
            >
                Next
            </button>
        </div>
    );
}

const severityTone = {
    critical: 'bg-rose-50 text-rose-700 border-rose-200',
    warning: 'bg-amber-50 text-amber-800 border-amber-200',
    info: 'bg-sky-50 text-sky-800 border-sky-200',
};

function Badge({ children, className = '' }) {
    return (
        <span
            className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${className}`}
        >
            {children}
        </span>
    );
}

function sourceLabel(url) {
    if (!url) {
        return '';
    }
    try {
        const parsed = new URL(url);
        const path = parsed.pathname || '/';
        const file = path.split('/').filter(Boolean).pop();
        if (file && /\.(png|jpe?g|gif|webp|svg|avif|bmp)$/i.test(file)) {
            return file;
        }
        return `${parsed.host}${path === '/' ? '' : path}`;
    } catch {
        return url;
    }
}

function SourceLink({ href, children, className = '' }) {
    if (!href) {
        return null;
    }
    return (
        <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex max-w-full items-center gap-1 truncate text-sky-700 underline-offset-2 hover:underline ${className}`}
            title={href}
        >
            <span className="truncate">{children || sourceLabel(href) || href}</span>
            <span className="shrink-0 text-[10px] text-sky-500" aria-hidden>
                ↗
            </span>
        </a>
    );
}

function IssueSourceLinks({ pageUrl, assetUrls = [] }) {
    const images = Array.isArray(assetUrls) ? assetUrls.filter(Boolean) : [];
    if (!pageUrl && images.length === 0) {
        return null;
    }
    return (
        <div className="mt-1.5 space-y-1">
            {pageUrl ? (
                <div className="flex min-w-0 items-baseline gap-1.5 text-xs">
                    <span className="shrink-0 font-semibold text-ink-muted">Page</span>
                    <SourceLink href={pageUrl} />
                </div>
            ) : null}
            {images.length > 0 ? (
                <div className="space-y-0.5">
                    <div className="text-[11px] font-semibold text-ink-muted">
                        Image{images.length > 1 ? 's' : ''} missing ALT
                    </div>
                    <ul className="space-y-0.5">
                        {images.map((src) => (
                            <li key={src} className="min-w-0 text-xs">
                                <SourceLink href={src} />
                            </li>
                        ))}
                    </ul>
                </div>
            ) : null}
        </div>
    );
}

/** PDF file icon with download arrow */
function PdfIcon({ className = 'h-5 w-5' }) {
    return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden>
            <path
                d="M5.75 3.25h7.1L18.25 8.5v10.75a1.5 1.5 0 0 1-1.5 1.5H5.75a1.5 1.5 0 0 1-1.5-1.5V4.75a1.5 1.5 0 0 1 1.5-1.5Z"
                fill="currentColor"
                opacity="0.14"
            />
            <path
                d="M12.75 3.25v4.4c0 .55.45 1 1 1h4.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
            />
            <path
                d="M5.75 3.25h7.1L18.25 8.5v10.75a1.5 1.5 0 0 1-1.5 1.5H5.75a1.5 1.5 0 0 1-1.5-1.5V4.75a1.5 1.5 0 0 1 1.5-1.5Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
            />
            <text
                x="11.2"
                y="15.6"
                textAnchor="middle"
                fill="currentColor"
                fontSize="6"
                fontWeight="800"
                fontFamily="ui-sans-serif, system-ui, -apple-system, sans-serif"
                letterSpacing="-0.04em"
            >
                PDF
            </text>
            <circle cx="18.1" cy="18.1" r="4.35" fill="currentColor" />
            <path
                d="M18.1 15.85v3.4m0 0-1.5-1.45M18.1 19.25l1.5-1.45"
                stroke="#fff"
                strokeWidth="1.45"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

/** Excel spreadsheet icon with download arrow */
function ExcelIcon({ className = 'h-5 w-5' }) {
    return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden>
            <rect
                x="3.75"
                y="3.25"
                width="13.5"
                height="16"
                rx="1.5"
                fill="currentColor"
                opacity="0.14"
            />
            <rect
                x="3.75"
                y="3.25"
                width="13.5"
                height="16"
                rx="1.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
            />
            <path
                d="M3.75 8.1h13.5M3.75 12.5h13.5M3.75 16.7h13.5M8.4 3.25v16M13.1 3.25v16"
                stroke="currentColor"
                strokeWidth="1.15"
            />
            <text
                x="10.5"
                y="14.4"
                textAnchor="middle"
                fill="currentColor"
                fontSize="7.5"
                fontWeight="800"
                fontFamily="ui-sans-serif, system-ui, -apple-system, sans-serif"
            >
                X
            </text>
            <circle cx="18.1" cy="18.1" r="4.35" fill="currentColor" />
            <path
                d="M18.1 15.85v3.4m0 0-1.5-1.45M18.1 19.25l1.5-1.45"
                stroke="#fff"
                strokeWidth="1.45"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

function psiScoreTone(score) {
    if (score == null) {
        return { stroke: '#94a3b8', text: 'text-ink-muted', label: '—' };
    }
    if (score >= 90) {
        return { stroke: '#16a34a', text: 'text-emerald-600', label: 'Good' };
    }
    if (score >= 50) {
        return { stroke: '#d97706', text: 'text-amber-600', label: 'Needs work' };
    }
    return { stroke: '#e11d48', text: 'text-rose-600', label: 'Poor' };
}

function PsiScoreRing({ score, label }) {
    const tone = psiScoreTone(score);
    const radius = 34;
    const circumference = 2 * Math.PI * radius;
    const pct = score == null ? 0 : Math.max(0, Math.min(100, score)) / 100;
    const dash = circumference * pct;

    return (
        <div className="flex flex-col items-center gap-1.5">
            <div className="relative h-[88px] w-[88px]">
                <svg viewBox="0 0 80 80" className="h-full w-full -rotate-90">
                    <circle
                        cx="40"
                        cy="40"
                        r={radius}
                        fill="none"
                        stroke="#e2e8f0"
                        strokeWidth="7"
                    />
                    <circle
                        cx="40"
                        cy="40"
                        r={radius}
                        fill="none"
                        stroke={tone.stroke}
                        strokeWidth="7"
                        strokeLinecap="round"
                        strokeDasharray={`${dash} ${circumference - dash}`}
                    />
                </svg>
                <div
                    className={`absolute inset-0 flex items-center justify-center font-display text-2xl font-bold tabular-nums ${tone.text}`}
                >
                    {score != null ? score : '—'}
                </div>
            </div>
            <div className="text-center text-xs font-semibold text-ink">{label}</div>
        </div>
    );
}

function PsiMetric({ label, value, hint }) {
    return (
        <div className="rounded-md border border-line bg-white px-3 py-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                {label}
            </div>
            <div className="mt-0.5 font-display text-xl font-bold tabular-nums text-ink">
                {value}
            </div>
            {hint ? <div className="text-[11px] text-ink-muted">{hint}</div> : null}
        </div>
    );
}

export default function Index({
    workspace,
    sites = [],
    other_workspaces_with_sites = [],
    site,
    issues,
    keywords,
    tasks,
    pages = [],
    listFilters = {},
    suggestions = [],
    competitors = [],
    reports = [],
    stats,
    providers = {},
    plan = null,
    backlinks = { summary: null, items: [] },
    local_targets,
    google_business = { configured: false, connected: false, locations: [], profile: null, reviews: [], error: null },
    architecture = { nodes: [], edges: [] },
    pagespeed_quota = null,
    rankway = null,
}) {
    const { errors, flash, auth } = usePage().props;
    const initialTab = (() => {
        const q = new URLSearchParams(window.location.search).get('tab');
        return TABS.some((t) => t.id === q) ? q : 'rank';
    })();
    const [tab, setTab] = useState(initialTab);
    const [addingSite, setAddingSite] = useState(sites.length === 0);
    const [addingKeyword, setAddingKeyword] = useState(false);
    const [buildingTodos, setBuildingTodos] = useState(false);
    const [scanning, setScanning] = useState(false);
    const [reportPeriod, setReportPeriod] = useState('weekly');
    const [reportStart, setReportStart] = useState('');
    const [reportEnd, setReportEnd] = useState('');
    const [generatingReport, setGeneratingReport] = useState(false);
    const [psiStrategy, setPsiStrategy] = useState(
        site?.pagespeed_strategy === 'desktop' ? 'desktop' : 'mobile',
    );
    const [researchSeed, setResearchSeed] = useState('');
    const [researching, setResearching] = useState(false);
    const [researchIdeas, setResearchIdeas] = useState([]);
    const [gscPage, setGscPage] = useState(1);

    const gscQueries = Array.isArray(site?.gsc_queries) ? site.gsc_queries : [];
    const gscPage1Reliable = useMemo(
        () =>
            gscQueries.filter(
                (row) =>
                    gscHasEnoughImpressions(row) &&
                    (row.google_page === 1 || (row.position && row.position <= 10)),
            ).length,
        [gscQueries],
    );
    const gscTotalPages = Math.max(1, Math.ceil(gscQueries.length / GSC_QUERIES_PER_PAGE));
    const gscPageSafe = Math.min(gscPage, gscTotalPages);
    const gscPageRows = useMemo(() => {
        const start = (gscPageSafe - 1) * GSC_QUERIES_PER_PAGE;
        return gscQueries.slice(start, start + GSC_QUERIES_PER_PAGE);
    }, [gscQueries, gscPageSafe]);

    useEffect(() => {
        setGscPage(1);
    }, [site?.id, gscQueries.length]);

    useEffect(() => {
        if (Array.isArray(flash?.keyword_research)) {
            setResearchIdeas(flash.keyword_research);
            setResearching(false);
        }
    }, [flash?.keyword_research]);

    const seoApisLocked = plan && !plan.features?.seo_apis;
    const seoMetricsLocked = plan && !plan.features?.seo_metrics;
    const seoBacklinksLocked = plan && !plan.features?.seo_backlinks;
    const seoLocalLocked = plan && !plan.features?.seo_local;
    const seoJsLocked = plan && !plan.features?.seo_js_crawl;

    const gscCooldownLabel = formatRetryWait(site?.gsc_sync_retry_after);
    const pagespeedCooldownLabel = formatRetryWait(site?.pagespeed_retry_after);
    const gscOnCooldown = !!gscCooldownLabel;
    const pagespeedOnCooldown = !!pagespeedCooldownLabel;

    const psiSnapshot = useMemo(() => {
        const report = site?.pagespeed_report || null;
        const fromReport = report?.[psiStrategy] || null;
        if (fromReport) {
            return fromReport;
        }

        // Legacy rows (no pagespeed_report yet): map flat fields only to the
        // strategy that was last run — never invent Mobile from a Desktop run.
        const hasAnyStrategyReport = Boolean(report?.mobile || report?.desktop);
        if (hasAnyStrategyReport) {
            return null;
        }

        const lastStrategy = site?.pagespeed_strategy || 'mobile';
        if (
            psiStrategy === lastStrategy &&
            site?.pagespeed_score != null
        ) {
            return {
                strategy: lastStrategy,
                score: site.pagespeed_score,
                categories: {
                    performance: site.pagespeed_score,
                    accessibility: null,
                    'best-practices': null,
                    seo: null,
                },
                metrics: {
                    fcp: null,
                    lcp: site.cwv_lcp,
                    tbt: null,
                    cls: site.cwv_cls,
                    si: null,
                    inp: site.cwv_inp,
                },
                issues: site.pagespeed_issues || [],
            };
        }

        return null;
    }, [site, psiStrategy]);

    const psiIssues = psiSnapshot?.issues || [];

    const siteForm = useForm({
        domain: workspace?.suggested_domain || '',
        sitemap_url: '',
        crawl_frequency: 'daily',
    });
    const keywordForm = useForm({
        keyword: '',
        group_name: 'General',
        position: '',
        is_local: false,
        location: '',
    });
    const competitorForm = useForm({ domain: '' });
    const localForm = useForm({
        keyword: '',
        location_name: '',
        business_name: workspace?.name || '',
        site_id: site?.id || '',
    });
    const gbpForm = useForm({
        phone: google_business.profile?.phone || '',
        website: google_business.profile?.website || '',
        description: google_business.profile?.description || '',
    });
    const gbpPostForm = useForm({ summary: '' });
    const [reviewReply, setReviewReply] = useState({});
    const issueRows = Array.isArray(issues) ? issues : issues?.data || [];
    const taskRows = Array.isArray(tasks) ? tasks : tasks?.data || [];
    const keywordRows = Array.isArray(keywords) ? keywords : keywords?.data || [];
    const localRows = Array.isArray(local_targets) ? local_targets : local_targets?.data || [];
    const openTasks = taskRows;
    const openIssues = issueRows;
    const criticalCount = stats?.critical ?? openIssues.filter((i) => i.severity === 'critical').length;
    const applyListFilters = (next = {}) => {
        const params = new URLSearchParams(window.location.search);
        const payload = {
            site: site?.id || params.get('site') || undefined,
            tab: tab || params.get('tab') || undefined,
            issue_q: next.issue_q ?? listFilters.issue_q ?? '',
            issue_severity: next.issue_severity ?? listFilters.issue_severity ?? 'all',
            task_q: next.task_q ?? listFilters.task_q ?? '',
            task_priority: next.task_priority ?? listFilters.task_priority ?? 'all',
            keyword_q: next.keyword_q ?? listFilters.keyword_q ?? '',
            keyword_rank: next.keyword_rank ?? listFilters.keyword_rank ?? 'all',
            local_q: next.local_q ?? listFilters.local_q ?? '',
        };
        router.get(route('seo.index'), payload, { preserveState: true, replace: true });
    };

    const switchSite = (id) => {
        router.get(route('seo.index'), { site: id }, { preserveState: true, replace: true });
    };

    const flashMsg =
        (typeof flash?.success === 'string' && flash.success.trim()) ||
        (typeof flash?.error === 'string' && flash.error.trim()) ||
        null;

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <div className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">
                        {workspace.name}
                    </div>
                    <div className="flex items-center gap-1.5">
                        <h2 className="font-display text-2xl font-bold leading-tight text-ink">
                            SEO
                        </h2>
                        <HelpGuide help={HELP.seo} />
                    </div>
                </div>
            }
        >
            <Head title="SEO" />

            <div className="app-page space-y-3">
                {flashMsg ? (
                    <div
                        className={`rounded-md border px-3 py-2 text-sm ${
                            flash?.error
                                ? 'border-rose-200 bg-rose-50 text-rose-800'
                                : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        }`}
                    >
                        {flashMsg}
                    </div>
                ) : null}

                    <div className="app-toolbar">
                    <div className="min-w-0 w-full sm:max-w-xs">
                            {sites.length > 0 ? (
                                sites.length === 1 ? (
                                    <p className="text-sm font-semibold text-ink">
                                        {sites[0].domain}
                                    </p>
                                ) : (
                                    <SelectMenu
                                        value={site?.id || ''}
                                        onChange={(id) => switchSite(id)}
                                        placeholder="Choose a site"
                                        options={sites.map((item) => ({
                                            value: item.id,
                                            label: item.domain,
                                        }))}
                                    />
                                )
                            ) : (
                                <p className="text-sm text-ink-muted">
                                    No website in{' '}
                                    <span className="font-semibold text-ink">{workspace.name}</span>.
                                </p>
                            )}
                    </div>
                </div>

                {sites.length === 0 && other_workspaces_with_sites.length > 0 ? (
                    <section className="atlas-panel space-y-3 border border-amber-200 bg-amber-50/70 p-4">
                        <div>
                            <div className="font-semibold text-ink">
                                Domains are in another workspace
                            </div>
                            <p className="mt-1 text-sm text-ink-muted">
                                You&apos;re on <span className="font-semibold text-ink">{workspace.name}</span>,
                                which has no sites. Switch to load your saved domains.
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {other_workspaces_with_sites.map((ws) => (
                                <PrimaryButton
                                    key={ws.id}
                                    type="button"
                                    onClick={() => {
                                        writeActiveWorkspaceId(auth?.user?.id, ws.id);
                                        router.post(route('workspaces.switch', ws.id), {
                                            redirect: 'seo',
                                        });
                                    }}
                                >
                                    Switch to {ws.name} ({ws.sites_count})
                                </PrimaryButton>
                            ))}
                        </div>
                    </section>
                ) : null}

                {workspace?.role && workspace.role !== 'owner' && sites.length > 0 ? (
                    <div className="rounded-lg border border-signal/30 bg-signal/5 px-4 py-3 text-sm text-ink">
                        <span className="font-semibold">Shared workspace.</span> You are working on
                        the owner&apos;s brand — same site, GSC, posts, and CRM. Use any module your
                        role allows; no separate setup needed.
                    </div>
                ) : null}

                {sites.length === 0 ? (
                    <form
                        className="atlas-panel space-y-3 p-4"
                        onSubmit={(e) => {
                            e.preventDefault();
                            siteForm.post(route('seo.sites.store'), {
                                onSuccess: () => {
                                    siteForm.reset();
                                    setAddingSite(false);
                                },
                            });
                        }}
                    >
                        <h3 className="font-display text-lg font-bold text-ink">Add a website</h3>
                        <p className="text-sm text-ink-muted">
                            {workspace?.role && workspace.role !== 'owner' ? (
                                <>
                                    This workspace has no SEO site yet. Prefer asking the owner to
                                    connect the domain once — then the whole team sees the same
                                    crawl / GSC data. Or add it below if you have permission.
                                </>
                            ) : (
                                <>
                                    SEO data (crawl, GSC, keywords) loads only after you connect a
                                    domain to this workspace. Typing the domain is not enough —
                                    click{' '}
                                    <span className="font-semibold text-ink">Add + scan</span>.
                                </>
                            )}
                        </p>
                        <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
                            <div>
                                <InputLabel value="Domain" />
                                <TextInput
                                    className="mt-1.5 block w-full"
                                    placeholder="example.com"
                                    value={siteForm.data.domain}
                                    onChange={(e) => siteForm.setData('domain', e.target.value)}
                                    required
                                />
                                {errors?.domain ? (
                                    <p className="mt-1 text-xs text-rose-600">{errors.domain}</p>
                                ) : null}
                            </div>
                            <div className="sm:w-36">
                                <InputLabel value="Auto-check" />
                                <div className="mt-1.5">
                                    <SelectMenu
                                        value={siteForm.data.crawl_frequency}
                                        onChange={(v) => siteForm.setData('crawl_frequency', v)}
                                        options={[
                                            { value: 'daily', label: 'Daily' },
                                            { value: 'weekly', label: 'Weekly' },
                                            { value: 'manual', label: 'Manual' },
                                        ]}
                                    />
                                </div>
                            </div>
                            <PrimaryButton processing={siteForm.processing}>
                                {siteForm.processing ? 'Scanning…' : 'Add + scan'}
                            </PrimaryButton>
                        </div>
                    </form>
                ) : null}

                {!site ? (
                    <div className="atlas-panel space-y-2 px-4 py-12 text-center text-sm text-ink-muted">
                        <p className="font-semibold text-ink">No website connected yet</p>
                        <p>
                            {workspace?.suggested_domain
                                ? `Use Add + scan above to connect ${workspace.suggested_domain} and load SEO data for this workspace.`
                                : 'Add a domain above to start crawl, GSC, and keyword tracking.'}
                        </p>
                    </div>
                ) : (
                    <>
                        <section className="app-card p-4">
                            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h3 className="text-[15px] font-semibold text-ink">
                                            {site.domain}
                                        </h3>
                                        <HelpGuide help={SEO_HELP.overview} />
                                        <Badge className="border-emerald-200 bg-emerald-50 text-emerald-800">
                                            {site.status}
                                        </Badge>
                                    </div>
                                    <p className="mt-1 text-sm text-ink-muted">
                                        Last scan {site.last_crawled_label || 'never'}
                                    </p>
                                </div>

                                <div className="grid min-w-[320px] grid-cols-2 gap-2 sm:grid-cols-4">
                                    <div className="min-w-[72px] rounded-lg bg-mist px-3 py-2">
                                        <div className="text-[11px] font-medium text-ink-muted">Health</div>
                                        <div
                                            className={`mt-0.5 text-lg font-semibold tabular-nums ${
                                                (site.health_score ?? 0) >= 70
                                                    ? 'text-emerald-600'
                                                    : (site.health_score ?? 0) >= 40
                                                      ? 'text-amber-600'
                                                      : 'text-rose-600'
                                            }`}
                                        >
                                            {site.health_score ?? 0}%
                                        </div>
                                    </div>
                                    <div className="min-w-[72px] rounded-lg bg-mist px-3 py-2">
                                        <div className="text-[11px] font-medium text-ink-muted">Critical</div>
                                        <div className="mt-0.5 text-lg font-semibold tabular-nums text-rose-600">
                                            {criticalCount}
                                        </div>
                                    </div>
                                    <div className="min-w-[72px] rounded-lg bg-mist px-3 py-2">
                                        <div className="text-[11px] font-medium text-ink-muted">To-dos</div>
                                        <div className="mt-0.5 text-lg font-semibold tabular-nums text-ink">
                                            {stats?.open_tasks ?? openTasks.length}
                                        </div>
                                    </div>
                                    <div className="min-w-[72px] rounded-lg bg-mist px-3 py-2">
                                        <div className="text-[11px] font-medium text-ink-muted">Pages</div>
                                        <div className="mt-0.5 text-lg font-semibold tabular-nums text-ink">
                                            {stats?.pages ?? pages.length}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-3 flex flex-wrap gap-2">
                                <PrimaryButton
                                    type="button"
                                    processing={scanning}
                                    onClick={() => {
                                        setScanning(true);
                                        router.post(
                                            route('seo.sites.crawl', site.id),
                                            {},
                                            {
                                                preserveScroll: true,
                                                onFinish: () => setScanning(false),
                                            },
                                        );
                                    }}
                                >
                                    Scan again
                                </PrimaryButton>
                                <SecondaryButton
                                    ghost
                                    type="button"
                                    disabled={seoJsLocked || !providers.js_render}
                                    processing={scanning}
                                    onClick={() => {
                                        setScanning(true);
                                        router.post(
                                            route('seo.sites.crawl-mode', site.id),
                                            { crawl_mode: 'js' },
                                            {
                                                preserveScroll: true,
                                                onFinish: () => setScanning(false),
                                            },
                                        );
                                    }}
                                    title={
                                        !providers.js_render
                                            ? 'Install Chrome/Chromium on the server (or set CHROME_BINARY)'
                                            : seoJsLocked
                                              ? 'Needs paid plan or credit top-up'
                                              : providers.js_render_driver === 'local_chrome'
                                                ? 'Render React/SPA pages with local Chrome (free)'
                                                : 'Render React/SPA pages in a real browser'
                                    }
                                >
                                    JS crawl (React)
                                </SecondaryButton>
                                {(site.crawl_mode || 'static') === 'js' && (
                                    <SecondaryButton
                                        ghost
                                        type="button"
                                        processing={scanning}
                                        onClick={() => {
                                            setScanning(true);
                                            router.post(
                                                route('seo.sites.crawl-mode', site.id),
                                                { crawl_mode: 'static' },
                                                {
                                                    preserveScroll: true,
                                                    onFinish: () => setScanning(false),
                                                },
                                            );
                                        }}
                                    >
                                        Back to static
                                    </SecondaryButton>
                                )}
                                <SecondaryButton
                                    ghost
                                    type="button"
                                    processing={buildingTodos}
                                    onClick={() => {
                                        setBuildingTodos(true);
                                        setTab('fix');
                                        router.post(
                                            route('seo.tasks.generate'),
                                            { site_id: site.id },
                                            {
                                                preserveScroll: true,
                                                onFinish: () => {
                                                    setBuildingTodos(false);
                                                },
                                            },
                                        );
                                    }}
                                >
                                    Build to-dos
                                </SecondaryButton>
                                <SecondaryButton
                                    ghost
                                    type="button"
                                    disabled={seoApisLocked || !site}
                                    onClick={async () => {
                                        if (site.gsc_connected) {
                                            if (gscOnCooldown) {
                                                await confirmAsk({
                                                    title: 'Already synced recently',
                                                    message: `Google Search Console data was synced recently. Next sync in ${gscCooldownLabel} to protect free Google API quota.`,
                                                    confirmLabel: 'OK',
                                                });
                                                return;
                                            }
                                            const ok = await confirmAsk({
                                                title: 'Already connected',
                                                message: `Google Search Console is already connected. Sync latest data now? (Limited to about once every ${site.gsc_sync_cooldown_minutes || 60} minutes so free Google quota lasts.)`,
                                                confirmLabel: 'Sync data',
                                            });
                                            if (!ok) {
                                                return;
                                            }
                                            router.post(route('seo.sites.gsc.sync', site.id));
                                            setTab('keywords');
                                            return;
                                        }
                                        if (!providers.google_oauth) {
                                            router.visit(
                                                route('settings.index', {
                                                    tab: 'providers',
                                                    category: 'seo',
                                                    configure: 'google_gsc',
                                                }),
                                            );
                                            return;
                                        }
                                        window.location.assign(route('seo.sites.gsc', site.id));
                                    }}
                                >
                                    {site.gsc_connected ? 'GSC connected' : 'Connect GSC'}
                                </SecondaryButton>
                                <SecondaryButton
                                    ghost
                                    type="button"
                                    disabled={seoApisLocked || pagespeedOnCooldown}
                                    title={
                                        pagespeedOnCooldown
                                            ? `Next speed check in ${pagespeedCooldownLabel}`
                                            : undefined
                                    }
                                    onClick={async () => {
                                        if (pagespeedOnCooldown) {
                                            await confirmAsk({
                                                title: 'Speed check locked',
                                                message: `You already ran ${site?.pagespeed_max_runs || 2} speed checks. Button unlocks in ${pagespeedCooldownLabel}.`,
                                                confirmLabel: 'OK',
                                            });
                                            return;
                                        }
                                        if (!providers.pagespeed) {
                                            router.visit(
                                                route('settings.index', {
                                                    tab: 'providers',
                                                    category: 'seo',
                                                    configure: 'google_pagespeed',
                                                }),
                                            );
                                            return;
                                        }
                                        const remainingRuns =
                                            site?.pagespeed_runs_remaining ??
                                            site?.pagespeed_max_runs ??
                                            2;
                                        const strategyLabel =
                                            psiStrategy === 'desktop' ? 'Desktop' : 'Mobile';
                                        const ok = await confirmAsk({
                                            title: `Run ${strategyLabel} PageSpeed?`,
                                            message: `Same Google PageSpeed Insights API (${strategyLabel} lab data). Up to ${site?.pagespeed_max_runs || 2} checks every ${site?.pagespeed_cooldown_minutes || 30} minutes (${remainingRuns} left). Mobile and Desktop scores differ — compare like-for-like.`,
                                            confirmLabel: `Run ${strategyLabel}`,
                                        });
                                        if (!ok) {
                                            return;
                                        }
                                        setTab('speed');
                                        router.post(route('seo.sites.pagespeed', site.id), {
                                            strategy: psiStrategy,
                                        });
                                    }}
                                >
                                    {pagespeedOnCooldown
                                        ? `Speed in ${pagespeedCooldownLabel}`
                                        : 'Speed check'}
                                </SecondaryButton>
                            </div>
                            {site.last_crawl_error ? (
                                <p className="mt-3 text-sm text-rose-700">{site.last_crawl_error}</p>
                            ) : null}
                        </section>

                        <div className="app-tabs rounded-[10px] border border-line bg-white px-2 shadow-[0_1px_2px_rgba(16,24,40,0.05)]">
                            {TABS.map((t) => (
                                <button
                                    key={t.id}
                                    type="button"
                                    onClick={() => {
                                        setTab(t.id);
                                        const url = new URL(window.location.href);
                                        url.searchParams.set('tab', t.id);
                                        window.history.replaceState({}, '', url);
                                    }}
                                    className={`app-tab ${tab === t.id ? 'app-tab-active' : ''}`}
                                >
                                    {t.label}
                                    {t.id === 'fix' && (stats?.open_issues ?? openIssues.length) > 0 ? (
                                        <span className="ml-1.5 inline-flex min-w-[1.15rem] justify-center rounded-full bg-rose-100 px-1 text-[10px] font-bold text-rose-700">
                                            {stats?.open_issues ?? openIssues.length}
                                        </span>
                                    ) : null}
                                    {t.id === 'rank' && rankway?.result?.rankway_score != null ? (
                                        <span className="ml-1.5 text-[10px] font-bold tabular-nums text-ink-muted">
                                            {rankway.result.rankway_score}
                                        </span>
                                    ) : null}
                                    {t.id === 'speed' && site.pagespeed_score != null ? (
                                        <span className="ml-1.5 text-[10px] font-bold tabular-nums text-ink-muted">
                                            {site.pagespeed_score}
                                        </span>
                                    ) : null}
                                </button>
                            ))}
                        </div>

                        <div className="space-y-3">
                        {tab === 'rank' ? (
                            <section className="app-card space-y-4 p-4">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div>
                                        <div className="text-sm font-semibold text-ink">
                                            Rankway Score & estimated rank
                                        </div>
                                        <p className="mt-1 max-w-2xl text-xs text-ink-muted">
                                            Estimated among Rankway-indexed websites — not Google
                                            traffic rank. Improve via Fix, Keywords, and Grow.
                                        </p>
                                        {rankway?.result?.rank_preview_message ? (
                                            <p className="mt-2 max-w-2xl rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
                                                {rankway.result.rank_preview_message}
                                            </p>
                                        ) : null}
                                    </div>
                                    {site ? (
                                        <PrimaryButton
                                            type="button"
                                            onClick={() =>
                                                router.post(route('seo.sites.rankway', site.id))
                                            }
                                        >
                                            {rankway?.result ? 'Refresh score' : 'Check rank'}
                                        </PrimaryButton>
                                    ) : null}
                                </div>

                                {!site ? (
                                    <p className="text-sm text-ink-muted">
                                        Connect a website first to check Rankway Score.
                                    </p>
                                ) : !rankway?.result ? (
                                    <p className="text-sm text-ink-muted">
                                        No score yet for {site.domain}. Click Check rank to analyze.
                                    </p>
                                ) : (
                                    <>
                                        <div className="grid grid-cols-2 border border-line sm:grid-cols-4">
                                            <div className="border-b border-line px-3 py-2.5 sm:border-b-0 sm:border-r">
                                                <p className="text-[11px] font-medium text-ink-muted">
                                                    Rankway Score
                                                </p>
                                                <p className="mt-1 text-lg font-semibold tabular-nums text-ink">
                                                    {rankway.result.rankway_score ?? '—'}
                                                    <span className="text-sm font-medium text-ink-muted">
                                                        /100
                                                    </span>
                                                </p>
                                            </div>
                                            <div className="border-b border-line px-3 py-2.5 sm:border-b-0 sm:border-r">
                                                <p className="text-[11px] font-medium text-ink-muted">
                                                    Est. global rank
                                                </p>
                                                <p className="mt-1 text-lg font-semibold tabular-nums text-ink">
                                                    {rankway.result.global_rank
                                                        ? `#${rankway.result.global_rank}`
                                                        : rankway.result.rank_among_indexed ||
                                                          'Preview'}
                                                </p>
                                            </div>
                                            <div className="border-b border-line px-3 py-2.5 sm:border-b-0 sm:border-r">
                                                <p className="text-[11px] font-medium text-ink-muted">
                                                    India rank
                                                </p>
                                                <p className="mt-1 text-lg font-semibold tabular-nums text-ink">
                                                    {rankway.result.country_rank
                                                        ? `#${rankway.result.country_rank}`
                                                        : '—'}
                                                </p>
                                            </div>
                                            <div className="px-3 py-2.5">
                                                <p className="text-[11px] font-medium text-ink-muted">
                                                    Indexed sites
                                                </p>
                                                <p className="mt-1 text-lg font-semibold tabular-nums text-ink">
                                                    {rankway.result.indexed_count ?? '—'}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                                            {[
                                                ['Technical SEO', rankway.result.metrics?.technical_score],
                                                ['Performance', rankway.result.metrics?.performance_score],
                                                ['Content', rankway.result.metrics?.content_score],
                                                ['Authority', rankway.result.scores?.authority],
                                                ['Backlinks', rankway.result.metrics?.backlinks],
                                                [
                                                    'Referring domains',
                                                    rankway.result.metrics?.referring_domains,
                                                ],
                                                ['Visibility', rankway.result.metrics?.visibility_score],
                                                ['Growth', rankway.result.metrics?.growth_score],
                                            ].map(([label, value]) => (
                                                <div
                                                    key={label}
                                                    className="rounded-lg border border-line px-3 py-2 text-sm"
                                                >
                                                    <span className="text-ink-muted">{label}</span>
                                                    <span className="float-right font-semibold tabular-nums text-ink">
                                                        {value ?? '—'}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>

                                        <div className="flex flex-wrap gap-2">
                                            <SecondaryButton
                                                type="button"
                                                onClick={() => setTab('fix')}
                                            >
                                                Fix issues
                                            </SecondaryButton>
                                            <SecondaryButton
                                                type="button"
                                                onClick={() => setTab('keywords')}
                                            >
                                                Track keywords
                                            </SecondaryButton>
                                            <SecondaryButton
                                                type="button"
                                                onClick={() => setTab('grow')}
                                            >
                                                Grow / backlinks
                                            </SecondaryButton>
                                            <SecondaryButton
                                                type="button"
                                                onClick={() => router.get(route('blog.index'))}
                                            >
                                                Publish (Askefy)
                                            </SecondaryButton>
                                        </div>

                                        {Array.isArray(rankway.result.history) &&
                                        rankway.result.history.length > 1 ? (
                                            <div className="rounded-xl border border-line p-4">
                                                <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                                                    Score history
                                                </p>
                                                <ul className="mt-2 space-y-1 text-sm text-ink">
                                                    {rankway.result.history.map((h, i) => (
                                                        <li
                                                            key={`${h.recorded_at}-${i}`}
                                                            className="flex justify-between gap-3"
                                                        >
                                                            <span className="text-ink-muted">
                                                                {h.recorded_at}
                                                            </span>
                                                            <span className="tabular-nums font-semibold">
                                                                {h.rankway_score ?? '—'}
                                                                {h.global_rank
                                                                    ? ` · #${h.global_rank}`
                                                                    : ''}
                                                            </span>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                        ) : null}

                                        <p className="text-xs text-ink-muted">
                                            {rankway.result.disclaimer}
                                        </p>

                                        <div className="rounded-xl border border-line p-4">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div>
                                                    <p className="text-sm font-bold text-ink">
                                                        Search Console queries
                                                    </p>
                                                    <p className="mt-0.5 text-xs text-ink-muted">
                                                        Last 28 days of GSC averages — not a live
                                                        Google search. Low impressions = you will
                                                        not see the site if you search now.
                                                    </p>
                                                </div>
                                                <SecondaryButton
                                                    type="button"
                                                    onClick={() => setTab('keywords')}
                                                >
                                                    Open Keywords / GSC
                                                </SecondaryButton>
                                            </div>
                                            {!site?.gsc_connected ? (
                                                <p className="mt-3 text-sm text-ink-muted">
                                                    Connect Google Search Console on the Keywords
                                                    tab, then Sync — GSC query averages load here.
                                                </p>
                                            ) : !Array.isArray(site?.gsc_queries) ||
                                              site.gsc_queries.length === 0 ? (
                                                <p className="mt-3 text-sm text-ink-muted">
                                                    GSC connected — Sync GSC data to see query
                                                    averages (not live Google rank).
                                                </p>
                                            ) : (
                                                <>
                                                    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                                                        <div className="rounded-lg border border-line px-3 py-2 text-sm">
                                                            <span className="text-ink-muted">
                                                                Keywords
                                                            </span>
                                                            <span className="float-right font-semibold tabular-nums">
                                                                {site.gsc_summary?.keywords_count ??
                                                                    site.gsc_queries.length}
                                                            </span>
                                                        </div>
                                                        <div className="rounded-lg border border-line px-3 py-2 text-sm">
                                                            <span className="text-ink-muted">
                                                                Avg page 1
                                                            </span>
                                                            <span className="float-right font-semibold tabular-nums text-emerald-700">
                                                                {gscPage1Reliable}
                                                            </span>
                                                        </div>
                                                        <div className="rounded-lg border border-line px-3 py-2 text-sm">
                                                            <span className="text-ink-muted">
                                                                Pages in search
                                                            </span>
                                                            <span className="float-right font-semibold tabular-nums">
                                                                {site.gsc_summary
                                                                    ?.pages_in_search ?? '—'}
                                                            </span>
                                                        </div>
                                                        <div className="rounded-lg border border-line px-3 py-2 text-sm">
                                                            <span className="text-ink-muted">
                                                                Avg pos.
                                                            </span>
                                                            <span className="float-right font-semibold tabular-nums">
                                                                {site.gsc_summary?.avg_position ??
                                                                    '—'}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <ul className="mt-3 divide-y divide-line rounded-lg border border-line">
                                                        {site.gsc_queries
                                                            .slice(0, 8)
                                                            .map((row) => (
                                                                <li
                                                                    key={`${row.query}-${row.page || ''}`}
                                                                    className="flex flex-wrap items-start justify-between gap-2 px-3 py-2.5 text-sm"
                                                                >
                                                                    <div className="min-w-0 flex-1">
                                                                        <div className="font-semibold text-ink">
                                                                            {row.query}
                                                                        </div>
                                                                        {row.page ? (
                                                                            <div className="mt-0.5 truncate text-xs text-ink-muted">
                                                                                {shortPagePath(
                                                                                    row.page,
                                                                                )}
                                                                            </div>
                                                                        ) : null}
                                                                    </div>
                                                                    <div className="shrink-0 text-right text-xs">
                                                                        <div className="font-semibold tabular-nums text-ink">
                                                                            Avg pos. {row.position}
                                                                        </div>
                                                                        <div className="text-ink-muted">
                                                                            {gscAvgPageBadge(row).label}
                                                                        </div>
                                                                    </div>
                                                                </li>
                                                            ))}
                                                    </ul>
                                                </>
                                            )}
                                        </div>
                                    </>
                                )}
                            </section>
                        ) : null}

                        {tab === 'speed' ? (
                            <section className="atlas-panel space-y-4 p-4 sm:p-5">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="text-sm font-bold text-ink">
                                        PageSpeed Insights
                                    </div>
                                    <div className="inline-flex rounded-md border border-line bg-mist/80 p-0.5">
                                        {[
                                            { id: 'mobile', label: 'Mobile' },
                                            { id: 'desktop', label: 'Desktop' },
                                        ].map((opt) => (
                                            <button
                                                key={opt.id}
                                                type="button"
                                                onClick={() => setPsiStrategy(opt.id)}
                                                className={`rounded px-3 py-1.5 text-xs font-semibold transition ${
                                                    psiStrategy === opt.id
                                                        ? 'bg-white text-ink shadow-sm'
                                                        : 'text-ink-muted hover:text-ink'
                                                }`}
                                            >
                                                {opt.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {psiSnapshot ? (
                                    <>
                                        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                                            <PsiScoreRing
                                                score={psiSnapshot.categories?.performance}
                                                label="Performance"
                                            />
                                            <PsiScoreRing
                                                score={psiSnapshot.categories?.accessibility}
                                                label="Accessibility"
                                            />
                                            <PsiScoreRing
                                                score={psiSnapshot.categories?.['best-practices']}
                                                label="Best Practices"
                                            />
                                            <PsiScoreRing
                                                score={psiSnapshot.categories?.seo}
                                                label="SEO"
                                            />
                                        </div>
                                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                                            <PsiMetric
                                                label="FCP"
                                                value={
                                                    psiSnapshot.metrics?.fcp != null
                                                        ? `${psiSnapshot.metrics.fcp}s`
                                                        : '—'
                                                }
                                                hint="First paint"
                                            />
                                            <PsiMetric
                                                label="LCP"
                                                value={
                                                    psiSnapshot.metrics?.lcp != null
                                                        ? `${psiSnapshot.metrics.lcp}s`
                                                        : '—'
                                                }
                                                hint="Largest paint"
                                            />
                                            <PsiMetric
                                                label="TBT"
                                                value={
                                                    psiSnapshot.metrics?.tbt != null
                                                        ? `${psiSnapshot.metrics.tbt}ms`
                                                        : '—'
                                                }
                                                hint="Blocking time"
                                            />
                                            <PsiMetric
                                                label="CLS"
                                                value={
                                                    psiSnapshot.metrics?.cls != null
                                                        ? psiSnapshot.metrics.cls
                                                        : '—'
                                                }
                                                hint="Layout shift"
                                            />
                                            <PsiMetric
                                                label="SI"
                                                value={
                                                    psiSnapshot.metrics?.si != null
                                                        ? `${psiSnapshot.metrics.si}s`
                                                        : '—'
                                                }
                                                hint="Speed index"
                                            />
                                            <PsiMetric
                                                label="INP"
                                                value={
                                                    psiSnapshot.metrics?.inp != null
                                                        ? `${psiSnapshot.metrics.inp}ms`
                                                        : '—'
                                                }
                                                hint="Interaction"
                                            />
                                        </div>
                                        <p className="text-[11px] text-ink-muted">
                                            Showing{' '}
                                            {psiStrategy === 'desktop' ? 'Desktop' : 'Mobile'}
                                            {psiSnapshot.checked_at
                                                ? ` · checked ${new Date(
                                                      psiSnapshot.checked_at,
                                                  ).toLocaleString()}`
                                                : site.pagespeed_strategy === psiStrategy &&
                                                    site.pagespeed_checked_at
                                                  ? ` · checked ${site.pagespeed_checked_at}`
                                                  : ''}
                                        </p>
                                    </>
                                ) : (
                                    <p className="text-sm text-ink-muted">
                                        No {psiStrategy} report yet. Run Speed check above.
                                    </p>
                                )}

                                {site.pagespeed_error ? (
                                    <p className="text-xs text-rose-600">{site.pagespeed_error}</p>
                                ) : null}

                                {psiIssues.length > 0 ? (
                                    <div className="border-t border-line pt-4">
                                        <div className="mb-2 flex items-baseline justify-between gap-2">
                                            <h4 className="text-sm font-bold text-ink">
                                                Diagnostics ·{' '}
                                                {psiStrategy === 'desktop' ? 'Desktop' : 'Mobile'}
                                            </h4>
                                            <span className="text-[11px] text-ink-muted">
                                                {psiIssues.length} item
                                                {psiIssues.length === 1 ? '' : 's'}
                                            </span>
                                        </div>
                                        <ul className="max-h-[28rem] space-y-2 overflow-y-auto">
                                            {psiIssues.map((issue) => (
                                                <li
                                                    key={issue.id}
                                                    className="rounded-md border border-line bg-mist/40 px-3 py-2.5"
                                                >
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <Badge
                                                            className={
                                                                issue.group === 'opportunities'
                                                                    ? 'border-amber-200 bg-amber-50 text-amber-800'
                                                                    : 'border-sky-200 bg-sky-50 text-sky-800'
                                                            }
                                                        >
                                                            {issue.group === 'opportunities'
                                                                ? 'Opportunity'
                                                                : 'Diagnostic'}
                                                        </Badge>
                                                        {issue.display_value ? (
                                                            <span className="text-[11px] font-semibold text-ink-muted">
                                                                {issue.display_value}
                                                            </span>
                                                        ) : null}
                                                        {issue.savings_ms != null &&
                                                        issue.savings_ms > 0 ? (
                                                            <span className="text-[11px] font-semibold text-emerald-700">
                                                                ~{Math.round(issue.savings_ms)}ms
                                                                potential
                                                            </span>
                                                        ) : null}
                                                    </div>
                                                    <div className="mt-1 text-sm font-semibold text-ink">
                                                        {issue.title}
                                                    </div>
                                                    {issue.detail ? (
                                                        <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                                                            {issue.detail}
                                                        </p>
                                                    ) : null}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                ) : psiSnapshot && !site.pagespeed_error ? (
                                    <p className="text-xs text-ink-muted">
                                        No major speed fixes from the last {psiStrategy} check.
                                    </p>
                                ) : null}
                            </section>
                        ) : null}

                        {tab === 'fix' ? (
                            <div className="grid items-start gap-4 lg:grid-cols-[1.2fr_0.8fr]">
                                <section className="atlas-panel overflow-hidden">
                                    <PanelTitle
                                        title="Problems to fix"
                                        help={SEO_HELP.fix}
                                        action={
                                            site ? (
                                                <a
                                                    href={route('seo.export', {
                                                        type: 'issues',
                                                        site_id: site.id,
                                                    })}
                                                    title="Export issues to Excel"
                                                    aria-label="Export issues to Excel"
                                                    className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-line bg-white text-emerald-700 transition hover:border-emerald-300 hover:bg-emerald-50"
                                                >
                                                    <ExcelIcon />
                                                </a>
                                            ) : null
                                        }
                                    />
                                    <div className="flex flex-wrap items-end gap-2 border-b border-line px-4 py-3">
                                        <form
                                            className="flex items-end gap-2"
                                            onSubmit={(e) => {
                                                e.preventDefault();
                                                applyListFilters({
                                                    issue_q: new FormData(e.target).get('issue_q') || '',
                                                });
                                            }}
                                        >
                                            <TextInput
                                                name="issue_q"
                                                defaultValue={listFilters.issue_q || ''}
                                                placeholder="Search issues"
                                                className="w-44"
                                            />
                                            <SecondaryButton type="submit">Search</SecondaryButton>
                                        </form>
                                        <SelectMenu
                                            className="w-36"
                                            value={listFilters.issue_severity || 'all'}
                                            onChange={(issue_severity) => applyListFilters({ issue_severity })}
                                            options={[
                                                { value: 'all', label: 'All severity' },
                                                { value: 'critical', label: 'Critical' },
                                                { value: 'warning', label: 'Warning' },
                                                { value: 'info', label: 'Info' },
                                            ]}
                                        />
                                    </div>
                                    <ul className="max-h-[28rem] divide-y divide-line overflow-y-auto">
                                        {openIssues.length === 0 ? (
                                            <li className="px-4 py-10 text-center text-sm text-emerald-700">
                                                No open issues.
                                            </li>
                                        ) : (
                                            openIssues.map((issue) => (
                                                <li
                                                    key={issue.id}
                                                    className="flex items-start gap-3 px-4 py-3"
                                                >
                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <Badge
                                                                className={
                                                                    severityTone[issue.severity] ||
                                                                    severityTone.info
                                                                }
                                                            >
                                                                {issue.severity}
                                                            </Badge>
                                                            <span className="text-sm font-semibold text-ink">
                                                                {issue.message}
                                                            </span>
                                                        </div>
                                                        <IssueSourceLinks
                                                            pageUrl={issue.page_url}
                                                            assetUrls={issue.asset_urls}
                                                        />
                                                        {issue.suggestion ? (
                                                            <p className="mt-1 text-xs text-ink-muted">
                                                                {issue.suggestion}
                                                            </p>
                                                        ) : null}
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            router.post(
                                                                route('seo.issues.resolve', issue.id),
                                                            )
                                                        }
                                                        className="shrink-0 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-800"
                                                    >
                                                        Done
                                                    </button>
                                                </li>
                                            ))
                                        )}
                                    </ul>
                                    <PaginationBar links={issues?.links} />
                                </section>

                                <div className="space-y-4">
                                    <section id="seo-todos" className="atlas-panel overflow-hidden">
                                        <PanelTitle
                                            title="Today’s to-dos"
                                            help={SEO_HELP.todos}
                                            action={
                                                site ? (
                                                    <a
                                                        href={route('seo.export', {
                                                            type: 'tasks',
                                                            site_id: site.id,
                                                        })}
                                                        title="Export to-dos to Excel"
                                                        aria-label="Export to-dos to Excel"
                                                        className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-line bg-white text-emerald-700 transition hover:border-emerald-300 hover:bg-emerald-50"
                                                    >
                                                        <ExcelIcon />
                                                    </a>
                                                ) : null
                                            }
                                        />
                                        <div className="flex flex-wrap items-end gap-2 border-b border-line px-4 py-3">
                                            <form
                                                className="flex items-end gap-2"
                                                onSubmit={(e) => {
                                                    e.preventDefault();
                                                    applyListFilters({
                                                        task_q: new FormData(e.target).get('task_q') || '',
                                                    });
                                                }}
                                            >
                                                <TextInput
                                                    name="task_q"
                                                    defaultValue={listFilters.task_q || ''}
                                                    placeholder="Search to-dos"
                                                    className="w-40"
                                                />
                                                <SecondaryButton type="submit">Search</SecondaryButton>
                                            </form>
                                            <SelectMenu
                                                className="w-32"
                                                value={listFilters.task_priority || 'all'}
                                                onChange={(task_priority) => applyListFilters({ task_priority })}
                                                options={[
                                                    { value: 'all', label: 'All priority' },
                                                    { value: 'high', label: 'High' },
                                                    { value: 'medium', label: 'Medium' },
                                                    { value: 'low', label: 'Low' },
                                                ]}
                                            />
                                        </div>
                                        <ul className="max-h-72 divide-y divide-line overflow-y-auto">
                                            {openTasks.length === 0 ? (
                                                <li className="px-4 py-8 text-center text-sm text-ink-muted">
                                                    Click “Build to-dos” after a scan.
                                                </li>
                                            ) : (
                                                openTasks.map((task) => (
                                                    <li
                                                        key={task.id}
                                                        className="flex items-start gap-2 px-4 py-2.5"
                                                    >
                                                        <div className="min-w-0 flex-1">
                                                            <div className="text-sm font-medium text-ink">
                                                                {task.title}
                                                            </div>
                                                            <IssueSourceLinks
                                                                pageUrl={task.page_url}
                                                                assetUrls={task.asset_urls}
                                                            />
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                router.post(
                                                                    route(
                                                                        'seo.tasks.complete',
                                                                        task.id,
                                                                    ),
                                                                )
                                                            }
                                                            className="shrink-0 text-xs font-semibold text-signal-strong"
                                                        >
                                                            Done
                                                        </button>
                                                    </li>
                                                ))
                                            )}
                                        </ul>
                                        <PaginationBar links={tasks?.links} />
                                    </section>

                                    {suggestions.length > 0 ? (
                                        <section className="atlas-panel overflow-hidden">
                                            <div className="border-b border-line px-4 py-3 font-display text-base font-bold text-ink">
                                                AI tips
                                            </div>
                                            <ul className="divide-y divide-line">
                                                {suggestions.slice(0, 4).map((s) => (
                                                    <li key={s.id} className="px-4 py-2.5">
                                                        <div className="text-sm font-semibold text-ink">
                                                            {s.title}
                                                        </div>
                                                        <p className="mt-0.5 line-clamp-2 text-xs text-ink-muted">
                                                            {s.body}
                                                        </p>
                                                        <button
                                                            type="button"
                                                            className="mt-1 text-xs font-semibold text-ink-muted"
                                                            onClick={() =>
                                                                router.post(
                                                                    route(
                                                                        'seo.suggestions.dismiss',
                                                                        s.id,
                                                                    ),
                                                                )
                                                            }
                                                        >
                                                            Dismiss
                                                        </button>
                                                    </li>
                                                ))}
                                            </ul>
                                        </section>
                                    ) : null}
                                </div>
                            </div>
                        ) : null}

                        {tab === 'keywords' ? (
                            <div className="space-y-4">
                                <section className="atlas-panel overflow-hidden">
                                    <PanelTitle
                                        title="Google Search Console"
                                        subtitle={
                                            site?.gsc_connected
                                                ? site.gsc_synced_at
                                                    ? `Last sync ${site.gsc_synced_at} — Search Console averages, not live Google results`
                                                    : 'Connected — sync to pull Search Console query averages'
                                                : 'Connect GSC for Search Console query data (averages over ~28 days, not a live search)'
                                        }
                                        action={
                                            site ? (
                                                <div className="flex flex-wrap gap-2">
                                                    {site.gsc_connected ? (
                                                        <>
                                                            <SecondaryButton
                                                                type="button"
                                                                disabled={seoApisLocked}
                                                                title={
                                                                    gscOnCooldown
                                                                        ? `Next sync in ${gscCooldownLabel}`
                                                                        : undefined
                                                                }
                                                                onClick={async () => {
                                                                    if (gscOnCooldown) {
                                                                        await confirmAsk({
                                                                            title: 'Quota cooldown',
                                                                            message: `Next GSC sync in ${gscCooldownLabel}. This limit protects free Google API quota.`,
                                                                            confirmLabel: 'OK',
                                                                        });
                                                                        return;
                                                                    }
                                                                    const ok = await confirmAsk({
                                                                        title: 'Sync GSC data?',
                                                                        message: `Pull latest queries from Google? Allowed about once every ${site.gsc_sync_cooldown_minutes || 60} minutes per site.`,
                                                                        confirmLabel: 'Sync now',
                                                                    });
                                                                    if (ok) {
                                                                        router.post(
                                                                            route(
                                                                                'seo.sites.gsc.sync',
                                                                                site.id,
                                                                            ),
                                                                        );
                                                                    }
                                                                }}
                                                            >
                                                                {gscOnCooldown
                                                                    ? `Sync in ${gscCooldownLabel}`
                                                                    : 'Sync GSC data'}
                                                            </SecondaryButton>
                                                            <SecondaryButton
                                                                type="button"
                                                                onClick={async () => {
                                                                    const ok = await confirmAsk({
                                                                        title: 'Disconnect GSC?',
                                                                        message:
                                                                            'Google query data for this site will be cleared. Crawl / Fix issues stay. You can connect again anytime.',
                                                                        confirmLabel: 'Disconnect',
                                                                    });
                                                                    if (ok) {
                                                                        router.delete(
                                                                            route(
                                                                                'seo.sites.gsc.disconnect',
                                                                                site.id,
                                                                            ),
                                                                        );
                                                                    }
                                                                }}
                                                            >
                                                                Disconnect
                                                            </SecondaryButton>
                                                        </>
                                                    ) : (
                                                        <SecondaryButton
                                                            type="button"
                                                            disabled={seoApisLocked}
                                                            onClick={() => {
                                                                if (!providers.google_oauth) {
                                                                    router.visit(
                                                                        route('settings.index', {
                                                                            tab: 'providers',
                                                                            category: 'seo',
                                                                            configure:
                                                                                'google_gsc',
                                                                        }),
                                                                    );
                                                                    return;
                                                                }
                                                                window.location.assign(
                                                                    route(
                                                                        'seo.sites.gsc',
                                                                        site.id,
                                                                    ),
                                                                );
                                                            }}
                                                        >
                                                            Connect GSC
                                                        </SecondaryButton>
                                                    )}
                                                </div>
                                            ) : null
                                        }
                                    />
                                    {site?.gsc_last_error ? (
                                        <p className="border-b border-line px-4 py-2 text-xs text-rose-600">
                                            {site.gsc_last_error}
                                        </p>
                                    ) : null}
                                    {site?.gsc_connected && gscQueries.length > 0 ? (
                                        <div className="border-b border-line bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-950">
                                            <span className="font-semibold">
                                                This is not a live Google search.
                                            </span>{' '}
                                            Search Console reports an <em>average</em> position over
                                            the last ~28 days. If Impr. is 1–9, the site appeared
                                            for one or two people (location, device, personalization)
                                            — searching the same keyword now often will not show
                                            your site. Green “page 1” only counts queries with at
                                            least {GSC_MIN_IMPRESSIONS_FOR_PAGE} impressions.
                                        </div>
                                    ) : null}
                                    {site?.gsc_summary ? (
                                        <div className="grid grid-cols-2 gap-3 border-b border-line px-4 py-3 sm:grid-cols-3 lg:grid-cols-6">
                                            {[
                                                {
                                                    label: 'Clicks',
                                                    value: site.gsc_summary.clicks ?? 0,
                                                },
                                                {
                                                    label: 'Impressions',
                                                    value: site.gsc_summary.impressions ?? 0,
                                                },
                                                {
                                                    label: 'Avg CTR',
                                                    value:
                                                        site.gsc_summary.avg_ctr != null
                                                            ? `${site.gsc_summary.avg_ctr}%`
                                                            : '—',
                                                },
                                                {
                                                    label: 'Avg position (GSC)',
                                                    value: site.gsc_summary.avg_position ?? '—',
                                                },
                                                {
                                                    label: 'Keywords',
                                                    value:
                                                        site.gsc_summary.keywords_count ??
                                                        gscQueries.length,
                                                },
                                                {
                                                    label: `Avg page 1 (${GSC_MIN_IMPRESSIONS_FOR_PAGE}+ impr.)`,
                                                    value: gscPage1Reliable,
                                                },
                                            ].map((m) => (
                                                <div key={m.label}>
                                                    <div className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                                                        {m.label}
                                                    </div>
                                                    <div className="font-display text-xl font-bold tabular-nums text-ink">
                                                        {m.value}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : null}
                                    <div className="overflow-x-auto">
                                        <table className="min-w-full text-left text-sm">
                                            <thead className="bg-mist/80 text-[11px] uppercase text-ink-muted">
                                                <tr>
                                                    <th className="px-4 py-2.5">Keyword</th>
                                                    <th className="px-4 py-2.5">Your page</th>
                                                    <th className="px-4 py-2.5">Avg pos.</th>
                                                    <th className="px-4 py-2.5">GSC avg page</th>
                                                    <th className="px-4 py-2.5">Clicks</th>
                                                    <th className="px-4 py-2.5">Impr.</th>
                                                    <th className="px-4 py-2.5">CTR</th>
                                                    <th className="px-4 py-2.5" />
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-line">
                                                {gscQueries.length === 0 ? (
                                                    <tr>
                                                        <td
                                                            colSpan={8}
                                                            className="px-4 py-8 text-center text-ink-muted"
                                                        >
                                                            {site?.gsc_connected
                                                                ? 'No GSC query rows yet — click Sync GSC data (Google often needs a few days of Search Console traffic).'
                                                                : 'Connect GSC to load Google search queries here.'}
                                                        </td>
                                                    </tr>
                                                ) : (
                                                    gscPageRows.map((row) => (
                                                        <tr
                                                            key={`${row.query}-${row.page || ''}`}
                                                        >
                                                            <td className="px-4 py-2.5 font-medium text-ink">
                                                                {row.query}
                                                            </td>
                                                            <td className="max-w-[220px] px-4 py-2.5">
                                                                {row.page ? (
                                                                    <a
                                                                        href={row.page}
                                                                        target="_blank"
                                                                        rel="noreferrer"
                                                                        className="line-clamp-2 text-xs font-medium text-signal-strong hover:underline"
                                                                        title={row.page}
                                                                    >
                                                                        {shortPagePath(row.page)}
                                                                    </a>
                                                                ) : (
                                                                    <span className="text-xs text-ink-muted">
                                                                        —
                                                                    </span>
                                                                )}
                                                            </td>
                                                            <td className="px-4 py-2.5 tabular-nums">
                                                                {row.position}
                                                            </td>
                                                            <td className="px-4 py-2.5">
                                                                <span
                                                                    className={
                                                                        'inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ' +
                                                                        gscAvgPageBadge(row)
                                                                            .className
                                                                    }
                                                                >
                                                                    {gscAvgPageBadge(row).label}
                                                                </span>
                                                            </td>
                                                            <td className="px-4 py-2.5 tabular-nums">
                                                                {row.clicks}
                                                            </td>
                                                            <td className="px-4 py-2.5 tabular-nums">
                                                                {row.impressions}
                                                            </td>
                                                            <td className="px-4 py-2.5 tabular-nums">
                                                                {row.ctr}%
                                                            </td>
                                                            <td className="px-4 py-2.5 text-right">
                                                                <button
                                                                    type="button"
                                                                    className="text-xs font-semibold text-signal-strong"
                                                                    onClick={() =>
                                                                        router.post(
                                                                            route(
                                                                                'seo.keywords.store',
                                                                            ),
                                                                            {
                                                                                keyword: row.query,
                                                                                group_name: 'GSC',
                                                                            },
                                                                        )
                                                                    }
                                                                >
                                                                    Track
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    ))
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                    <ClientPager
                                        page={gscPageSafe}
                                        totalPages={gscTotalPages}
                                        onChange={setGscPage}
                                    />
                                    {site?.gsc_summary?.start ? (
                                        <p className="border-t border-line px-4 py-2 text-[11px] text-ink-muted">
                                            Window {site.gsc_summary.start} → {site.gsc_summary.end}
                                            {site.gsc_summary.property
                                                ? ` · ${site.gsc_summary.property}`
                                                : ''}
                                            {' · '}
                                            Avg position over this window. Live Google results
                                            differ by city, device, and login.
                                        </p>
                                    ) : null}
                                </section>

                                {Array.isArray(site?.gsc_summary?.landing_pages) &&
                                site.gsc_summary.landing_pages.length > 0 ? (
                                    <section className="atlas-panel overflow-hidden">
                                        <PanelTitle
                                            title="Pages that appear in Google Search"
                                            subtitle={`${site.gsc_summary.pages_in_search || site.gsc_summary.landing_pages.length} URLs with GSC impressions (last 28 days — not live SERP)`}
                                        />
                                        <div className="overflow-x-auto">
                                            <table className="min-w-full text-left text-sm">
                                                <thead className="bg-mist/80 text-[11px] uppercase text-ink-muted">
                                                    <tr>
                                                        <th className="px-4 py-2.5">Page</th>
                                                        <th className="px-4 py-2.5">Avg pos.</th>
                                                        <th className="px-4 py-2.5">GSC avg page</th>
                                                        <th className="px-4 py-2.5">Clicks</th>
                                                        <th className="px-4 py-2.5">Impr.</th>
                                                        <th className="px-4 py-2.5">CTR</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-line">
                                                    {site.gsc_summary.landing_pages.map((lp) => (
                                                        <tr key={lp.page}>
                                                            <td className="max-w-md px-4 py-2.5">
                                                                <a
                                                                    href={lp.page}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                    className="line-clamp-2 text-sm font-medium text-signal-strong hover:underline"
                                                                >
                                                                    {shortPagePath(lp.page)}
                                                                </a>
                                                            </td>
                                                            <td className="px-4 py-2.5 tabular-nums">
                                                                {lp.position}
                                                            </td>
                                                            <td className="px-4 py-2.5">
                                                                <span
                                                                    className={
                                                                        'inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ' +
                                                                        gscAvgPageBadge(lp)
                                                                            .className
                                                                    }
                                                                >
                                                                    {gscAvgPageBadge(lp).label}
                                                                </span>
                                                            </td>
                                                            <td className="px-4 py-2.5 tabular-nums">
                                                                {lp.clicks}
                                                            </td>
                                                            <td className="px-4 py-2.5 tabular-nums">
                                                                {lp.impressions}
                                                            </td>
                                                            <td className="px-4 py-2.5 tabular-nums">
                                                                {lp.ctr}%
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </section>
                                ) : null}

                            <section className="atlas-panel overflow-hidden">
                                <PanelTitle title="Keyword research" />
                                <div className="space-y-3 px-4 py-3">
                                    <div className="flex flex-col gap-2 sm:flex-row">
                                        <TextInput
                                            value={researchSeed}
                                            onChange={(e) => setResearchSeed(e.target.value)}
                                            placeholder="Optional seed (e.g. seo agency Noida)"
                                            className="flex-1"
                                        />
                                        <PrimaryButton
                                            type="button"
                                            disabled={!site || researching}
                                            onClick={() => {
                                                setResearching(true);
                                                router.post(
                                                    route('seo.keywords.research'),
                                                    {
                                                        site_id: site?.id,
                                                        seed: researchSeed,
                                                    },
                                                    {
                                                        preserveScroll: true,
                                                        onFinish: () => setResearching(false),
                                                    },
                                                );
                                            }}
                                        >
                                            {researching ? 'Researching…' : 'Run research'}
                                        </PrimaryButton>
                                    </div>
                                    {researchIdeas.length > 0 ? (
                                        <div className="overflow-x-auto rounded-md border border-line">
                                            <table className="min-w-full text-left text-sm">
                                                <thead className="bg-mist/80 text-[11px] uppercase text-ink-muted">
                                                    <tr>
                                                        <th className="px-3 py-2">Keyword</th>
                                                        <th className="px-3 py-2">Source</th>
                                                        <th className="px-3 py-2">GSC impr.</th>
                                                        <th className="px-3 py-2">Why</th>
                                                        <th className="px-3 py-2" />
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-line">
                                                    {researchIdeas.map((idea) => (
                                                        <tr key={`${idea.source}-${idea.keyword}`}>
                                                            <td className="px-3 py-2 font-medium text-ink">
                                                                {idea.keyword}
                                                            </td>
                                                            <td className="px-3 py-2">
                                                                <Badge
                                                                    className={
                                                                        idea.source === 'gsc'
                                                                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                                                            : idea.source === 'ai'
                                                                              ? 'border-sky-200 bg-sky-50 text-sky-800'
                                                                              : 'border-line bg-mist text-ink-muted'
                                                                    }
                                                                >
                                                                    {idea.source}
                                                                </Badge>
                                                            </td>
                                                            <td className="px-3 py-2 tabular-nums text-ink-muted">
                                                                {idea.impressions != null
                                                                    ? idea.impressions
                                                                    : '—'}
                                                            </td>
                                                            <td className="max-w-xs px-3 py-2 text-xs text-ink-muted">
                                                                {idea.reason}
                                                            </td>
                                                            <td className="px-3 py-2 text-right">
                                                                <button
                                                                    type="button"
                                                                    className="text-xs font-semibold text-signal-strong"
                                                                    onClick={() =>
                                                                        router.post(
                                                                            route(
                                                                                'seo.keywords.store',
                                                                            ),
                                                                            {
                                                                                keyword:
                                                                                    idea.keyword,
                                                                                group_name:
                                                                                    idea.source ===
                                                                                    'gsc'
                                                                                        ? 'GSC'
                                                                                        : 'Research',
                                                                            },
                                                                        )
                                                                    }
                                                                >
                                                                    Track
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    ) : null}
                                </div>
                            </section>

                            <section className="atlas-panel overflow-hidden">
                                <PanelTitle
                                    title="Keywords"
                                    help={SEO_HELP.keywords}
                                    action={
                                        <div className="flex flex-wrap items-center justify-end gap-2">
                                            {site ? (
                                                <a
                                                    href={route('seo.export', {
                                                        type: 'keywords',
                                                        site_id: site.id,
                                                    })}
                                                    title="Export keywords to Excel"
                                                    aria-label="Export keywords to Excel"
                                                    className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-line bg-white text-emerald-700 transition hover:border-emerald-300 hover:bg-emerald-50"
                                                >
                                                    <ExcelIcon />
                                                </a>
                                            ) : null}
                                            <SecondaryButton
                                                type="button"
                                                onClick={() => setAddingKeyword((v) => !v)}
                                            >
                                                {addingKeyword ? 'Cancel' : 'Add keyword'}
                                            </SecondaryButton>
                                            {providers.dataforseo ? (
                                                <>
                                                    <SecondaryButton
                                                        type="button"
                                                        disabled={seoMetricsLocked}
                                                        onClick={() =>
                                                            router.post(
                                                                route('seo.keywords.track'),
                                                            )
                                                        }
                                                    >
                                                        Update ranks
                                                    </SecondaryButton>
                                                    <SecondaryButton
                                                        type="button"
                                                        disabled={seoMetricsLocked}
                                                        onClick={() =>
                                                            router.post(
                                                                route('seo.keywords.metrics'),
                                                            )
                                                        }
                                                    >
                                                        Refresh metrics
                                                    </SecondaryButton>
                                                </>
                                            ) : null}
                                        </div>
                                    }
                                />

                                {addingKeyword ? (
                                    <form
                                        className="grid gap-2 border-b border-line px-4 py-3 sm:grid-cols-5"
                                        onSubmit={(e) => {
                                            e.preventDefault();
                                            keywordForm.post(route('seo.keywords.store'), {
                                                onSuccess: () => {
                                                    keywordForm.reset(
                                                        'keyword',
                                                        'position',
                                                        'location',
                                                    );
                                                    setAddingKeyword(false);
                                                },
                                            });
                                        }}
                                    >
                                        <TextInput
                                            placeholder="Keyword"
                                            value={keywordForm.data.keyword}
                                            onChange={(e) =>
                                                keywordForm.setData('keyword', e.target.value)
                                            }
                                            required
                                        />
                                        <TextInput
                                            placeholder="Group"
                                            value={keywordForm.data.group_name}
                                            onChange={(e) =>
                                                keywordForm.setData('group_name', e.target.value)
                                            }
                                        />
                                        <TextInput
                                            placeholder="City"
                                            value={keywordForm.data.location}
                                            onChange={(e) =>
                                                keywordForm.setData('location', e.target.value)
                                            }
                                        />
                                        <Toggle
                                            checked={!!keywordForm.data.is_local}
                                            onChange={(v) => keywordForm.setData('is_local', v)}
                                            label="Local"
                                        />
                                        <PrimaryButton processing={keywordForm.processing}>
                                            Save
                                        </PrimaryButton>
                                    </form>
                                ) : null}

                                <div className="flex flex-wrap items-end gap-2 border-b border-line px-4 py-3">
                                    <form
                                        className="flex items-end gap-2"
                                        onSubmit={(e) => {
                                            e.preventDefault();
                                            applyListFilters({
                                                keyword_q: new FormData(e.target).get('keyword_q') || '',
                                            });
                                        }}
                                    >
                                        <TextInput
                                            name="keyword_q"
                                            defaultValue={listFilters.keyword_q || ''}
                                            placeholder="Search keywords"
                                            className="w-48"
                                        />
                                        <SecondaryButton type="submit">Search</SecondaryButton>
                                    </form>
                                    <SelectMenu
                                        className="w-36"
                                        value={listFilters.keyword_rank || 'all'}
                                        onChange={(keyword_rank) => applyListFilters({ keyword_rank })}
                                        options={[
                                            { value: 'all', label: 'All ranks' },
                                            { value: 'ranked', label: 'Ranked' },
                                            { value: 'unranked', label: 'Unranked' },
                                        ]}
                                    />
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="min-w-full text-left text-sm">
                                        <thead className="bg-mist/80 text-[11px] uppercase text-ink-muted">
                                            <tr>
                                                <th className="px-4 py-2.5">Keyword</th>
                                                <th className="px-4 py-2.5">Vol</th>
                                                <th className="px-4 py-2.5">KD</th>
                                                <th className="px-4 py-2.5">Rank</th>
                                                <th className="px-4 py-2.5">Live SERP page</th>
                                                <th className="px-4 py-2.5">Change</th>
                                                <th className="px-4 py-2.5">Checked</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-line">
                                            {keywordRows.length === 0 ? (
                                                <tr>
                                                    <td
                                                        colSpan={7}
                                                        className="px-4 py-10 text-center text-ink-muted"
                                                    >
                                                        No keywords match these filters.
                                                    </td>
                                                </tr>
                                            ) : (
                                                keywordRows.map((kw) => (
                                                    <tr key={kw.id}>
                                                        <td className="px-4 py-2.5 font-semibold text-ink">
                                                            {kw.keyword}
                                                        </td>
                                                        <td className="px-4 py-2.5 text-ink-muted">
                                                            {kw.search_volume != null
                                                                ? Number(
                                                                      kw.search_volume,
                                                                  ).toLocaleString()
                                                                : '—'}
                                                        </td>
                                                        <td className="px-4 py-2.5 text-ink-muted">
                                                            {kw.keyword_difficulty ?? '—'}
                                                        </td>
                                                        <td className="px-4 py-2.5 font-bold text-signal-strong">
                                                            #{kw.position ?? '—'}
                                                        </td>
                                                        <td className="px-4 py-2.5 text-xs font-semibold text-ink">
                                                            {serpPageLabel(kw.position)}
                                                        </td>
                                                        <td className="px-4 py-2.5">
                                                            {kw.position_change > 0
                                                                ? `↑ ${kw.position_change}`
                                                                : kw.position_change < 0
                                                                  ? `↓ ${Math.abs(kw.position_change)}`
                                                                  : '—'}
                                                        </td>
                                                        <td className="px-4 py-2.5 text-xs text-ink-muted">
                                                            {kw.last_checked_at || '—'}
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                                <PaginationBar links={keywords?.links} />

                                <div className="border-t border-line p-4">
                                    <form
                                        className="max-w-xl space-y-2"
                                        onSubmit={(e) => {
                                            e.preventDefault();
                                            competitorForm.post(route('seo.competitors.store'), {
                                                onSuccess: () => competitorForm.reset(),
                                            });
                                        }}
                                    >
                                        <h4 className="text-sm font-bold text-ink">Competitors</h4>
                                        <div className="flex gap-2">
                                            <TextInput
                                                className="flex-1"
                                                placeholder="competitor.com"
                                                value={competitorForm.data.domain}
                                                onChange={(e) =>
                                                    competitorForm.setData(
                                                        'domain',
                                                        e.target.value,
                                                    )
                                                }
                                                required
                                            />
                                            <PrimaryButton
                                                processing={competitorForm.processing}
                                            >
                                                Add
                                            </PrimaryButton>
                                        </div>
                                        <ul className="space-y-1 text-sm text-ink-muted">
                                            {competitors.map((c) => (
                                                <li key={c.id}>
                                                    <span className="font-semibold text-ink">
                                                        {c.domain}
                                                    </span>{' '}
                                                    · {c.overlap_score}%
                                                </li>
                                            ))}
                                        </ul>
                                    </form>
                                </div>
                            </section>
                            </div>
                        ) : null}

                        {tab === 'business' ? (
                            <div className="space-y-4">
                                <section className="atlas-panel overflow-hidden">
                                    <PanelTitle
                                        title="Google Business listing"
                                        action={
                                            google_business.connected ? (
                                                <div className="flex gap-2">
                                                    <SecondaryButton
                                                        type="button"
                                                        onClick={() =>
                                                            router.post(route('seo.sites.gbp.refresh', site.id))
                                                        }
                                                    >
                                                        Refresh
                                                    </SecondaryButton>
                                                    <SecondaryButton
                                                        type="button"
                                                        onClick={() =>
                                                            router.delete(route('seo.sites.gbp.disconnect', site.id))
                                                        }
                                                    >
                                                        Disconnect
                                                    </SecondaryButton>
                                                </div>
                                            ) : null
                                        }
                                    />
                                    <div className="space-y-4 px-4 py-4">
                                        <p className="text-sm text-ink-muted">
                                            Connect the Google account that owns the listing. You can update the phone, website, and description, reply to reviews, and publish an update.
                                        </p>
                                        {google_business.error ? (
                                            <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                                                {google_business.error}
                                            </p>
                                        ) : null}
                                        {!google_business.configured ? (
                                            <p className="text-sm text-ink">
                                                Add the Google OAuth client in Settings → Providers → SEO / Google, and add redirect{' '}
                                                <span className="font-semibold">{`${window.location.origin}/seo/gbp/callback`}</span>{' '}
                                                in Google Cloud.
                                            </p>
                                        ) : !google_business.connected ? (
                                            <a
                                                href={route('seo.sites.gbp', site.id)}
                                                className="inline-flex h-7 items-center rounded-[6px] bg-[#202020] px-2.5 text-[13px] font-medium text-white hover:bg-black"
                                            >
                                                Connect Google Business
                                            </a>
                                        ) : (
                                            <>
                                                {google_business.locations.length > 1 ? (
                                                    <SelectMenu
                                                        value={google_business.location_name || ''}
                                                        onChange={(value) => {
                                                            const location = google_business.locations.find(
                                                                (row) => row.location_name === value,
                                                            );
                                                            if (!location) return;
                                                            router.post(route('seo.sites.gbp.location', site.id), {
                                                                account_name: location.account_name,
                                                                location_name: location.location_name,
                                                            });
                                                        }}
                                                        options={google_business.locations.map((row) => ({
                                                            value: row.location_name,
                                                            label: `${row.title}${row.address ? ` · ${row.address}` : ''}`,
                                                        }))}
                                                    />
                                                ) : null}
                                                {google_business.profile ? (
                                                    <form
                                                        className="grid gap-3 sm:grid-cols-2"
                                                        onSubmit={(event) => {
                                                            event.preventDefault();
                                                            gbpForm.patch(route('seo.sites.gbp.update', site.id));
                                                        }}
                                                    >
                                                        <div className="sm:col-span-2">
                                                            <div className="flex flex-wrap items-center gap-2">
                                                                <div className="font-display text-lg font-bold text-ink">
                                                                    {google_business.profile.title}
                                                                </div>
                                                                <span
                                                                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                                                                        google_business.profile.verification?.status === 'verified'
                                                                            ? 'bg-emerald-50 text-emerald-700'
                                                                            : google_business.profile.verification?.status === 'pending'
                                                                              ? 'bg-amber-50 text-amber-800'
                                                                              : google_business.profile.verification?.status === 'unknown'
                                                                                ? 'bg-mist text-ink-muted'
                                                                                : 'bg-rose-50 text-rose-700'
                                                                    }`}
                                                                >
                                                                    {google_business.profile.verification?.label || 'Not available'}
                                                                </span>
                                                            </div>
                                                            <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                                                                {[
                                                                    ['Category', [google_business.profile.category, google_business.profile.extra_categories].filter(Boolean).join(', ')],
                                                                    ['Status', google_business.profile.open_status],
                                                                    ['Address', google_business.profile.address],
                                                                    ['Service area', google_business.profile.service_area],
                                                                    ['Hours', google_business.profile.hours],
                                                                    ['Special hours', google_business.profile.special_hours],
                                                                    ['Other phones', google_business.profile.extra_phones],
                                                                    ['Store code', google_business.profile.store_code],
                                                                    ['Labels', google_business.profile.labels],
                                                                    ['Place ID', google_business.profile.place_id],
                                                                ]
                                                                    .filter(([, value]) => value)
                                                                    .map(([label, value]) => (
                                                                        <div key={label}>
                                                                            <dt className="text-xs font-semibold text-ink-muted">{label}</dt>
                                                                            <dd className="text-sm text-ink">{value}</dd>
                                                                        </div>
                                                                    ))}
                                                                {google_business.profile.maps_uri ? (
                                                                    <div>
                                                                        <dt className="text-xs font-semibold text-ink-muted">Google Maps</dt>
                                                                        <dd className="text-sm">
                                                                            <a
                                                                                href={google_business.profile.maps_uri}
                                                                                target="_blank"
                                                                                rel="noreferrer"
                                                                                className="font-semibold text-signal"
                                                                            >
                                                                                Open listing
                                                                            </a>
                                                                        </dd>
                                                                    </div>
                                                                ) : null}
                                                            </dl>
                                                        </div>
                                                        <div>
                                                            <InputLabel value="Phone" />
                                                            <TextInput
                                                                className="mt-1.5 w-full"
                                                                value={gbpForm.data.phone}
                                                                onChange={(event) => gbpForm.setData('phone', event.target.value)}
                                                            />
                                                        </div>
                                                        <div>
                                                            <InputLabel value="Website" />
                                                            <TextInput
                                                                className="mt-1.5 w-full"
                                                                value={gbpForm.data.website}
                                                                onChange={(event) => gbpForm.setData('website', event.target.value)}
                                                            />
                                                        </div>
                                                        <div className="sm:col-span-2">
                                                            <InputLabel value="Description" />
                                                            <textarea
                                                                className="atlas-input mt-1.5 min-h-24 w-full"
                                                                maxLength={750}
                                                                value={gbpForm.data.description}
                                                                onChange={(event) => gbpForm.setData('description', event.target.value)}
                                                            />
                                                        </div>
                                                        <PrimaryButton className="sm:col-span-2" processing={gbpForm.processing}>
                                                            Save listing
                                                        </PrimaryButton>
                                                    </form>
                                                ) : (
                                                    <p className="text-sm text-ink-muted">Choose a listing to manage it.</p>
                                                )}
                                                <div className="border-t border-line pt-3">
                                                    <h3 className="text-sm font-semibold text-ink">Reviews</h3>
                                                    {google_business.reviews.length === 0 ? (
                                                        <p className="mt-2 text-sm text-ink-muted">No reviews loaded.</p>
                                                    ) : (
                                                        <ul className="mt-2 divide-y divide-line">
                                                            {google_business.reviews.map((review) => (
                                                                <li key={review.name} className="py-3">
                                                                    <div className="text-sm font-semibold text-ink">
                                                                        {review.reviewer} · {review.rating ? `${review.rating}/5` : 'No rating'}
                                                                    </div>
                                                                    {review.comment ? (
                                                                        <p className="mt-1 text-sm text-ink-muted">{review.comment}</p>
                                                                    ) : null}
                                                                    {review.reply ? (
                                                                        <p className="mt-1 text-sm text-ink">Reply: {review.reply}</p>
                                                                    ) : (
                                                                        <div className="mt-2 flex gap-2">
                                                                            <TextInput
                                                                                className="w-full"
                                                                                placeholder="Write a reply"
                                                                                value={reviewReply[review.name] || ''}
                                                                                onChange={(event) =>
                                                                                    setReviewReply((current) => ({
                                                                                        ...current,
                                                                                        [review.name]: event.target.value,
                                                                                    }))
                                                                                }
                                                                            />
                                                                            <SecondaryButton
                                                                                type="button"
                                                                                onClick={() =>
                                                                                    router.post(route('seo.sites.gbp.reviews.reply', site.id), {
                                                                                        review_name: review.name,
                                                                                        comment: reviewReply[review.name] || '',
                                                                                    })
                                                                                }
                                                                            >
                                                                                Reply
                                                                            </SecondaryButton>
                                                                        </div>
                                                                    )}
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    )}
                                                </div>
                                                <form
                                                    className="border-t border-line pt-3"
                                                    onSubmit={(event) => {
                                                        event.preventDefault();
                                                        gbpPostForm.post(route('seo.sites.gbp.posts', site.id), {
                                                            onSuccess: () => gbpPostForm.reset('summary'),
                                                        });
                                                    }}
                                                >
                                                    <InputLabel value="Post an update" />
                                                    <textarea
                                                        className="atlas-input mt-1.5 min-h-20 w-full"
                                                        maxLength={1500}
                                                        placeholder="What customers should know today"
                                                        value={gbpPostForm.data.summary}
                                                        onChange={(event) => gbpPostForm.setData('summary', event.target.value)}
                                                    />
                                                    <PrimaryButton className="mt-2" processing={gbpPostForm.processing}>
                                                        Publish update
                                                    </PrimaryButton>
                                                </form>
                                            </>
                                        )}
                                    </div>
                                </section>
                            </div>
                        ) : null}

                        {tab === 'grow' ? (
                            <div className="space-y-4">
                                <section className="atlas-panel overflow-hidden">
                                    <PanelTitle title="SEO reports" help={SEO_HELP.overview} />
                                    <div className="space-y-3 border-b border-line px-4 py-3">
                                        <p className="text-sm text-ink-muted">
                                            Pick a period, generate a snapshot, then download PDF or
                                            Excel.
                                        </p>
                                        <div className="flex flex-wrap gap-1.5">
                                            {[
                                                { id: 'today', label: 'Today' },
                                                { id: 'weekly', label: 'Weekly' },
                                                { id: 'monthly', label: 'Monthly' },
                                                { id: 'custom', label: 'Custom' },
                                            ].map((opt) => (
                                                <button
                                                    key={opt.id}
                                                    type="button"
                                                    onClick={() => setReportPeriod(opt.id)}
                                                    className={
                                                        'rounded-md border px-3 py-1.5 text-xs font-semibold transition ' +
                                                        (reportPeriod === opt.id
                                                            ? 'border-[#202020] bg-[#202020] text-white'
                                                            : 'border-line bg-white text-ink hover:border-[#cfcfd4]')
                                                    }
                                                >
                                                    {opt.label}
                                                </button>
                                            ))}
                                        </div>
                                        {reportPeriod === 'custom' ? (
                                            <div className="grid gap-2 sm:grid-cols-2">
                                                <div>
                                                    <InputLabel value="From" />
                                                    <div className="mt-1.5">
                                                        <DateTimePicker
                                                            dateOnly
                                                            placeholder="From date"
                                                            value={reportStart}
                                                            onChange={setReportStart}
                                                        />
                                                    </div>
                                                </div>
                                                <div>
                                                    <InputLabel value="To" />
                                                    <div className="mt-1.5">
                                                        <DateTimePicker
                                                            dateOnly
                                                            placeholder="To date"
                                                            value={reportEnd}
                                                            onChange={setReportEnd}
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        ) : null}
                                        <SecondaryButton
                                            type="button"
                                            processing={generatingReport}
                                            disabled={
                                                reportPeriod === 'custom' &&
                                                (!reportStart || !reportEnd)
                                            }
                                            onClick={() => {
                                                setGeneratingReport(true);
                                                router.post(
                                                    route('seo.reports.weekly'),
                                                    {
                                                        site_id: site.id,
                                                        period: reportPeriod,
                                                        period_start:
                                                            reportPeriod === 'custom'
                                                                ? reportStart
                                                                : undefined,
                                                        period_end:
                                                            reportPeriod === 'custom'
                                                                ? reportEnd
                                                                : undefined,
                                                    },
                                                    {
                                                        preserveScroll: true,
                                                        onFinish: () =>
                                                            setGeneratingReport(false),
                                                    },
                                                );
                                            }}
                                        >
                                            Generate{' '}
                                            {reportPeriod === 'today'
                                                ? 'today'
                                                : reportPeriod === 'monthly'
                                                  ? 'monthly'
                                                  : reportPeriod === 'custom'
                                                    ? 'custom'
                                                    : 'weekly'}{' '}
                                            report
                                        </SecondaryButton>
                                    </div>
                                    <div className="px-4 py-3">
                                        <ul className="space-y-2">
                                            {reports.length === 0 ? (
                                                <li className="rounded-md border border-dashed border-line px-3 py-6 text-center text-sm text-ink-muted">
                                                    No reports yet — generate one above.
                                                </li>
                                            ) : (
                                                reports.slice(0, 8).map((r) => (
                                                    <li
                                                        key={r.id}
                                                        className="rounded-md border border-line bg-mist/30 px-3 py-2"
                                                    >
                                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                                            <div className="min-w-0 text-sm text-ink">
                                                                <span className="font-semibold capitalize">
                                                                    {r.summary?.period_label ||
                                                                        r.period}
                                                                </span>
                                                                <span className="text-ink-muted">
                                                                    {' '}
                                                                    · health{' '}
                                                                    {r.summary?.health_score ??
                                                                        '—'}
                                                                    %
                                                                </span>
                                                                {r.period_start && r.period_end ? (
                                                                    <div className="text-xs text-ink-muted">
                                                                        {r.period_start} →{' '}
                                                                        {r.period_end}
                                                                    </div>
                                                                ) : r.period_end ? (
                                                                    <div className="text-xs text-ink-muted">
                                                                        Through {r.period_end}
                                                                    </div>
                                                                ) : null}
                                                            </div>
                                                            <div className="flex shrink-0 items-center gap-1.5">
                                                                <a
                                                                    href={
                                                                        r.download_pdf ||
                                                                        route(
                                                                            'seo.reports.download',
                                                                            {
                                                                                report: r.id,
                                                                                format: 'pdf',
                                                                            },
                                                                        )
                                                                    }
                                                                    title="Download PDF"
                                                                    aria-label="Download PDF"
                                                                    className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-line bg-white text-rose-600 transition hover:border-rose-300 hover:bg-rose-50"
                                                                >
                                                                    <PdfIcon />
                                                                </a>
                                                                <a
                                                                    href={
                                                                        r.download_excel ||
                                                                        route(
                                                                            'seo.reports.download',
                                                                            {
                                                                                report: r.id,
                                                                                format: 'excel',
                                                                            },
                                                                        )
                                                                    }
                                                                    title="Download Excel"
                                                                    aria-label="Download Excel"
                                                                    className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-line bg-white text-emerald-700 transition hover:border-emerald-300 hover:bg-emerald-50"
                                                                >
                                                                    <ExcelIcon />
                                                                </a>
                                                            </div>
                                                        </div>
                                                    </li>
                                                ))
                                            )}
                                        </ul>
                                    </div>
                                </section>

                                <div className="grid gap-4 lg:grid-cols-2">
                                <section className="atlas-panel overflow-hidden">
                                    <PanelTitle
                                        title="Backlinks"
                                        help={SEO_HELP.backlinks}
                                        action={
                                            <SecondaryButton
                                                type="button"
                                                disabled={
                                                    seoBacklinksLocked || !providers.dataforseo
                                                }
                                                onClick={() =>
                                                    router.post(
                                                        route('seo.sites.backlinks', site.id),
                                                    )
                                                }
                                            >
                                                Sync
                                            </SecondaryButton>
                                        }
                                    />
                                    <div className="grid grid-cols-3 gap-2 border-b border-line px-4 py-3 text-center">
                                        <div>
                                            <div className="font-display text-xl font-bold text-ink">
                                                {backlinks.summary?.backlinks ?? '—'}
                                            </div>
                                            <div className="text-[11px] text-ink-muted">
                                                Total links
                                            </div>
                                        </div>
                                        <div>
                                            <div className="font-display text-xl font-bold text-ink">
                                                {backlinks.summary?.referring_domains ?? '—'}
                                            </div>
                                            <div className="text-[11px] text-ink-muted">
                                                Unique sites
                                            </div>
                                        </div>
                                        <div className="self-center text-xs text-ink-muted">
                                            {backlinks.summary?.synced_at ?? 'Not synced'}
                                        </div>
                                    </div>
                                    <ul className="max-h-64 divide-y divide-line overflow-y-auto text-sm">
                                        {(backlinks.items || []).length === 0 ? (
                                            <li className="px-4 py-8 text-center text-ink-muted">
                                                Click Sync to load backlinks.
                                            </li>
                                        ) : (
                                            backlinks.items.map((b) => (
                                                <li key={b.id} className="px-4 py-2">
                                                    <div className="font-semibold text-ink">
                                                        {b.source_domain || b.source_url}
                                                    </div>
                                                    <div className="truncate text-xs text-ink-muted">
                                                        {b.anchor || '—'}
                                                    </div>
                                                </li>
                                            ))
                                        )}
                                    </ul>
                                </section>

                                <section className="atlas-panel overflow-hidden">
                                    <PanelTitle
                                        title="Google Maps ranking"
                                        help={SEO_HELP.localPack}
                                    />
                                    <form
                                        className="grid gap-3 border-b border-line px-4 py-3 sm:grid-cols-2"
                                        onSubmit={(e) => {
                                            e.preventDefault();
                                            localForm.transform((d) => ({
                                                ...d,
                                                site_id: site.id,
                                            }));
                                            localForm.post(route('seo.local.store'), {
                                                onSuccess: () =>
                                                    localForm.reset('keyword', 'location_name'),
                                            });
                                        }}
                                    >
                                        <div>
                                            <InputLabel value="Keyword" />
                                            <TextInput
                                                className="mt-1.5"
                                                placeholder="e.g. plumber near me"
                                                value={localForm.data.keyword}
                                                onChange={(e) =>
                                                    localForm.setData('keyword', e.target.value)
                                                }
                                                required
                                            />
                                        </div>
                                        <div>
                                            <InputLabel value="City" />
                                            <TextInput
                                                className="mt-1.5"
                                                placeholder="Jaipur,India"
                                                value={localForm.data.location_name}
                                                onChange={(e) =>
                                                    localForm.setData(
                                                        'location_name',
                                                        e.target.value,
                                                    )
                                                }
                                                required
                                            />
                                        </div>
                                        <div className="sm:col-span-2">
                                            <InputLabel value="Business name on Google" />
                                            <TextInput
                                                className="mt-1.5"
                                                value={localForm.data.business_name}
                                                onChange={(e) =>
                                                    localForm.setData(
                                                        'business_name',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                        <PrimaryButton
                                            className="sm:col-span-2"
                                            processing={localForm.processing}
                                            disabled={seoLocalLocked}
                                        >
                                            Track this search
                                        </PrimaryButton>
                                    </form>
                                    <form
                                        className="flex flex-wrap items-end gap-2 border-b border-line px-4 py-3"
                                        onSubmit={(e) => {
                                            e.preventDefault();
                                            applyListFilters({
                                                local_q: new FormData(e.target).get('local_q') || '',
                                            });
                                        }}
                                    >
                                        <TextInput
                                            name="local_q"
                                            defaultValue={listFilters.local_q || ''}
                                            placeholder="Search local keywords"
                                            className="w-48"
                                        />
                                        <SecondaryButton type="submit">Search</SecondaryButton>
                                    </form>
                                    <ul className="max-h-64 divide-y divide-line overflow-y-auto">
                                        {localRows.length === 0 ? (
                                            <li className="px-4 py-8 text-center text-sm text-ink-muted">
                                                No searches match these filters.
                                            </li>
                                        ) : (
                                            localRows.map((t) => (
                                                <li
                                                    key={t.id}
                                                    className="flex items-center justify-between gap-2 px-4 py-2.5"
                                                >
                                                    <div className="min-w-0">
                                                        <div className="truncate text-sm font-semibold text-ink">
                                                            {t.keyword}
                                                        </div>
                                                        <div className="text-xs text-ink-muted">
                                                            {t.location_name} ·{' '}
                                                            {t.our_rank != null
                                                                ? `Maps #${t.our_rank}`
                                                                : 'Not checked'}
                                                        </div>
                                                    </div>
                                                    <SecondaryButton
                                                        type="button"
                                                        disabled={seoLocalLocked}
                                                        onClick={() =>
                                                            router.post(
                                                                route('seo.local.track', t.id),
                                                            )
                                                        }
                                                    >
                                                        Check rank
                                                    </SecondaryButton>
                                                </li>
                                            ))
                                        )}
                                    </ul>
                                    <PaginationBar links={local_targets?.links} />
                                </section>
                                </div>
                            </div>
                        ) : null}

                        {tab === 'map' ? (
                            <section className="app-card overflow-hidden">
                                <PanelTitle
                                    title="Site map"
                                    help={SEO_HELP.siteMap}
                                    action={
                                        <SecondaryButton
                                            ghost
                                            type="button"
                                            onClick={() =>
                                                router.get(
                                                    route('seo.index'),
                                                    {
                                                        site: site.id,
                                                        tab: 'map',
                                                        refresh_sitemap: 1,
                                                    },
                                                    { preserveState: false },
                                                )
                                            }
                                        >
                                            Refresh sitemap
                                        </SecondaryButton>
                                    }
                                />
                                {architecture.sitemap_url ? (
                                    <div className="border-b border-line px-4 py-2 text-xs text-ink-muted">
                                        Source:{' '}
                                        <a
                                            href={architecture.sitemap_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="font-semibold text-signal underline-offset-2 hover:underline"
                                        >
                                            {architecture.sitemap_url}
                                        </a>
                                        {(architecture.nodes || []).length > 0
                                            ? ` · ${(architecture.nodes || []).length} URL${
                                                  (architecture.nodes || []).length === 1
                                                      ? ''
                                                      : 's'
                                              }`
                                            : ''}
                                    </div>
                                ) : null}
                                {architecture.error ? (
                                    <p className="border-b border-line px-4 py-2 text-xs text-rose-700">
                                        {architecture.error}
                                    </p>
                                ) : null}
                                <div className="max-h-[calc(100svh-18rem)] overflow-auto">
                                    <table className="app-table min-w-[760px]">
                                        <thead>
                                            <tr>
                                                <th className="w-20">Priority</th>
                                                <th>Page</th>
                                                <th>URL</th>
                                                <th className="w-44">Last modified</th>
                                                <th className="w-28">Status</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {(architecture.nodes || []).length === 0 ? (
                                                <tr>
                                                    <td colSpan={5} className="px-4 py-12 text-center text-sm text-ink-muted">
                                                        {architecture.error
                                                            ? 'Fix sitemap.xml then click Refresh sitemap.'
                                                            : 'Loading URLs from sitemap.xml…'}
                                                    </td>
                                                </tr>
                                            ) : (
                                                architecture.nodes.map((n) => (
                                                    <tr key={n.id}>
                                                        <td className="tabular-nums text-ink-muted">
                                                            {n.priority != null && n.priority !== ''
                                                                ? n.priority
                                                                : '—'}
                                                        </td>
                                                        <td>
                                                            <a
                                                                href={n.url}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="font-medium text-ink hover:text-signal"
                                                            >
                                                                {n.title || n.url}
                                                            </a>
                                                        </td>
                                                        <td className="max-w-[280px] truncate text-xs">
                                                            <a
                                                                href={n.url}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="text-ink-muted hover:text-signal"
                                                            >
                                                                {n.url}
                                                            </a>
                                                        </td>
                                                        <td className="whitespace-nowrap text-xs text-ink-muted">
                                                            {n.lastmod
                                                                ? String(n.lastmod).replace('T', ' ').replace(/\+00:00$/, ' UTC')
                                                                : '—'}
                                                        </td>
                                                        <td>
                                                            {n.crawled ? (
                                                                <span className="app-chip bg-emerald-50 text-emerald-700">
                                                                    Crawled
                                                                </span>
                                                            ) : (
                                                                <span className="app-chip bg-mist text-ink-muted">
                                                                    Pending
                                                                </span>
                                                            )}
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </section>
                        ) : null}
                        </div>
                    </>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
