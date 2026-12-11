import { agentEnv } from '../env.ts';
import { searchGuides } from './searchGuides.ts';
import { suggestAffiliate } from './suggestAffiliate.ts';
import { buildItinerary } from './buildItinerary.ts';
import { searchGetYourGuide } from './searchGetYourGuide.ts';

export { searchGuides, suggestAffiliate, buildItinerary, searchGetYourGuide };
export { searchGuidesInputSchema } from './searchGuides.ts';
export { suggestAffiliateInputSchema } from './suggestAffiliate.ts';
export { buildItineraryInputSchema } from './buildItinerary.ts';
export { searchGetYourGuideInputSchema } from './searchGetYourGuide.ts';

/**
 * Tools for streamText.
 * Affiliate + GetYourGuide search are always on so the chat can surface offers.
 * Extra planning tools stay behind TOOLS_ENABLED.
 */
export function getAgentTools() {
  const offerTools = {
    searchGetYourGuide,
    suggestAffiliate,
  };

  if (!agentEnv.toolsEnabled()) {
    return offerTools;
  }

  return {
    ...offerTools,
    searchGuides,
    buildItinerary,
  };
}
