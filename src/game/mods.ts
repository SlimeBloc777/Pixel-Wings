import type { BirdSkin, BirdSkinId, GameMapDef, MapId } from './types';

export const MOD_STORAGE_KEY = 'pixel_wing_mods_v1';
export const MAX_MODS = 20;
export const MAX_SKINS_PER_MOD = 10;
export const MAX_MAPS_PER_MOD = 10;
export const MAX_MOD_JSON_BYTES = 256 * 1024;

export interface ModBirdSkin {
  id: string;
  name: string;
  body: string;
  bodyDark: string;
  bodyLight: string;
  belly: string;
  wing: string;
  beak: string;
  beakDark: string;
  outline: string;
}

export interface ModMapTheme {
  id: string;
  name: string;
  skyPreviewTop: string;
  skyPreviewBottom: string;
  horizonColor: string;
  accentColor: string;
  groundTop: string;
  groundBody: string;
  pipeBase: string;
  pipeLight: string;
}

export interface ModPhysicsTweaks {
  gravityScale?: number;
  flapScale?: number;
  speedScale?: number;
  gapScale?: number;
  maxFallScale?: number;
}

export interface ModPack {
  id: string;
  name: string;
  version: string;
  author: string;
  description?: string;
  enabled: boolean;
  skins: ModBirdSkin[];
  maps: ModMapTheme[];
  physics?: ModPhysicsTweaks;
}

export interface ModStoreState {
  mods: ModPack[];
  activeModSkinKey: string | null;
  activeModMapKey: string | null;
}

export interface ResolvedModSkin extends BirdSkin {
  key: string;
  modId: string;
  modName: string;
}

export interface ResolvedModMap extends GameMapDef {
  key: string;
  modId: string;
  modName: string;
}

export type ModValidationErrorCode =
  | 'invalid_json'
  | 'invalid_object'
  | 'invalid_id'
  | 'invalid_name'
  | 'invalid_skin'
  | 'invalid_map'
  | 'invalid_hex'
  | 'empty_mod'
  | 'max_mods';

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,32}$/;
const memoryModStorage = new Map<string, string>();

export const PHYSICS_BOUNDS = {
  gravityScale: { min: 0.5, max: 1.8 },
  flapScale: { min: 0.7, max: 1.5 },
  speedScale: { min: 0.6, max: 1.8 },
  gapScale: { min: 0.7, max: 1.6 },
  maxFallScale: { min: 0.6, max: 1.6 },
} as const;

export const DEFAULT_PHYSICS_MULTIPLIERS: Required<ModPhysicsTweaks> = {
  gravityScale: 1,
  flapScale: 1,
  speedScale: 1,
  gapScale: 1,
  maxFallScale: 1,
};

function clampNumber(val: unknown, min: number, max: number): number | undefined {
  if (typeof val !== 'number' || !Number.isFinite(val)) return undefined;
  return Math.round(Math.min(max, Math.max(min, val)) * 100) / 100;
}

function cleanText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function isValidHex(val: unknown): val is string {
  return typeof val === 'string' && HEX_COLOR_RE.test(val.trim());
}

export function makeModItemKey(modId: string, itemId: string): string {
  return `${modId}::${itemId}`;
}

function sanitizePhysics(raw: unknown): ModPhysicsTweaks | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const p = raw as Record<string, unknown>;
  const out: ModPhysicsTweaks = {};
  const g = clampNumber(p.gravityScale, PHYSICS_BOUNDS.gravityScale.min, PHYSICS_BOUNDS.gravityScale.max);
  const f = clampNumber(p.flapScale, PHYSICS_BOUNDS.flapScale.min, PHYSICS_BOUNDS.flapScale.max);
  const s = clampNumber(p.speedScale, PHYSICS_BOUNDS.speedScale.min, PHYSICS_BOUNDS.speedScale.max);
  const gap = clampNumber(p.gapScale, PHYSICS_BOUNDS.gapScale.min, PHYSICS_BOUNDS.gapScale.max);
  const mf = clampNumber(p.maxFallScale, PHYSICS_BOUNDS.maxFallScale.min, PHYSICS_BOUNDS.maxFallScale.max);
  if (g !== undefined) out.gravityScale = g;
  if (f !== undefined) out.flapScale = f;
  if (s !== undefined) out.speedScale = s;
  if (gap !== undefined) out.gapScale = gap;
  if (mf !== undefined) out.maxFallScale = mf;
  return Object.keys(out).length > 0 ? out : undefined;
}

