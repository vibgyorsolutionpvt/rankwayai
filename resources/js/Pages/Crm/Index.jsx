import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import HelpGuide, { HELP } from '@/Components/HelpGuide';
import InputLabel from '@/Components/InputLabel';
import Modal from '@/Components/Modal';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import SelectMenu from '@/Components/SelectMenu';
import TextInput from '@/Components/TextInput';
import { Head, Link, router, useForm } from '@inertiajs/react';
import PaginationBar from '@/Components/PaginationBar';
import { confirmAsk } from '@/Components/ConfirmProvider';
import { useState } from 'react';

const stages = ['new', 'contacted', 'qualified', 'won', 'lost'];
const stageLabel = {
    new: 'New',
    contacted: 'Contacted',
    qualified: 'Qualified',
    won: 'Won',
    lost: 'Lost',
};
const stageChip = {
    new: 'bg-slate-100 text-slate-700',
    contacted: 'bg-sky-50 text-sky-800',
    qualified: 'bg-violet-50 text-violet-800',
    won: 'bg-emerald-50 text-emerald-800',
    lost: 'bg-rose-50 text-rose-800',
};

function priorityChip(lead) {
    if (lead.score == null) return <span className="text-ink-muted">—</span>;
    const tone =
        lead.score_band === 'hot'
            ? 'bg-rose-50 text-rose-700'
            : lead.score_band === 'warm'
              ? 'bg-amber-50 text-amber-800'
              : 'bg-slate-100 text-slate-600';
    return (
        <span className={`app-chip ${tone}`}>
            {lead.score}/10
        </span>
    );
}

