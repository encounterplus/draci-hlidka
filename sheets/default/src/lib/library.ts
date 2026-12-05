import type { Character } from './character'

/**
 * Lets the user pick entries of an entity from the library and adds a copy of each: to a list,
 * or in place of a single copy (`multiple: false`). `keys` are the entry's data the copy keeps,
 * as the schema's copies name them. Resolves with the entries picked.
 */
export async function addFromLibrary(character: Character, path: string, entity: string, keys: string[], multiple = true): Promise<EPEntry[]> {
  if (multiple) {
    const entries = await EP.pick({ entity, multiple: true })
    for (const entry of entries) {
      // one at a time: a refused copy reports through the store's error event, the others still go
      await character.embed(path, entry, keys).catch(() => {})
    }
    return entries
  }
  const entry = await EP.pick({ entity })
  if (entry) {
    await character.embed(path, entry, keys).catch(() => {})
  }
  return entry ? [entry] : []
}

/** What each copy keeps of its library entry: the schema's copies (schemas/character.json). */
export const copyKeys = {
  Race: ['size', 'speed', 'ability'],
  Profession: ['key', 'parent', 'abilities'],
  Weapon: ['properties', 'attack', 'damage', 'defense', 'damageTypes', 'weight'],
  Armor: ['armorQuality', 'weightClass', 'weight'],
  Shield: ['shieldQuality', 'weight'],
  Skill: ['attributes', 'knowledge'],
  Spell: ['type', 'profession', 'level', 'costs', 'base', 'difficulty', 'frequency', 'usage', 'check'],
  Equipment: ['weight'],
  MagicItem: []
}
