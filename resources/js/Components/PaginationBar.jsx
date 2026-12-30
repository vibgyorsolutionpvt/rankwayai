import { router } from '@inertiajs/react';

export default function PaginationBar({ links = [], className = '' }) {
    if (!Array.isArray(links) || links.length <= 3) {
        return null;
    }

    return (
        <div className={`flex flex-wrap gap-2 border-t border-line/70 bg-mist/30 px-4 py-3 ${className}`}>
            {links.map((link, index) => (
                <button
                    key={`${link.label}-${index}`}
                    type="button"
                    disabled={!link.url}
                    onClick={() => link.url && router.get(link.url, {}, { preserveState: true, preserveScroll: true })}
                    className={
                        'rounded-md px-2.5 py-1 text-xs font-semibold ' +
                        (link.active
                            ? 'bg-[#202020] text-white'
                            : 'border border-line bg-white text-ink-muted disabled:opacity-40')
                    }
                    dangerouslySetInnerHTML={{ __html: link.label }}
                />
            ))}
        </div>
    );
}
