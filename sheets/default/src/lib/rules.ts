// Dračí Hlídka's rules the sheet applies (Příručka hráče, first level): game rules belong to the
// system, never to the SDK.
import type { Attribute, CharacterData } from '../../../../cache/schemas/character'
import { t } from './labels'

export type ProfessionKey = NonNullable<NonNullable<CharacterData['profession']>['key']>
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
 * Each deník's resource and list, as the printed ones lay them out, by the profession's key
 * (data.profession.key, which the library's professions carry; none is the universal deník): the list's title and short tab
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
  /** The list's action, which pays the entry's costs: Seslat, Vzývat, Použít, Vyrobit. None for a
      thief, whose tricks cost nothing. */
  cast?: string
  /** The profession skill a cast is checked with (Ověření: Sesílání kouzel (INT) vs. Obtížnost),
      by its name in the library; none for a warrior, whose tricks ride on an attack or a defense. */
  check?: CastCheck
  /** What an entry written by hand starts with: its type and the resources it costs, as content names them. */
  entry: { type: 'spell' | 'trick' | 'recipe', costs: string[] }
}

export function layout(key: ProfessionKey | undefined): Layout {
  const difficulty = textColumn(t('Spell.Difficulty'), 'difficulty', true)
  const usage = textColumn(t('Spell.Usage'), 'usage')
  switch (key) {
    case 'warrior':
      return {
        list: 'SpellList.Warrior', tab: 'SpellTab.Tricks', resource: 'Resource.Adrenalin', uncapped: true, cast: 'Spell.Use',
        columns: [costColumn(t('Resource.Adrenalin')), usage],
        entry: { type: 'trick', costs: ['Adrenalin'] }
      }
    case 'ranger':
      return {
        list: 'SpellList.Ranger', tab: 'SpellTab.Spells', resource: 'Resource.MentalStrength', cast: 'Spell.Cast',
        check: { skill: 'Pouto s přírodou', attribute: 'intelligence' },
        columns: [costColumn(t('Resource.MentalStrength')), difficulty],
        entry: { type: 'spell', costs: ['Duševní síla'] }
      }
    case 'alchemist':
      return {
        list: 'SpellList.Alchemist', tab: 'SpellTab.Recipes', resource: 'Resource.Mana', cast: 'Spell.Brew',
        check: { skill: 'Lučba', attribute: 'dexterity' },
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
        list: 'SpellList.Wizard', tab: 'SpellTab.Spells', resource: 'Resource.Mana', cast: 'Spell.Cast',
        check: { skill: 'Sesílání kouzel', attribute: 'intelligence', armor: true },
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
        list: 'SpellList.Cleric', tab: 'SpellTab.Prayers', resource: 'Resource.Favor', cast: 'Spell.Invoke',
        check: { skill: 'Prosby', attribute: 'charisma' },
        columns: [costColumn(t('Resource.Favor')), difficulty],
        entry: { type: 'spell', costs: ['Přízeň'] }
      }
    default:
      // the universal Osobní deník: one "Mana" box for whatever the profession has
      return {
        list: 'SpellList.Default', tab: 'SpellTab.Spells', resource: 'Common.Mana', cast: 'Spell.Cast',
        columns: [costColumn(t('Spell.Cost')), difficulty],
        entry: { type: 'spell', costs: ['Mana'] }
      }
  }
}

// CASTING

/** A pool an entry's cost is paid from: the profession's resource box, or an alchemist's Suroviny. */
export type Pool = 'mana' | 'materials'

/** One of an entry's costs as paid: from which pool, the text as printed and, where the text is
    only a number, that number; else its leading number (3 of "3 za první kolo, 2 za každé další"),
    a starting point for the amount the caster chooses. */
export interface CastCost {
  pool: Pool
  text: string
  amount?: number
  base?: number
}

/**
 * What casting an entry costs: each of its costs, an alchemist's Suroviny from the materials and
 * every other resource (mana, vázaná mana, přízeň, duševní síla, adrenalin) from the resource box.
 * A cost with no text is left out; an entry without one costs nothing.
 */
export function castCosts(spell: Spell): CastCost[] {
  return (spell.costs ?? []).flatMap((entry) => {
    const text = [entry.cost, entry.additional ? `(${entry.additional})` : ''].filter(Boolean).join(' ').trim()
    if (!text) return []
    const pool: Pool = /surovin/i.test(entry.resource ?? '') ? 'materials' : 'mana'
    const cost = (entry.cost ?? '').trim()
    const leading = cost.match(/^\d+/)
    return [{
      pool,
      text,
      amount: /^\d+$/.test(cost) && !entry.additional ? Number(cost) : undefined,
      base: leading ? Number(leading[0]) : undefined
    }]
  })
}

/** A pool's current value; one never written is full, at its maximum. */
export function poolCurrent(data: CharacterData, pool: Pool) {
  return data[pool]?.current ?? data[pool]?.maximum ?? 0
}

/** Pays a cast: each amount taken from its pool. The rules never let a pool go below zero, so the
    caller checks there's enough first (`poolCurrent`). */
export function cast(data: CharacterData, amounts: Partial<Record<Pool, number>>) {
  for (const [pool, amount] of Object.entries(amounts) as [Pool, number][]) {
    if (amount) {
      data[pool] = { ...data[pool], current: poolCurrent(data, pool) - amount }
    }
  }
}

