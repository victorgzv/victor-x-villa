import { readEnv } from '../envRead.ts';

export const authEnv = {
  sessionSecret: () => readEnv('SESSION_SECRET'),
  googleClientId: () => readEnv('GOOGLE_CLIENT_ID'),
  googleClientSecret: () => readEnv('GOOGLE_CLIENT_SECRET'),
  resendApiKey: () => readEnv('RESEND_API_KEY'),
  emailFrom: () =>
    readEnv('EMAIL_FROM') || 'Explora Bangkok <noreply@explora-bangkok.local>',
  advisoryBookingUrl: () => readEnv('ADVISORY_BOOKING_URL'),
  siteUrl: () =>
    readEnv('SITE_URL') ||
    readEnv('URL') ||
    readEnv('DEPLOY_PRIME_URL') ||
    readEnv('PUBLIC_SITE_URL') ||
    'http://localhost:4321',
  isProductionHttps: () => {
    // Only set Secure cookies when the public site URL is actually HTTPS.
    // (Netlify's URL env alone must not force Secure on local http://127.0.0.1.)
    const url = authEnv.siteUrl();
    return url.startsWith('https://');
  },
  googleConfigured: () =>
    Boolean(authEnv.googleClientId() && authEnv.googleClientSecret()),
  emailConfigured: () => Boolean(authEnv.resendApiKey()),
};
