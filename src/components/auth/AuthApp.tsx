import { useEffect, useState, type FormEvent } from 'react';
import './auth.css';

type Mode = 'login' | 'register' | 'forgot' | 'reset' | 'account' | 'emails';

interface User {
  id: string;
  email: string;
  name: string;
}

interface GuideRow {
  id: string;
  title: string;
  mode: string;
  previewMode: boolean;
  createdAt: string;
  days: number;
}

interface EmailRow {
  id: string;
  to: string;
  subject: string;
  kind: string;
  createdAt: string;
  previewMode: boolean;
  html: string;
  meta?: Record<string, string>;
}

const MSG: Record<string, string> = {
  expired:
    'El enlace único de tu guía ha caducado (24 h). Inicia sesión con el email o Google de la compra para abrirla de nuevo.',
  used: 'Ese enlace de un solo uso ya se abrió. Inicia sesión con la cuenta de la compra para ver tu guía.',
  invalid:
    'El enlace no es válido. Inicia sesión con la cuenta usada en la compra.',
  owner:
    'Esta guía es privada. Inicia sesión con la cuenta del comprador para abrirla.',
  missing: 'No encontramos esa guía. Revisa el enlace o entra en Mis guías.',
  google_state: 'No pudimos completar el acceso con Google. Prueba otra vez.',
  google_exchange: 'Google no devolvió el perfil. Prueba otra vez.',
  google_not_configured: 'Google OAuth no está configurado en este entorno.',
};

function nextFromUrl(): string {
  if (typeof window === 'undefined') return '/cuenta/';
  const n = new URLSearchParams(window.location.search).get('next');
  if (n && n.startsWith('/') && !n.startsWith('//')) return n;
  return '/cuenta/';
}

