-- OpenFitnessPal — initial schema + Row-Level Security.
--
-- Every table is scoped to the authenticated user via `user_id = auth.uid()`.
-- JSON blobs (nutrition, ingredients, items, servings) are stored as TEXT so
-- they round-trip byte-for-byte with the on-device SQLite rows the client
-- pushes up. Run this in the Supabase SQL editor (or `supabase db push`).

-- ------------------------------------------------------------------ profiles
create table if not exists public.profiles (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- -------------------------------------------------------------- diary_entries
create table if not exists public.diary_entries (
  id                  text primary key,
  user_id             uuid not null references auth.users(id) on delete cascade,
  date                text not null,
  meal                text not null,
  food_id             text not null,
  name                text not null,
  brand               text,
  serving_description text not null,
  quantity            double precision not null,
  nutrition           text not null,
  source              text not null,
  created_at          bigint not null
);
create index if not exists diary_entries_user_date on public.diary_entries(user_id, date);

-- ----------------------------------------------------------- exercise_entries
create table if not exists public.exercise_entries (
  id              text primary key,
  user_id         uuid not null references auth.users(id) on delete cascade,
  date            text not null,
  type            text not null,
  name            text not null,
  duration_min    double precision,
  calories_burned double precision,
  sets            integer,
  reps            integer,
  weight_kg       double precision,
  created_at      bigint not null
);
create index if not exists exercise_entries_user_date on public.exercise_entries(user_id, date);

-- ------------------------------------------------------------- weight_entries
create table if not exists public.weight_entries (
  id         text primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  date       text not null,
  weight_kg  double precision not null,
  created_at bigint not null
);

-- -------------------------------------------------------- measurement_entries
create table if not exists public.measurement_entries (
  id         text primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  date       text not null,
  key        text not null,
  value_cm   double precision not null,
  created_at bigint not null
);

-- -------------------------------------------------------------- water_entries
create table if not exists public.water_entries (
  id         text primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  date       text not null,
  amount_ml  double precision not null,
  created_at bigint not null
);

-- --------------------------------------------------------------- custom_foods
create table if not exists public.custom_foods (
  id                   text primary key,
  user_id              uuid not null references auth.users(id) on delete cascade,
  name                 text not null,
  brand                text,
  barcode              text,
  serving_description  text not null,
  serving_weight_grams double precision,
  nutrition            text not null,
  servings             text,
  created_at           bigint not null
);

-- -------------------------------------------------------------------- recipes
create table if not exists public.recipes (
  id          text primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  name        text not null,
  servings    double precision not null,
  ingredients text not null,
  created_at  bigint not null
);

-- ---------------------------------------------------------------- saved_meals
create table if not exists public.saved_meals (
  id         text primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  name       text not null,
  items      text not null,
  created_at bigint not null
);

-- ------------------------------------------------------------------------ RLS
do $$
declare
  t text;
  tables text[] := array[
    'profiles','diary_entries','exercise_entries','weight_entries',
    'measurement_entries','water_entries','custom_foods','recipes','saved_meals'
  ];
begin
  foreach t in array tables loop
    execute format('alter table public.%I enable row level security;', t);
    execute format('drop policy if exists "own_rows_select" on public.%I;', t);
    execute format('drop policy if exists "own_rows_insert" on public.%I;', t);
    execute format('drop policy if exists "own_rows_update" on public.%I;', t);
    execute format('drop policy if exists "own_rows_delete" on public.%I;', t);
    execute format('create policy "own_rows_select" on public.%I for select using (auth.uid() = user_id);', t);
    execute format('create policy "own_rows_insert" on public.%I for insert with check (auth.uid() = user_id);', t);
    execute format('create policy "own_rows_update" on public.%I for update using (auth.uid() = user_id) with check (auth.uid() = user_id);', t);
    execute format('create policy "own_rows_delete" on public.%I for delete using (auth.uid() = user_id);', t);
  end loop;
end $$;
