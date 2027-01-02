/**
 * Shared fulfillment for Stripe Checkout return + webhook.
 * Creates (or reuses) a private guide for a paid/preview session.
 */
import { createGuide, getGuideBySessionId } from '../auth/guides.ts';
import { createOneTimeGuideToken } from '../auth/tokens.ts';
import type { UserRecord } from '../auth/types.ts';
import { guideReadyEmailHtml, siteOrigin } from '../email/templates.ts';
import { sendTransactionalEmail } from '../email/send.ts';
import { generateWithAi } from './aiGenerate.ts';
import { plannerEnv } from './env.ts';
import { buildFullItinerary } from './generate.ts';
import type { FullItinerary, TripAnswers } from './types.ts';
import type { GuideRecord } from '../auth/types.ts';

export interface FulfillResult {
  guide: GuideRecord;
  magicUrl: string;
  emailPreviewId: string | null;
  emailPreviewMode: boolean;
  reused: boolean;
  previewMode: boolean;
}

export async function fulfillPaidGuide(input: {
  user: UserRecord;
  sessionId: string;
  answers: TripAnswers;
  previewMode: boolean;
  /** Skip sending email when webhook already notified or caller will send later. */
  sendEmail?: boolean;
}): Promise<FulfillResult> {
  const existing = await getGuideBySessionId(input.sessionId);
  if (existing && existing.userId === input.user.id) {
    const oneTime = await createOneTimeGuideToken(existing.id, input.user.id);
    const magicUrl = `${siteOrigin()}/guia/${existing.id}/?token=${encodeURIComponent(oneTime.token)}`;
    return {
      guide: existing,
      magicUrl,
      emailPreviewId: null,
      emailPreviewMode: true,
      reused: true,
      previewMode: existing.previewMode,
    };
  }

  const openaiConfigured = Boolean(plannerEnv.openaiApiKey());
  const itinerary: FullItinerary = openaiConfigured
    ? await generateWithAi(input.answers, input.sessionId)
    : buildFullItinerary(
        input.answers,
        input.previewMode ? 'preview' : 'deterministic',
        input.sessionId,
      );

  const guide = await createGuide({
    userId: input.user.id,
    sessionId: input.sessionId,
    answers: input.answers,
    itinerary: {
      ...itinerary,
      source: openaiConfigured
        ? itinerary.source
        : input.previewMode
          ? 'preview'
          : 'deterministic',
    },
    previewMode: input.previewMode,
  });

  const oneTime = await createOneTimeGuideToken(guide.id, input.user.id);
  const magicUrl = `${siteOrigin()}/guia/${guide.id}/?token=${encodeURIComponent(oneTime.token)}`;

  let emailPreviewId: string | null = null;
  let emailPreviewMode = true;
  if (input.sendEmail !== false) {
    const mail = guideReadyEmailHtml({
      name: input.user.name,
      guideTitle: guide.title,
      magicUrl,
    });
    const sent = await sendTransactionalEmail({
      to: input.user.email,
      subject: mail.subject,
      html: mail.html,
      kind: 'guide-ready',
      meta: { guideId: guide.id, magicUrl },
    });
    emailPreviewId = sent.ok ? sent.email.id : null;
    emailPreviewMode = sent.ok ? sent.previewMode : true;
  }

  return {
    guide,
    magicUrl,
    emailPreviewId,
    emailPreviewMode,
    reused: false,
    previewMode: input.previewMode,
  };
}
