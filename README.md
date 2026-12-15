This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Capacitor and OAuth app links

The native projects load the deployed Next.js app remotely because the app uses server-rendered routes. `capacitor.config.ts` defaults to `https://ayokah.co.uk`; set `CAPACITOR_SERVER_URL` to another HTTPS deployment when preparing a staging build.

After changing native configuration, run `pnpm exec cap sync`, then open the project with `pnpm exec cap open ios` or `pnpm exec cap open android`.

For Universal Links and Android App Links to verify in production:

- Set `APPLE_TEAM_ID` and `ANDROID_SIGNING_CERT_SHA256` in the Next.js deployment environment. Android accepts comma-separated SHA-256 fingerprints; include every certificate used to sign installed APKs (for example, direct-release and Play App Signing certificates). The app serves the association files at `/.well-known/apple-app-site-association` and `/.well-known/assetlinks.json`.
- Confirm those endpoints return HTTP 200 after deployment. The exact `/callback` path is an app-link fallback; OAuth providers should use the provider-specific callback URLs below.
- Find the Apple Team ID in the Apple Developer account membership details, and enable the **Associated Domains** capability for bundle ID `co.uk.ayokah.mobile`. Find the production Android SHA-256 fingerprint in Play Console under **App integrity**; `./gradlew signingReport` can provide the local debug certificate fingerprint.
- Register `https://ayokah.co.uk/callback/google` and `https://ayokah.co.uk/callback/linkedin` as the provider redirect URIs, and configure those exact URLs as `GOOGLE_REDIRECT_URI` and `LINKEDIN_REDIRECT_URI` in the backend.
- Use the matching Apple Team ID and signing certificate for the published app. Rebuild and reinstall the native app after changing its associated-domain entitlement or Android manifest.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
