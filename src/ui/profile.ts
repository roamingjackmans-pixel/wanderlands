// The player's profile: avatar look, settings, games played and wins. Plain JSON in localStorage 'wl.profile', with a
// version and a migrate that never throws and never wipes. `updated` and `totals.runs` are what cloud sync compares.
import type { AvatarLook } from '../core/types';
import { isFace } from './facePhoto';

export const PROFILE_VERSION = 1;
export const PROFILE_KEY = 'wl.profile';
export const GAME_KEY = 'wl.game';

export type Quality = 'low' | 'high';
export type TextSize = 'small' | 'normal' | 'large';

export interface Settings {
  master: number; // 0..1
  music: number;
  voice: number;
  /** null = open mic; otherwise the KeyboardEvent.code held to talk */
  pushToTalk: string | null;
  lookSensitivity: number; // 0.2..3
  invertPitch: boolean;
  quality: Quality;
  reducedMotion: boolean;
  textSize: TextSize;
  /** your rolls wait for you to pick up, shake and throw the dice; off: they roll on their own */
  handThrow: boolean;
}

export interface Profile {
  v: number;
  updated: number;
  /** false until the avatar creator has been finished once */
  created: boolean;
  look: AvatarLook;
  settings: Settings;
  totals: { runs: number; wins: number };
  /** the first-game tips were finished or dismissed */
  tipsDone: boolean;
  /** HUD panels folded away */
  fold: { quests: boolean; log: boolean; track: boolean };
}

export const SPECIES: AvatarLook['species'][] = ['human', 'elf', 'orc', 'goblin', 'lizardfolk', 'mushroom'];
export const HATS: AvatarLook['hat'][] = ['none', 'wizard', 'hood', 'horned', 'crown', 'plague', 'mask', 'flowers'];
export const OUTFITS: AvatarLook['outfit'][] = ['robe', 'leather', 'plate', 'rags', 'cloak'];
export const PETS: AvatarLook['pet'][] = ['none', 'toad', 'raven', 'slime', 'cat', 'wisp'];

export const SKINS: Record<AvatarLook['species'], number[]> = {
  human: [0xffdbac, 0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0x5c3a1e],
  elf: [0xf6e7d2, 0xe2c9a6, 0xc9dccf, 0xcab8e2, 0x9f7d64],
  orc: [0x7a9a4a, 0x5f7f3a, 0x8aa86a, 0x6b6b3a, 0x4f6a5a],
  goblin: [0x9bbf4a, 0x6f9a3a, 0xb5c96a, 0x7fae86, 0xa38f4a],
  lizardfolk: [0x3f8f6a, 0x5aa36b, 0x8a9a3a, 0x3a6f8f, 0xa0522d],
  mushroom: [0xe8d8c0, 0xc0392b, 0xd8a7c9, 0x9b7bb5, 0xd9a441],
};
export const EYES = [0x3b2a1a, 0x2e6fb0, 0x3f8f3f, 0xd4a017, 0xb03030, 0x8a5cc0, 0xe8e8e8];
export const CLOTH = [0x6b2d2d, 0x2d4a6b, 0x2f5a35, 0x5a3d6b, 0x7a5a2a, 0x3a3a3a, 0xc9b48a, 0x8a3a5a];
export const TRIM = [0xc9a227, 0xb0b0b8, 0xa8693a, 0x1c1c1c, 0xf0e6d0, 0x7a2a2a];
/** Rune dice colours: bone first (the classic look), then dyed and stained woods and stones. */
export const DICE_COLORS = [0xf4e8cc, 0xc9433a, 0x3f8a4a, 0x3a6fb0, 0x7a4fa8, 0xd9a43a, 0x2a2a30, 0x7fc8c0];
export const TOKENS = [0xe74c3c, 0x3498db, 0x2ecc71, 0xf1c40f, 0x9b59b6, 0xe67e22, 0x1abc9c, 0xecf0f1];

const pickOf = <T>(list: readonly T[], r: () => number): T => list[Math.floor(r() * list.length)]!;

const NAME_A = ['Bram', 'Mira', 'Tock', 'Wren', 'Ossa', 'Fen', 'Quill', 'Rook', 'Sable', 'Pip', 'Hollis', 'Juniper'];
const NAME_B = ['of the Ash', 'Saltfoot', 'the Bold', 'Mossback', 'Tinwhistle', 'Glimmerhand', 'the Wanderer', 'Cinder'];

export function randomLook(r: () => number = Math.random, name?: string): AvatarLook {
  const species = pickOf(SPECIES, r);
  return {
    name: name ?? `${pickOf(NAME_A, r)} ${pickOf(NAME_B, r)}`,
    species,
    skin: pickOf(SKINS[species], r),
    eyes: pickOf(EYES, r),
    hat: pickOf(HATS, r),
    outfit: pickOf(OUTFITS, r),
    outfitColor: pickOf(CLOTH, r),
    trimColor: pickOf(TRIM, r),
    pet: pickOf(PETS, r),
    tokenColor: pickOf(TOKENS, r),
    diceColor: DICE_COLORS[0]!,
  };
}