export function hasPhysicsTweaks(mod: ModPack): boolean {
  if (!mod.physics) return false;
  return (
    (mod.physics.gravityScale !== undefined && mod.physics.gravityScale !== 1) ||
    (mod.physics.flapScale !== undefined && mod.physics.flapScale !== 1) ||
    (mod.physics.speedScale !== undefined && mod.physics.speedScale !== 1) ||
    (mod.physics.gapScale !== undefined && mod.physics.gapScale !== 1) ||
    (mod.physics.maxFallScale !== undefined && mod.physics.maxFallScale !== 1)
  );
}

function validateSkin(
  raw: unknown,
): { ok: true; skin: ModBirdSkin } | { ok: false; errorCode: ModValidationErrorCode; detail: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, errorCode: 'invalid_skin', detail: 'skin' };
  }
  const s = raw as Record<string, unknown>;
  const id = cleanText(s.id, 32);
  const name = cleanText(s.name, 20);
  if (!SAFE_ID_RE.test(id) || !name) {
    return { ok: false, errorCode: 'invalid_skin', detail: id || 'skin' };
  }
  const colorFields: Array<keyof Omit<ModBirdSkin, 'id' | 'name'>> = [
    'body',
    'bodyDark',
    'bodyLight',
    'belly',
    'wing',
    'beak',
    'beakDark',
    'outline',
  ];
  const parsed: Record<string, string> = {};
  for (const field of colorFields) {
    const rawColor = s[field];
    if (rawColor === undefined) {
      // Allow concise mods specifying core colors by deriving sensible fallbacks.
      if (field === 'bodyDark' && isValidHex(s.body)) parsed[field] = String(s.body).trim();
      else if (field === 'bodyLight' && isValidHex(s.body)) parsed[field] = String(s.body).trim();
      else if (field === 'beakDark' && isValidHex(s.beak)) parsed[field] = String(s.beak).trim();
      else if (field === 'outline') parsed[field] = '#18181b';
      else if (field === 'belly') parsed[field] = '#f8fafc';
      else if (field === 'wing') parsed[field] = '#e2e8f0';
      else if (field === 'beak') parsed[field] = '#f97316';
      else return { ok: false, errorCode: 'invalid_hex', detail: `${id}.${field}` };
    } else if (!isValidHex(rawColor)) {
      return { ok: false, errorCode: 'invalid_hex', detail: `${id}.${field}` };
    } else {
      parsed[field] = rawColor.trim();
    }
  }
  return {
    ok: true,
    skin: {
      id,
      name,
      body: parsed.body,
      bodyDark: parsed.bodyDark,
      bodyLight: parsed.bodyLight,
      belly: parsed.belly,
      wing: parsed.wing,
      beak: parsed.beak,
      beakDark: parsed.beakDark,
      outline: parsed.outline,
    },
  };
}

function validateMap(
  raw: unknown,
): { ok: true; map: ModMapTheme } | { ok: false; errorCode: ModValidationErrorCode; detail: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, errorCode: 'invalid_map', detail: 'map' };
  }
  const m = raw as Record<string, unknown>;
  const id = cleanText(m.id, 32);
  const name = cleanText(m.name, 20);
  if (!SAFE_ID_RE.test(id) || !name) {
    return { ok: false, errorCode: 'invalid_map', detail: id || 'map' };
  }
  const colorFields: Array<keyof Omit<ModMapTheme, 'id' | 'name'>> = [
    'skyPreviewTop',
    'skyPreviewBottom',
    'horizonColor',
    'accentColor',
    'groundTop',
    'groundBody',
    'pipeBase',
    'pipeLight',
  ];
  const parsed: Record<string, string> = {};
  for (const field of colorFields) {
    const rawColor = m[field];
    if (rawColor === undefined) {
      if (field === 'horizonColor' && isValidHex(m.skyPreviewBottom)) {
        parsed[field] = String(m.skyPreviewBottom).trim();
      } else if (field === 'accentColor' && isValidHex(m.pipeLight)) {
        parsed[field] = String(m.pipeLight).trim();
      } else if (field === 'pipeLight' && isValidHex(m.pipeBase)) {
        parsed[field] = String(m.pipeBase).trim();
      } else {
        return { ok: false, errorCode: 'invalid_hex', detail: `${id}.${field}` };
      }
    } else if (!isValidHex(rawColor)) {
      return { ok: false, errorCode: 'invalid_hex', detail: `${id}.${field}` };
    } else {
      parsed[field] = rawColor.trim();
    }
  }
  return {
    ok: true,
    map: {
      id,
      name,
      skyPreviewTop: parsed.skyPreviewTop,
      skyPreviewBottom: parsed.skyPreviewBottom,
      horizonColor: parsed.horizonColor,
      accentColor: parsed.accentColor,
      groundTop: parsed.groundTop,
      groundBody: parsed.groundBody,
      pipeBase: parsed.pipeBase,
      pipeLight: parsed.pipeLight,
    },
  };
}

