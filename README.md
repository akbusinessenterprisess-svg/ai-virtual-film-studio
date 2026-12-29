# AI Virtual Film Studio

A cloud-first virtual production workspace by Digital Business AI Technologies.

## MVP status
This repository contains the web application foundation: responsive dashboard, studio navigation, project workspace shell, camera preview/recording, and deployment scaffolding. AI transformations, cloud rendering, Android packaging, desktop packaging, and native 8K capture are planned integrations—not yet implemented.

## Stack
- React + TypeScript + Vite
- Firebase Authentication and Firestore (optional until configured)
- Cloudflare Pages for hosting
- Cloudflare Worker API scaffold
- Cloudflare R2 and GPU rendering are future integrations

## Local development
1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and fill in Firebase web-app settings if using Firebase.
4. Run `npm run dev`.

## Build
`npm run build`

## Deploy
Connect this repository to Cloudflare Pages:
- Build command: `npm run build`
- Build output directory: `dist`
- Node version: 20+

Set the environment variables from `.env.example` in the Cloudflare Pages project.

## Security
Never commit API keys, service-account JSON, R2 secrets, or GPU provider credentials. AI provider credentials must remain server-side.

## Resolution note
The interface can select 1080p, 4K, and 8K as intended export targets. Actual capture/export availability depends on camera hardware, browser support, codecs, and a future rendering backend. The current browser recorder does not guarantee native 4K/8K output.

## Paid SaaS foundation
The application includes an optional Firebase Authentication gate. When Firebase web configuration is supplied, customers can register/sign in with email and password. When configuration is absent, the dashboard remains in clearly labelled demo mode.

Before enabling customer accounts:
1. Create a dedicated Firebase project for this studio.
2. Enable Authentication > Sign-in method > Email/Password.
3. Create a Firestore database.
4. Publish `firebase/firestore.rules`.
5. Add the `VITE_FIREBASE_*` web app settings as Cloudflare Worker/Pages build environment variables and redeploy.

Customer profile documents are self-owned. Subscription and usage documents are client read-only; payment status and credit balances must be written by a trusted server-side payment webhook, never by the browser. Admin privileges must be assigned through Firebase custom claims using a trusted Admin SDK process, not by a user-editable profile field.

This is the account-access foundation only. Subscription checkout, payment verification, project cloud sync, media uploads, and GPU/AI job processing still need implementation.
