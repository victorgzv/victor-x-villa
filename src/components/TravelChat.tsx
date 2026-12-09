import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import type { ChatDictionary } from '../i18n/types.ts';

type Theme = 'light' | 'dark';

interface TravelChatProps {
  strings: ChatDictionary;
  suggestedPrompts: string[];
}

interface OfferCard {
  id: string;
  title: string;
  url: string | null;
  kind: 'getyourguide' | 'affiliate';
  discount?: string | null;
  code?: string | null;
  category?: string;
}

function normalizeOffer(raw: Record<string, unknown>): OfferCard | null {
  const title =
    (typeof raw.title === 'string' && raw.title) ||
    (typeof raw.name === 'string' && raw.name) ||
    '';
  if (!title) return null;
  const url = typeof raw.url === 'string' && raw.url.trim() ? raw.url : null;
  const kind =
    raw.kind === 'getyourguide' ||
    raw.provider === 'getyourguide' ||
    (typeof raw.id === 'string' && raw.id.startsWith('gyg-'))
      ? 'getyourguide'
      : 'affiliate';
  return {
    id: typeof raw.id === 'string' ? raw.id : title,
    title,
    url,
    kind,
    discount: typeof raw.discount === 'string' ? raw.discount : null,
    code: typeof raw.code === 'string' ? raw.code : null,
    category: typeof raw.category === 'string' ? raw.category : undefined,
  };
}

function offersFromParts(parts: Array<Record<string, unknown>> | undefined): OfferCard[] {
  if (!parts?.length) return [];
  const seen = new Set<string>();
  const offers: OfferCard[] = [];

  for (const part of parts) {
    const type = typeof part.type === 'string' ? part.type : '';
    const toolName =
      typeof part.toolName === 'string'
        ? part.toolName
        : type.startsWith('tool-')
          ? type.slice('tool-'.length)
          : '';
    if (
      toolName !== 'searchGetYourGuide' &&
      toolName !== 'suggestAffiliate' &&
      type !== 'tool-searchGetYourGuide' &&
      type !== 'tool-suggestAffiliate'
    ) {
      continue;
    }
    if (part.state !== 'output-available') continue;
    const output = part.output as { results?: unknown[]; offer?: unknown } | undefined;
    const rows: unknown[] = [];
    if (Array.isArray(output?.results)) rows.push(...output.results);
    if (output?.offer && typeof output.offer === 'object') rows.push(output.offer);

    for (const row of rows) {
      if (!row || typeof row !== 'object') continue;
      const offer = normalizeOffer(row as Record<string, unknown>);
      if (!offer) continue;
      const key = offer.url || offer.id;
      if (seen.has(key)) continue;
      seen.add(key);
      offers.push(offer);
    }
  }

  return offers;
}

const SESSION_KEY = 'explora-bangkok-chat-session';

