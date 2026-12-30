import ApplicationLogo from '@/Components/ApplicationLogo';
import PageSkeleton, { skeletonKindFromPath } from '@/Components/PageSkeleton';
import { asWorkspaceList } from '@/lib/activeWorkspaceStorage';
import { router, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

function LoaderMark({ size = 'lg' }) {
    const large = size === 'lg';
    const medium = size === 'md';
    const ring = large || medium;

    return (
        <div
            className={
                'relative flex items-center justify-center ' +
                (large ? 'h-[92px] w-[92px]' : medium ? 'h-14 w-14' : 'h-5 w-5')
            }
            aria-hidden="true"
        >
            {large || medium ? (
                <span className="absolute inset-1.5 rounded-full bg-[#2563EB]/10 blur-md motion-safe:animate-[nav-loader-pulse_1.8s_ease-in-out_infinite]" />
            ) : null}
            <svg
                className={
                    'absolute inset-0 h-full w-full motion-safe:animate-[nav-loader-orbit_0.9s_linear_infinite]'
                }
                viewBox="0 0 92 92"
            >
                <circle cx="46" cy="46" r="42" fill="none" stroke={ring ? '#e4e7ee' : 'rgba(32,32,32,0.12)'} strokeWidth={ring ? 2.4 : 8} />
                <circle
                    cx="46"
                    cy="46"
                    r="42"
                    fill="none"
                    stroke="#202020"
                    strokeWidth={ring ? 2.4 : 8}
                    strokeLinecap="round"
                    strokeDasharray={ring ? '68 196' : '70 194'}
                />
                {ring ? (
                    <circle
                        cx="46"
                        cy="46"
                        r="42"
                        fill="none"
                        stroke="#2563EB"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeDasharray="16 248"
                        strokeDashoffset="-78"
                    />
                ) : null}
            </svg>
            {large ? <ApplicationLogo className="relative h-8 w-16" alt="" /> : null}
            {medium ? <ApplicationLogo className="relative h-5 w-10" alt="" /> : null}
        </div>
    );
}

function visitPath(visit) {
    const raw = visit?.url;
    try {
        if (typeof raw === 'string') {
            return new URL(raw, window.location.origin).pathname + new URL(raw, window.location.origin).search;
        }
        if (raw?.pathname) {
            return `${raw.pathname}${raw.search || ''}`;
        }
    } catch {
        // fall through
    }
    return String(raw || '');
}

function moduleHintFromPath(path) {
    const pathname = path.split('?')[0] || path;
    const map = [
        ['/seo', 'SEO'],
        ['/social', 'SMM'],
        ['/blog', 'Blog'],
        ['/media', 'Media'],
        ['/brand', 'Brand'],
        ['/channels', 'Channels'],
        ['/whatsapp', 'WhatsApp'],
        ['/crm', 'CRM'],
        ['/funnels', 'Funnels'],
        ['/billing', 'Billing'],
        ['/settings', 'Settings'],
        ['/business', 'Business Profile'],
        ['/dashboard', 'Dashboard'],
        ['/workspaces', 'Workspaces'],
        ['/admin', 'Admin'],
    ];

    for (const [prefix, label] of map) {
        if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
            return label;
        }
    }

    return null;
}

function tabHintFromPath(path) {
    try {
        const q = path.includes('?') ? path.slice(path.indexOf('?')) : '';
        const tab = new URLSearchParams(q).get('tab');
        if (!tab) {
            return null;
        }
        return tab.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    } catch {
        return null;
    }
}

function switchWorkspaceId(path) {
    const match = path.match(/\/workspaces\/([^/]+)\/switch/);
    return match ? match[1] : null;
}

/**
 * Custom overlay for navigation / switch / sync / heavy actions.
 * Compact "Saving…" pill only for real save mutations.
 */
function classifyVisit(visit, workspaces = []) {
    const method = (visit?.method || 'get').toLowerCase();
    const path = visitPath(visit);
    const moduleLabel = moduleHintFromPath(path);
    const tabLabel = tabHintFromPath(path);

    const switchId = switchWorkspaceId(path);
    if (switchId) {
        const target = workspaces.find((w) => String(w.id) === String(switchId));
        return {
            mode: 'nav',
            eyebrow: 'Switching workspace',
            workspaceName: target?.name || null,
            subtitle: 'Loading shared brand data…',
        };
    }

    const isHeavyAction =
        /\/(sync|crawl|pagespeed|rankway|research|backlinks|oauth|compose|scan)/i.test(path) ||
        /gsc\/sync|analytics\.sync|sites\.crawl|sites\.pagespeed/i.test(path);

    if (method === 'get') {
        let eyebrow = 'Loading';
        if (moduleLabel && tabLabel) {
            eyebrow = `Opening ${moduleLabel} · ${tabLabel}`;
        } else if (moduleLabel) {
            eyebrow = `Opening ${moduleLabel}`;
        } else if (tabLabel) {
            eyebrow = `Opening ${tabLabel}`;
        }
        return {
            mode: 'nav',
            eyebrow,
            workspaceName: null,
            subtitle: 'Preparing your workspace…',
        };
    }

    if (isHeavyAction) {
        let eyebrow = 'Syncing';
        if (/pagespeed|speed/i.test(path)) {
            eyebrow = 'Running speed check';
        } else if (/crawl/i.test(path)) {
            eyebrow = 'Scanning site';
        } else if (/rankway/i.test(path)) {
            eyebrow = 'Checking rank';
        } else if (/research/i.test(path)) {
            eyebrow = 'Researching keywords';
        } else if (/gsc|analytics/i.test(path)) {
            eyebrow = 'Syncing data';
        }
        return {
            mode: 'nav',
            eyebrow,
            workspaceName: null,
            subtitle: moduleLabel ? `${moduleLabel} · please wait` : 'This may take a moment…',
        };
    }

    // Real saves: PUT / PATCH / DELETE, and ordinary POSTs (store/update/invite…).
    if (['put', 'patch', 'delete'].includes(method) || method === 'post') {
        return { mode: 'save' };
    }

    return {
        mode: 'nav',
        eyebrow: 'Loading',
        workspaceName: null,
        subtitle: 'Preparing your workspace…',
    };
}

