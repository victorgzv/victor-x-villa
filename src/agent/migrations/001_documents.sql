-- Explora Bangkok RAG documents (Supabase + pgvector)
-- Apply in the Supabase SQL editor when enabling RAG_ENABLED=true.

create extension if not exists vector;

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  locale text not null default 'es',
  type text not null default 'guide',
  content text not null,
  metadata jsonb default '{}'::jsonb,
  embedding vector(1536),
  created_at timestamptz not null default now()
);

create index if not exists documents_locale_idx on public.documents (locale);
create index if not exists documents_type_idx on public.documents (type);

-- IVFFlat / HNSW optional; cosine distance index for similarity search
create index if not exists documents_embedding_idx
  on public.documents
  using ivfflat (embedding vector_cosine_ops)
  with (lists = 100);

create or replace function public.match_documents(
  query_embedding vector(1536),
  match_count int default 4,
  filter_locale text default 'es'
)
returns table (
  id uuid,
  content text,
  metadata jsonb,
  similarity float
)
language sql
stable
as $$
  select
    d.id,
    d.content,
    d.metadata,
    1 - (d.embedding <=> query_embedding) as similarity
  from public.documents d
  where d.embedding is not null
    and (filter_locale is null or d.locale = filter_locale)
  order by d.embedding <=> query_embedding
  limit greatest(match_count, 1);
$$;

revoke all on function public.match_documents(vector, int, text) from public;
grant execute on function public.match_documents(vector, int, text) to service_role;
