// The content registry: shared cards plus one campaign's own tiles, enemies, items, encounters and quests.
// Systems look content up here by id and never special-case an id.
import type {
  AgendaDef, CampaignDef, EncounterCard, EnemyDef, ItemDef, PerkDef, QuestDef, TileDef, TraitDef, WandererDef,
} from '../core/types';
import { ITEMS } from './items';
import { AGENDAS } from './agendas';
import { PERKS } from './perks';
import { TRAITS } from './traits';
import { WANDERERS } from './wanderers';
import { SHARED_ENCOUNTERS } from './encounters';
import { ALEMBIC } from './campaigns/alembic';
import { VERDANT } from './campaigns/verdant';
import { HOLLOW } from './campaigns/hollow';

export const CAMPAIGNS: CampaignDef[] = [ALEMBIC, VERDANT, HOLLOW];
export { WANDERERS, TRAITS, PERKS };

export interface Content {
  campaign: CampaignDef;
  tiles: Record<string, TileDef>;
  enemies: Record<string, EnemyDef>;
  items: Record<string, ItemDef>;
  encounters: Record<string, EncounterCard>;
  quests: Record<string, QuestDef>;
  agendas: Record<string, AgendaDef>;
  perks: Record<string, PerkDef>;
  traits: Record<string, TraitDef>;
  wanderers: Record<string, WandererDef>;
}

const byId = <T extends { id: string }>(list: T[]): Record<string, T> => Object.fromEntries(list.map((x) => [x.id, x]));
const cache: Record<string, Content> = {};

export function contentFor(campaignId: string): Content {
  const hit = cache[campaignId];
  if (hit) return hit;
  const campaign = CAMPAIGNS.find((c) => c.id === campaignId);
  if (!campaign) throw new Error(`Unknown campaign ${campaignId}`);
  const c: Content = {
    campaign,
    tiles: byId(campaign.tiles),
    enemies: byId(campaign.enemies),
    items: byId([...ITEMS, ...campaign.items]),
    encounters: byId([...SHARED_ENCOUNTERS, ...campaign.encounters]),
    quests: byId(campaign.quests),
    agendas: byId(AGENDAS),
    perks: byId(PERKS),
    traits: byId(TRAITS),
    wanderers: byId(WANDERERS),
  };
  cache[campaignId] = c;
  return c;
}
