-- SkillLearn practical portfolio backend schema (Supabase/PostgreSQL)
-- Apply only after migrating authentication from the localStorage prototype to Supabase Auth.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Learner',
  username text unique,
  created_at timestamptz not null default now()
);

create table if not exists public.challenge_submissions (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references auth.users(id) on delete cascade,
  course_name text not null,
  module_name text not null,
  lesson_name text not null,
  brief text not null,
  learner_response text not null,
  evidence_path text,
  evidence_filename text,
  status text not null default 'submitted' check (status in ('submitted','reviewed','needs_revision')),
  quiz_question text,
  quiz_passed boolean not null default false,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.submission_feedback (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.challenge_submissions(id) on delete cascade,
  instructor_id uuid not null references auth.users(id) on delete restrict,
  feedback text not null check (char_length(trim(feedback)) >= 10),
  rubric jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists challenge_submissions_learner_idx on public.challenge_submissions(learner_id, submitted_at desc);
create index if not exists challenge_submissions_status_idx on public.challenge_submissions(status, submitted_at desc);
create index if not exists submission_feedback_submission_idx on public.submission_feedback(submission_id, created_at desc);

alter table public.profiles enable row level security;
alter table public.challenge_submissions enable row level security;
alter table public.submission_feedback enable row level security;

-- Learners may read/update only their own profile.
create policy "profiles read own" on public.profiles for select using (auth.uid() = id);
create policy "profiles insert own" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles update own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

-- Learners may create and read their own submissions; instructor review access must be
-- granted through a verified instructor role/claim before production deployment.
create policy "learner reads own submissions" on public.challenge_submissions for select using (auth.uid() = learner_id);
create policy "learner submits own work" on public.challenge_submissions for insert with check (auth.uid() = learner_id);
-- Do not grant client-side updates to status/feedback fields. Add a narrowly scoped update policy
-- or server endpoint for draft edits after defining the allowed columns and status transitions.
create policy "learner reads feedback on own work" on public.submission_feedback for select using (
  exists (select 1 from public.challenge_submissions s where s.id = submission_id and s.learner_id = auth.uid())
);

-- IMPORTANT: do not enable broad instructor policies until instructor roles are verified server-side.
-- Store uploaded evidence in a private Supabase Storage bucket and save only its storage path here.


-- Course completion, notification and support records. Apply after Supabase Auth migration.
create table if not exists public.course_progress (
  learner_id uuid not null references auth.users(id) on delete cascade,
  course_slug text not null,
  completed_lessons integer[] not null default '{}',
  current_lesson integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (learner_id, course_slug)
);
create table if not exists public.learning_notifications (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references auth.users(id) on delete cascade,
  title text not null, message text not null, target_path text not null default 'notifications.html',
  notification_type text not null default 'info', read_at timestamptz, created_at timestamptz not null default now()
);
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references auth.users(id) on delete cascade,
  subject text not null check (char_length(trim(subject)) >= 4),
  category text not null, details text not null check (char_length(trim(details)) >= 20),
  status text not null default 'open' check (status in ('open','in_progress','resolved','closed')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.course_certificates (
  id uuid primary key default gen_random_uuid(),
  verification_code text not null unique,
  learner_id uuid not null references auth.users(id) on delete restrict,
  course_slug text not null, learner_name_snapshot text not null,
  assessment_average numeric(5,2) not null check (assessment_average >= 80),
  completed_challenges integer not null, required_challenges integer not null,
  reviewed_project_submission_id uuid references public.challenge_submissions(id) on delete set null,
  issued_at timestamptz not null default now(), revoked_at timestamptz
);
create index if not exists notifications_learner_unread_idx on public.learning_notifications(learner_id, read_at, created_at desc);
create index if not exists support_tickets_learner_idx on public.support_tickets(learner_id, created_at desc);
create index if not exists certificates_verification_idx on public.course_certificates(verification_code) where revoked_at is null;

alter table public.course_progress enable row level security;
alter table public.learning_notifications enable row level security;
alter table public.support_tickets enable row level security;
alter table public.course_certificates enable row level security;
create policy "learner manages own progress" on public.course_progress for all using (auth.uid() = learner_id) with check (auth.uid() = learner_id);
create policy "learner reads own notifications" on public.learning_notifications for select using (auth.uid() = learner_id);
create policy "learner marks own notifications read" on public.learning_notifications for update using (auth.uid() = learner_id) with check (auth.uid() = learner_id);
create policy "learner creates own support tickets" on public.support_tickets for insert with check (auth.uid() = learner_id);
create policy "learner reads own support tickets" on public.support_tickets for select using (auth.uid() = learner_id);
create policy "learner reads own certificates" on public.course_certificates for select using (auth.uid() = learner_id);
-- Public verification must be exposed only through a narrow server-side RPC that returns
-- non-sensitive certificate facts by verification_code; do not grant public table SELECT.


-- Video learning: apply only after Supabase Auth is active and admin identities are seeded.
-- Keep admin membership separate from editable learner profiles so learners cannot grant themselves admin.
create table if not exists public.skilllearn_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.course_videos (
  id uuid primary key default gen_random_uuid(),
  course_slug text not null,
  lesson_slug text not null,
  lesson_title text not null,
  provider text not null check (provider in ('cloudflare_stream','bunny_stream','mux','other')),
  provider_asset_id text not null,
  playback_url text,
  poster_url text,
  duration_seconds integer check (duration_seconds is null or duration_seconds >= 0),
  status text not null default 'draft' check (status in ('draft','processing','published','failed','archived')),
  download_approved boolean not null default false,
  download_asset_id text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(course_slug, lesson_slug)
);

create table if not exists public.course_video_captions (
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references public.course_videos(id) on delete cascade,
  language_code text not null,
  label text not null,
  caption_asset_id text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  unique(video_id, language_code)
);

create table if not exists public.lesson_video_progress (
  learner_id uuid not null references auth.users(id) on delete cascade,
  video_id uuid not null references public.course_videos(id) on delete cascade,
  position_seconds integer not null default 0 check (position_seconds >= 0),
  duration_seconds integer check (duration_seconds is null or duration_seconds >= 0),
  updated_at timestamptz not null default now(),
  primary key (learner_id, video_id)
);

-- SECURITY DEFINER avoids recursive RLS evaluation when policies check admin membership.
create or replace function public.is_skilllearn_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (select 1 from public.skilllearn_admins a where a.user_id = auth.uid());
$$;
revoke all on function public.is_skilllearn_admin() from public;
grant execute on function public.is_skilllearn_admin() to authenticated;

alter table public.skilllearn_admins enable row level security;
alter table public.course_videos enable row level security;
alter table public.course_video_captions enable row level security;
alter table public.lesson_video_progress enable row level security;

-- No client insert/update/delete policy is provided for skilllearn_admins: seed this table
-- through a trusted server/admin SQL session only. Admin policies are checked server-side by RLS.
create policy "admins read admin roster" on public.skilllearn_admins for select
  using (public.is_skilllearn_admin());
create policy "learners read published videos" on public.course_videos for select
  using (status = 'published' and auth.uid() is not null);
create policy "admins manage course videos" on public.course_videos for all
  using (public.is_skilllearn_admin())
  with check (public.is_skilllearn_admin());
create policy "learners read captions for published videos" on public.course_video_captions for select
  using (exists (select 1 from public.course_videos v where v.id = video_id and v.status = 'published' and auth.uid() is not null));
create policy "admins manage video captions" on public.course_video_captions for all
  using (public.is_skilllearn_admin())
  with check (public.is_skilllearn_admin());
create policy "learners manage own video progress" on public.lesson_video_progress for all
  using (auth.uid() = learner_id) with check (auth.uid() = learner_id);

create index if not exists course_videos_status_idx on public.course_videos(status, course_slug, lesson_slug);
create index if not exists course_video_captions_video_idx on public.course_video_captions(video_id);
create index if not exists lesson_video_progress_updated_idx on public.lesson_video_progress(learner_id, updated_at desc);

-- Monetisation foundation (PROPOSED, NOT CONNECTED): do not enable checkout until a
-- trusted payment provider, server-side webhook verification, pricing, and terms are approved.
-- Client-side localStorage is not proof of payment or entitlement.
create table if not exists public.course_products (
  course_slug text primary key,
  title text not null,
  is_active boolean not null default false,
  currency_prices jsonb not null default '{}'::jsonb,
  access_duration_days integer check (access_duration_days is null or access_duration_days > 0),
  certificate_included boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.course_purchases (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references auth.users(id) on delete cascade,
  course_slug text not null references public.course_products(course_slug),
  currency char(3) not null,
  amount_minor bigint not null check (amount_minor >= 0),
  status text not null default 'pending' check (status in ('pending','paid','failed','refunded','cancelled')),
  provider text,
  provider_reference text unique,
  paid_at timestamptz,
  access_until timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.skilllearn_subscriptions (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references auth.users(id) on delete cascade,
  plan text not null check (plan in ('monthly','annual')),
  currency char(3) not null,
  amount_minor bigint not null check (amount_minor >= 0),
  status text not null default 'pending' check (status in ('pending','active','past_due','cancelled','expired','refunded')),
  provider text,
  provider_reference text unique,
  period_start timestamptz,
  period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.course_products enable row level security;
alter table public.course_purchases enable row level security;
alter table public.skilllearn_subscriptions enable row level security;

-- Public catalogue may read only active products. Only trusted admins can configure prices.
create policy "public read active course products" on public.course_products for select
  using (is_active = true);
create policy "admins manage course products" on public.course_products for all
  using (public.is_skilllearn_admin()) with check (public.is_skilllearn_admin());
-- Learners may inspect their own records, but browser clients cannot create/mark paid records.
create policy "learners read own course purchases" on public.course_purchases for select
  using (auth.uid() = learner_id);
create policy "admins read course purchases" on public.course_purchases for select
  using (public.is_skilllearn_admin());
create policy "learners read own subscriptions" on public.skilllearn_subscriptions for select
  using (auth.uid() = learner_id);
create policy "admins read subscriptions" on public.skilllearn_subscriptions for select
  using (public.is_skilllearn_admin());
-- Intentionally no client insert/update/delete policies for purchase or subscription records.
-- A trusted server endpoint/webhook must validate provider signatures and write verified outcomes.

create index if not exists course_purchases_learner_status_idx on public.course_purchases(learner_id, status, access_until);
create index if not exists skilllearn_subscriptions_learner_period_idx on public.skilllearn_subscriptions(learner_id, status, period_end);
