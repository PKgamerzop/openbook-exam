# Architecture

OpenBook uses a React and TypeScript browser app, a Node.js 24 and TypeScript API built with Fastify, and Supabase for Postgres, Auth, and private PDF Storage. The API owns authorization and access to the Supabase service key. The browser never receives that key.

## Request flow

The frontend submits username/password to `POST /api/login`. The API resolves usernames to Supabase Auth emails, signs in with Supabase, and stores the access token in an HTTP-only, SameSite Strict cookie. Protected routes validate that token with Supabase Auth and load the caller's profile and role. Mutations require the OpenBook request header and pass origin checks.

The database stores UUID identities and relationships. Numeric `api_id` values are exposed where the existing frontend expects numeric IDs. Every exam and reference route checks course ownership, enrolment, assignment, attempt state, or result release before returning data.

## Exams

Lecturers create courses, enroll students into course sections A–D, and create drafts. Students can self-register with a student-only role and wait for lecturer enrollment. Lecturers can assign individuals or whole sections, then publish validated, frozen revisions containing MCQ, numerical, and written questions. Students can start or resume an assigned attempt, save answers and scratchpad notes, and submit before the server-enforced deadline. MCQs are scored automatically; numerical and written answers are stored for lecturer grading. Manual marks and feedback are kept in a private sub-object within the attempt JSON and are removed from student attempt responses. Results remain hidden until the lecturer releases them after the exam closes, attempts are finalized, and every manual question is graded.

AI question drafting is optional and uses lecturer-supplied topic, objective, difficulty, context, and target skill only. The Gemini key stays in the Node service environment. Generated question text is validated and returned as a draft; it is not saved or published until the lecturer explicitly adds and reviews it.

Question text uses explicit LaTeX delimiters (`\(...\)` for inline and `\[...\]` for display math). KaTeX renders locally with external commands disabled. Existing plain-text drafts need no changes. The question image upload API checks exam ownership and editability, validates still PNG, JPEG and WebP inputs up to 5 MiB and 16 megapixels, and normalizes them to WebP. Image bytes are kept in a private, service-role-only PostgreSQL table, separate from the draft and attempt responses. Exam question JSON stores at most four image IDs and descriptions per question. Content-addressed images are immutable and shared between draft and published versions within an exam. Uploads remain until the exam is deleted, when the foreign key cascades. No existing records need backfilling. Apply the additive migration before deploying the new API. The previous API remains compatible with old plain-text exams during rollback. Keep the new table and published attachment data for recovery.

Students can fetch a published attachment only with exam assignment and an active attempt, or with their own finalized attempt and released results. Lecturers can access attachments for their own exams. Image inspection uses an in-page dialog to preserve the existing exam fullscreen session, answer state and reference layout. [Engineering issue #87](https://github.com/PKgamerzop/openbook-exam/issues/87).

Reference search, PDF controls, and exam utilities use non-modal floating windows within the browser viewport. Pointer and keyboard controls move and resize each window independently. Only window geometry is persisted in browser local storage, and restored dimensions are constrained to the current viewport. The PDF reader stays docked and answer, scratchpad, and reference authorization continue through the existing API. [Engineering issue #89](https://github.com/PKgamerzop/openbook-exam/issues/89).

## PDF references

Lecturers upload versioned PDFs up to the configured size limit to the private `exam-pdfs` bucket. The API verifies the PDF, extracts page text, and stores page-level search content. Only the owning lecturer or an eligible assigned student can search, list, or request a short-lived signed viewing URL. Students can save page bookmarks and pins against authorized references.

## Supabase security

Apply SQL migrations in order from `supabase/migrations`. Database tables have row-level security enabled and are restricted to the server-side service role; authorization is enforced in the API. Keep `SUPABASE_SECRET_KEY` only in the backend environment. Keep the bucket private and do not add public read policies. See [Supabase setup](../supabase/README.md).

## Local development

Run the React development server and the Node API separately. Configure `FRONTEND_ORIGIN`, `SUPABASE_URL`, and `SUPABASE_SECRET_KEY` in `backend/.env`. The API is available at `http://127.0.0.1:8000`; the frontend is served by Vite on port 5173 by default.
