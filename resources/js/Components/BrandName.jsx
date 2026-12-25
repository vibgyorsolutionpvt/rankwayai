/**
 * RankwayAI wordmark.
 */
export default function BrandName({ className = '', accentClassName = 'text-ink' }) {
    return (
        <span className={`font-brand font-semibold tracking-[-0.02em] ${className}`}>
            Rankway
            <span className={accentClassName}>AI</span>
        </span>
    );
}
