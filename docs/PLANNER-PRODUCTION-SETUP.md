# Planificador con IA — checklist de producción

Guía paso a paso para poner en marcha el funnel de 5 € (cuestionario → preview → Stripe → `/guia/[id]` → emails) en Netlify.

## 1. Variables en Netlify

Site settings → Environment variables. Marca como **Secret** las claves privadas.

| Variable | Obligatoria en prod | Notas |
|----------|---------------------|--------|
| `SESSION_SECRET` | Sí | Cadena larga aleatoria (p. ej. `openssl rand -hex 32`). Firma la cookie HTTP-only. |
| `SITE_URL` | Sí | Origen canónico, p. ej. `https://tudominio.com` (sin barra final). Usado por Stripe, OAuth y emails. |
| `STRIPE_SECRET_KEY` | Sí (cobros reales) | `sk_live_…` en prod / `sk_test_…` en staging. Sin ella, la UI ofrece **Modo vista previa (sin cobro real)**. |
| `STRIPE_WEBHOOK_SECRET` | Sí (con Stripe) | `whsec_…` del endpoint `POST /api/planner/webhook`. |
| `OPENAI_API_KEY` | Recomendada | Sin ella, el generador determinista + RAG lexical sigue funcionando. |
| `PLANNER_AI_MODEL` | No | Default `gpt-4o-mini`. |
| `ENABLE_RAG_EMBEDDINGS` | No | `true` en build + `OPENAI_API_KEY` → embeddings en el índice RAG. |
| `RESEND_API_KEY` | Sí (emails reales) | Sin ella, los emails se guardan en `/cuenta/emails/` (ideal para Deploy Preview). |
| `EMAIL_FROM` | Con Resend | Formato: `Explora Bangkok <hola@tudominio.com>` (dominio verificado en Resend). |
| `GOOGLE_CLIENT_ID` | Opcional | Junto con el secret habilita Google OAuth real. |
| `GOOGLE_CLIENT_SECRET` | Opcional | Sin ambos → botón **Google simulado** en Deploy Preview. |
| `ADVISORY_BOOKING_URL` | Recomendada | Calendly / booking para la CTA «Asesoría 1 a 1». |

Copia de referencia: `.env.example`.

## 2. Stripe Checkout (5 €)

1. Crea una cuenta Stripe (modo test primero).
2. Copia `STRIPE_SECRET_KEY` a Netlify (context: Production + Deploy Previews si quieres probar cobros de test).
3. En Stripe Dashboard → Developers → Webhooks → Add endpoint:
   - URL: `https://TU-DOMINIO/api/planner/webhook`
   - Evento: `checkout.session.completed`
4. Copia el **Signing secret** → `STRIPE_WEBHOOK_SECRET`.
5. Flujo de verificación:
   - Return URL del Checkout llama a `POST /api/planner/unlock` con `session_id`.
   - El webhook también cumple el pedido (idempotente por `sessionId`: no crea guías duplicadas).

## 3. Google OAuth

1. Google Cloud Console → OAuth 2.0 Client (Web).
2. Authorized redirect URI: `https://TU-DOMINIO/api/auth/google/callback`
3. Pega `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` en Netlify.
4. Sin estas vars, el Deploy Preview ofrece login Google simulado para probar el funnel completo.

## 4. Resend (emails)

1. Verifica el dominio en [Resend](https://resend.com).
2. Crea API key → `RESEND_API_KEY`.
3. `EMAIL_FROM` debe usar ese dominio.
4. Emails enviados:
   - Bienvenida al registrarse
   - Restablecer contraseña (enlace 1 h)
   - Guía lista (enlace mágico de un solo uso, 24 h)

## 5. RAG (guías + Reels)

- En cada `npm run build` / deploy, `scripts/build-planner-rag.mjs` regenera `src/data/planner-rag-index.generated.json`.
- Indexa las **18 guías pilar** de Explora Bangkok + ~200 Reels curados (`title`, `topics`, `places`, `keywords`, `summary`).
- Los itinerarios y «Basado en…» solo enlazan pilares vivos (los slugs retirados redirigen 301 en `public/_redirects`).
- Los commits diarios de Sync Instagram Reels actualizan el conocimiento del planificador sin pasos manuales.

## 6. Prueba rápida en Deploy Preview (sin Stripe/Resend)

1. Abre `/planificador/` → elige modo → completa chips → preview.
2. Crea cuenta o usa Google simulado.
3. Pulsa **Modo vista previa (sin cobro real)**.
4. Abre el email en `/cuenta/emails/` → enlace mágico → `/guia/[id]/`.
5. Comprueba mapa, checklist, imprimir/PDF, dark/light.

## 7. Seguridad (ya implementada)

- Cookie de sesión firmada HMAC (`SESSION_SECRET`), HTTP-only.
- Enlaces mágicos de un solo uso; caducados/usados/ajenos → login con mensaje en español.
- Unlock idempotente por `sessionId` (Checkout return + webhook).
- Rate limits en login, registro, forgot-password, checkout y unlock.
- Metadata Stripe con `userId`; unlock rechaza mismatch de cuenta.
