-- Store immutable, exam-scoped question images separately from attempt payloads.
-- Exam deletion cascades to its attachments. Existing drafts need no backfill.
create table if not exists public.exam_question_images (
  exam_id bigint not null references public.exams(id) on delete cascade,
  image_id text not null check (image_id ~ '^[a-f0-9]{64}$'),
  content bytea not null check (octet_length(content) between 1 and 5242880),
  created_at timestamptz not null default now(),
  primary key (exam_id, image_id)
);

alter table public.exam_question_images enable row level security;
revoke all on public.exam_question_images from public, anon, authenticated, service_role;
grant select, insert on public.exam_question_images to service_role;
