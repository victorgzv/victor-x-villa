export type PaginationItem = number | 'ellipsis';

/** Canonical href for Publicaciones pages (page 1 lives at /guias/). */
export function guidesPageHref(page: number): string {
  return page <= 1 ? '/guias/' : `/guias/pagina/${page}/`;
}

/**
 * Compact ellipsis window for pagination.
 * Examples (total=14): page 1 → 1 2 3 … 14; page 7 → 1 … 6 7 8 … 14; page 14 → 1 … 12 13 14.
 */
export function getPaginationItems(current: number, total: number): PaginationItem[] {
  if (total <= 0) return [];
  if (total === 1) return [1];
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const page = Math.min(Math.max(current, 1), total);

  if (page <= 3) {
    return [1, 2, 3, 'ellipsis', total];
  }

  if (page >= total - 2) {
    return [1, 'ellipsis', total - 2, total - 1, total];
  }

  return [1, 'ellipsis', page - 1, page, page + 1, 'ellipsis', total];
}