export default function WorkspaceNavLoader() {
    const page = usePage().props;
    const activeWorkspace = page.activeWorkspace;
    const workspaces = asWorkspaceList(page.workspaces);

    const [active, setActive] = useState(false);
    const [mode, setMode] = useState('nav');
    const [eyebrow, setEyebrow] = useState('Loading');
    const [subtitle, setSubtitle] = useState('Preparing your workspace…');
    const [displayName, setDisplayName] = useState(activeWorkspace?.name || 'Workspace');
    const [targetPath, setTargetPath] = useState('');
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const timer = useRef(null);

    useEffect(() => {
        const onStart = (event) => {
            const visit = event?.detail?.visit;
            const classified = classifyVisit(visit, workspaces);
            clearTimeout(timer.current);

            const delay = classified.mode === 'save' ? 100 : 80;
            timer.current = setTimeout(() => {
                setMode(classified.mode);
                if (classified.mode === 'nav') {
                    setEyebrow(classified.eyebrow || 'Loading');
                    setSubtitle(classified.subtitle || 'Preparing your workspace…');
                    setDisplayName(
                        classified.workspaceName || activeWorkspace?.name || 'Workspace',
                    );
                    setTargetPath(visitPath(visit));
                    try {
                        setSidebarCollapsed(window.localStorage.getItem('rankway.sidebarCollapsed') === '1');
                    } catch {
                        setSidebarCollapsed(false);
                    }
                }
                setActive(true);
            }, delay);
        };

        const stop = () => {
            clearTimeout(timer.current);
            setActive(false);
        };

        const offStart = router.on('start', onStart);
        const offFinish = router.on('finish', stop);
        const offError = router.on('error', stop);
        const offCancel = router.on('cancel', stop);

        return () => {
            clearTimeout(timer.current);
            offStart();
            offFinish();
            offError();
            offCancel();
        };
    }, [activeWorkspace?.name, workspaces]);

    if (!active) {
        return null;
    }

    if (mode === 'save') {
        return (
            <div
                className="pointer-events-none fixed inset-0 z-[200] flex items-start justify-center pt-20"
                aria-live="polite"
                aria-busy="true"
            >
                <div className="pointer-events-none absolute inset-0 bg-ink/10 backdrop-blur-[1px]" />
                <div className="relative flex items-center gap-2.5 rounded-full border border-black/[0.08] bg-white px-3.5 py-2 text-sm font-semibold text-[#202020] shadow-[0_12px_32px_rgba(16,24,40,0.12)]">
                    <LoaderMark size="sm" />
                    <span>Saving…</span>
                </div>
            </div>
        );
    }

    return (
        <div
            className={
                'fixed inset-y-0 right-0 z-[200] flex flex-col bg-[#f7f8fa] ' +
                (sidebarCollapsed ? 'left-0 lg:left-[5.5rem]' : 'left-0 lg:left-[232px]')
            }
            aria-live="polite"
            aria-busy="true"
            role="status"
        >
            <div className="h-[3px] overflow-hidden bg-[#eceef2]">
                <div className="h-full w-1/3 rounded-full bg-[#202020] motion-safe:animate-[nav-loader-bar_1.15s_ease-in-out_infinite]" />
            </div>

            <div className="flex items-center gap-3 border-b border-black/[0.05] bg-white px-4 py-2.5 sm:px-5">
                <LoaderMark size="md" />
                <div className="min-w-0">
                    <p className="truncate text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5c616b]">
                        {eyebrow}
                    </p>
                    <p className="truncate text-sm font-semibold text-[#202020]">{displayName}</p>
                    <p className="truncate text-xs text-[#5c616b]">{subtitle}</p>
                </div>
            </div>

            <div className="min-h-0 flex-1 overflow-hidden">
                <PageSkeleton kind={skeletonKindFromPath(targetPath)} />
            </div>
        </div>
    );
}
