import { ButtonSpinner } from '@/Components/ToastProvider';
import { forwardRef } from 'react';

const SecondaryButton = forwardRef(function SecondaryButton(
    { type = 'button', className = '', disabled, processing = false, ghost = false, children, ...props },
    ref,
) {
    const busy = Boolean(disabled || processing);

    return (
        <button
            {...props}
            ref={ref}
            type={type}
            className={
                (ghost
                    ? `inline-flex h-7 items-center justify-center gap-1.5 rounded-[6px] border border-transparent bg-transparent px-2 text-[13px] font-medium text-[#5f6570] transition hover:bg-[#f0f1f3] hover:text-[#202020] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#202020]/15 disabled:pointer-events-none disabled:opacity-50 `
                    : `inline-flex h-7 items-center justify-center gap-1.5 rounded-[6px] border border-[#e4e4e7] bg-white px-2.5 text-[13px] font-medium text-[#202020] transition hover:bg-[#f5f5f6] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#202020]/15 disabled:pointer-events-none disabled:opacity-50 `) +
                className
            }
            disabled={busy}
            aria-busy={busy || undefined}
        >
            {processing ? <ButtonSpinner className="h-3.5 w-3.5 text-[#202020]" /> : null}
            {children}
        </button>
    );
});

export default SecondaryButton;
