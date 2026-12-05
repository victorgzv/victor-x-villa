#!/usr/bin/env node
/**
 * Build a lightweight JSON index for client-side fuzzy guide search.
 */

import { readdir, readFile, writeFile, mkdir } from 'fs/promises';
import { join, basename } from 'path';

const GUIAS_DIR = 'src/content/guias';
const PAISES_DIR = 'src/content/paises';
const CATEGORIAS_DIR = 'src/content/categorias';
const OUT_FILE = 'public/guides-search-index.json';

function parseFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return {};
  const block = match[1];
  const data = {};
  for (const line of block.split('\n')) {
    const m = line.match(/^([a-zA-Z_]+):\s*(.*)$/);
    if (!m) continue;
    const [, key, raw] = m;
    let value = raw.trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (value === 'true') value = true;
    if (value === 'false') value = false;
    data[key] = value;
  }
  return data;
}

async function loadJsonDir(dir) {
  const map = new Map();
  const files = await readdir(dir).catch(() => []);
  for (const file of files) {
    if (!file.endsWith('.json')) continue;
    const id = basename(file, '.json');
    const json = JSON.parse(await readFile(join(dir, file), 'utf-8'));
    map.set(id, json);
  }
  return map;
}

async function main() {
  const paises = await loadJsonDir(PAISES_DIR);
  const categorias = await loadJsonDir(CATEGORIAS_DIR);
  const guiaFiles = await readdir(GUIAS_DIR);
  const index = [];

  for (const file of guiaFiles) {
    if (!file.endsWith('.md')) continue;
    const content = await readFile(join(GUIAS_DIR, file), 'utf-8');
    const fm = parseFrontmatter(content);
    if (fm.draft === true) continue;

    const slug = basename(file, '.md');
    const paisId = fm.pais;
    const categoriaId = fm.categoria;
    const pais = paises.get(paisId);
    const categoria = categorias.get(categoriaId);
    if (!pais || !fm.title) continue;

    index.push({
      title: fm.title,
      description: fm.excerpt || '',
      slug,
      url: `/guias/${pais.slug}/${slug}/`,
      categoria: categoria?.title || '',
    });
  }

  index.sort((a, b) => a.title.localeCompare(b.title, 'es'));
  await mkdir('public', { recursive: true });
  await writeFile(OUT_FILE, JSON.stringify(index), 'utf-8');
  console.log(`✅ Wrote ${index.length} guides to ${OUT_FILE}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});