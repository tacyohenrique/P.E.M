-- O identificador corresponde ao UUID da ETE. Nenhuma escrita na ETE.
create table public.turma_progress (
 user_id uuid primary key,
 data jsonb not null check(octet_length(data::text)<=250000),
 revision bigint not null default 1,
 updated_at timestamptz not null default now()
);
create table public.turma_essays (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null,
 theme text not null check(length(theme) between 1 and 250),
 body text not null check(length(body) between 1 and 15000),
 created_at timestamptz not null default now()
);
create index turma_essays_user on public.turma_essays(user_id,id);
create table public.turma_sessions (
 user_id uuid primary key,
 epoch uuid not null default gen_random_uuid()
);
alter table public.turma_progress enable row level security;
alter table public.turma_essays enable row level security;
alter table public.turma_sessions enable row level security;
revoke all on public.turma_progress,public.turma_essays,public.turma_sessions from public,anon,authenticated;
grant select,insert,update,delete on public.turma_progress,public.turma_essays,public.turma_sessions to service_role;