export function validateAndParseModJson(
  rawJson: string,
): { ok: true; mod: ModPack } | { ok: false; errorCode: ModValidationErrorCode; detail?: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, errorCode: 'invalid_json' };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, errorCode: 'invalid_object' };
  }
  const obj = parsed as Record<string, unknown>;
  const id = cleanText(obj.id, 32);
  if (!SAFE_ID_RE.test(id)) {
    return { ok: false, errorCode: 'invalid_id', detail: id || 'id' };
  }
  const name = cleanText(obj.name, 32);
  if (!name) {
    return { ok: false, errorCode: 'invalid_name' };
  }
  const version = cleanText(obj.version, 16) || '1.0.0';
  const author = cleanText(obj.author, 24) || 'Comunidad';
  const description = cleanText(obj.description, 120) || undefined;
  const enabled = typeof obj.enabled === 'boolean' ? obj.enabled : true;

  const skinsRaw = Array.isArray(obj.skins) ? obj.skins.slice(0, MAX_SKINS_PER_MOD) : [];
  const skins: ModBirdSkin[] = [];
  const seenSkinIds = new Set<string>();
  for (const s of skinsRaw) {
    const res = validateSkin(s);
    if (!res.ok) return res;
    if (!seenSkinIds.has(res.skin.id)) {
      seenSkinIds.add(res.skin.id);
      skins.push(res.skin);
    }
  }

  const mapsRaw = Array.isArray(obj.maps) ? obj.maps.slice(0, MAX_MAPS_PER_MOD) : [];
  const maps: ModMapTheme[] = [];
  const seenMapIds = new Set<string>();
  for (const m of mapsRaw) {
    const res = validateMap(m);
    if (!res.ok) return res;
    if (!seenMapIds.has(res.map.id)) {
      seenMapIds.add(res.map.id);
      maps.push(res.map);
    }
  }

  const physics = sanitizePhysics(obj.physics);
  if (skins.length === 0 && maps.length === 0 && !physics) {
    return { ok: false, errorCode: 'empty_mod' };
  }

  return {
    ok: true,
    mod: {
      id,
      name,
      version,
      author,
      description,
      enabled,
      skins,
      maps,
      ...(physics ? { physics } : {}),
    },
  };
}

export function loadModStore(): ModStoreState {
  if (typeof window === 'undefined') {
    return { mods: [], activeModSkinKey: null, activeModMapKey: null };
  }
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(MOD_STORAGE_KEY);
  } catch {
    raw = memoryModStorage.get(MOD_STORAGE_KEY) ?? null;
  }
  if (!raw) {
    return { mods: [], activeModSkinKey: null, activeModMapKey: null };
  }
  try {
    const parsed = JSON.parse(raw) as Partial<ModStoreState>;
    const rawMods = Array.isArray(parsed?.mods) ? parsed.mods.slice(0, MAX_MODS) : [];
    const mods: ModPack[] = [];
    const seen = new Set<string>();
    for (const item of rawMods) {
      const res = validateAndParseModJson(JSON.stringify(item));
      if (res.ok && !seen.has(res.mod.id)) {
        seen.add(res.mod.id);
        mods.push(res.mod);
      }
    }
    const validSkinKeys = new Set(getEnabledModSkins({ mods, activeModSkinKey: null, activeModMapKey: null }).map((s) => s.key));
    const validMapKeys = new Set(getEnabledModMaps({ mods, activeModSkinKey: null, activeModMapKey: null }).map((m) => m.key));
    const activeModSkinKey =
      typeof parsed?.activeModSkinKey === 'string' && validSkinKeys.has(parsed.activeModSkinKey)
        ? parsed.activeModSkinKey
        : null;
    const activeModMapKey =
      typeof parsed?.activeModMapKey === 'string' && validMapKeys.has(parsed.activeModMapKey)
        ? parsed.activeModMapKey
        : null;
    return { mods, activeModSkinKey, activeModMapKey };
  } catch {
    return { mods: [], activeModSkinKey: null, activeModMapKey: null };
  }
}

