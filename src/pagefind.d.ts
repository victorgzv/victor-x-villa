declare module '/_pagefind/pagefind.js' {
  export function search(query: string): Promise<{
    results: Array<{
      data: () => Promise<{
        url: string;
        meta: { title?: string };
        excerpt: string;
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
