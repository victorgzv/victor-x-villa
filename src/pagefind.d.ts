declare module '/_pagefind/pagefind.js' {
  export function search(
    query: string,
    options?: { filters?: Record<string, unknown> },
  ): Promise<{
    results: Array<{
      data: () => Promise<{
        url: string;
        meta: { title?: string; kind?: string };
        excerpt: string;
        filters?: Record<string, string[]>;
      }>;
    }>;
  }>;
}

declare module '/_pagefind/pagefind-ui.js' {
  export class PagefindUI {
    constructor(options: {
      element: HTMLElement | null;
      showSubResults?: boolean;
      showImages?: boolean;
      excerptLength?: number;
      translations?: Record<string, string>;
    });
  }
}
