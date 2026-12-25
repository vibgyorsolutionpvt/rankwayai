import { useLayoutEffect, useRef, useState } from 'react';
import BusinessCardPreview from '@/Components/Studio/BusinessCardPreview';

const DEMO_CARD = {
    company_name: 'Acme Co',
    person_name: 'Alex Morgan',
    person_title: 'Founder',
    phone: '98765 43210',
    email: 'hello@company.com',
    website: 'company.com',
    whatsapp: '9876543210',
    tagline: 'Your short description here',
    social_links: {
        facebook: 'https://facebook.com',
        instagram: 'https://instagram.com',
        linkedin: 'https://linkedin.com',
        x: 'https://x.com',
    },
};

function FittedCardPreview({ card, layout = 'landscape' }) {
    const frameRef = useRef(null);
    const cardRef = useRef(null);
    const portrait = layout === 'portrait';
    const previewSize = card?.template_key === 'connect' ? 'md' : portrait ? 'sm' : 'lg';
    const [scale, setScale] = useState(portrait ? 1.1 : 0.82);

    useLayoutEffect(() => {
        const frame = frameRef.current;
        const node = cardRef.current;
        if (!frame || !node) return undefined;

        const fit = () => {
            const width = Math.max(node.offsetWidth, 1);
            const height = Math.max(node.offsetHeight, 1);
            const next = Math.min(
                portrait ? 1.7 : 1,
                (frame.clientWidth - 28) / width,
                (frame.clientHeight - 28) / height,
            );
            setScale(Number.isFinite(next) && next > 0 ? next : portrait ? 1.1 : 0.82);
        };

        fit();
        const observer = new ResizeObserver(fit);
        observer.observe(frame);
        observer.observe(node);
        window.addEventListener('resize', fit);
        return () => {
            observer.disconnect();
            window.removeEventListener('resize', fit);
        };
    }, [card?.template_key, portrait, previewSize]);

    return (
        <div
            ref={frameRef}
            className="relative flex h-[292px] items-center justify-center overflow-hidden bg-[#f6f7f8]"
        >
            <div
                ref={cardRef}
                className="origin-center"
                style={{ transform: `scale(${scale})` }}
            >
                <BusinessCardPreview
                    card={card}
                    size={previewSize}
                    showCta={false}
                    className="!shadow-[0_8px_18px_rgba(16,24,40,0.08)]"
                />
            </div>
        </div>
    );
}

function TemplateTile({ template, card, selected, onPick }) {
    return (
        <button
            type="button"
            onClick={() => onPick(template.value)}
            aria-pressed={selected}
            className={
                'group flex flex-col overflow-hidden rounded-[10px] border text-left transition ' +
                (selected
                    ? 'border-[#202020] bg-white shadow-[0_0_0_1px_#202020]'
                    : 'border-line bg-white hover:border-[#cfcfd4]')
            }
        >
            <FittedCardPreview card={card} layout={template.layout} />
            <div className="flex items-start justify-between gap-3 border-t border-line px-3.5 py-3">
                <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-ink">{template.label}</div>
                    <div className="mt-0.5 text-[12px] leading-snug text-ink-muted">
                        {template.description}
                    </div>
                </div>
                <span
                    className={
                        'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ' +
                        (selected
                            ? 'border-[#202020] bg-[#202020] text-white'
                            : 'border-[#d5d8de] bg-white text-transparent')
                    }
                    aria-hidden
                >
                    <svg viewBox="0 0 16 16" className="h-2.5 w-2.5" fill="none">
                        <path
                            d="M3.5 8.2 6.4 11l6.1-6.4"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </svg>
                </span>
            </div>
        </button>
    );
}

export default function TemplatePicker({
    templates = [],
    value,
    onChange,
    sampleCard = {},
    defaultOpen = false,
    gallery = false,
}) {
    const selected = templates.find((t) => t.value === value) || templates[0] || null;
    const [open, setOpen] = useState(gallery || defaultOpen || !value);

    const thumbCard = {
        ...DEMO_CARD,
        styles: sampleCard?.styles || {},
    };

    function pick(next) {
        onChange(next);
        if (!gallery) setOpen(false);
    }

    const tiles = (
        <div
            className={
                gallery
                    ? 'grid gap-3 sm:grid-cols-2 xl:grid-cols-3'
                    : 'grid gap-3 sm:grid-cols-2'
            }
        >
            {templates.map((tpl) => (
                <TemplateTile
                    key={tpl.value}
                    template={tpl}
                    card={{ ...thumbCard, template_key: tpl.value }}
                    selected={value === tpl.value}
                    onPick={pick}
                />
            ))}
        </div>
    );

    if (gallery) {
        return (
            <div>
                <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <div className="text-[13px] font-semibold text-ink">Choose template</div>
                        <p className="mt-0.5 text-xs text-ink-muted">
                            Pick a layout. The live preview updates immediately.
                        </p>
                    </div>
                    {selected ? (
                        <span className="shrink-0 rounded-md bg-mist px-2 py-1 text-[11px] font-semibold text-ink">
                            {selected.label}
                        </span>
                    ) : null}
                </div>
                {tiles}
            </div>
        );
    }

    return (
        <div className="overflow-hidden rounded-[10px] border border-line bg-white">
            <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition hover:bg-mist/50"
                aria-expanded={open}
            >
                <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-semibold text-ink">Template</div>
                    <div className="mt-0.5 truncate text-xs text-ink-muted">
                        {selected
                            ? `${selected.label} · ${selected.description}`
                            : 'Pick a layout'}
                    </div>
                </div>
                <svg
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className={
                        'h-4 w-4 shrink-0 text-ink-muted transition ' + (open ? 'rotate-180' : '')
                    }
                    aria-hidden
                >
                    <path
                        fillRule="evenodd"
                        d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.24a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z"
                        clipRule="evenodd"
                    />
                </svg>
            </button>

            {open ? <div className="border-t border-line p-3">{tiles}</div> : null}
        </div>
    );
}
