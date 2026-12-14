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
import { createPortal } from 'react-dom';
import type { ChatDictionary } from '../i18n/types.ts';
import ChatMarkdown from './ChatMarkdown.tsx';

type Theme = 'light' | 'dark';

interface TravelChatProps {
  strings: ChatDictionary;
  suggestedPrompts: string[];
  /** Start open (e.g. deep link #planificador). */
  defaultOpen?: boolean;
}

interface OfferCard {
  id: string;
  title: string;
  url: string | null;
  kind: 'getyourguide' | 'affiliate';
  discount?: string | null;
  code?: string | null;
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
const OPEN_KEY = 'explora-bangkok-chat-open';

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
  defaultOpen = false,
}: TravelChatProps) {
  const [open, setOpen] = useState(defaultOpen);
  const [maximized, setMaximized] = useState(false);
  /** Maximize only when the panel is not already full-bleed (desktop / wide). */
  const [canMaximize, setCanMaximize] = useState(false);
  const [theme, setTheme] = useState<Theme>('light');
  const [mounted, setMounted] = useState(false);
  const [input, setInput] = useState('');
  const [sessionId, setSessionId] = useState('ssr');
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [sessionRemaining, setSessionRemaining] = useState<number | null>(null);
  /** Honeypot — bots fill this; humans never see it. */
  const [honeypot, setHoneypot] = useState('');
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const MAX_MESSAGE_CHARS = 2000;

  useEffect(() => {
    setMounted(true);
  }, []);

  const openPanel = useCallback(() => {
    setOpen(true);
    try {
      window.localStorage.setItem(OPEN_KEY, '1');
    } catch {
      /* ignore */
    }
  }, []);

  const closePanel = useCallback(() => {
    setOpen(false);
    setMaximized(false);
    try {
      window.localStorage.setItem(OPEN_KEY, '0');
    } catch {
      /* ignore */
    }
  }, []);

  const toggleMaximize = useCallback(() => {
    setMaximized((value) => !value);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 641px)');
    const sync = () => {
      const wide = mq.matches;
      setCanMaximize(wide);
      if (!wide) setMaximized(false);
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    setSessionId(getOrCreateSessionId());
    try {
      const siteTheme = document.documentElement.getAttribute('data-theme');
      if (siteTheme === 'dark' || siteTheme === 'light') setTheme(siteTheme);
      const hashOpen =
        window.location.hash === '#planificador' ||
        window.location.hash === '#chat';
      const savedOpen = window.localStorage.getItem(OPEN_KEY);
      if (hashOpen || defaultOpen) setOpen(true);
      else if (savedOpen === '1') setOpen(true);
    } catch {
      /* ignore */
    }
  }, [defaultOpen]);

  useEffect(() => {
    const syncTheme = () => {
      const siteTheme = document.documentElement.getAttribute('data-theme');
      setTheme(siteTheme === 'dark' ? 'dark' : 'light');
    };
    const onTheme = (event: Event) => {
      const detail = (event as CustomEvent<{ theme?: string }>).detail;
      if (detail?.theme === 'dark' || detail?.theme === 'light') setTheme(detail.theme);
      else syncTheme();
    };
    window.addEventListener('explora:theme', onTheme);
    const obs = new MutationObserver(syncTheme);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => {
      window.removeEventListener('explora:theme', onTheme);
      obs.disconnect();
    };
  }, []);

  useEffect(() => {
    const onOpen = () => openPanel();
    const onClose = () => closePanel();
    const onFocus = () => {
      openPanel();
      window.setTimeout(() => inputRef.current?.focus(), 80);
    };
    window.addEventListener('explora:open-chat', onOpen);
    window.addEventListener('explora:close-chat', onClose);
    window.addEventListener('explora:focus-chat', onFocus);
    return () => {
      window.removeEventListener('explora:open-chat', onOpen);
      window.removeEventListener('explora:close-chat', onClose);
      window.removeEventListener('explora:focus-chat', onFocus);
    };
  }, [closePanel, openPanel]);

  useEffect(() => {
    const isMaximized = open && maximized && canMaximize;
    document.documentElement.classList.toggle('explora-chat-open', open);
    document.documentElement.classList.toggle('explora-chat-maximized', isMaximized);
    if (!open) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (maximized && canMaximize) setMaximized(false);
      else closePanel();
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.setTimeout(() => inputRef.current?.focus(), 120);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
      document.documentElement.classList.remove('explora-chat-open');
      document.documentElement.classList.remove('explora-chat-maximized');
    };
  }, [canMaximize, closePanel, maximized, open]);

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
            website: honeypot,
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
    [honeypot, sessionId, strings.genericError, strings.limitReached, strings.missingKey],
  );

  const { messages, sendMessage, status, stop, setMessages, error, clearError } = useChat({
    id: sessionId,
    transport,
  });

  const busy = status === 'submitted' || status === 'streaming';

  useEffect(() => {
    const el = listRef.current;
    if (!el || !open) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages, status, open]);

  useEffect(() => {
    if (error?.message) setBannerError(error.message);
  }, [error]);

  const submitText = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (busy) return;
      if (honeypot.trim()) {
        setFieldError(strings.validationSpam);
        return;
      }
      if (!trimmed) {
        setFieldError(strings.validationEmpty);
        inputRef.current?.focus();
        return;
      }
      if (trimmed.length > MAX_MESSAGE_CHARS) {
        setFieldError(strings.validationTooLong);
        return;
      }
      setFieldError(null);
      setBannerError(null);
      clearError();
      setInput('');
      await sendMessage({ text: trimmed });
    },
    [
      busy,
      clearError,
      honeypot,
      sendMessage,
      strings.validationEmpty,
      strings.validationSpam,
      strings.validationTooLong,
    ],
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

  const shell = (
    <div className={`tb-shell tb-shell--${theme}`} data-theme={theme}>
      {!open && (
        <button
          type="button"
          className="tb-shell__fab"
          onClick={openPanel}
          aria-expanded={false}
          aria-controls="explora-chat-panel"
        >
          <span className="tb-shell__fab-dot" aria-hidden="true">
            V
          </span>
          <span className="tb-shell__fab-label">{strings.openPanel}</span>
        </button>
      )}

      <div
        className={`tb-shell__backdrop${open ? ' is-open' : ''}`}
        onClick={closePanel}
        aria-hidden={!open}
      />

      <aside
        id="explora-chat-panel"
        ref={panelRef}
        className={`tb-chat${open ? ' is-open' : ''}${maximized && canMaximize ? ' is-maximized' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={strings.assistantName}
        aria-hidden={!open}
        // Prevent focus into the closed panel (Lighthouse aria-hidden-focus).
        {...(!open ? ({ inert: true } as React.HTMLAttributes<HTMLElement>) : {})}
      >
        <div className="tb-chat__toolbar">
          <div className="tb-chat__toolbar-left">
            <span className="tb-chat__avatar" aria-hidden="true">
              V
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
            <button type="button" className="tb-chat__text-btn" onClick={resetConversation}>
              {strings.clear}
            </button>
            {canMaximize && (
              <button
                type="button"
                className="tb-chat__icon-btn tb-chat__maximize-btn"
                onClick={toggleMaximize}
                aria-label={maximized ? strings.restorePanel : strings.maximizePanel}
                aria-pressed={maximized}
                title={maximized ? strings.restorePanel : strings.maximizePanel}
              >
                {maximized ? '❐' : '⛶'}
              </button>
            )}
            <button
              type="button"
              className="tb-chat__icon-btn"
              onClick={closePanel}
              aria-label={strings.closePanel}
            >
              ✕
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
                  {text ? (
                    message.role === 'assistant' ? (
                      <ChatMarkdown text={text} className="tb-chat__bubble-text" />
                    ) : (
                      <div className="tb-chat__bubble-text tb-chat__bubble-text--plain">
                        {text}
                      </div>
                    )
                  ) : null}
                  {offers.length > 0 && (
                    <div className="tb-chat__offers" aria-label={strings.offersTitle}>
                      <p className="tb-chat__offers-title">{strings.offersTitle}</p>
                      <ul className="tb-chat__offer-list">
                        {offers.map((offer) => {
                          const href =
                            typeof offer.url === 'string' && /^https?:\/\//i.test(offer.url)
                              ? offer.url
                              : null;
                          return (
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
                                    {offer.discount && offer.code ? (
                                      <span className="tb-chat__offer-sep">·</span>
                                    ) : null}
                                    {offer.code ? (
                                      <span className="tb-chat__offer-code-wrap">
                                        {strings.offerCode}:{' '}
                                        <code className="tb-chat__offer-code">{offer.code}</code>
                                      </span>
                                    ) : null}
                                  </p>
                                )}
                              </div>
                              {href ? (
                                <a
                                  className="tb-chat__offer-link"
                                  href={href}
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
                          );
                        })}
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

        <form className="tb-chat__composer" onSubmit={onSubmit} noValidate>
          <label className="visually-hidden" htmlFor="tb-chat-input">
            {strings.inputPlaceholder}
          </label>
          {/* Honeypot: leave empty. Hidden from assistive tech and sighted users. */}
          <div className="tb-chat__hp" aria-hidden="true">
            <label htmlFor="tb-chat-website">Sitio web</label>
            <input
              id="tb-chat-website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>
          <textarea
            id="tb-chat-input"
            ref={inputRef}
            className="tb-chat__input"
            rows={2}
            value={input}
            placeholder={strings.inputPlaceholder}
            maxLength={MAX_MESSAGE_CHARS + 50}
            aria-invalid={fieldError ? true : undefined}
            aria-describedby={fieldError ? 'tb-chat-field-error' : undefined}
            onChange={(e) => {
              setInput(e.target.value);
              if (fieldError) setFieldError(null);
            }}
            onKeyDown={onKeyDown}
            disabled={busy && status === 'submitted'}
          />
          {fieldError && (
            <p id="tb-chat-field-error" className="tb-chat__field-error" role="alert">
              {fieldError}
            </p>
          )}
          <div className="tb-chat__composer-actions">
            {busy ? (
              <button
                type="button"
                className="tb-chat__send tb-chat__send--ghost"
                onClick={() => stop()}
              >
                {strings.stop}
              </button>
            ) : (
              <button type="submit" className="tb-chat__send">
                {strings.send}
              </button>
            )}
          </div>
        </form>
      </aside>

      <style>{`
        .tb-shell {
          --tb-bg: #ffffff;
          --tb-panel: #f4f4f0;
          --tb-ink: #111111;
          --tb-muted: #5b5b57;
          --tb-line: #dedcd3;
          --tb-accent: var(--blue, #2457D6);
          --tb-accent-soft: var(--blue-soft, #E5EBFA);
          --tb-user-bg: var(--blue, #2457D6);
          --tb-user-fg: #fff;
          --tb-bot-bg: #ffffff;
          --tb-code-bg: var(--blue-soft, #E5EBFA);
          --tb-code-fg: var(--blue, #2457D6);
          --tb-shadow: 0 12px 40px rgba(0,0,0,.18);
          --tb-fab-bottom: max(1.25rem, env(safe-area-inset-bottom));
          --tb-fab-right: max(1rem, env(safe-area-inset-right));
          position: relative;
          z-index: 10000;
          color: var(--tb-ink);
        }

        .tb-shell--dark {
          --tb-bg: #2b2f36;
          --tb-panel: #363b44;
          --tb-ink: #eceff3;
          --tb-muted: #a7adb6;
          --tb-line: #4a515c;
          --tb-accent: var(--blue, #2457D6);
          --tb-accent-soft: var(--blue-soft);
          --tb-user-bg: var(--blue, #2457D6);
          --tb-user-fg: #fff;
          --tb-bot-bg: #363b44;
          --tb-code-bg: var(--blue-soft);
          --tb-code-fg: var(--blue, #2457D6);
          --tb-shadow: 0 16px 48px rgba(0,0,0,.36);
        }

        .tb-shell__fab {
          position: fixed;
          right: var(--tb-fab-right);
          bottom: var(--tb-fab-bottom);
          z-index: 10002;
          display: inline-flex;
          align-items: center;
          gap: 0.65rem;
          min-height: 52px;
          padding: 0.55rem 1rem 0.55rem 0.55rem;
          border: none;
          border-radius: 999px;
          background: var(--tb-accent);
          color: #fff;
          font: inherit;
          font-weight: 650;
          font-size: 0.9rem;
          box-shadow: var(--tb-shadow);
          cursor: pointer;
        }

        .tb-shell__fab-dot {
          width: 2.25rem;
          height: 2.25rem;
          border-radius: 999px;
          display: grid;
          place-items: center;
          background: rgba(255,255,255,.18);
          font-size: 0.72rem;
          font-weight: 800;
        }

        .tb-shell__fab-label {
          padding-right: 0.2rem;
          white-space: nowrap;
        }

        .tb-shell__backdrop {
          position: fixed;
          top: var(--explora-nav-height, 72px);
          right: 0;
          bottom: 0;
          left: 0;
          z-index: 10001;
          background: rgba(20, 22, 26, 0.5);
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.22s ease;
        }

        .tb-shell__backdrop.is-open {
          opacity: 1;
          pointer-events: auto;
        }

        .tb-chat {
          position: fixed;
          top: var(--explora-nav-height, 72px);
          right: 0;
          z-index: 10003;
          display: flex;
          flex-direction: column;
          width: min(100vw, 440px);
          height: calc(100dvh - var(--explora-nav-height, 72px));
          max-height: calc(100dvh - var(--explora-nav-height, 72px));
          background: var(--tb-bg);
          border-left: 1px solid var(--tb-line);
          box-shadow: var(--tb-shadow);
          transform: translateX(104%);
          transition:
            transform 0.28s cubic-bezier(0.4, 0, 0.2, 1),
            width 0.28s cubic-bezier(0.4, 0, 0.2, 1);
          color: var(--tb-ink);
        }

        .tb-chat.is-open {
          transform: translateX(0);
        }

        .tb-chat.is-maximized {
          width: 100vw;
          border-left: none;
        }

        @keyframes tb-fade-in {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes tb-bubble-in {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes tb-dot {
          0%, 80%, 100% { transform: translateY(0); opacity: 0.35; }
          40% { transform: translateY(-3px); opacity: 1; }
        }

        .tb-chat__toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 0.65rem;
          padding: 0.85rem 0.9rem;
          padding-top: max(0.85rem, env(safe-area-inset-top));
          border-bottom: 1px solid var(--tb-line);
          background: color-mix(in srgb, var(--tb-panel) 88%, transparent);
          backdrop-filter: blur(10px);
        }

        .tb-chat__toolbar-left {
          display: flex;
          align-items: center;
          gap: 0.7rem;
          min-width: 0;
        }

        .tb-chat__avatar {
          width: 2.15rem;
          height: 2.15rem;
          border-radius: 999px;
          display: grid;
          place-items: center;
          background: var(--tb-accent);
          color: #fff;
          font-size: 0.72rem;
          font-weight: 800;
          flex-shrink: 0;
        }

        .tb-chat__assistant {
          margin: 0;
          font-weight: 650;
          font-size: 0.95rem;
          line-height: 1.2;
        }

        .tb-chat__meta {
          margin: 0.15rem 0 0;
          color: var(--tb-muted);
          font-size: 0.72rem;
        }

        .tb-chat__toolbar-actions {
          display: flex;
          align-items: center;
          gap: 0.3rem;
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
          padding: 0 0.75rem;
          font: inherit;
          font-size: 0.78rem;
          font-weight: 650;
        }

        .tb-chat__icon-btn {
          width: 40px;
          padding: 0;
          font-size: 1rem;
        }

        .tb-chat__icon-btn:hover,
        .tb-chat__text-btn:hover {
          background: var(--tb-accent-soft);
        }

        .tb-chat__messages {
          flex: 1;
          overflow-y: auto;
          overscroll-behavior: contain;
          padding: 1rem 0.9rem;
          display: flex;
          flex-direction: column;
          gap: 0.85rem;
          -webkit-overflow-scrolling: touch;
        }

        .tb-chat__empty {
          margin: 0;
          color: var(--tb-muted);
          animation: tb-fade-in 0.4s ease both;
        }

        .tb-chat__empty p {
          margin: 0 0 1rem;
          line-height: 1.55;
          font-size: 0.95rem;
        }

        .tb-chat__chips {
          display: flex;
          flex-wrap: wrap;
          gap: 0.45rem;
        }

        .tb-chat__chip {
          border: 1px solid var(--tb-line);
          background: var(--tb-panel);
          color: var(--tb-ink);
          border-radius: 999px;
          padding: 0.55rem 0.85rem;
          font: inherit;
          font-size: 0.8rem;
          font-weight: 500;
          cursor: pointer;
          text-align: left;
        }

        .tb-chat__chip:hover {
          background: var(--tb-accent-soft);
          border-color: color-mix(in srgb, var(--tb-accent) 40%, var(--tb-line));
        }

        .tb-chat__row {
          display: flex;
          animation: tb-bubble-in 0.24s ease both;
        }

        .tb-chat__row--user { justify-content: flex-end; }
        .tb-chat__row--assistant { justify-content: flex-start; }

        .tb-chat__bubble {
          max-width: 100%;
          width: 100%;
          border-radius: 1rem;
          padding: 0.8rem 0.9rem;
          border: 1px solid transparent;
        }

        .tb-chat__bubble--user {
          width: auto;
          max-width: 92%;
          background: var(--tb-user-bg);
          color: var(--tb-user-fg);
          border-bottom-right-radius: 0.3rem;
        }

        .tb-chat__bubble--assistant {
          background: var(--tb-bot-bg);
          border-color: var(--tb-line);
          border-bottom-left-radius: 0.3rem;
        }

        .tb-chat__bubble-label {
          display: block;
          font-size: 0.68rem;
          font-weight: 750;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          opacity: 0.7;
          margin-bottom: 0.4rem;
        }

        .tb-chat__bubble-text,
        .tb-md {
          line-height: 1.55;
          font-size: 0.9375rem;
        }

        .tb-chat__bubble-text--plain {
          white-space: pre-wrap;
        }

        .tb-md__p {
          margin: 0 0 0.65rem;
        }

        .tb-md__p:last-child {
          margin-bottom: 0;
        }

        .tb-md__h {
          margin: 0.85rem 0 0.4rem;
          font-size: 0.95rem;
          font-weight: 750;
          letter-spacing: -0.01em;
          line-height: 1.3;
          color: var(--tb-ink);
        }

        .tb-md__h:first-child {
          margin-top: 0;
        }

        .tb-md__h1 { font-size: 1.05rem; }
        .tb-md__h2 { font-size: 1rem; }
        .tb-md__h3 { font-size: 0.95rem; }

        .tb-md__ul,
        .tb-md__ol {
          margin: 0.35rem 0 0.65rem;
          padding-left: 1.2rem;
        }

        .tb-md__ul li,
        .tb-md__ol li {
          margin: 0.25rem 0;
        }

        .tb-md__a {
          color: var(--tb-accent);
          font-weight: 600;
          text-decoration: underline;
          text-underline-offset: 2px;
          word-break: break-word;
        }

        .tb-chat__bubble--user .tb-md__a {
          color: #fff;
        }

        .tb-md__code,
        .tb-chat__offer-code {
          font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
          font-size: 0.8em;
          font-weight: 700;
          padding: 0.12rem 0.4rem;
          border-radius: 0.4rem;
          background: var(--tb-code-bg);
          color: var(--tb-code-fg);
        }

        .tb-chat__offers {
          margin-top: 0.85rem;
          padding-top: 0.75rem;
          border-top: 1px solid var(--tb-line);
        }

        .tb-chat__offers-title {
          margin: 0 0 0.55rem;
          font-size: 0.72rem;
          font-weight: 750;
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
          gap: 0.65rem 0.75rem;
          padding: 0.75rem 0.8rem;
          border: 1px solid var(--tb-line);
          border-radius: 12px;
          background: var(--tb-panel);
        }

        .tb-chat__offer-meta {
          min-width: 0;
          flex: 1;
        }

        .tb-chat__offer-badge {
          display: inline-block;
          margin-bottom: 0.28rem;
          font-size: 0.68rem;
          font-weight: 750;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          color: var(--tb-accent);
        }

        .tb-chat__offer-name {
          display: block;
          font-size: 0.9rem;
          line-height: 1.35;
          font-weight: 700;
          color: var(--tb-ink);
          text-decoration: none;
        }

        a.tb-chat__offer-name:hover {
          color: var(--tb-accent);
          text-decoration: underline;
        }

        .tb-chat__offer-perks {
          margin: 0.35rem 0 0;
          font-size: 0.78rem;
          color: var(--tb-muted);
          line-height: 1.45;
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 0.25rem 0.35rem;
        }

        .tb-chat__offer-sep {
          opacity: 0.6;
        }

        .tb-chat__offer-link {
          flex-shrink: 0;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 38px;
          padding: 0.4rem 0.9rem;
          border-radius: 999px;
          background: var(--tb-accent);
          color: #fff !important;
          text-decoration: none;
          font-size: 0.8rem;
          font-weight: 700;
        }

        .tb-chat__offer-link--disabled {
          background: transparent;
          color: var(--tb-muted) !important;
          border: 1px solid var(--tb-line);
        }

        .tb-chat__offer-disclosure {
          margin: 0.65rem 0 0;
          font-size: 0.74rem;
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
          margin: 0 0.9rem 0.75rem;
          padding: 0.85rem 1rem;
          border-radius: 12px;
          border: 1px solid color-mix(in srgb, #c2410c 35%, var(--tb-line));
          background: color-mix(in srgb, #c2410c 12%, var(--tb-bg));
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
        }

        .tb-chat__composer {
          display: grid;
          grid-template-columns: 1fr auto;
          gap: 0.55rem;
          padding: 0.75rem 0.9rem;
          padding-bottom: max(0.85rem, env(safe-area-inset-bottom));
          border-top: 1px solid var(--tb-line);
          background: color-mix(in srgb, var(--tb-panel) 92%, transparent);
        }

        .tb-chat__hp {
          position: absolute;
          left: -10000px;
          top: auto;
          width: 1px;
          height: 1px;
          overflow: hidden;
        }

        .tb-chat__input {
          width: 100%;
          resize: none;
          border: 1px solid var(--tb-line);
          border-radius: 14px;
          padding: 0.75rem 0.9rem;
          font: inherit;
          font-size: 0.95rem;
          line-height: 1.45;
          background: var(--tb-bg);
          color: var(--tb-ink);
          min-height: 3.1rem;
          max-height: 8rem;
        }

        .tb-chat__input:focus {
          outline: 2px solid color-mix(in srgb, var(--tb-accent) 55%, transparent);
          outline-offset: 1px;
        }

        .tb-chat__input[aria-invalid='true'] {
          border-color: #b42318;
        }

        .tb-chat__field-error {
          grid-column: 1 / -1;
          margin: 0;
          font-size: 0.8125rem;
          color: #b42318;
          line-height: 1.4;
        }

        .tb-shell--dark .tb-chat__field-error {
          color: #f5a8a0;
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
          font-weight: 700;
          font-size: 0.875rem;
          padding: 0.75rem 1.1rem;
          min-height: 44px;
          cursor: pointer;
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
            width: 100vw;
            border-left: none;
          }

          .tb-chat.is-maximized {
            width: 100vw;
          }

          .tb-chat__maximize-btn {
            display: none;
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

          .tb-shell__fab-label {
            max-width: 9.5rem;
            overflow: hidden;
            text-overflow: ellipsis;
          }
        }

        @media (min-width: 960px) {
          .tb-chat {
            width: min(28vw, 460px);
            min-width: 380px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .tb-chat,
          .tb-shell__backdrop,
          .tb-chat__row,
          .tb-chat__empty,
          .tb-chat__typing span {
            transition: none !important;
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );

  if (!mounted) return null;
  return createPortal(shell, document.body);
}
