<script lang="ts">
  import type { Character, CharacterSnapshot } from '../lib/character'
  import { checkLabel, pay, poolName } from '../lib/casting'
  import { dialogs } from '../lib/dialogs.svelte'
  import { t } from '../lib/labels'
  import Panel from '../lib/Panel.svelte'
  import { castCosts, layout, poolCurrent, type Pool } from '../lib/rules'

  // A cast whose cost the caster chooses (X, "3 za první kolo, 2 za každé další"): each cost as
  // printed and the amount to pay, starting at its leading number, with the pool before and after.
  let { character, snapshot }: { character: Character, snapshot: CharacterSnapshot } = $props()

  const data = $derived(snapshot.model.data)
  const action = $derived(t(layout(data.profession?.key).cast ?? 'Spell.Cast'))
  const spell = $derived(data.spells?.find((entry) => entry.id === dialogs.spell))
  const costs = $derived(spell ? castCosts(spell) : [])

  /** The amounts typed, by the cost's position; a cost not yet typed pays its number or leading number. */
  let typed = $state<Record<number, number | undefined>>({})
  let panel: Panel

  const amount = (index: number) => typed[index] ?? costs[index]?.amount ?? costs[index]?.base ?? 0
  const totals = $derived(costs.reduce((sum, cost, index) => ({ ...sum, [cost.pool]: (sum[cost.pool] ?? 0) + amount(index) }), {} as Partial<Record<Pool, number>>))
  const enough = $derived((Object.entries(totals) as [Pool, number][]).every(([pool, total]) => poolCurrent(data, pool) >= total))

  /** Closes first when the pools suffice, so the check's dice show over the sheet, not behind the panel. */
  async function finish() {
    if (!spell || !enough) return
    const amounts = totals
    panel.close()
    typed = {}
    await pay(character, snapshot, spell, amounts)
  }
</script>

<Panel bind:this={panel} name="cast" title={spell ? `${action}: ${spell.name || '–'}` : action}>
  <ul class="cast-costs">
    {#each costs as cost, index}
      {@const current = poolCurrent(data, cost.pool)}
      <li>
        <label>
          <span class="caption">{poolName(snapshot, cost.pool)}</span>
          <input type="number" min="0" value={amount(index)} oninput={(event) => (typed = { ...typed, [index]: event.currentTarget.valueAsNumber || 0 })}>
        </label>
        <span class="effect">
          <span class="change" class:short={current < (totals[cost.pool] ?? 0)}>{current} → {current - (totals[cost.pool] ?? 0)}</span>
          <small>{cost.text}</small>
        </span>
      </li>
    {/each}
  </ul>

  <!-- the check that follows, against the entry's Obtížnost -->
  {#if checkLabel(snapshot)}<p class="hint">{t('Spell.Check')}: {checkLabel(snapshot)} vs {spell?.difficulty || 'X'}</p>{/if}
  {#if !enough}<p class="hint">{t('Spell.NotEnoughHint')}</p>{/if}

  <button class="primary" disabled={!enough} onclick={finish}>{action}</button>
</Panel>