function getOrCreateSessionId(): string {
  if (typeof window === 'undefined') return 'ssr';
  try {
    const existing = window.localStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const id =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `s-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    window.localStorage.setItem(SESSION_KEY, id);
    return id;
  } catch {
    return `s-${Date.now()}`;
  }
}

function messageText(parts: Array<{ type: string; text?: string }> | undefined): string {
  if (!parts?.length) return '';
  return parts
    .filter((p) => p.type === 'text' && typeof p.text === 'string')
    .map((p) => p.text as string)
    .join('');
}

export default function TravelChat({
  strings,
  suggestedPrompts,
}: TravelChatProps) {
  const [theme, setTheme] = useState<Theme>('light');
  const [input, setInput] = useState('');
  const [sessionId, setSessionId] = useState('ssr');
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [sessionRemaining, setSessionRemaining] = useState<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setSessionId(getOrCreateSessionId());
    try {
      const saved = window.localStorage.getItem('explora-bangkok-chat-theme');
      if (saved === 'dark' || saved === 'light') setTheme(saved);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    const focusInput = () => {
      const el = inputRef.current;
      if (!el) return;
      el.focus({ preventScroll: false });
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
    window.addEventListener('explora:focus-chat', focusInput);
    return () => window.removeEventListener('explora:focus-chat', focusInput);
  }, []);

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: '/api/chat',
        headers: () => ({
          'X-Session-Id': sessionId,
        }),
        prepareSendMessagesRequest: ({ id, messages, trigger, messageId }) => ({
          body: {
            id,
            messages,
            trigger,
            messageId,
            sessionId,
          },
        }),
        fetch: async (url, init) => {
          const res = await fetch(url, init);
          const remaining = res.headers.get('X-Session-Remaining');
          if (remaining != null) {
            const n = Number.parseInt(remaining, 10);
            if (Number.isFinite(n)) setSessionRemaining(n);
          }
          if (!res.ok) {
            let message = strings.genericError;
            try {
              const data = (await res.clone().json()) as { error?: string; code?: string };
              if (data.error) message = data.error;
              else if (res.status === 429) message = strings.limitReached;
              else if (res.status === 503) message = strings.missingKey;
            } catch {
              if (res.status === 429) message = strings.limitReached;
              else if (res.status === 503) message = strings.missingKey;
            }
            setBannerError(message);
            throw new Error(message);
          }
          setBannerError(null);
          return res;
        },
      }),
    [sessionId, strings.genericError, strings.limitReached, strings.missingKey],
  );

  const { messages, sendMessage, status, stop, setMessages, error, clearError } = useChat({
    id: sessionId,
    transport,
  });

  const busy = status === 'submitted' || status === 'streaming';

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages, status]);

  useEffect(() => {
    if (error?.message) setBannerError(error.message);
  }, [error]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      try {
        window.localStorage.setItem('explora-bangkok-chat-theme', next);
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const submitText = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || busy) return;
      setBannerError(null);
      clearError();
      setInput('');
      await sendMessage({ text: trimmed });
    },
    [busy, clearError, sendMessage],
  );

  const onSubmit = (e: { preventDefault: () => void }) => {
    e.preventDefault();
    void submitText(input);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void submitText(input);
    }
  };

  const resetConversation = () => {
    stop();
    setMessages([]);
    setBannerError(null);
    clearError();
    try {
      const id =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `s-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      window.localStorage.setItem(SESSION_KEY, id);
      setSessionId(id);
      setSessionRemaining(null);
    } catch {
      /* ignore */
    }
    inputRef.current?.focus();
  };

  return (
    <div className={`tb-chat tb-chat--${theme}`} data-theme={theme}>
      <div className="tb-chat__toolbar">
        <div className="tb-chat__toolbar-left">
          <span className="tb-chat__avatar" aria-hidden="true">
            EB
          </span>
          <div>
            <p className="tb-chat__assistant">{strings.assistantName}</p>
            {sessionRemaining != null && (
              <p className="tb-chat__meta">
                {sessionRemaining} {strings.charactersLeft}
              </p>
            )}
          </div>
        </div>
        <div className="tb-chat__toolbar-actions">
          <button
            type="button"
            className="tb-chat__icon-btn"
            onClick={toggleTheme}
            aria-label={theme === 'light' ? strings.themeDark : strings.themeLight}
          >
            {theme === 'light' ? '☾' : '☀'}
          </button>
          <button type="button" className="tb-chat__text-btn" onClick={resetConversation}>
            {strings.clear}
          </button>
        </div>
      </div>

      <div className="tb-chat__messages" ref={listRef} role="log" aria-live="polite">
        {messages.length === 0 && !busy && (
          <div className="tb-chat__empty">
            <p>{strings.emptyState}</p>
            <div className="tb-chat__chips" aria-label={strings.suggestedPromptsLabel}>
              {suggestedPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  className="tb-chat__chip"
                  onClick={() => void submitText(prompt)}
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message) => {
          const text = messageText(message.parts as Array<{ type: string; text?: string }>);
          const offers =
            message.role === 'assistant'
              ? offersFromParts(message.parts as Array<Record<string, unknown>>)
              : [];
          if (!text && offers.length === 0 && message.role === 'assistant' && busy) {
            return null;
          }
          if (!text && offers.length === 0 && message.role === 'assistant') {
            return null;
          }
          return (
            <div
              key={message.id}
              className={`tb-chat__row tb-chat__row--${message.role}`}
            >
              <div className={`tb-chat__bubble tb-chat__bubble--${message.role}`}>
                <span className="tb-chat__bubble-label">
                  {message.role === 'user' ? strings.you : strings.assistantName}
                </span>
                {text ? <div className="tb-chat__bubble-text">{text}</div> : null}
                {offers.length > 0 && (
                  <div className="tb-chat__offers" aria-label={strings.offersTitle}>
                    <p className="tb-chat__offers-title">{strings.offersTitle}</p>
                    <ul className="tb-chat__offer-list">
                      {offers.map((offer) => (
                        <li key={offer.id} className="tb-chat__offer">
                          <div className="tb-chat__offer-meta">
                            <span
                              className={`tb-chat__offer-badge tb-chat__offer-badge--${offer.kind}`}
                            >
                              {offer.kind === 'getyourguide'
                                ? strings.offerGyg
                                : strings.offerAffiliate}
                            </span>
                            <strong className="tb-chat__offer-name">{offer.title}</strong>
                            {(offer.discount || offer.code) && (
                              <p className="tb-chat__offer-perks">
                                {offer.discount ? (
                                  <span>
                                    {strings.offerDiscount}: {offer.discount}
                                  </span>
                                ) : null}
                                {offer.discount && offer.code ? ' · ' : null}
                                {offer.code ? (
                                  <span>
                                    {strings.offerCode}: <code>{offer.code}</code>
                                  </span>
                                ) : null}
                              </p>
                            )}
                          </div>
                          {offer.url ? (
                            <a
                              className="tb-chat__offer-link"
                              href={offer.url}
                              target="_blank"
                              rel="sponsored noopener noreferrer"
                            >
                              {strings.offerOpen}
                            </a>
                          ) : (
                            <span className="tb-chat__offer-link tb-chat__offer-link--disabled">
                              {offer.code
                                ? `${strings.offerCode}: ${offer.code}`
                                : strings.offerAffiliate}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                    <p className="tb-chat__offer-disclosure">{strings.offerDisclosure}</p>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {status === 'submitted' && (
          <div className="tb-chat__row tb-chat__row--assistant">
            <div className="tb-chat__bubble tb-chat__bubble--assistant tb-chat__bubble--typing">
              <span className="tb-chat__bubble-label">{strings.assistantName}</span>
              <div className="tb-chat__typing" aria-label={strings.typing}>
                <span />
                <span />
                <span />
              </div>
            </div>
          </div>
        )}
      </div>

      {bannerError && (
        <div className="tb-chat__error" role="alert">
          <strong>{strings.errorTitle}</strong>
          <p>{bannerError}</p>
        </div>
      )}

      <form className="tb-chat__composer" onSubmit={onSubmit}>
        <label className="visually-hidden" htmlFor="tb-chat-input">
          {strings.inputPlaceholder}
        </label>
        <textarea
          id="tb-chat-input"
          ref={inputRef}
          className="tb-chat__input"
          rows={2}
          value={input}
          placeholder={strings.inputPlaceholder}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          disabled={busy && status === 'submitted'}
        />
        <div className="tb-chat__composer-actions">
          {busy ? (
            <button type="button" className="tb-chat__send tb-chat__send--ghost" onClick={() => stop()}>
              {strings.stop}
            </button>
          ) : (
            <button type="submit" className="tb-chat__send" disabled={!input.trim()}>
              {strings.send}
            </button>
          )}
        </div>
      </form>

      <style>{`
        .tb-chat {
          --tb-bg: var(--white, #fff);
          --tb-panel: color-mix(in srgb, var(--bg, #f2f2ed) 70%, var(--white, #fff));
          --tb-ink: var(--ink, #111);
          --tb-muted: var(--muted, #5b5b57);
          --tb-line: var(--hairline, #dedcd3);
          --tb-accent: var(--blue, #1726f0);
          --tb-accent-soft: var(--blue-soft, #e4e6fd);
          --tb-user-bg: var(--blue, #1726f0);
          --tb-user-fg: #fff;
          --tb-bot-bg: var(--white, #fff);
          --tb-shadow: var(--shadow-md, 0 2px 8px rgba(0,0,0,.08));
          --tb-radius: var(--radius, 16px);
          display: flex;
          flex-direction: column;
          min-height: min(70vh, 640px);
          max-height: 740px;
          border: 1px solid var(--tb-line);
          border-radius: var(--tb-radius);
          background:
            radial-gradient(120% 80% at 0% 0%, color-mix(in srgb, var(--tb-accent) 10%, transparent), transparent 55%),
            var(--tb-bg);
          box-shadow: var(--tb-shadow);
          overflow: hidden;
          color: var(--tb-ink);
          animation: tb-fade-in 0.45s var(--transition-ease, cubic-bezier(0.4,0,0.2,1)) both;
        }

        .tb-chat--dark {
          --tb-bg: #141416;
          --tb-panel: #1c1c20;
          --tb-ink: #f4f4f0;
          --tb-muted: #a7a7a0;
          --tb-line: #2c2c32;
          --tb-accent: #7b86ff;
          --tb-accent-soft: rgba(123, 134, 255, 0.16);
          --tb-user-bg: #3d4bff;
          --tb-user-fg: #fff;
          --tb-bot-bg: #222228;
          --tb-shadow: 0 8px 28px rgba(0,0,0,.45);
        }

        @keyframes tb-fade-in {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes tb-bubble-in {
          from { opacity: 0; transform: translateY(8px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }

        @keyframes tb-dot {
          0%, 80%, 100% { transform: translateY(0); opacity: 0.35; }
          40% { transform: translateY(-3px); opacity: 1; }
        }

        .tb-chat__toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 0.75rem;
          padding: 0.9rem 1rem;
          border-bottom: 1px solid var(--tb-line);
          background: color-mix(in srgb, var(--tb-panel) 85%, transparent);
          backdrop-filter: blur(8px);
        }

        .tb-chat__toolbar-left {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          min-width: 0;
        }

        .tb-chat__avatar {
          width: 2.25rem;
          height: 2.25rem;
          border-radius: 999px;
          display: grid;
          place-items: center;
          background: var(--tb-accent);
          color: #fff;
          font-size: 0.75rem;
          font-weight: 700;
          letter-spacing: 0.02em;
          flex-shrink: 0;
        }

        .tb-chat__assistant {
          margin: 0;
          font-weight: 600;
          font-size: 0.95rem;
          line-height: 1.2;
        }

        .tb-chat__meta {
          margin: 0.15rem 0 0;
          color: var(--tb-muted);
          font-size: 0.75rem;
        }

        .tb-chat__toolbar-actions {
          display: flex;
          align-items: center;
          gap: 0.35rem;
          flex-shrink: 0;
        }

        .tb-chat__icon-btn,
        .tb-chat__text-btn {
          border: 1px solid var(--tb-line);
          background: transparent;
          color: var(--tb-ink);
          border-radius: 999px;
          cursor: pointer;
          min-height: 40px;
          padding: 0 0.85rem;
          font: inherit;
          font-size: 0.8125rem;
          font-weight: 600;
          transition: background 0.2s ease, border-color 0.2s ease, transform 0.15s ease;
        }

        .tb-chat__icon-btn {
          width: 40px;
          padding: 0;
          font-size: 1rem;
        }

        .tb-chat__icon-btn:hover,
        .tb-chat__text-btn:hover {
          background: var(--tb-accent-soft);
          border-color: color-mix(in srgb, var(--tb-accent) 35%, var(--tb-line));
        }

        .tb-chat__messages {
          flex: 1;
          overflow-y: auto;
          padding: 1rem;
          display: flex;
          flex-direction: column;
          gap: 0.85rem;
          scroll-behavior: smooth;
        }

        .tb-chat__empty {
          margin: auto 0;
          text-align: left;
          color: var(--tb-muted);
          animation: tb-fade-in 0.5s ease both;
        }

        .tb-chat__empty p {
          margin: 0 0 1rem;
          max-width: 36rem;
          line-height: 1.55;
        }

        .tb-chat__chips {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
        }

        .tb-chat__chip {
          border: 1px solid var(--tb-line);
          background: var(--tb-panel);
          color: var(--tb-ink);
          border-radius: 999px;
          padding: 0.55rem 0.9rem;
          font: inherit;
          font-size: 0.8125rem;
          font-weight: 500;
          cursor: pointer;
          text-align: left;
          transition: transform 0.15s ease, border-color 0.2s ease, background 0.2s ease;
        }

        .tb-chat__chip:hover {
          transform: translateY(-1px);
          border-color: color-mix(in srgb, var(--tb-accent) 40%, var(--tb-line));
          background: var(--tb-accent-soft);
        }

        .tb-chat__row {
          display: flex;
          animation: tb-bubble-in 0.28s ease both;
        }

        .tb-chat__row--user { justify-content: flex-end; }
        .tb-chat__row--assistant { justify-content: flex-start; }

        .tb-chat__bubble {
          max-width: min(92%, 34rem);
          border-radius: 1.1rem;
          padding: 0.75rem 0.95rem;
          border: 1px solid transparent;
        }

        .tb-chat__bubble--user {
          background: var(--tb-user-bg);
          color: var(--tb-user-fg);
          border-bottom-right-radius: 0.35rem;
        }

        .tb-chat__bubble--assistant {
          background: var(--tb-bot-bg);
          border-color: var(--tb-line);
          border-bottom-left-radius: 0.35rem;
        }

        .tb-chat__bubble-label {
          display: block;
          font-size: 0.6875rem;
          font-weight: 700;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          opacity: 0.72;
          margin-bottom: 0.35rem;
        }

        .tb-chat__bubble-text {
          white-space: pre-wrap;
          line-height: 1.55;
          font-size: 0.9375rem;
        }

        .tb-chat__offers {
          margin-top: 0.85rem;
          padding-top: 0.75rem;
          border-top: 1px solid var(--tb-line);
        }

        .tb-chat__offers-title {
          margin: 0 0 0.55rem;
          font-size: 0.75rem;
          font-weight: 700;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          color: var(--tb-muted);
        }

        .tb-chat__offer-list {
          list-style: none;
          margin: 0;
          padding: 0;
          display: grid;
          gap: 0.55rem;
        }

        .tb-chat__offer {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 0.65rem 0.85rem;
          padding: 0.7rem 0.8rem;
          border: 1px solid var(--tb-line);
          border-radius: 12px;
          background: color-mix(in srgb, var(--tb-panel) 80%, transparent);
        }

        .tb-chat__offer-meta {
          min-width: 0;
          flex: 1;
        }

        .tb-chat__offer-badge {
          display: inline-block;
          margin-bottom: 0.25rem;
          font-size: 0.6875rem;
          font-weight: 700;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          color: var(--tb-accent);
        }

        .tb-chat__offer-name {
          display: block;
          font-size: 0.9rem;
          line-height: 1.35;
        }

        .tb-chat__offer-perks {
          margin: 0.3rem 0 0;
          font-size: 0.78rem;
          color: var(--tb-muted);
          line-height: 1.4;
        }

        .tb-chat__offer-perks code {
          font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
          font-size: 0.78rem;
          font-weight: 700;
          color: var(--tb-ink);
        }

        .tb-chat__offer-link {
          flex-shrink: 0;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 36px;
          padding: 0.4rem 0.85rem;
          border-radius: 999px;
          background: var(--tb-accent);
          color: #fff;
          text-decoration: none;
          font-size: 0.8125rem;
          font-weight: 600;
        }

        .tb-chat__offer-link:hover {
          filter: brightness(1.05);
        }

        .tb-chat__offer-link--disabled {
          background: transparent;
          color: var(--tb-muted);
          border: 1px solid var(--tb-line);
        }

        .tb-chat__offer-disclosure {
          margin: 0.65rem 0 0;
          font-size: 0.75rem;
          line-height: 1.45;
          color: var(--tb-muted);
        }

        .tb-chat__typing {
          display: inline-flex;
          gap: 0.28rem;
          padding: 0.35rem 0.1rem 0.15rem;
        }

        .tb-chat__typing span {
          width: 0.4rem;
          height: 0.4rem;
          border-radius: 999px;
          background: var(--tb-accent);
          animation: tb-dot 1s infinite ease-in-out;
        }

        .tb-chat__typing span:nth-child(2) { animation-delay: 0.15s; }
        .tb-chat__typing span:nth-child(3) { animation-delay: 0.3s; }

        .tb-chat__error {
          margin: 0 1rem 0.75rem;
          padding: 0.85rem 1rem;
          border-radius: 12px;
          border: 1px solid color-mix(in srgb, #c2410c 35%, var(--tb-line));
          background: color-mix(in srgb, #c2410c 10%, var(--tb-bg));
          color: var(--tb-ink);
          animation: tb-fade-in 0.25s ease both;
        }

        .tb-chat__error strong {
          display: block;
          margin-bottom: 0.25rem;
          font-size: 0.875rem;
        }

        .tb-chat__error p {
          margin: 0;
          color: var(--tb-muted);
          font-size: 0.875rem;
          line-height: 1.45;
        }

        .tb-chat__composer {
          display: grid;
          grid-template-columns: 1fr auto;
          gap: 0.65rem;
          padding: 0.85rem 1rem 1rem;
          border-top: 1px solid var(--tb-line);
          background: color-mix(in srgb, var(--tb-panel) 90%, transparent);
        }

        .tb-chat__input {
          width: 100%;
          resize: none;
          border: 1px solid var(--tb-line);
          border-radius: 14px;
          padding: 0.8rem 0.95rem;
          font: inherit;
          font-size: 0.9375rem;
          line-height: 1.45;
          background: var(--tb-bg);
          color: var(--tb-ink);
          min-height: 3.25rem;
        }

        .tb-chat__input:focus {
          outline: 2px solid color-mix(in srgb, var(--tb-accent) 55%, transparent);
          outline-offset: 1px;
          border-color: color-mix(in srgb, var(--tb-accent) 45%, var(--tb-line));
        }

        .tb-chat__composer-actions {
          display: flex;
          align-items: flex-end;
        }

        .tb-chat__send {
          border: none;
          border-radius: 999px;
          background: var(--tb-accent);
          color: #fff;
          font: inherit;
          font-weight: 600;
          font-size: 0.875rem;
          padding: 0.75rem 1.15rem;
          min-height: 44px;
          cursor: pointer;
          transition: transform 0.15s ease, opacity 0.15s ease, background 0.2s ease;
        }

        .tb-chat__send:hover:not(:disabled) {
          transform: translateY(-1px);
        }

        .tb-chat__send:disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }

        .tb-chat__send--ghost {
          background: transparent;
          color: var(--tb-ink);
          border: 1px solid var(--tb-line);
        }

        .visually-hidden {
          position: absolute;
          width: 1px;
          height: 1px;
          padding: 0;
          margin: -1px;
          overflow: hidden;
          clip: rect(0, 0, 0, 0);
          white-space: nowrap;
          border: 0;
        }

        @media (max-width: 640px) {
          .tb-chat {
            min-height: 70vh;
            max-height: none;
            border-radius: 14px;
          }

          .tb-chat__composer {
            grid-template-columns: 1fr;
          }

          .tb-chat__composer-actions {
            justify-content: stretch;
          }

          .tb-chat__send {
            width: 100%;
          }

          .tb-chat__text-btn {
            display: none;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .tb-chat,
          .tb-chat__row,
          .tb-chat__empty,
          .tb-chat__error,
          .tb-chat__typing span {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}