export default function AuthApp({ mode }: { mode: Mode }) {
  const [user, setUser] = useState<User | null>(null);
  const [features, setFeatures] = useState<{
    googleConfigured: boolean;
    emailConfigured: boolean;
    previewMode: boolean;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [guides, setGuides] = useState<GuideRow[]>([]);
  const [emails, setEmails] = useState<EmailRow[]>([]);
  const [emailHtml, setEmailHtml] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const msg = params.get('msg') || params.get('error');
    if (msg && MSG[msg]) setInfo(MSG[msg]);

    (async () => {
      const res = await fetch('/api/auth/me');
      if (!res.ok) return;
      const data = await res.json();
      setUser(data.user);
      setFeatures(data.features);
      if (mode === 'account' && data.user) {
        const g = await fetch('/api/auth/guides');
        if (g.ok) {
          const gj = await g.json();
          setGuides(gj.guides || []);
        }
      }
      if (mode === 'emails') {
        const e = await fetch('/api/auth/email-preview');
        if (e.ok) {
          const ej = await e.json();
          setEmails(ej.emails || []);
        }
        const id = params.get('id');
        if (id) {
          const one = await fetch(`/api/auth/email-preview?id=${encodeURIComponent(id)}`);
          if (one.ok) {
            const oj = await one.json();
            setEmailHtml(oj.email?.html || null);
            if (oj.email) setEmails([oj.email]);
          }
        }
      }
    })();
  }, [mode]);

  async function onLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: fd.get('email'),
          password: fd.get('password'),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo entrar.');
      window.location.href = nextFromUrl();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  }

  async function onRegister(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: fd.get('name'),
          email: fd.get('email'),
          password: fd.get('password'),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo registrar.');
      if (data.emailPreviewId) {
        window.location.href = `/cuenta/emails/?id=${data.emailPreviewId}&next=${encodeURIComponent(nextFromUrl())}`;
        return;
      }
      window.location.href = nextFromUrl();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  }

  async function onForgot(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: fd.get('email') }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error');
      if (data.emailPreviewId) {
        window.location.href = `/cuenta/emails/?id=${data.emailPreviewId}`;
        return;
      }
      setInfo(data.message || 'Revisa tu email.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  }

  async function onReset(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    const token =
      new URLSearchParams(window.location.search).get('token') || '';
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          password: fd.get('password'),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo restablecer.');
      window.location.href = '/cuenta/';
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/cuenta/entrar/';
  }

  function googleHref() {
    const next = encodeURIComponent(nextFromUrl());
    return `/api/auth/google/start?next=${next}`;
  }

  return (
    <div className="au-app" data-pagefind-ignore>
      <header className="au-hero">
        <p className="au-eyebrow">Explora Bangkok</p>
        <h1>
          {mode === 'login'
            ? 'Entrar'
            : mode === 'register'
              ? 'Crear cuenta'
              : mode === 'forgot'
                ? 'Recuperar contraseña'
                : mode === 'reset'
                  ? 'Nueva contraseña'
                  : mode === 'emails'
                    ? 'Vista previa de emails'
                    : 'Mi cuenta'}
        </h1>
        <p className="au-lead">
          {mode === 'account'
            ? 'Tus guías compradas, siempre disponibles.'
            : mode === 'emails'
              ? 'En Deploy Preview sin Resend, los emails se guardan aquí con el enlace mágico clickable.'
              : 'Necesitas cuenta para pagar los 5 € y reabrir tu guía privada.'}
        </p>
        {features && (!features.googleConfigured || !features.emailConfigured) ? (
          <span className="au-badge">Modo vista previa (auth/email simulados)</span>
        ) : null}
      </header>

      {info ? <p className="au-info">{info}</p> : null}
      {error ? <p className="au-error">{error}</p> : null}

      {(mode === 'login' || mode === 'register') && (
        <div className="au-panel">
          <a className="btn au-google" href={googleHref()}>
            {features?.googleConfigured
              ? 'Continuar con Google'
              : 'Continuar con Google (simulado · preview)'}
          </a>
          <p className="au-or">o con email</p>

          {mode === 'login' ? (
            <form className="au-form" onSubmit={onLogin}>
              <label>
                Email
                <input name="email" type="email" required autoComplete="email" />
              </label>
              <label>
                Contraseña
                <input
                  name="password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="current-password"
                />
              </label>
              <button className="btn btn-primary" type="submit" disabled={busy}>
                {busy ? 'Entrando…' : 'Entrar'}
              </button>
            </form>
          ) : (
            <form className="au-form" onSubmit={onRegister}>
              <label>
                Nombre
                <input name="name" type="text" autoComplete="name" />
              </label>
              <label>
                Email
                <input name="email" type="email" required autoComplete="email" />
              </label>
              <label>
                Contraseña (mín. 8)
                <input
                  name="password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                />
              </label>
              <button className="btn btn-primary" type="submit" disabled={busy}>
                {busy ? 'Creando…' : 'Crear cuenta'}
              </button>
            </form>
          )}

          <p className="au-links">
            {mode === 'login' ? (
              <>
                <a href={`/cuenta/registro/?next=${encodeURIComponent(nextFromUrl())}`}>
                  Crear cuenta
                </a>
                {' · '}
                <a href="/cuenta/recuperar/">¿Olvidaste la contraseña?</a>
              </>
            ) : (
              <a href={`/cuenta/entrar/?next=${encodeURIComponent(nextFromUrl())}`}>
                Ya tengo cuenta
              </a>
            )}
          </p>
        </div>
      )}

      {mode === 'forgot' ? (
        <div className="au-panel">
          <form className="au-form" onSubmit={onForgot}>
            <label>
              Email de tu cuenta
              <input name="email" type="email" required autoComplete="email" />
            </label>
            <button className="btn btn-primary" type="submit" disabled={busy}>
              {busy ? 'Enviando…' : 'Enviar enlace'}
            </button>
          </form>
          <p className="au-links">
            <a href="/cuenta/entrar/">Volver a entrar</a>
          </p>
        </div>
      ) : null}

      {mode === 'reset' ? (
        <div className="au-panel">
          <form className="au-form" onSubmit={onReset}>
            <label>
              Nueva contraseña (mín. 8)
              <input
                name="password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
              />
            </label>
            <button className="btn btn-primary" type="submit" disabled={busy}>
              {busy ? 'Guardando…' : 'Guardar contraseña'}
            </button>
          </form>
        </div>
      ) : null}

      {mode === 'account' ? (
        <div className="au-panel">
          {user ? (
            <>
              <p>
                Hola <strong>{user.name}</strong> · {user.email}
              </p>
              <div className="au-actions">
                <a className="btn" href="/planificador/">
                  Crear otro itinerario
                </a>
                <a className="btn" href="/cuenta/emails/">
                  Emails (preview)
                </a>
                <button type="button" className="btn" onClick={logout}>
                  Cerrar sesión
                </button>
              </div>
              <h2 className="au-sub">Mis guías</h2>
              {guides.length === 0 ? (
                <p className="au-muted">
                  Aún no tienes guías. Ve al{' '}
                  <a href="/planificador/">planificador</a> y desbloquea una por 5 €.
                </p>
              ) : (
                <ul className="au-guides">
                  {guides.map((g) => (
                    <li key={g.id}>
                      <a href={`/guia/${g.id}/`}>
                        <strong>{g.title}</strong>
                        <span>
                          {g.mode === 'thailand' ? 'Ruta por Tailandia' : 'Solo Bangkok'}
                          {' · '}
                          {g.days} días ·{' '}
                          {new Date(g.createdAt).toLocaleDateString('es-ES')}
                          {g.previewMode ? ' · vista previa' : ''}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
              <section className="au-advisory" id="asesoria">
                <h2 className="au-sub">Asesoría 1 a 1</h2>
                <p>
                  ¿Quieres una consulta personalizada con Explora Bangkok? Cuando
                  esté configurado <code>ADVISORY_BOOKING_URL</code>, el botón de
                  reserva aparecerá también dentro de cada guía.
                </p>
              </section>
            </>
          ) : (
            <p>
              <a className="btn btn-primary" href="/cuenta/entrar/">
                Inicia sesión
              </a>
            </p>
          )}
        </div>
      ) : null}

      {mode === 'emails' ? (
        <div className="au-panel">
          <p className="au-muted">
            Sin <code>RESEND_API_KEY</code> los emails transaccionales se listan aquí
            para probar el funnel completo (incluido el enlace mágico de la guía).
          </p>
          {emailHtml ? (
            <iframe
              className="au-email-frame"
              title="Email preview"
              srcDoc={emailHtml}
            />
          ) : null}
          <ul className="au-emails">
            {emails.map((em) => (
              <li key={em.id}>
                <a href={`/cuenta/emails/?id=${em.id}`}>
                  <strong>{em.subject}</strong>
                  <span>
                    {em.kind} · {em.to} ·{' '}
                    {new Date(em.createdAt).toLocaleString('es-ES')}
                  </span>
                </a>
                {em.meta?.magicUrl ? (
                  <p>
                    <a className="btn btn-primary" href={em.meta.magicUrl}>
                      Abrir enlace mágico de la guía →
                    </a>
                  </p>
                ) : null}
                {em.meta?.resetUrl ? (
                  <p>
                    <a href={em.meta.resetUrl}>Abrir enlace de restablecimiento →</a>
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
          <p className="au-links">
            <a href="/cuenta/">Volver a mi cuenta</a>
          </p>
        </div>
      ) : null}
    </div>
  );
}
