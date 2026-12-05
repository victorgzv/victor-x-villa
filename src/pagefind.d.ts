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
