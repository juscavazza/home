-- Alencar's Home — banco no Supabase (já aplicado no projeto xhmiiwtgnjnjfsjygfmp)
create table if not exists public.home_docs (
  col text not null,
  id text not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid(),
  primary key (col, id)
);
create table if not exists public.home_membros (
  email text primary key
);
alter table public.home_docs enable row level security;
alter table public.home_membros enable row level security;

create or replace function public.is_home_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.home_membros where email = lower(auth.jwt() ->> 'email'))
$$;

drop policy if exists "casa le e escreve" on public.home_docs;
create policy "casa le e escreve" on public.home_docs
  for all to authenticated
  using (public.is_home_member())
  with check (public.is_home_member());

alter table public.home_docs replica identity full;
do $do$ begin
  alter publication supabase_realtime add table public.home_docs;
exception when duplicate_object then null; end $do$;

-- Quem pode entrar (e-mails em minúsculas):
-- insert into public.home_membros (email) values ('email.da.julia@...'), ('email.do.paulinho@...');
