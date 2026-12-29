# Vercel migration status

The repository contains the application source and its course media, not a live database or a Vercel deployment.

Before publishing a complete working version on Vercel:

1. Prepare a supported Next.js server build in a separate migration branch. The current build is configured for Vinext and Cloudflare Workers.
2. Replace platform-provided sign-in with verified server-side authentication and explicit teacher/student roles. Do not trust client-supplied `oai-authenticated-*` headers outside ChatGPT Sites.
3. Adapt the D1 database calls to the selected database and apply the SQL schema. Keep student data outside Git.
4. Connect private object storage for Speaking, keeping owner checks, MIME validation and audio range playback.
5. Configure the Writing API key as a server-side secret. Never expose it in browser code.
6. Test Writing saves and feedback, Speaking recordings, five-attempt budgets, portfolio export, tests and certificates in a test deployment before moving real users.

No live student information or secrets are included. The example teacher address and Site project ID are placeholders. Configure them privately for a new deployment.
