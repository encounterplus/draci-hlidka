// Dračí Hlídka's rules the sheet applies (Příručka hráče, first level): game rules belong to the
// system, never to the SDK.
import type { Attribute, CharacterData } from '../../../../cache/schemas/character'
import { t } from './labels'

export type ProfessionKey = NonNullable<CharacterData['professionKey']>
type Weapon = NonNullable<CharacterData['weapons']>[number]
type Skill = NonNullable<CharacterData['skills']>[number]
export type Spell = NonNullable<CharacterData['spells']>[number]

/** The attributes in the deník's order. */
export const attributes: Attribute[] = ['strength', 'dexterity', 'constitution', 'intelligence', 'charisma']

/** The label key of an attribute: `Attribute.Strength`, or `AttributeAbr.Strength` with `abbreviation`. */
export function attributeKey(attribute: string, abbreviation = false) {
  return `${abbreviation ? 'AttributeAbr' : 'Attribute'}.${attribute[0].toUpperCase()}${attribute.slice(1)}`
}

/** Oprava za atribut: floor(stupeň / 2) - 5, as the `modifier` template filter. No value is +0. */
export function modifier(value: number | undefined) {
  return value === undefined || value === null ? 0 : Math.floor(value / 2) - 5
}

/** The modifier of one of the character's attributes. */
export function attributeModifier(data: CharacterData, attribute: string | undefined) {
  return attribute ? modifier(data.attributes?.[attribute as Attribute]) : 0
}

/** A number with its sign: `+2`, `-1`, `+0`. */
export function signed(value = 0) {
  return value < 0 ? String(value) : `+${value}`
}

// ROLLS

/** Ověřovací hod: 1k10 + oprava + stupeň dovednosti (or an attribute check alone). */
export function checkRoll(bonus = 0) {
  return `1d10${signed(bonus)}`
}

/**
 * A fight roll: Útočné or Obranné číslo + 1k6. The k6 explodes, as the rules say: every 6 rolls
 * again and adds.
 */
export function fightRoll(number = 0) {
  return `1d6!${signed(number)}`
}

// LIFE

/** Životy at the first level: 10 + ODO; written as the maximum when it is empty. */
export function startingHitPoints(data: CharacterData) {
  return 10 + attributeModifier(data, 'constitution')
}

/** Hranice smrti: -(10 + ODO). Životy at or below 0 mean unconsciousness, below this death. */
export function deathThreshold(data: CharacterData) {
  return -(10 + attributeModifier(data, 'constitution'))
}

/** Pohyblivost: the race's speed + OBR, unless written by hand (data.speed). */
export function calculatedSpeed(data: CharacterData) {
  return data.race?.speed === undefined ? undefined : data.race.speed + attributeModifier(data, 'dexterity')
}

// COMBAT (the deník's box: Boj tváří v tvář, Střelecký souboj)

/** Základní obrana: OBR + kvalita zbroje. */
export function basicDefense(data: CharacterData) {
  return attributeModifier(data, 'dexterity') + (data.armor?.armorQuality ?? 0)
}

/** A weapon shot or thrown rather than swung: its Útočné číslo takes OBR instead of SIL. */
export function isRanged(weapon: Weapon) {
  const properties = weapon.properties ?? []
  return !properties.includes('melee') && (properties.includes('ranged') || properties.includes('throwing'))
}

/** Útočné číslo: útočnost zbraně + SIL in melee, + OBR shooting or throwing. */
export function attackNumber(data: CharacterData, weapon: Weapon) {
  return (weapon.attack ?? 0) + attributeModifier(data, isRanged(weapon) ? 'dexterity' : 'strength')
}

/** Obranné číslo with a weapon: ZO + obrana zbraně + štít. */
export function defenseNumber(data: CharacterData, weapon: Weapon) {
  return basicDefense(data) + (weapon.defense ?? 0) + (data.shield?.shieldQuality ?? 0)
}

/** Obranné číslo without a weapon, and against shooting: ZO + štít. */
export function shieldDefense(data: CharacterData) {
  return basicDefense(data) + (data.shield?.shieldQuality ?? 0)
}

