/**
 * RankwayAI mark — wide RA badge with separate letters, same artwork as the favicon.
 */
export default function ApplicationLogo({ className = '', alt = 'RankwayAI', ...props }) {
    return (
        <svg
            {...props}
            className={className}
            viewBox="0 0 80 40"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            role="img"
            aria-label={alt}
        >
            <rect width="80" height="40" rx="10" fill="#2563EB" />
            <path
                d="M16.2 29.3V10.9"
                stroke="#fff"
                strokeWidth="3.25"
                strokeLinecap="round"
            />
            <path
                d="M16.2 10.9h8.15c3.45 0 5.55 2 5.55 4.75s-2.1 4.75-5.55 4.75H16.2"
                stroke="#fff"
                strokeWidth="3.25"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <path
                d="M22.7 20.4 30.15 29.3"
                stroke="#fff"
                strokeWidth="3.25"
                strokeLinecap="round"
            />
            <path
                d="M42.1 29.3 51.35 10.55 60.6 29.3"
                stroke="#fff"
                strokeWidth="3.25"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <path
                d="M45.55 22.55h11.6"
                stroke="#BFDBFE"
                strokeWidth="2.45"
                strokeLinecap="round"
            />
        </svg>
    );
}