/** The profession skill a cast is checked with; `armor`: medium or heavy armor hinders it (a wizard's gestures). */
export interface CastCheck {
  skill: string
  attribute: Attribute
  armor?: boolean
}

/**
 * What the character's armor takes from a check it hinders: its kvalita, in medium or heavy armor
 * (Kouzelník: "dostává k Sesílání kouzel postih odpovídající kvalitě dané zbroje"); nothing in light
 * armor, or armor whose weight class isn't known (one written by hand, or copied before the copy
 * kept it).
 */
export function armorPenalty(data: CharacterData) {
  const heavy = ['medium', 'heavy', 'very_heavy'].includes(data.armor?.weightClass ?? '')
  return heavy ? Math.max(data.armor?.armorQuality ?? 0, 0) : 0
}

/**
 * A cast's check: 1k10 + the attribute's oprava + the skill's stupeň, against the entry's Obtížnost,
 * less the armor's penalty where it hinders the skill. The stupeň is the skill's on the character's
 * list; a profession skill not listed there is the profession's, at the 3rd stupeň the rules give it.
 */
export function castCheck(data: CharacterData, check: CastCheck) {
  const listed = data.skills?.find((skill) => skill.name?.trim().toLowerCase() === check.skill.toLowerCase())
  return attributeModifier(data, check.attribute) + (listed?.value ?? 3) - (check.armor ? armorPenalty(data) : 0)
}

/** An Obtížnost as a number, when it's one ("6"); "X" and the like are the PJ's. */
export function difficultyNumber(spell: Spell) {
  const text = (spell.difficulty ?? '').trim()
  return /^\d+$/.test(text) ? Number(text) : undefined
}

// REFILLS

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

// RESTS (Životy a léčení: Spánek, Odpočinek; the professions' refills)

/** Spánek, at least eight hours, or odpočinek, by the hour. */
export type RestKind = 'sleep' | 'rest'

/**
 * What a rest changes, each the sheet's rest panel lists with its value before and after:
 * životy, únava, the profession's resource (a ranger's duševní síla after sleep, a wizard's mana
 * by meditation after it, a warrior's adrenalin gone), and a new day's prayers or mana draws.
 */
export interface RestEffect {
  key: 'hp' | 'fatigue' | 'mana' | 'adrenalin' | 'newDay'
  from: number
  to: number
  /** Why it can't happen on this rest: a wizard can't meditate after sleeping in armor. */
  blocked?: 'armor'
}

/** A barbarian's Houževnatost: 2 životy more on every healing. Content isn't translated, so its name is Czech. */
export function tough(data: CharacterData) {
  return /houževnatost/i.test(data.race?.ability?.name ?? '')
}

/**
 * What a rest would do. Sleep heals 2 životy and takes 10 Bodů únavy; a rest takes 1 bod an hour
 * and once a day heals 1 život. Sleeping or resting in medium or heavy armor halves it, rounded
 * down, and rules out meditation. Only sleep brings back duševní síla and meditation, and a new day.
 */
export function restEffects(data: CharacterData, kind: RestKind, hours: number, armor: boolean): RestEffect[] {
  const effects: RestEffect[] = []
  const half = (value: number) => (armor ? Math.floor(value / 2) : value)
  const key = data.profession?.key

  const healing = half(kind === 'sleep' ? 2 : 1)
  if (healing > 0 && data.hp?.maximum !== undefined) {
    const from = data.hp.current ?? data.hp.maximum
    effects.push({ key: 'hp', from, to: Math.max(from, Math.min(from + healing + (tough(data) ? 2 : 0), data.hp.maximum)) })
  }

  const fatigue = data.fatigue ?? 0
  effects.push({ key: 'fatigue', from: fatigue, to: Math.max(0, fatigue - half(kind === 'sleep' ? 10 : Math.max(0, hours))) })

  if (kind === 'sleep') {
    const mana = data.mana?.current ?? 0
    if ((key === 'ranger' || key === 'wizard') && data.mana?.maximum !== undefined) {
      effects.push({ key: 'mana', from: mana, to: Math.max(mana, data.mana.maximum), blocked: key === 'wizard' && armor ? 'armor' : undefined })
    } else if (key === 'warrior') {
      effects.push({ key: 'adrenalin', from: mana, to: 0 })
    }
    if (key === 'wizard') {
      effects.push({ key: 'newDay', from: data.manaDraws ?? 0, to: 0 })
    } else if (key === 'cleric') {
      effects.push({ key: 'newDay', from: prayers.filter((prayer) => data.prayers?.[prayer]).length, to: 0 })
    }
  }
  return effects
}

/** Applies the chosen effects of a rest (restEffects). */
export function rest(data: CharacterData, effects: RestEffect[]) {
  for (const effect of effects) {
    if (effect.blocked) continue
    switch (effect.key) {
      case 'hp':
        data.hp = { ...data.hp, current: effect.to }
        break
      case 'fatigue':
        data.fatigue = effect.to
        break
      case 'mana':
      case 'adrenalin':
        data.mana = { ...data.mana, current: effect.to }
        break
      case 'newDay':
        newDay(data)
        break
    }
  }
}
