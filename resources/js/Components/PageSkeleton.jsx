function Bone({ className = '' }) {
    return <span className={`skeleton-bone block rounded-md ${className}`} />;
}

function TableSkeleton() {
    return (
        <div className="overflow-hidden rounded-[12px] border border-black/[0.05] bg-white">
            <div className="flex items-center gap-3 border-b border-black/[0.05] px-4 py-3">
                <Bone className="h-7 w-28" />
                <Bone className="h-7 w-20" />
                <Bone className="ml-auto h-7 w-36" />
            </div>
            <div className="divide-y divide-black/[0.04]">
                {Array.from({ length: 7 }).map((_, index) => (
                    <div key={index} className="flex items-center gap-4 px-4 py-3.5">
                        <div className="min-w-0 flex-1 space-y-2">
                            <Bone className="h-3.5 w-36" />
                            <Bone className="h-3 w-24" />
                        </div>
                        <Bone className="hidden h-3.5 w-20 sm:block" />
                        <Bone className="h-6 w-16 rounded-full" />
                        <Bone className="hidden h-7 w-28 md:block" />
                    </div>
                ))}
            </div>
        </div>
    );
}

function DashboardSkeleton() {
    return (
        <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, index) => (
                    <div key={index} className="rounded-[12px] border border-black/[0.05] bg-white p-4">
                        <Bone className="h-3 w-20" />
                        <Bone className="mt-3 h-7 w-14" />
                    </div>
                ))}
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
                {Array.from({ length: 2 }).map((_, index) => (
                    <div key={index} className="rounded-[12px] border border-black/[0.05] bg-white p-4">
                        <Bone className="h-3.5 w-28" />
                        <div className="mt-4 space-y-3">
                            <Bone className="h-3 w-full" />
                            <Bone className="h-3 w-5/6" />
                            <Bone className="h-3 w-2/3" />
                            <Bone className="h-3 w-4/5" />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

function PageSkeletonBody() {
    return (
        <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
                {Array.from({ length: 3 }).map((_, index) => (
                    <div key={index} className="rounded-[12px] border border-black/[0.05] bg-white p-4">
                        <Bone className="h-3 w-16" />
                        <Bone className="mt-3 h-6 w-24" />
                        <Bone className="mt-3 h-3 w-full" />
                    </div>
                ))}
            </div>
            <div className="rounded-[12px] border border-black/[0.05] bg-white p-4">
                <Bone className="h-3.5 w-32" />
                <div className="mt-4 space-y-3">
                    <Bone className="h-3 w-full" />
                    <Bone className="h-3 w-11/12" />
                    <Bone className="h-3 w-4/5" />
                    <Bone className="h-3 w-3/4" />
                    <Bone className="h-24 w-full rounded-[10px]" />
                </div>
            </div>
        </div>
    );
}

export function skeletonKindFromPath(path) {
    const pathname = (path || '').split('?')[0] || '';

    if (pathname === '/dashboard' || pathname === '/analytics' || pathname.startsWith('/analytics/')) {
        return 'dashboard';
    }

    if (
        /^\/(crm|media|email|whatsapp|funnels|seo|blog|workspaces)(\/|$)/.test(pathname) ||
        pathname.startsWith('/studio/quotations')
    ) {
        return 'table';
    }

    return 'page';
}

export default function PageSkeleton({ kind = 'page' }) {
    return (
        <div className="px-4 py-4 sm:px-5" aria-hidden="true">
            <div className="mb-4 flex items-center justify-between gap-3">
                <div className="space-y-2">
                    <Bone className="h-5 w-36" />
                    <Bone className="h-3 w-52" />
                </div>
                <Bone className="h-8 w-24 rounded-md" />
            </div>
            {kind === 'dashboard' ? <DashboardSkeleton /> : null}
            {kind === 'table' ? <TableSkeleton /> : null}
            {kind === 'page' ? <PageSkeletonBody /> : null}
        </div>
    );
}
