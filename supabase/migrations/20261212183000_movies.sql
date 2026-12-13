-- Migración para la app Pelis (lista compartida "para ver después" con TMDB).
-- Misma política RLS que el resto del sitio: lectura pública, escritura autenticada.

create table if not exists public.movies (
    id uuid primary key default gen_random_uuid(),
    tmdb_id integer,
    title text not null,
    year integer,
    poster_path text,
    overview text default '',
    watched boolean not null default false,
    created_at timestamptz not null default now(),
    created_by uuid default auth.uid() references auth.users(id)
);

alter table public.movies enable row level security;

create policy "Lectura publica de peliculas"
    on public.movies
    for select
    to anon, authenticated
    using (true);

create policy "Escritura autenticada de peliculas"
    on public.movies
    for insert
    to authenticated
    with check (true);

create policy "Actualizacion autenticada de peliculas"
    on public.movies
    for update
    to authenticated
    using (true)
    with check (true);

create policy "Borrado autenticado de peliculas"
    on public.movies
    for delete
    to authenticated
    using (true);

alter publication supabase_realtime add table public.movies;