// SKILLS

/** Součet: the modifier of the skill's attribute + its stupeň. */
export function skillTotal(data: CharacterData, skill: Skill) {
  return attributeModifier(data, skill.attribute ?? skill.attributes?.[0]) + (skill.value ?? 0)
}

// EQUIPMENT

/** The weight of everything listed, in kilograms: equipment by quantity, weapons, armor, shield. */
export function carriedWeight(data: CharacterData) {
  const equipment = (data.equipment ?? []).reduce((sum, item) => sum + (item.weight ?? 0) * (item.quantity ?? 1), 0)
  const weapons = (data.weapons ?? []).reduce((sum, weapon) => sum + (weapon.weight ?? 0), 0)
  const total = equipment + weapons + (data.armor?.weight ?? 0) + (data.shield?.weight ?? 0)
  return Math.round(total * 100) / 100
}

// PROFESSIONS

/**
 * The base professions by their handbook names. A specialization (a higher level) is known by its
 * base profession, `data.parent`.
 */
const professionNames: Record<string, ProfessionKey> = {
  'válečník': 'warrior',
  'hraničář': 'ranger',
  'alchymista': 'alchemist',
  'kouzelník': 'wizard',
  'zloděj': 'thief',
  'klerik': 'cleric'
}

/** The deník a profession uses, from its copy's name or base profession. */
export function professionKeyOf(profession: { name?: string, parent?: string } | undefined): ProfessionKey | undefined {
  const key = (name?: string) => professionNames[(name ?? '').trim().toLowerCase()]
  return key(profession?.name) ?? key(profession?.parent)
}

/**
 * A column of the profession's list beside the name and the note: the copy's value as text, and
 * for an entry written by hand the field it's written in (under `data.spells[id].`).
 */
export interface SpellColumn {
  label: string
  value: (spell: Spell) => string
  path?: (spell: Spell) => string | undefined
  /** A narrow column for a number. */
  narrow?: boolean
}

/** The position of the cost whose resource matches, else the first. */
function costIndex(spell: Spell, match?: RegExp) {
  const costs = spell.costs ?? []
  const index = match ? costs.findIndex((entry) => match.test(entry.resource ?? '')) : 0
  return index >= 0 && index < costs.length ? index : -1
}

/** What a spell costs from a resource, `4 (+2)`. */
function cost(spell: Spell, match?: RegExp) {
  const entry = spell.costs?.[costIndex(spell, match)]
  return entry ? [entry.cost, entry.additional ? `(${entry.additional})` : ''].filter(Boolean).join(' ') : ''
}

/** A cost column: the text, and the cost's field for an entry written by hand. */
function costColumn(label: string, match?: RegExp): SpellColumn {
  return {
    label,
    value: (spell) => cost(spell, match),
    path: (spell) => {
      const index = costIndex(spell, match)
      return index < 0 ? undefined : `costs[${index}].cost`
    },
    narrow: true
  }
}

/** A column of one of the spell's text fields. */
function textColumn(label: string, key: 'difficulty' | 'base' | 'frequency' | 'usage' | 'check', narrow = false): SpellColumn {
  return { label, value: (spell) => spell[key] ?? '', path: () => key, narrow }
}

/**
 * Each deník's resource and list, as the printed ones lay them out: the list's title and short tab
 * label, its columns, and which resource boxes it shows.
 */
export interface Layout {
  /** `Profession.SpellList.*`: Kouzelníkova kouzla. */
  list: string
  /** The tab's label: Kouzla, Triky. */
  tab: string
  columns: SpellColumn[]
  /** The mana box, under this name; none for a thief. */
  resource?: string
  /** A resource with no maximum: a warrior's adrenalin. */
  uncapped?: boolean
  /** What an entry written by hand starts with: its type and the resources it costs, as content names them. */
  entry: { type: 'spell' | 'trick' | 'recipe', costs: string[] }
}

