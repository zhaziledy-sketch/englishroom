# English Room · Interactive English Practice

An English practice course with 15 themed lessons, Reading, Listening, Speaking, Writing, vocabulary with audio, grammar practice, checkpoint tests and a course certificate.

## Runtime

Next.js and TypeScript, Turso/libSQL for persistent work, private Vercel Blob for Speaking, and server-verified teacher/student accounts. Optional AI Writing feedback uses a server-side OpenAI API key.

See [VERCEL_MIGRATION.md](VERCEL_MIGRATION.md) for deployment and account setup. Storage and private environment variables must be configured before learners can save work. No live student data or secrets are included. The original ChatGPT Site remains separate.

## Development

Install locked dependencies with `npm ci`. Copy `.env.example` to `.env.local`, configure development storage, run `npm run db:migrate`, and start `npm run dev`.

Checks:

```sh
node --experimental-strip-types --test tests/*.test.ts
npx tsc --noEmit
npm run build
```

## Course media

All 675 audio files and original illustrations from course version 9dcc78f are included in the versioned `course-media/` bundle. Installation, build and development commands restore missing files into `public/`. Parts and extracted files are verified with SHA-256 checksums. Existing local media edits are preserved.

After editing or adding media, run `node scripts/package-course-media.mjs`, then commit the updated `course-media/` files.
