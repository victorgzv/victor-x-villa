/**
 * Feature flags. The AI planner (chat UI + /api/chat) stays in the repo but is
 * off unless PUBLIC_ENABLE_AI_PLANNER is exactly "true".
 */
export const AI_PLANNER_ENABLED = import.meta.env.PUBLIC_ENABLE_AI_PLANNER === 'true';
