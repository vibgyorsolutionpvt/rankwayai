import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import HelpGuide, { HELP } from '@/Components/HelpGuide';
import SecondaryButton from '@/Components/SecondaryButton';
import { Head, Link, router } from '@inertiajs/react';

export default function Index({
    workspace = {},
    brand = null,
    site = null,
    seoTasks = [],
    posts = [],
    keywords = [],
    counts = {},
}) {
    const stats = [
        { label: 'SEO tasks', value: counts?.open_seo_tasks ?? 0, href: route('seo.index') },
        { label: 'Scheduled posts', value: counts?.scheduled_posts ?? 0, href: route('social.index') },
        { label: 'Open issues', value: counts?.issues ?? 0, href: route('seo.index') },
        { label: 'Media', value: counts?.media ?? 0, href: route('media.index') },
        { label: 'Open leads', value: counts?.open_leads ?? 0, href: route('crm.index') },
        { label: 'Campaigns', value: counts?.channel_campaigns ?? 0, href: route('channels.index') },
    ];

    return (
        <AuthenticatedLayout
            header={
                <div className="flex min-w-0 items-center gap-2">
                    <h2 className="truncate text-[15px] font-semibold text-ink">Dashboard</h2>
                    <span className="hidden text-xs text-ink-muted sm:inline">{workspace?.name}</span>
                    <HelpGuide help={HELP.today} />
                </div>
            }
        >
            <Head title="Dashboard" />

            <div className="app-page space-y-3">
                <div className="app-toolbar justify-between">
                    <p className="text-sm text-ink-muted">
                        Write a prompt in Social, review the caption, then publish.
                    </p>
                    <Link
                        href={route('social.index', { view: 'compose' })}
                        className="inline-flex h-7 items-center rounded-[6px] bg-[#202020] px-2.5 text-[13px] font-medium text-white hover:bg-black"
                    >
                        Compose with AI
                    </Link>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {stats.map((card) => (
                        <Link
                            key={card.label}
                            href={card.href}
                            className="app-stat transition hover:border-signal/30"
                        >
                            <div className="text-[11px] font-medium text-ink-muted">{card.label}</div>
                            <div className="mt-1 text-xl font-semibold tabular-nums text-ink">{card.value}</div>
                        </Link>
                    ))}
                </div>

                <div className="grid gap-3 lg:grid-cols-2">
                    <section className="app-card">
                        <div className="flex items-center justify-between px-4 py-2.5">
                            <div className="flex items-center gap-1">
                                <h3 className="text-sm font-semibold text-ink">SEO tasks</h3>
                                <HelpGuide help={HELP.seo} className="!h-6 !w-6" />
                            </div>
                            <Link href={route('seo.index')} className="text-xs font-semibold text-signal">
                                Open SEO
                            </Link>
                        </div>
                        <table className="w-full border-collapse text-left text-sm">
                            <thead>
                                <tr>
                                    <th className="border-b border-line px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">Task</th>
                                    <th className="border-b border-line px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">Priority</th>
                                    <th className="w-20 border-b border-line px-4 py-2"></th>
                                </tr>
                            </thead>
                            <tbody>
                                {seoTasks.length === 0 ? (
                                    <tr>
                                        <td colSpan={3} className="px-4 py-8 text-center text-sm text-ink-muted">
                                            No open tasks. Connect a site in SEO to generate today’s work.
                                        </td>
                                    </tr>
                                ) : (
                                    seoTasks.map((task) => (
                                        <tr key={task.id}>
                                            <td className="border-b border-line/80 px-4 py-2.5 font-medium">{task.title}</td>
                                            <td className="border-b border-line/80 px-4 py-2.5 capitalize text-ink-muted">{task.priority}</td>
                                            <td className="border-b border-line/80 px-4 py-2.5">
                                                <SecondaryButton
                                                    className="!h-6 !px-2"
                                                    onClick={() => router.post(route('seo.tasks.complete', task.id))}
                                                >
                                                    Done
                                                </SecondaryButton>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </section>

                    <section className="app-card">
                        <div className="flex items-center justify-between px-4 py-2.5">
                            <div className="flex items-center gap-1">
                                <h3 className="text-sm font-semibold text-ink">Social queue</h3>
                                <HelpGuide help={HELP.social} className="!h-6 !w-6" />
                            </div>
                            <Link href={route('social.index')} className="text-xs font-semibold text-signal">
                                Open Social
                            </Link>
                        </div>
                        <table className="w-full border-collapse text-left text-sm">
                            <thead>
                                <tr>
                                    <th className="border-b border-line px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">Post</th>
                                    <th className="border-b border-line px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {posts.length === 0 ? (
                                    <tr>
                                        <td colSpan={2} className="px-4 py-8 text-center text-sm text-ink-muted">
                                            No drafts or posts for today.
                                        </td>
                                    </tr>
                                ) : (
                                    posts.map((post) => (
                                        <tr key={post.id}>
                                            <td className="border-b border-line/80 px-4 py-2.5">
                                                <div className="font-medium">{post.title || 'Untitled post'}</div>
                                                <div className="line-clamp-1 text-xs text-ink-muted">{post.body}</div>
                                            </td>
                                            <td className="border-b border-line/80 px-4 py-2.5">
                                                <span className="app-chip bg-mist text-ink-muted">{post.status}</span>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </section>
                </div>

                <div className="grid gap-3 lg:grid-cols-2">
                    <section className="app-card px-4 py-3">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1">
                                <h3 className="text-sm font-semibold text-ink">Brand</h3>
                                <HelpGuide help={HELP.brand} className="!h-6 !w-6" />
                            </div>
                            {brand ? (
                                <Link href={route('brand.edit')} className="text-xs font-semibold text-signal">
                                    Edit
                                </Link>
                            ) : null}
                        </div>
                        {brand ? (
                            <div className="mt-3 flex items-center gap-3">
                                <div
                                    className="h-8 w-8 rounded-md border border-line"
                                    style={{ background: brand.primary_color }}
                                />
                                <div>
                                    <div className="text-sm font-medium text-ink">{brand.font_family}</div>
                                    <div className="text-xs text-ink-muted">
                                        CTA: {brand.default_cta_label || '—'}
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <p className="mt-2 text-sm text-ink-muted">Set brand colors and CTA once.</p>
                        )}
                    </section>

                    <section className="app-card px-4 py-3">
                        <div className="flex items-center gap-1">
                            <h3 className="text-sm font-semibold text-ink">Ranks</h3>
                            <HelpGuide help={HELP.seo} className="!h-6 !w-6" />
                        </div>
                        {keywords.length === 0 ? (
                            <p className="mt-2 text-sm text-ink-muted">
                                {site ? 'Add keywords in SEO.' : 'Connect a website in SEO to track ranks.'}
                            </p>
                        ) : (
                            <ul className="mt-2 divide-y divide-line">
                                {keywords.map((kw) => (
                                    <li key={kw.id} className="flex items-center justify-between py-1.5 text-sm">
                                        <span className="truncate font-medium text-ink">{kw.keyword}</span>
                                        <span className="tabular-nums text-ink">
                                            #{kw.position ?? '—'}
                                            <span className="ms-1.5 text-ink-muted">
                                                {kw.position_change > 0
                                                    ? `+${kw.position_change}`
                                                    : kw.position_change}
                                            </span>
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
