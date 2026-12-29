# AI Virtual Film Studio

A responsive virtual-production workspace by Digital Business AI Technologies.

## Current working foundation
- Responsive React + TypeScript + Vite studio interface.
- Browser camera preview and local MediaRecorder recording where supported.
- Firebase email/password authentication when Firebase is configured.
- New customer registrations are created with `status: "pending"`.
- Studio workspace is locked until a trusted owner activates the account.
- Cloudflare Worker static-asset deployment configuration.

## Important product status
The current repository is an early commercial foundation, not yet a complete AI film-rendering product. AI background segmentation/replacement, costumes, character generation, 3D prop rendering, timeline editing, cloud media storage, GPU rendering, project sync, and an in-app owner console still require implementation. Do not advertise these as operational until their integrations are deployed and tested. The browser recorder does not guarantee native 4K/8K output.

## Stack
- React + TypeScript + Vite
- Firebase Authentication + Firestore (optional until configured)
- Cloudflare Workers static assets
- Future: Cloudflare R2, Queues, and an on-demand GPU/FFmpeg rendering service

## Local development
1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and fill in Firebase web-app settings if using Firebase.
4. Run `npm run dev`.

## Build
`npm run build`

## Cloudflare Worker deployment
The repository includes `wrangler.jsonc` and a GitHub Actions workflow. Add these two repository Actions secrets before automatic deployment can run:
- `CLOUDFLARE_API_TOKEN` — a token with permission to deploy Workers.
- `CLOUDFLARE_ACCOUNT_ID` — the Cloudflare account ID.

After both secrets are configured, every successful push to `main` builds the app and deploys the `dist` directory to the Worker named `ai-virtual-film-studio`. If either secret is missing, the workflow still builds but skips deployment.

## Firebase customer access setup
1. Create a dedicated Firebase project for this studio.
2. Enable Authentication > Sign-in method > Email/Password.
3. Create a Firestore database.
4. Publish `firebase/firestore.rules`.
5. Add all `VITE_FIREBASE_*` values from `.env.example` to the build environment and redeploy.

New customer profiles are created with `status: "pending"`. The browser cannot change the status field. For the current manual-approval MVP, the owner must verify payment and change that user's `users/{uid}.status` field to `active` using the trusted Firebase Console. Use `suspended` or `expired` to pause/restrict access. Do not let customers edit these fields.

For an in-app admin console, use a trusted server-side endpoint and Firebase Admin SDK/custom claims. Never put service-account credentials or admin secrets in frontend code or GitHub source files.

## Security
- Customer profile reads are restricted to the signed-in owner of that profile.
- Customer signup can only create a pending customer profile.
- Customers cannot modify account status, subscription records, or usage/credit records.
- Project access is owner-scoped.
- API provider credentials and service-account credentials must remain server-side.

## Resolution note
The capture target depends on the device camera, browser, codecs, and connected rendering infrastructure. Selecting 4K or 8K in a UI does not itself produce native 4K/8K footage.
