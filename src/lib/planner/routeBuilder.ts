/** Shared route helpers — prefer generate.ts / thailandPlan.ts / bangkokPlan.ts. */
export {
  buildRoute,
  formatRouteStrip,
  bufferNoteFor,
  dailyBudgetRange,
  routeSummaryText,
} from './generate.ts';

export {
  resolveReturnCity,
  applyReturnBuffer,
  formatThailandRouteStrip,
} from './thailandPlan.ts';