export function layout(key: ProfessionKey | undefined): Layout {
  const difficulty = textColumn(t('Spell.Difficulty'), 'difficulty', true)
  const usage = textColumn(t('Spell.Usage'), 'usage')
  switch (key) {
    case 'warrior':
      return {
        list: 'SpellList.Warrior', tab: 'SpellTab.Tricks', resource: 'Resource.Adrenalin', uncapped: true,
        columns: [costColumn(t('Resource.Adrenalin')), usage],
        entry: { type: 'trick', costs: ['Adrenalin'] }
      }
    case 'ranger':
      return {
        list: 'SpellList.Ranger', tab: 'SpellTab.Spells', resource: 'Resource.MentalStrength',
        columns: [costColumn(t('Resource.MentalStrength')), difficulty],
        entry: { type: 'spell', costs: ['Duševní síla'] }
      }
    case 'alchemist':
      return {
        list: 'SpellList.Alchemist', tab: 'SpellTab.Recipes', resource: 'Resource.Mana',
        columns: [
          costColumn(t('Resource.Mana'), /mana/i),
          costColumn(t('Resource.Materials'), /surovin/i),
          textColumn(t('Spell.Base'), 'base'),
          difficulty
        ],
        entry: { type: 'recipe', costs: ['Vázaná mana', 'Suroviny'] }
      }
    case 'wizard':
      return {
        list: 'SpellList.Wizard', tab: 'SpellTab.Spells', resource: 'Resource.Mana',
        columns: [costColumn(t('Resource.Mana')), difficulty],
        entry: { type: 'spell', costs: ['Mana'] }
      }
    case 'thief':
      return {
        list: 'SpellList.Thief', tab: 'SpellTab.Tricks',
        columns: [textColumn(t('Spell.Frequency'), 'frequency'), usage, textColumn(t('Spell.Check'), 'check')],
        entry: { type: 'trick', costs: [] }
      }
    case 'cleric':
      return {
        list: 'SpellList.Cleric', tab: 'SpellTab.Prayers', resource: 'Resource.Favor',
        columns: [costColumn(t('Resource.Favor')), difficulty],
        entry: { type: 'spell', costs: ['Přízeň'] }
      }
    default:
      // the universal Osobní deník: one "Mana" box for whatever the profession has
      return {
        list: 'SpellList.Default', tab: 'SpellTab.Spells', resource: 'Common.Mana',
        columns: [costColumn(t('Spell.Cost')), difficulty],
        entry: { type: 'spell', costs: ['Mana'] }
      }
  }
}

// REFILLS

/** A pool filled to its maximum: a wizard's meditation, a ranger's sleep. */
export function refill(data: CharacterData, pool: 'hp' | 'mana' | 'materials') {
  const current = data[pool]
  if (current?.maximum !== undefined) {
    data[pool] = { ...current, current: current.maximum }
  }
}

export type Prayer = 'morning' | 'afternoon' | 'evening'
export const prayers: Prayer[] = ['morning', 'afternoon', 'evening']

/**
 * A cleric's daily prayer: a third of the přízeň's maximum, rounded up, never above it. Unticking
 * one only clears the box: the přízeň stays.
 */
export function pray(data: CharacterData, prayer: Prayer, done: boolean) {
  data.prayers = { ...data.prayers, [prayer]: done }
  const maximum = data.mana?.maximum ?? 0
  if (done && maximum) {
    data.mana = { ...data.mana, current: Math.min((data.mana?.current ?? 0) + Math.ceil(maximum / 3), maximum) }
  }
}

/** A wizard's mana draw: the rolled 1k6 added, never above the maximum; one of the day's draws used. */
export function drawMana(data: CharacterData, rolled: number) {
  const maximum = data.mana?.maximum
  const current = (data.mana?.current ?? 0) + rolled
  data.mana = { ...data.mana, current: maximum === undefined ? current : Math.min(current, maximum) }
  data.manaDraws = (data.manaDraws ?? 0) + 1
}

/** A new day: the prayers and mana draws are there again. */
export function newDay(data: CharacterData) {
  data.prayers = { morning: false, afternoon: false, evening: false }
  data.manaDraws = 0
}
