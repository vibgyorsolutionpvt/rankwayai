import { ButtonSpinner } from '@/Components/ToastProvider';

export default function PrimaryButton({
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
                `inline-flex h-7 items-center justify-center gap-1.5 rounded-[6px] bg-[#202020] px-2.5 text-[13px] font-medium text-white transition hover:bg-black focus:outline-none focus-visible:ring-2 focus-visible:ring-[#202020]/25 focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50 ` +
                className
            }
            disabled={busy}
            aria-busy={busy || undefined}
        >
            {processing ? <ButtonSpinner /> : null}
            {children}
        </button>
    );
}
