import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import StudioSubnav from '@/Components/Studio/StudioSubnav';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import SelectMenu from '@/Components/SelectMenu';
import TextInput from '@/Components/TextInput';
import PaginationBar from '@/Components/PaginationBar';
import SecondaryButton from '@/Components/SecondaryButton';
import { confirmAsk } from '@/Components/ConfirmProvider';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { useState } from 'react';

export default function Index({
    workspace,
    brochures,
    templates = [],
    defaults = {},
    brandKits = [],
    filters = {},
}) {
    const brochureRows = Array.isArray(brochures) ? brochures : brochures?.data || [];
    const [query, setQuery] = useState(filters.q || '');
    const applyFilters = (next = {}) => {
        router.get(
            route('studio.brochures.index'),
            {
                q: next.q ?? query ?? '',
                status: next.status ?? filters.status ?? 'all',
            },
            { preserveState: true, replace: true },
        );
    };
    const form = useForm({
        title: 'Company brochure',
        template_key: templates[0]?.value || 'agency',
        status: 'published',
        headline: defaults.headline || workspace.name,
        subheadline: defaults.subheadline || '',
        brand_kit_id: defaults.brand_kit_id ? String(defaults.brand_kit_id) : '',
        is_public: true,
    });

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h2 className="font-display text-2xl font-bold leading-tight text-ink">
                        Business Studio
                    </h2>
                </div>
            }
        >
            <Head title="Brochures" />
            <div className="app-page space-y-3">
                <div className="rounded-[10px] border border-line bg-white px-2 shadow-[0_1px_2px_rgba(16,24,40,0.05)]">
                <StudioSubnav active="brochures" />
                </div>
                <div className="space-y-3">
                <form
                    className="atlas-panel grid gap-3 p-4 md:grid-cols-2"
                    onSubmit={(e) => {
                        e.preventDefault();
                        form.post(route('studio.brochures.store'));
                    }}
                >
                    <div className="md:col-span-2">
                        <h3 className="text-sm font-semibold text-ink">New brochure</h3>
                        <p className="text-sm text-ink-muted">
                            Sections auto-fill from Business Profile — then edit before sharing.
                        </p>
                    </div>
                    <div>
                        <InputLabel value="Title *" />
                        <TextInput
                            className="mt-1 w-full"
                            value={form.data.title}
                            onChange={(e) => form.setData('title', e.target.value)}
                            required
                        />
                    </div>
                    <div>
                        <InputLabel value="Template" />
                        <div className="mt-1">
                            <SelectMenu
                                value={form.data.template_key}
                                onChange={(v) => form.setData('template_key', v)}
                                options={templates.map((t) => ({
                                    value: t.value,
                                    label: t.label,
                                    meta: t.description,
                                }))}
                            />
                        </div>
                    </div>
                    <div>
                        <InputLabel value="Headline" />
                        <TextInput
                            className="mt-1 w-full"
                            value={form.data.headline}
                            onChange={(e) => form.setData('headline', e.target.value)}
                        />
                    </div>
                    <div>
                        <InputLabel value="Subheadline" />
                        <TextInput
                            className="mt-1 w-full"
                            value={form.data.subheadline}
                            onChange={(e) => form.setData('subheadline', e.target.value)}
                        />
                    </div>
                    <div className="md:col-span-2">
                        <PrimaryButton processing={form.processing}>Create brochure</PrimaryButton>
                    </div>
                </form>

                <section className="atlas-panel overflow-hidden">
                    <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line px-4 py-3">
                        <h3 className="font-display text-base font-bold text-ink">Your brochures</h3>
                        <div className="flex flex-wrap items-end gap-2">
                            <form
                                className="flex items-end gap-2"
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    applyFilters({ q: query });
                                }}
                            >
                                <TextInput
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    placeholder="Search brochures"
                                    className="w-48"
                                />
                                <SecondaryButton type="submit">Search</SecondaryButton>
                            </form>
                            <SelectMenu
                                className="w-40"
                                value={filters.status || 'all'}
                                onChange={(status) => applyFilters({ status })}
                                options={[
                                    { value: 'all', label: 'All statuses' },
                                    { value: 'draft', label: 'Draft' },
                                    { value: 'published', label: 'Published' },
                                ]}
                            />
                        </div>
                    </div>
                    {brochureRows.length === 0 ? (
                        <p className="px-4 py-8 text-center text-sm text-ink-muted">
                            No brochures match these filters.
                        </p>
                    ) : (
                        <div className="divide-y divide-line">
                            {brochureRows.map((item) => (
                                <div
                                    key={item.id}
                                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                                >
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <div className="font-semibold text-ink">{item.title}</div>
                                            <span
                                                className={
                                                    'rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ' +
                                                    (item.status === 'published'
                                                        ? 'bg-emerald-100 text-emerald-800'
                                                        : 'bg-mist text-ink-muted')
                                                }
                                            >
                                                {item.status}
                                            </span>
                                        </div>
                                        <div className="mt-1 text-xs text-ink-muted">
                                            {item.template_key} · {item.analytics?.views ?? 0} views ·{' '}
                                            {item.analytics?.downloads ?? 0} downloads
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <Link
                                            href={route('studio.brochures.edit', item.id)}
                                            className="rounded-md border border-line px-3 py-1.5 text-xs font-semibold hover:bg-mist"
                                        >
                                            Edit
                                        </Link>
                                        <a
                                            href={item.share_url}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="rounded-md border border-line px-3 py-1.5 text-xs font-semibold hover:bg-mist"
                                        >
                                            Open
                                        </a>
                                        <a
                                            href={route('studio.brochures.pdf', item.id)}
                                            className="rounded-md border border-line px-3 py-1.5 text-xs font-semibold hover:bg-mist"
                                        >
                                            PDF
                                        </a>
                                        <button
                                            type="button"
                                            className="rounded-md border border-line px-3 py-1.5 text-xs font-semibold hover:bg-mist"
                                            onClick={() =>
                                                router.post(route('studio.brochures.duplicate', item.id))
                                            }
                                        >
                                            Duplicate
                                        </button>
                                        <button
                                            type="button"
                                            className="rounded-md border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                                            onClick={async () => {
                                                const ok = await confirmAsk({
                                                    title: 'Delete brochure?',
                                                    message: `"${item.title}" will be removed.`,
                                                    confirmLabel: 'Delete',
                                                });
                                                if (ok) {
                                                    router.delete(route('studio.brochures.destroy', item.id));
                                                }
                                            }}
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                    <PaginationBar links={brochures?.links} />
                </section>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
