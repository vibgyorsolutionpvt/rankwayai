import ApplicationLogo from '@/Components/ApplicationLogo';
import BrandName from '@/Components/BrandName';

/**
 * RankwayAI lockup — RA mark + serif wordmark, same pattern as Askefy.
 */
export default function BrandLogo({ className = '', alt = 'RankwayAI' }) {
    return (
        <span
            aria-label={alt}
            role="img"
            className={`inline-flex items-center gap-2.5 leading-none text-ink ${className || 'text-[18px]'}`}
        >
            <ApplicationLogo className="h-[1.55em] w-[3.1em] shrink-0" alt="" />
            <BrandName className="brand-wordmark text-[1em] text-ink" accentClassName="text-ink" />
        </span>
    );
}
