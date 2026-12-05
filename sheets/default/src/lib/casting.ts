import type { Character, CharacterSnapshot } from './character'
import { dialogs } from './dialogs.svelte'
import { t, tf } from './labels'
import { during, report } from './notice.svelte'
import { armorPenalty, attributeKey, cast, castCheck, castCosts, checkRoll, difficultyNumber, layout, poolCurrent, signed, type Pool, type Spell } from './rules'

/** A pool's name: the profession's resource (Mana, Přízeň…) or Suroviny. */
export function poolName(snapshot: CharacterSnapshot, pool: Pool) {
  return pool === 'materials' ? t('Resource.Materials') : t(layout(snapshot.model.data.profession?.key).resource ?? 'Common.Mana')
}

/** The check a cast rolls, as the panel names it: `Sesílání kouzel (INT) +5`, with the armor's
    penalty where it applies: `Sesílání kouzel (INT) +1 (zbroj −4)`. */
export function checkLabel(snapshot: CharacterSnapshot) {
  const data = snapshot.model.data
  const check = layout(data.profession?.key).check
  if (!check) return ''
  const penalty = check.armor ? armorPenalty(data) : 0
  return `${check.skill} (${t(attributeKey(check.attribute, true))}) ${signed(castCheck(data, check))}${penalty ? ` (${tf('Spell.ArmorPenalty', { penalty })})` : ''}`
}

/**
 * Casts an entry: pays the amounts from their pools, or says in the status line which pool is
 * short (the rules never let one go below zero). Then rolls the profession's check against the
 * Obtížnost; the cost is paid whether it succeeds or not. The status line reports both.
 */
export async function pay(character: Character, snapshot: CharacterSnapshot, spell: Spell, amounts: Partial<Record<Pool, number>>) {
  const data = snapshot.model.data
  const sheet = layout(data.profession?.key)
  const action = t(sheet.cast ?? 'Spell.Cast')
  const name = spell.name || '–'
  const pools = Object.entries(amounts).filter(([, amount]) => amount) as [Pool, number][]
  const short = pools.find(([pool, amount]) => poolCurrent(data, pool) < amount)
  if (short) {
    const [pool, amount] = short
    report(tf('Spell.NotEnough', { name, resource: poolName(snapshot, pool), current: poolCurrent(data, pool), cost: amount }))
    return false
  }
  const parts = [`${action}: ${name}`, ...pools.map(([pool, amount]) => `${poolName(snapshot, pool)} ${poolCurrent(data, pool)} → ${poolCurrent(data, pool) - amount}`)]
  // no check when the cost wasn't paid: the app's refusal shows in the status line (store error event)
  try {
    await character.update((draft) => cast(draft, amounts))
  } catch {
    return false
  }

  const check = sheet.check
  if (check) {
    const label = `${name} – ${check.skill}`
    const roll = await during(tf('Common.RollingName', { name: label }), () => EP.roll(checkRoll(castCheck(data, check)), { label }).catch(() => null))
    if (roll?.result !== undefined) {
      const difficulty = difficultyNumber(spell)
      const outcome = difficulty === undefined ? '' : `: ${t(roll.result > difficulty ? 'Spell.Succeeded' : 'Spell.Failed')}`
      parts.push(`${check.skill} ${roll.result} vs ${spell.difficulty || 'X'}${outcome}`)
    }
  }
  report(parts.join(' · '))
  return true
}

/**
 * The list's action on an entry: a cost that's only a number is paid at once; one the caster
 * chooses (X, 4 + X, "3 za první kolo, 2 za každé další") opens the cast panel to set the amount.
 */
export function castEntry(character: Character, snapshot: CharacterSnapshot, spell: Spell) {
  const costs = castCosts(spell)
  if (costs.some((cost) => cost.amount === undefined)) {
    dialogs.spell = spell.id
    dialogs.open = 'cast'
    return
  }
  const amounts: Partial<Record<Pool, number>> = {}
  for (const cost of costs) amounts[cost.pool] = (amounts[cost.pool] ?? 0) + cost.amount!
  void pay(character, snapshot, spell, amounts)
}
