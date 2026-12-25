import { ButtonSpinner } from '@/Components/ToastProvider';

export default function DangerButton({
    className = '',
    disabled,
    processing = false,
    children,
    ...props
}) {
    const busy = Boolean(disabled || processing);

    return (
        <button
            {...props}
            className={
                `inline-flex h-7 items-center justify-center gap-1.5 rounded-[6px] bg-[#d92d20] px-2.5 text-[13px] font-medium text-white transition hover:bg-[#b42318] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d92d20]/25 focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50 ` +
                className
            }
            disabled={busy}
            aria-busy={busy || undefined}
        >
            {processing ? <ButtonSpinner className="h-3.5 w-3.5 text-white" /> : null}
            {children}
        </button>
    );
}