export function defaultSettings(reducedMotion = false): Settings {
  return {
    master: 0.8, music: 0.5, voice: 1, pushToTalk: null, lookSensitivity: 1, invertPitch: false,
    quality: 'high', reducedMotion, textSize: 'normal', handThrow: true,
  };
}

export function defaultProfile(reducedMotion = false): Profile {
  return {
    v: PROFILE_VERSION, updated: 0, created: false, look: randomLook(), settings: defaultSettings(reducedMotion), totals: { runs: 0, wins: 0 },
    tipsDone: false, fold: { quests: false, log: false, track: false },
  };
}

const num = (v: unknown, d: number, lo = -Infinity, hi = Infinity): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
const oneOf = <T>(v: unknown, list: readonly T[], d: T): T => (list.includes(v as T) ? (v as T) : d);

/** Bring any stored profile (old version, partial, garbage) up to the current shape. Never throws. */
export function migrateProfile(raw: unknown, reducedMotion = false): Profile {
  const base = defaultProfile(reducedMotion);
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<Profile> & Record<string, unknown>;
  const l = (r.look && typeof r.look === 'object' ? r.look : {}) as Partial<AvatarLook>;
  const s = (r.settings && typeof r.settings === 'object' ? r.settings : {}) as Partial<Settings>;
  const species = oneOf(l.species, SPECIES, base.look.species);
  const look: AvatarLook = {
    name: typeof l.name === 'string' && l.name.trim() ? l.name.slice(0, 24) : base.look.name,
    species,
    skin: num(l.skin, SKINS[species][0]!, 0, 0xffffff),
    eyes: num(l.eyes, base.look.eyes, 0, 0xffffff),
    hat: oneOf(l.hat, HATS, base.look.hat),
    outfit: oneOf(l.outfit, OUTFITS, base.look.outfit),
    outfitColor: num(l.outfitColor, base.look.outfitColor, 0, 0xffffff),
    trimColor: num(l.trimColor, base.look.trimColor, 0, 0xffffff),
    pet: oneOf(l.pet, PETS, base.look.pet),
    tokenColor: num(l.tokenColor, base.look.tokenColor, 0, 0xffffff),
    diceColor: num(l.diceColor, DICE_COLORS[0]!, 0, 0xffffff),
    ...(isFace(l.face) ? { face: l.face } : {}),
  };
  const settings: Settings = {
    master: num(s.master, base.settings.master, 0, 1),
    music: num(s.music, base.settings.music, 0, 1),
    voice: num(s.voice, base.settings.voice, 0, 1),
    pushToTalk: typeof s.pushToTalk === 'string' && s.pushToTalk && s.pushToTalk !== 'Escape' ? s.pushToTalk.slice(0, 32) : null,
    lookSensitivity: num(s.lookSensitivity, 1, 0.2, 3),
    invertPitch: !!s.invertPitch,
    quality: oneOf(s.quality, ['low', 'high'] as const, 'high'),
    reducedMotion: typeof s.reducedMotion === 'boolean' ? s.reducedMotion : reducedMotion,
    textSize: oneOf(s.textSize, ['small', 'normal', 'large'] as const, 'normal'),
    handThrow: typeof s.handThrow === 'boolean' ? s.handThrow : true,
  };
  const t = (r.totals && typeof r.totals === 'object' ? r.totals : {}) as Partial<Profile['totals']>;
  const f = (r.fold && typeof r.fold === 'object' ? r.fold : {}) as Partial<Profile['fold']>;
  return {
    v: PROFILE_VERSION,
    updated: num(r.updated, 0, 0),
    created: typeof r.created === 'boolean' ? r.created : !!r.look && typeof r.look === 'object',
    look,
    settings,
    totals: { runs: Math.floor(num(t.runs, 0, 0)), wins: Math.floor(num(t.wins, 0, 0)) },
    // a profile from before tips existed that has finished games has played before: don't teach it again
    tipsDone: typeof r.tipsDone === 'boolean' ? r.tipsDone : num(t.runs, 0, 0) > 0,
    fold: { quests: f.quests === true, log: f.log === true, track: f.track === true },
  };
}

export function loadProfile(reducedMotion = false): Profile {
  try {
    const s = localStorage.getItem(PROFILE_KEY);
    return migrateProfile(s ? JSON.parse(s) : null, reducedMotion);
  } catch {
    return defaultProfile(reducedMotion);
  }
}

export function saveProfile(p: Profile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
  } catch {
    /* storage blocked: keep playing */
  }
}

export function keyLabel(code: string | null): string {
  if (!code) return 'Open mic';
  return code.replace(/^Key/, '').replace(/^Digit/, '').replace(/Left$|Right$/, '');
}
