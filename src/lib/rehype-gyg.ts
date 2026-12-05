type HastNode = {
  type: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  value?: string;
  children?: HastNode[];
};

function walk(
  node: HastNode,
  visit: (node: HastNode, index: number | null, parent: HastNode | null) => void,
  index: number | null = null,
  parent: HastNode | null = null
) {
  visit(node, index, parent);
  if (!node.children) return;
  for (let i = node.children.length - 1; i >= 0; i--) {
    walk(node.children[i], visit, i, node);
  }
}

function isGygComment(node: HastNode): boolean {
  if (node.type === 'comment' && /gyg/i.test(node.value || '')) return true;
  if (node.type === 'raw' && /<!--\s*gyg\s*-->/i.test(node.value || '')) return true;
  if (node.type === 'text' && /^[\s]*<!--\s*gyg\s*-->[\s]*$/.test(node.value || '')) return true;
  return false;
}

function hrefOf(node: HastNode): string {
  const href = node.properties?.href;
  return typeof href === 'string' ? href : '';
}

/** Mark GetYourGuide links as sponsored and strip <!--gyg--> comments. */
export function rehypeGyg() {
  return (tree: HastNode) => {
    walk(tree, (node, index, parent) => {
      if (isGygComment(node) && parent?.children && index !== null) {
        parent.children.splice(index, 1);
        return;
      }

      if (node.type === 'element' && node.tagName === 'a') {
        const href = hrefOf(node);
        if (!/getyourguide\.com/i.test(href)) return;
        const existing = String(node.properties?.rel || '')
          .split(/\s+/)
          .filter(Boolean);
        const rel = new Set(existing);
        rel.add('sponsored');
        rel.add('noopener');
        node.properties = node.properties || {};
        node.properties.rel = Array.from(rel).join(' ');
        if (!node.properties.target) {
          node.properties.target = '_blank';
        }
      }
    });
  };
}