export default function Index({
    workspace,
    byStage,
    leads,
    counts,
    customFieldDefinitions = [],
    canAssign = false,
    members = [],
    filters = {},
}) {
    const [view, setView] = useState('list');
    const [query, setQuery] = useState(filters.q || '');
    const [stageFilter, setStageFilter] = useState(filters.stage || 'all');
    const [adding, setAdding] = useState(false);
    const leadRows = Array.isArray(leads) ? leads : leads?.data || [];

    const form = useForm({
        name: '',
        email: '',
        phone: '',
        company: '',
        looking_for: '',
        requirement: '',
        timeline: '',
        budget: '',
        stage: 'new',
        source: 'manual',
        value_cents: 0,
        notes: '',
        custom_fields: Object.fromEntries(
            customFieldDefinitions.map((field) => [field.key, '']),
        ),
    });

    const applyFilters = (next = {}) => {
        router.get(
            route('crm.index'),
            {
                q: next.q ?? query ?? '',
                stage: next.stage ?? stageFilter ?? 'all',
            },
            { preserveState: true, replace: true },
        );
    };

    const visibleLeads = leadRows;

    const memberName = (id) => members.find((member) => member.id === id)?.name || 'Unassigned';

    const resetForm = () =>
        form.reset(
            'name',
            'email',
            'phone',
            'company',
            'looking_for',
            'requirement',
            'timeline',
            'budget',
            'notes',
            'value_cents',
            'custom_fields',
        );

    return (
        <AuthenticatedLayout
            header={
                <div className="flex min-w-0 items-center gap-2">
                    <h2 className="truncate text-[15px] font-semibold text-ink">Leads</h2>
                    <span className="hidden text-xs text-ink-muted sm:inline">{workspace.name}</span>
                    <HelpGuide help={HELP.crm} />
                </div>
            }
        >
            <Head title="Leads" />
            <div className="app-page flex min-h-[calc(100svh-3rem)] flex-col gap-3">
                <div className="app-toolbar">
                    <div className="flex items-center gap-0.5">
                        {['list', 'board'].map((mode) => (
                            <button
                                key={mode}
                                type="button"
                                onClick={() => setView(mode)}
                                className={
                                    'rounded-[6px] px-2 py-1 text-[13px] font-medium capitalize ' +
                                    (view === mode ? 'bg-[#f0f1f3] text-ink' : 'text-ink-muted hover:bg-[#f0f1f3] hover:text-ink')
                                }
                            >
                                {mode}
                            </button>
                        ))}
                    </div>
                    <SelectMenu
                        className="w-auto min-w-[8.75rem]"
                        buttonClassName="!h-7 !py-0 !pl-2.5 !pr-8 !text-[13px]"
                        value={stageFilter}
                        onChange={(stage) => {
                            setStageFilter(stage);
                            applyFilters({ stage });
                        }}
                        options={[
                            { value: 'all', label: 'All stages' },
                            ...stages.map((stage) => ({
                                value: stage,
                                label: stageLabel[stage],
                            })),
                        ]}
                    />
                    <div className="ml-auto flex items-center gap-2 text-xs text-ink-muted">
                        <span>{counts.total} leads</span>
                        <span>{counts.follow_ups_due || 0} follow-ups</span>
                        <form
                            className="flex items-center gap-2"
                            onSubmit={(e) => {
                                e.preventDefault();
                                applyFilters({ q: query });
                            }}
                        >
                            <input
                                className="atlas-input h-7 w-44 py-0"
                                placeholder="Search"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                            />
                            <SecondaryButton type="submit" className="!h-7 !px-2.5 !text-[13px]">
                                Search
                            </SecondaryButton>
                        </form>
                        <PrimaryButton type="button" onClick={() => setAdding(true)}>
                            Add lead
                        </PrimaryButton>
                    </div>
                </div>

                {view === 'list' ? (
                    <div className="app-card overflow-x-auto">
                        <table className="app-table">
                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Company</th>
                                    <th>Stage</th>
                                    <th>Assignee</th>
                                    <th>Follow-up</th>
                                    <th>Priority</th>
                                    <th className="w-40">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {visibleLeads.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="px-3 py-16 text-center text-sm text-ink-muted">
                                            No leads in this view. Add a lead to start the list.
                                        </td>
                                    </tr>
                                ) : (
                                    visibleLeads.map((lead) => (
                                        <tr key={lead.id}>
                                            <td>
                                                <Link
                                                    href={route('crm.show', lead.id)}
                                                    className="font-medium text-ink hover:text-signal"
                                                >
                                                    {lead.name}
                                                </Link>
                                                <div className="text-xs text-ink-muted">
                                                    {lead.looking_for || lead.email || lead.phone || '—'}
                                                </div>
                                            </td>
                                            <td className="text-ink-soft">{lead.company || '—'}</td>
                                            <td>
                                                <span className={`app-chip ${stageChip[lead.stage] || stageChip.new}`}>
                                                    {stageLabel[lead.stage] || lead.stage}
                                                </span>
                                            </td>
                                            <td>
                                                {canAssign ? (
                                                    <SelectMenu
                                                        className="min-w-[8.5rem]"
                                                        buttonClassName="!h-7 !py-0 !pl-2 !pr-8 !text-xs"
                                                        value={lead.assigned_user_id || ''}
                                                        onChange={(id) =>
                                                            router.patch(route('crm.update', lead.id), {
                                                                assigned_user_id: id || null,
                                                            })
                                                        }
                                                        options={[
                                                            { value: '', label: 'Unassigned' },
                                                            ...members.map((member) => ({
                                                                value: member.id,
                                                                label: member.name,
                                                            })),
                                                        ]}
                                                    />
                                                ) : (
                                                    <span className="text-ink-soft">
                                                        {lead.assigned_user_id
                                                            ? memberName(lead.assigned_user_id)
                                                            : 'Unassigned'}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="whitespace-nowrap text-xs text-ink-muted">
                                                {lead.follow_up_due_at || '—'}
                                            </td>
                                            <td>{priorityChip(lead)}</td>
                                            <td>
                                                <div className="flex items-center gap-1">
                                                    {lead.phone ? (
                                                        lead.whatsapp_conversation_id ? (
                                                            <Link
                                                                href={route('whatsapp.index', {
                                                                    view: 'conversations',
                                                                    conversation: lead.whatsapp_conversation_id,
                                                                })}
                                                                className="rounded-md px-2 py-1 text-xs font-medium text-signal hover:bg-signal-soft"
                                                            >
                                                                WhatsApp
                                                            </Link>
                                                        ) : (
                                                            <button
                                                                type="button"
                                                                className="rounded-md px-2 py-1 text-xs font-medium text-signal hover:bg-signal-soft"
                                                                onClick={() =>
                                                                    router.post(route('crm.whatsapp.open', lead.id))
                                                                }
                                                            >
                                                                WhatsApp
                                                            </button>
                                                        )
                                                    ) : null}
                                                    {lead.can_edit ? (
                                                        <>
                                                            <SelectMenu
                                                                className="min-w-[7.5rem]"
                                                                buttonClassName="!h-7 !py-0 !pl-2 !pr-8 !text-xs"
                                                                value={lead.stage}
                                                                onChange={(stage) =>
                                                                    router.patch(route('crm.update', lead.id), {
                                                                        stage,
                                                                    })
                                                                }
                                                                options={stages.map((stage) => ({
                                                                    value: stage,
                                                                    label: stageLabel[stage],
                                                                }))}
                                                            />
                                                            <button
                                                                type="button"
                                                                className="rounded-md px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                                                                onClick={async () => {
                                                                    const ok = await confirmAsk({
                                                                        title: 'Delete this lead?',
                                                                        message: `“${lead.name}” will be removed permanently.`,
                                                                        confirmLabel: 'Delete',
                                                                    });
                                                                    if (ok) {
                                                                        router.delete(route('crm.destroy', lead.id));
                                                                    }
                                                                }}
                                                            >
                                                                Delete
                                                            </button>
                                                        </>
                                                    ) : null}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                        <PaginationBar links={leads?.links} />
                    </div>
                ) : (
                    <div className="grid flex-1 gap-3 overflow-x-auto lg:grid-cols-5">
                        {stages.map((stage) => {
                            const column = byStage[stage] || [];
                            return (
                                <div key={stage} className="app-card min-w-[200px] bg-[#f8f9fb]">
                                    <div className="flex items-center justify-between px-3 py-2">
                                        <span className={`app-chip ${stageChip[stage]}`}>{stageLabel[stage]}</span>
                                        <span className="text-xs text-ink-muted">{column.length}</span>
                                    </div>
                                    <div className="space-y-2 px-2 pb-2">
                                        {column.length === 0 ? (
                                            <div className="px-2 py-6 text-center text-xs text-ink-muted">Empty</div>
                                        ) : (
                                            column.map((lead) => (
                                                <Link
                                                    key={lead.id}
                                                    href={route('crm.show', lead.id)}
                                                    className="block rounded-md border border-line bg-white p-2.5 hover:border-signal/30"
                                                >
                                                    <div className="text-sm font-medium text-ink">{lead.name}</div>
                                                    <div className="mt-0.5 text-xs text-ink-muted">
                                                        {lead.company || lead.looking_for || lead.email || '—'}
                                                    </div>
                                                    <div className="mt-2 flex items-center justify-between">
                                                        <span className="text-[11px] text-ink-muted">
                                                            {lead.assigned_user_id
                                                                ? memberName(lead.assigned_user_id)
                                                                : 'Unassigned'}
                                                        </span>
                                                        {priorityChip(lead)}
                                                    </div>
                                                </Link>
                                            ))
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            <Modal show={adding} onClose={() => setAdding(false)} maxWidth="2xl">
                <form
                    className="grid gap-3 p-5 sm:grid-cols-2"
                    onSubmit={(e) => {
                        e.preventDefault();
                        form.post(route('crm.store'), {
                            onSuccess: () => {
                                resetForm();
                                setAdding(false);
                            },
                        });
                    }}
                >
                    <div className="sm:col-span-2">
                        <h3 className="text-base font-semibold text-ink">Add lead</h3>
                    </div>
                    <div>
                        <InputLabel value="Name" />
                        <TextInput
                            className="mt-1 w-full"
                            value={form.data.name}
                            onChange={(e) => form.setData('name', e.target.value)}
                            required
                        />
                    </div>
                    <div>
                        <InputLabel value="Email" />
                        <TextInput
                            type="email"
                            className="mt-1 w-full"
                            value={form.data.email}
                            onChange={(e) => form.setData('email', e.target.value)}
                        />
                    </div>
                    <div>
                        <InputLabel value="Phone (+91…)" />
                        <TextInput
                            className="mt-1 w-full"
                            placeholder="+9198…"
                            value={form.data.phone}
                            onChange={(e) => form.setData('phone', e.target.value)}
                        />
                    </div>
                    <div>
                        <InputLabel value="Company" />
                        <TextInput
                            className="mt-1 w-full"
                            value={form.data.company}
                            onChange={(e) => form.setData('company', e.target.value)}
                        />
                    </div>
                    <div>
                        <InputLabel value="Looking for" />
                        <TextInput
                            className="mt-1 w-full"
                            placeholder="Website, mobile app, tour…"
                            value={form.data.looking_for}
                            onChange={(e) => form.setData('looking_for', e.target.value)}
                        />
                    </div>
                    <div>
                        <InputLabel value="Timeline" />
                        <TextInput
                            className="mt-1 w-full"
                            placeholder="2 months"
                            value={form.data.timeline}
                            onChange={(e) => form.setData('timeline', e.target.value)}
                        />
                    </div>
                    <div>
                        <InputLabel value="Budget" />
                        <TextInput
                            className="mt-1 w-full"
                            placeholder="2 lakh"
                            value={form.data.budget}
                            onChange={(e) => form.setData('budget', e.target.value)}
                        />
                    </div>
                    <div>
                        <InputLabel value="Deal value (USD)" />
                        <TextInput
                            type="number"
                            className="mt-1 w-full"
                            value={form.data.value_cents / 100}
                            onChange={(e) =>
                                form.setData('value_cents', Math.round(Number(e.target.value || 0) * 100))
                            }
                        />
                    </div>
                    {customFieldDefinitions.map((field) => (
                        <div key={field.key}>
                            <InputLabel value={field.label} />
                            <TextInput
                                className="mt-1 w-full"
                                value={form.data.custom_fields[field.key] || ''}
                                onChange={(e) =>
                                    form.setData('custom_fields', {
                                        ...form.data.custom_fields,
                                        [field.key]: e.target.value,
                                    })
                                }
                            />
                        </div>
                    ))}
                    <div className="sm:col-span-2">
                        <InputLabel value="Requirement" />
                        <textarea
                            className="atlas-input mt-1 min-h-20 w-full"
                            value={form.data.requirement}
                            onChange={(e) => form.setData('requirement', e.target.value)}
                            placeholder="What do they need?"
                        />
                    </div>
                    <div className="sm:col-span-2">
                        <InputLabel value="Notes" />
                        <textarea
                            className="atlas-input mt-1 min-h-16 w-full"
                            value={form.data.notes}
                            onChange={(e) => form.setData('notes', e.target.value)}
                        />
                    </div>
                    <div className="flex justify-end gap-2 sm:col-span-2">
                        <SecondaryButton type="button" onClick={() => setAdding(false)}>
                            Cancel
                        </SecondaryButton>
                        <PrimaryButton processing={form.processing}>Save lead</PrimaryButton>
                    </div>
                </form>
            </Modal>
        </AuthenticatedLayout>
    );
}
