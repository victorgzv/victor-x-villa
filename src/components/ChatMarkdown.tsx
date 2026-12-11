import type { ReactNode } from 'react';

interface ChatMarkdownProps {
  text: string;
  className?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function isExternal(href: string): boolean {
  return /^https?:\/\//i.test(href);
}

function isSponsored(href: string): boolean {
  return /getyourguide\.com|iatiseguros|12go\.asia|saily\.com/i.test(href);
}

function anchor(href: string, labelHtml: string): string {
  const external = isExternal(href);
  const rel = [
    external ? 'noopener' : null,
    external ? 'noreferrer' : null,
    isSponsored(href) ? 'sponsored' : null,
  ]
    .filter(Boolean)
    .join(' ');
  return `<a class="tb-md__a" href="${escapeHtml(href)}"${external ? ' target="_blank"' : ''}${
    rel ? ` rel="${rel}"` : ''
  }>${labelHtml}</a>`;
}

function shortUrlLabel(url: string): string {
  try {
    const u = new URL(url);
    const path = u.pathname.length > 28 ? `${u.pathname.slice(0, 28)}…` : u.pathname;
    return escapeHtml(`${u.host}${path === '/' ? '' : path}`);
  } catch {
    return escapeHtml(url.slice(0, 48));
  }
}

/** Inline: links, code, bold, italic. Input is raw (unescaped). */
function inlineToHtml(raw: string): string {
  const parts: Array<{ type: 'text' | 'link'; text: string; href?: string }> = [];
  const mdLink = /\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]+)\)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = mdLink.exec(raw))) {
    if (match.index > last) {
      parts.push({ type: 'text', text: raw.slice(last, match.index) });
    }
    parts.push({ type: 'link', text: match[1], href: match[2] });
    last = match.index + match[0].length;
  }
  if (last < raw.length) parts.push({ type: 'text', text: raw.slice(last) });

  const withBare: typeof parts = [];
  for (const part of parts) {
    if (part.type === 'link') {
      withBare.push(part);
      continue;
    }
    const bare = /(https?:\/\/[^\s<]+[^\s<.,;:!?)\]])/g;
    let tLast = 0;
    let tMatch: RegExpExecArray | null;
    const text = part.text;
    while ((tMatch = bare.exec(text))) {
      if (tMatch.index > tLast) {
        withBare.push({ type: 'text', text: text.slice(tLast, tMatch.index) });
      }
      withBare.push({ type: 'link', text: tMatch[1], href: tMatch[1], });
      tLast = tMatch.index + tMatch[0].length;
    }
    if (tLast < text.length) withBare.push({ type: 'text', text: text.slice(tLast) });
  }

  return withBare
    .map((part) => {
      if (part.type === 'link' && part.href) {
        const label =
          part.text === part.href ? shortUrlLabel(part.href) : escapeHtml(part.text);
        return anchor(part.href, label);
      }
      let text = escapeHtml(part.text);
      text = text.replace(/`([^`]+)`/g, '<code class="tb-md__code">$1</code>');
      text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      text = text.replace(/(^|[^*\w])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
      return text;
    })
    .join('');
}

function renderBlocks(text: string): string {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const html: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const trimmed = (lines[i] ?? '').trim();
    if (!trimmed) {
      i += 1;
      continue;
    }

    const heading = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (heading) {
      const level = Math.min(heading[1].length, 3);
      const tag = `h${level + 2}`;
      html.push(
        `<${tag} class="tb-md__h tb-md__h${level}">${inlineToHtml(heading[2])}</${tag}>`,
      );
      i += 1;
      continue;
    }

    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test((lines[i] ?? '').trim())) {
        items.push((lines[i] ?? '').trim().replace(/^[-*•]\s+/, ''));
        i += 1;
      }
      html.push(
        `<ul class="tb-md__ul">${items.map((item) => `<li>${inlineToHtml(item)}</li>`).join('')}</ul>`,
      );
      continue;
    }

    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+[.)]\s+/.test((lines[i] ?? '').trim())) {
        items.push((lines[i] ?? '').trim().replace(/^\d+[.)]\s+/, ''));
        i += 1;
      }
      html.push(
        `<ol class="tb-md__ol">${items.map((item) => `<li>${inlineToHtml(item)}</li>`).join('')}</ol>`,
      );
      continue;
    }

    const buf: string[] = [trimmed];
    i += 1;
    while (i < lines.length) {
      const next = (lines[i] ?? '').trim();
      if (!next) break;
      if (/^(#{1,4})\s+/.test(next)) break;
      if (/^[-*•]\s+/.test(next)) break;
      if (/^\d+[.)]\s+/.test(next)) break;
      buf.push(next);
      i += 1;
    }
    html.push(`<p class="tb-md__p">${inlineToHtml(buf.join(' '))}</p>`);
  }

  return html.join('');
}

export default function ChatMarkdown({ text, className }: ChatMarkdownProps): ReactNode {
  if (!text.trim()) return null;
  return (
    <div
      className={className ? `tb-md ${className}` : 'tb-md'}
      dangerouslySetInnerHTML={{ __html: renderBlocks(text) }}
    />
  );
}
