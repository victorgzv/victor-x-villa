import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { agentEnv } from './env.ts';

export interface RagChunk {
  id: string;
  content: string;
  metadata: Record<string, unknown> | null;
  similarity: number;
}

/**
 * Optional Supabase pgvector retrieval.
 * Safe no-op when RAG_ENABLED is false, credentials are missing, or any error occurs.
 */
export async function retrieveContext(
  query: string,
  options: { locale?: string; matchCount?: number } = {},
): Promise<{ chunks: RagChunk[]; used: boolean; reason?: string }> {
  if (!agentEnv.ragEnabled()) {
    return { chunks: [], used: false, reason: 'RAG_ENABLED=false' };
  }

  const url = agentEnv.supabaseUrl();
  const key = agentEnv.supabaseServiceKey();
  if (!url || !key) {
    return {
      chunks: [],
      used: false,
      reason: 'Faltan SUPABASE_URL o SUPABASE_SERVICE_KEY',
    };
  }

  try {
    const openaiKey = agentEnv.openaiApiKey();
    if (!openaiKey) {
      return { chunks: [], used: false, reason: 'Sin OPENAI_API_KEY para embeddings' };
    }

    const embedding = await embedQuery(query, openaiKey);
    if (!embedding) {
      return { chunks: [], used: false, reason: 'No se pudo crear el embedding' };
    }

    const supabase = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const chunks = await matchDocuments(supabase, embedding, {
      locale: options.locale ?? 'es',
      matchCount: options.matchCount ?? 4,
    });

    return { chunks, used: chunks.length > 0 };
  } catch (err) {
    console.warn('[rag] retrieval failed, continuing without RAG', err);
    return { chunks: [], used: false, reason: 'error' };
  }
}

export function formatRagForPrompt(chunks: RagChunk[]): string {
  if (!chunks.length) return '';
  const body = chunks
    .map((c, i) => `[${i + 1}] (sim=${c.similarity.toFixed(3)})\n${c.content}`)
    .join('\n\n');
  return `\n\n## Contexto recuperado (RAG)\nÚsalo solo si encaja; no inventes a partir de él.\n${body}`;
}

async function embedQuery(query: string, apiKey: string): Promise<number[] | null> {
  const base = agentEnv.openaiBaseUrl() ?? 'https://api.openai.com/v1';
  const res = await fetch(`${base.replace(/\/$/, '')}/embeddings`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'text-embedding-3-small',
      input: query,
    }),
  });
  if (!res.ok) return null;
  const json = (await res.json()) as {
    data?: Array<{ embedding?: number[] }>;
  };
  return json.data?.[0]?.embedding ?? null;
}

async function matchDocuments(
  supabase: SupabaseClient,
  embedding: number[],
  opts: { locale: string; matchCount: number },
): Promise<RagChunk[]> {
  const { data, error } = await supabase.rpc('match_documents', {
    query_embedding: embedding,
    match_count: opts.matchCount,
    filter_locale: opts.locale,
  });

  if (error || !Array.isArray(data)) {
    if (error) console.warn('[rag] match_documents error', error.message);
    return [];
  }

  return data.map((row: Record<string, unknown>) => ({
    id: String(row.id ?? ''),
    content: String(row.content ?? ''),
    metadata: (row.metadata as Record<string, unknown> | null) ?? null,
    similarity: Number(row.similarity ?? 0),
  }));
}
