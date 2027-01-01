interface ProviderLogoProps {
  size?: number;
}

export function GoogleLogo({ size = 20 }: ProviderLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      role="img"
      aria-label="Google"
    >
      <path
        fill="#4285F4"
        d="M43.6 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11c-.5 2.7-2 5-4.3 6.5v5.5h7c4.1-3.8 6.4-9.4 6.4-16z"
      />
      <path
        fill="#34A853"
        d="M24 44c5.8 0 10.7-1.9 14.3-5.2l-7-5.5c-1.9 1.3-4.3 2.1-7.3 2.1-5.6 0-10.4-3.8-12.1-8.9H4.7v5.7C8.3 37.2 15.6 44 24 44z"
      />
      <path
        fill="#FBBC05"
        d="M11.9 26.5a12 12 0 0 1 0-7V13.8H4.7a20 20 0 0 0 0 18.4l7.2-5.7z"
      />
      <path
        fill="#EA4335"
        d="M24 10.6c3.2 0 6 1.1 8.2 3.2l6.2-6.2C34.7 4.1 29.8 2 24 2 15.6 2 8.3 6.8 4.7 13.8l7.2 5.7c1.7-5.1 6.5-8.9 12.1-8.9z"
      />
    </svg>
  );
}

interface ProviderLogoProps {
  size?: number;
}

export function LinkedInLogo({ size = 22 }: ProviderLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      role="img"
      aria-label="LinkedIn"
    >
      <path
        fill="#0A66C2"
        d="M22.23 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0h.01z"
      />
      <path
        fill="#fff"
        d="M7.12 20.45H3.56V9h3.56v11.45zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM20.45 20.45H16.9v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.44-2.14 2.94v5.67H9.36V9h3.41v1.56h.05c.47-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28z"
      />
    </svg>
  );
}

export function AppleLogo({ size = 20 }: ProviderLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      role="img"
      aria-label="Apple"
      fill="currentColor"
    >
      <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.38.07 2.35.75 3.16.8 1.2-.24 2.34-.92 3.62-.84 1.54.07 2.69.73 3.47 1.85-3.17 1.9-2.42 6.08.49 7.25-.57 1.49-1.32 2.98-2.74 3.91zM12.03 7.25C11.88 5.43 13.3 3.92 15.05 3.75c.2 2.1-1.96 3.8-3.02 3.5z" />
    </svg>
  );
}
