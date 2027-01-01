create table public.resource_libraries (
  owner uuid primary key references auth.users(id) on delete cascade,
  revision integer not null default 1,
  resources jsonb not null default '[]' check (jsonb_typeof(resources) = 'array'),
  categories jsonb not null default '[]' check (jsonb_typeof(categories) = 'array'),
  singlish boolean not null default false
);
alter table public.resource_libraries enable row level security;
revoke all on public.resource_libraries from public, anon, authenticated;
grant select, insert, update on public.resource_libraries to authenticated;
create policy own_library on public.resource_libraries for all to authenticated
  using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
