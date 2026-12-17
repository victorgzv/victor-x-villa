export type AuthProvider = 'password' | 'google' | 'preview-google';

export interface UserRecord {
  id: string;
  email: string;
  name: string;
  passwordHash?: string;
  provider: AuthProvider;
  googleSub?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicUser {
  id: string;
  email: string;
  name: string;
  provider: AuthProvider;
}

export interface ResetTokenRecord {
  token: string;
  userId: string;
  email: string;
  expiresAt: string;
  usedAt?: string;
  createdAt: string;
}

export interface OneTimeTokenRecord {
  token: string;
  guideId: string;
  userId: string;
  expiresAt: string;
  usedAt?: string;
  createdAt: string;
}

export interface GuideRecord {
  id: string;
  userId: string;
  title: string;
  mode: 'bangkok' | 'thailand';
  sessionId: string;
  answers: unknown;
  itinerary: unknown;
  previewMode: boolean;
  createdAt: string;
  updatedAt: string;
}

export const STORE_USERS = 'planner-users';
export const STORE_GUIDES = 'planner-guides';
export const STORE_ONE_TIME = 'planner-one-time-tokens';
export const STORE_RESET = 'planner-reset-tokens';
export const STORE_EMAIL_PREVIEWS = 'planner-email-previews';
export const STORE_USER_INDEX = 'planner-user-index';

export const SESSION_COOKIE = 'eb_session';
export const ONE_TIME_TTL_MS = 24 * 60 * 60 * 1000;
export const RESET_TTL_MS = 60 * 60 * 1000;
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
