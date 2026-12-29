# Deploy English Room on Vercel

This version runs on Next.js with a Turso database, private Vercel Blob storage and cookie-based accounts. The existing ChatGPT Site and its data are separate. No student accounts, submissions or recordings have been copied into this repository.

## First deployment

1. Import this repository into Vercel. Choose Next.js, root `./`, and keep the repository build settings. Deploy the `main` branch.
2. Open the created project's Storage tab. Connect a new Turso database through the Marketplace integration. Make `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` available to the production environment.
3. Create and connect a **private** Vercel Blob store. Configure `BLOB_READ_WRITE_TOKEN` for production, or the supported store ID and Vercel OIDC credentials. Public stores are not suitable for learner recordings.
4. In Settings → Environment Variables, add `TEACHER_USERNAME` (for example `teacher`) and `TEACHER_SETUP_CODE`, a private random code at least 24 characters long. Keep the code in a password manager. Do not commit it or share it with learners.
5. Optionally add `OPENAI_API_KEY` for AI Writing feedback. This is a server-only variable.
6. Redeploy after connecting storage and setting variables. The build applies the numbered SQL migrations once and verifies their checksums.
7. Open `/login`, choose Teacher setup, and register the reserved teacher username using the private code. Learners use Create student account and select their own usernames and passwords.

An initial deployment without a database can build successfully, but account actions stay disabled until configuration and redeployment. A SQLite file is supported for local development only; production requires durable remote storage.

## Verify before inviting learners

Use two temporary accounts to verify separate progress and Writing saves. Record and replay Speaking on a phone, including after signing out and back in. Check portfolio export, checkpoint tests, five-attempt limits and certificates. Real Vercel database and Blob operations require these services to be connected; local tests alone cannot verify their credentials or availability.

The maximum saved Speaking recording is 4 MiB to leave room for multipart overhead within the server upload limit. Existing course vocabulary audio and images are restored automatically from the checked media bundle.

## Local development

Copy `.env.example` to `.env.local`, set your own development credentials, run `npm ci`, `npm run db:migrate`, then `npm run dev`. You may use a `file:` database URL locally. Never commit `.env.local`, database files, student work or private recordings.

Run `node --experimental-strip-types --test tests/*.test.ts`, `npx tsc --noEmit`, and `npm run build` before deploying changes.
