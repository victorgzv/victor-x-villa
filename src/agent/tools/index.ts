import { agentEnv } from '../env.ts';
import { searchGuides } from './searchGuides.ts';
import { suggestAffiliate } from './suggestAffiliate.ts';
import { buildItinerary } from './buildItinerary.ts';

export { searchGuides, suggestAffiliate, buildItinerary };
export {
  searchGuidesInputSchema,
} from './searchGuides.ts';
export { suggestAffiliateInputSchema } from './suggestAffiliate.ts';
export { buildItineraryInputSchema } from './buildItinerary.ts';

/** Tool map for streamText. Empty when TOOLS_ENABLED is not true. */
export function getAgentTools() {
  if (!agentEnv.toolsEnabled()) {
    return undefined;
  }
  return {
    searchGuides,
    suggestAffiliate,
    buildItinerary,
  };
}
