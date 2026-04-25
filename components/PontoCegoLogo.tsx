interface PontoCegoLogoProps {
  className?: string;
}

export function PontoCegoLogo({ className = "" }: PontoCegoLogoProps) {
  return (
    <svg
      viewBox="0 0 72 72"
      aria-hidden="true"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="pontocego-owl-light" x1="14" y1="12" x2="58" y2="59" gradientUnits="userSpaceOnUse">
          <stop stopColor="var(--logo-owl-top)" />
          <stop offset="1" stopColor="var(--logo-owl-bottom)" />
        </linearGradient>
        <linearGradient id="pontocego-accent" x1="12" y1="20" x2="60" y2="56" gradientUnits="userSpaceOnUse">
          <stop stopColor="var(--logo-accent-top)" />
          <stop offset="1" stopColor="var(--logo-accent-bottom)" />
        </linearGradient>
      </defs>

      <circle cx="36" cy="37" r="24.5" stroke="url(#pontocego-owl-light)" strokeWidth="3.8" />

      <path
        d="M18 27.8C21.7 20.4 28.1 16.6 36 16.6C43.8 16.6 50.3 20.4 54 27.8"
        stroke="url(#pontocego-owl-light)"
        strokeWidth="3.8"
        strokeLinecap="round"
      />

      <path
        d="M16.2 20.8C12.4 23.6 10 27.9 9.2 33"
        stroke="url(#pontocego-owl-light)"
        strokeWidth="3.8"
        strokeLinecap="round"
      />
      <path
        d="M55.8 20.8C59.6 23.6 62 27.9 62.8 33"
        stroke="url(#pontocego-owl-light)"
        strokeWidth="3.8"
        strokeLinecap="round"
      />

      <path
        d="M18.8 27.5C20.6 23.2 24.2 20 29.4 18.6L33.2 21.6H38.8L42.6 18.6C47.8 20 51.4 23.2 53.2 27.5C50.8 26.3 48.4 25.7 45.8 25.7C42.9 25.7 40.6 26.3 39 27.2H33C31.4 26.3 29.1 25.7 26.2 25.7C23.6 25.7 21.2 26.3 18.8 27.5Z"
        fill="url(#pontocego-owl-light)"
      />

      <circle cx="13.1" cy="36.4" r="6.1" fill="url(#pontocego-accent)" />
      <circle cx="58.9" cy="36.4" r="6.1" fill="url(#pontocego-accent)" />
      <path d="M9.5 30.8L7.8 41.4" stroke="url(#pontocego-owl-light)" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M62.5 30.8L64.2 41.4" stroke="url(#pontocego-owl-light)" strokeWidth="3.4" strokeLinecap="round" />

      <circle cx="27.2" cy="37" r="9.6" fill="white" stroke="url(#pontocego-owl-light)" strokeWidth="3.4" />
      <circle cx="44.8" cy="37" r="9.6" fill="white" stroke="url(#pontocego-owl-light)" strokeWidth="3.4" />

      <circle cx="27.6" cy="37.2" r="3.6" fill="url(#pontocego-accent)" />
      <circle cx="44.4" cy="37.2" r="3.6" fill="url(#pontocego-accent)" />
      <circle cx="29.1" cy="35.8" r="1.2" fill="var(--logo-spark)" />
      <circle cx="45.9" cy="35.8" r="1.2" fill="var(--logo-spark)" />

      <path d="M36 42.8L39.3 48.1L36 52.5L32.7 48.1L36 42.8Z" fill="url(#pontocego-accent)" />
      <path
        d="M23.2 51.3C26.2 54.5 30.6 56.3 36 56.3C41.4 56.3 45.8 54.5 48.8 51.3"
        stroke="url(#pontocego-owl-light)"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    </svg>
  );
}