export function saveModStore(state: ModStoreState): void {
  if (typeof window === 'undefined') return;
  try {
    const serialized = JSON.stringify(state);
    try {
      window.localStorage.setItem(MOD_STORAGE_KEY, serialized);
      memoryModStorage.delete(MOD_STORAGE_KEY);
    } catch {
      memoryModStorage.set(MOD_STORAGE_KEY, serialized);
    }
  } catch {
    // Ignore serialization errors gracefully
  }
}

export function getEnabledModSkins(store: ModStoreState): ResolvedModSkin[] {
  const out: ResolvedModSkin[] = [];
  for (const mod of store.mods) {
    if (!mod.enabled) continue;
    for (const skin of mod.skins) {
      out.push({
        key: makeModItemKey(mod.id, skin.id),
        modId: mod.id,
        modName: mod.name,
        id: 'classic' as BirdSkinId,
        name: skin.name,
        cost: 0,
        body: skin.body,
        bodyDark: skin.bodyDark,
        bodyLight: skin.bodyLight,
        belly: skin.belly,
        wing: skin.wing,
        beak: skin.beak,
        beakDark: skin.beakDark,
        outline: skin.outline,
      });
    }
  }
  return out;
}

export function getEnabledModMaps(store: ModStoreState): ResolvedModMap[] {
  const out: ResolvedModMap[] = [];
  for (const mod of store.mods) {
    if (!mod.enabled) continue;
    for (const map of mod.maps) {
      out.push({
        key: makeModItemKey(mod.id, map.id),
        modId: mod.id,
        modName: mod.name,
        id: 'default' as MapId,
        name: map.name,
        cost: 0,
        skyPreviewTop: map.skyPreviewTop,
        skyPreviewBottom: map.skyPreviewBottom,
        horizonColor: map.horizonColor,
        accentColor: map.accentColor,
        groundTop: map.groundTop,
        groundBody: map.groundBody,
        pipeBase: map.pipeBase,
        pipeLight: map.pipeLight,
      });
    }
  }
  return out;
}

export function getActiveModSkin(store: ModStoreState): ResolvedModSkin | null {
  if (!store.activeModSkinKey) return null;
  return getEnabledModSkins(store).find((s) => s.key === store.activeModSkinKey) ?? null;
}

export function getActiveModMap(store: ModStoreState): ResolvedModMap | null {
  if (!store.activeModMapKey) return null;
  return getEnabledModMaps(store).find((m) => m.key === store.activeModMapKey) ?? null;
}

export function getEffectivePhysicsMultipliers(store: ModStoreState): Required<ModPhysicsTweaks> {
  let gravityScale = 1;
  let flapScale = 1;
  let speedScale = 1;
  let gapScale = 1;
  let maxFallScale = 1;
  for (const mod of store.mods) {
    if (!mod.enabled || !mod.physics) continue;
    if (mod.physics.gravityScale !== undefined) gravityScale *= mod.physics.gravityScale;
    if (mod.physics.flapScale !== undefined) flapScale *= mod.physics.flapScale;
    if (mod.physics.speedScale !== undefined) speedScale *= mod.physics.speedScale;
    if (mod.physics.gapScale !== undefined) gapScale *= mod.physics.gapScale;
    if (mod.physics.maxFallScale !== undefined) maxFallScale *= mod.physics.maxFallScale;
  }
  return {
    gravityScale: clampNumber(gravityScale, PHYSICS_BOUNDS.gravityScale.min, PHYSICS_BOUNDS.gravityScale.max) ?? 1,
    flapScale: clampNumber(flapScale, PHYSICS_BOUNDS.flapScale.min, PHYSICS_BOUNDS.flapScale.max) ?? 1,
    speedScale: clampNumber(speedScale, PHYSICS_BOUNDS.speedScale.min, PHYSICS_BOUNDS.speedScale.max) ?? 1,
    gapScale: clampNumber(gapScale, PHYSICS_BOUNDS.gapScale.min, PHYSICS_BOUNDS.gapScale.max) ?? 1,
    maxFallScale: clampNumber(maxFallScale, PHYSICS_BOUNDS.maxFallScale.min, PHYSICS_BOUNDS.maxFallScale.max) ?? 1,
  };
}

