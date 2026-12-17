function read(name: string): string | undefined {
  const fromProcess =
    typeof process !== 'undefined' ? process.env[name] : undefined;
  const fromMeta =
    typeof import.meta !== 'undefined'
      ? (import.meta.env as Record<string, string | undefined>)[name]
      : undefined;
  const value = fromProcess ?? fromMeta;
  return value && String(value).trim() !== '' ? String(value).trim() : undefined;
}

export const authEnv = {
  sessionSecret: () => read('SESSION_SECRET'),
  googleClientId: () => read('GOOGLE_CLIENT_ID'),
  googleClientSecret: () => read('GOOGLE_CLIENT_SECRET'),
  resendApiKey: () => read('RESEND_API_KEY'),
  emailFrom: () =>
    read('EMAIL_FROM') || 'Explora Bangkok <noreply@explora-bangkok.local>',
  advisoryBookingUrl: () => read('ADVISORY_BOOKING_URL'),
  siteUrl: () =>
    read('SITE_URL') ||
    read('URL') ||
    read('DEPLOY_PRIME_URL') ||
    read('PUBLIC_SITE_URL') ||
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
