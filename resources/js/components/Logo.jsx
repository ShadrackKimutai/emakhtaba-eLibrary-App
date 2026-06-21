export default function Logo({ className = '' }) {
    return (
        <span className={`inline-flex items-center gap-2 ${className}`}>
            {/* Icon: open book with rising pages */}
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                {/* Book spine glow */}
                <rect x="15" y="8" width="2" height="18" rx="1" fill="url(#spineGrad)" />

                {/* Left page */}
                <path
                    d="M15 9 C15 9 8 10 5 13 L5 26 C5 26 9 24 15 25 L15 9Z"
                    fill="url(#leftGrad)"
                    stroke="#6366f1"
                    strokeWidth="0.5"
                    strokeLinejoin="round"
                />

                {/* Right page */}
                <path
                    d="M17 9 C17 9 24 10 27 13 L27 26 C27 26 23 24 17 25 L17 9Z"
                    fill="url(#rightGrad)"
                    stroke="#818cf8"
                    strokeWidth="0.5"
                    strokeLinejoin="round"
                />

                {/* Left page lines */}
                <line x1="8"  y1="15" x2="14" y2="14.5" stroke="#a5b4fc" strokeWidth="0.8" strokeLinecap="round" opacity="0.7" />
                <line x1="8"  y1="18" x2="14" y2="17.5" stroke="#a5b4fc" strokeWidth="0.8" strokeLinecap="round" opacity="0.7" />
                <line x1="8"  y1="21" x2="14" y2="20.5" stroke="#a5b4fc" strokeWidth="0.8" strokeLinecap="round" opacity="0.5" />

                {/* Right page lines */}
                <line x1="24" y1="15" x2="18" y2="14.5" stroke="#c7d2fe" strokeWidth="0.8" strokeLinecap="round" opacity="0.7" />
                <line x1="24" y1="18" x2="18" y2="17.5" stroke="#c7d2fe" strokeWidth="0.8" strokeLinecap="round" opacity="0.7" />
                <line x1="24" y1="21" x2="18" y2="20.5" stroke="#c7d2fe" strokeWidth="0.8" strokeLinecap="round" opacity="0.5" />

                {/* Rising spark / page-turn accent */}
                <path
                    d="M16 8 C16 8 14 5 16 3 C18 5 16 8 16 8Z"
                    fill="#f59e0b"
                    opacity="0.9"
                />
                <circle cx="16" cy="3" r="1.2" fill="#fbbf24" />

                <defs>
                    <linearGradient id="leftGrad" x1="5" y1="9" x2="15" y2="26" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="#4f46e5" />
                        <stop offset="100%" stopColor="#6366f1" />
                    </linearGradient>
                    <linearGradient id="rightGrad" x1="27" y1="9" x2="17" y2="26" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="#818cf8" />
                        <stop offset="100%" stopColor="#a5b4fc" />
                    </linearGradient>
                    <linearGradient id="spineGrad" x1="16" y1="8" x2="16" y2="26" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="#312e81" />
                        <stop offset="100%" stopColor="#4338ca" />
                    </linearGradient>
                </defs>
            </svg>

            {/* Wordmark */}
            <span className="flex flex-col leading-none">
                <span
                    style={{
                        fontFamily: 'Georgia, "Times New Roman", serif',
                        fontSize: '1.15rem',
                        fontWeight: 700,
                        letterSpacing: '-0.02em',
                        background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        backgroundClip: 'text',
                    }}
                >
                    mkataba
                </span>
                <span
                    style={{
                        fontSize: '0.52rem',
                        letterSpacing: '0.18em',
                        textTransform: 'uppercase',
                        color: '#94a3b8',
                        fontWeight: 500,
                        marginTop: '-1px',
                    }}
                >
                    eLibrary
                </span>
            </span>
        </span>
    );
}