export function hasActivePhysicsMods(store: ModStoreState): boolean {
  const m = getEffectivePhysicsMultipliers(store);
  return (
    m.gravityScale !== 1 ||
    m.flapScale !== 1 ||
    m.speedScale !== 1 ||
    m.gapScale !== 1 ||
    m.maxFallScale !== 1
  );
}

export function createSampleModTemplate(): ModPack {
  return {
    id: 'sunset_cyber_pack',
    name: 'Sunset Cyber Pack',
    version: '1.0.0',
    author: 'PixelModder',
    description: 'Skin retro ciber, mapa atardecer neon y gravedad suave local.',
    enabled: true,
    skins: [
      {
        id: 'cyber_wing',
        name: 'Cyber Wing',
        body: '#06b6d4',
        bodyDark: '#0e7490',
        bodyLight: '#67e8f9',
        belly: '#fef08a',
        wing: '#f472b6',
        beak: '#facc15',
        beakDark: '#ca8a04',
        outline: '#0f172a',
      },
    ],
    maps: [
      {
        id: 'vapor_dusk',
        name: 'Vapor Dusk',
        skyPreviewTop: '#1e1b4b',
        skyPreviewBottom: '#be185d',
        horizonColor: '#581c87',
        accentColor: '#38bdf8',
        groundTop: '#06b6d4',
        groundBody: '#1e1b4b',
        pipeBase: '#7c3aed',
        pipeLight: '#c084fc',
      },
    ],
    physics: {
      gravityScale: 0.9,
      flapScale: 1.0,
      speedScale: 1.0,
      gapScale: 1.1,
      maxFallScale: 1.0,
    },
  };
}

export function createSampleModTemplateJson(): string {
  return JSON.stringify(createSampleModTemplate(), null, 2);
}

export const CLASSIC_BASE_SKIN_COLORS: Omit<ModBirdSkin, 'id' | 'name'> = {
  body: '#f7d51d',
  bodyDark: '#d99b08',
  bodyLight: '#fff08a',
  belly: '#fef3c7',
  wing: '#ffffff',
  beak: '#f97316',
  beakDark: '#c2410c',
  outline: '#1e1b18',
};

export const DEFAULT_BASE_MAP_COLORS: Omit<ModMapTheme, 'id' | 'name'> = {
  skyPreviewTop: '#4dc1cb',
  skyPreviewBottom: '#a7ebf0',
  horizonColor: '#76b69d',
  accentColor: '#56c25b',
  groundTop: '#73bf2e',
  groundBody: '#ded895',
  pipeBase: '#5bb333',
  pipeLight: '#9ee558',
};

export function slugifyModId(raw: string, fallback = 'custom_mod'): string {
  const normalized = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^[_-]+|[_-]+$/g, '')
    .slice(0, 32);
  return SAFE_ID_RE.test(normalized) ? normalized : fallback;
}

export function adjustHexBrightness(hex: string, factor: number): string {
  const cleaned = hex.trim();
  if (!HEX_COLOR_RE.test(cleaned)) return cleaned;
  const num = parseInt(cleaned.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((num >> 16) & 255) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(((num >> 8) & 255) * factor)));
  const b = Math.min(255, Math.max(0, Math.round((num & 255) * factor)));
  const toHex = (c: number) => c.toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function createDefaultModBirdFromClassic(index: number): ModBirdSkin {
  const num = Math.max(1, index);
  return {
    id: `ave_${num}`,
    name: `Ave ${num}`,
    ...CLASSIC_BASE_SKIN_COLORS,
  };
}

export function createDefaultModMap(index: number): ModMapTheme {
  const num = Math.max(1, index);
  return {
    id: `mapa_${num}`,
    name: `Mapa ${num}`,
    ...DEFAULT_BASE_MAP_COLORS,
  };
}

export function createEmptyModDraft(): ModPack {
  return {
    id: 'mi_mod_apk',
    name: 'Mi Mod',
    version: '1.0.0',
    author: 'Creador',
    description: '',
    enabled: true,
    skins: [createDefaultModBirdFromClassic(1)],
    maps: [],
    physics: {
      gravityScale: 1,
      flapScale: 1,
      speedScale: 1,
      gapScale: 1,
      maxFallScale: 1,
    },
  };
}

export function getUtf8ByteLength(str: string): number {
  try {
    return new TextEncoder().encode(str).length;
  } catch {
    return str.length * 2;
  }
}
