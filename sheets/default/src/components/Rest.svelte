<script lang="ts">
  import type { Character, CharacterSnapshot } from '../lib/character'
  import { change } from '../lib/change'
  import { t, tf } from '../lib/labels'
  import { report } from '../lib/notice.svelte'
  import { layout, rest, restEffects, tough, type RestEffect, type RestKind } from '../lib/rules'
  import Panel from '../lib/Panel.svelte'

  // ODPOČINEK (Životy a léčení): spánek, at least eight hours, or odpočinek by the hour. The panel
  // lists what the rest changes, from the rules and the profession, each with its value before and
  // after; the player unticks what didn't happen (rules/lib: restEffects, rest).
  let { character, snapshot }: { character: Character, snapshot: CharacterSnapshot } = $props()

  const data = $derived(snapshot.model.data)
  const key = $derived(data.profession?.key)
  const resource = $derived(layout(key).resource)

  let kind = $state<RestKind>('sleep')
  let hours = $state(1)
  let armor = $state(false)
  /** The effects the player unticked, by key. */
  let skipped = $state<Record<string, boolean>>({})
  let panel: Panel

  const effects = $derived(restEffects(data, kind, hours, armor))
  /** An effect that changes nothing (full životy, no únava) or can't happen is listed, not ticked. */
  const possible = (effect: RestEffect) => !effect.blocked && effect.from !== effect.to

  function title(effect: RestEffect) {
    switch (effect.key) {
      case 'hp': return t('Common.HitPoints')
      case 'fatigue': return t('Character.Fatigue')
      case 'mana': return key === 'wizard' ? `${t('Wizard.Meditate')} · ${t(resource ?? 'Common.Mana')}` : t(resource ?? 'Common.Mana')
      case 'adrenalin': return t('Resource.Adrenalin')
      case 'newDay': return t(key === 'cleric' ? 'Rest.Prayers' : 'Wizard.Draws')
    }
  }

  function hint(effect: RestEffect) {
    if (effect.blocked === 'armor') return t('Rest.NoMeditationInArmor')
    switch (effect.key) {
      case 'hp': return [kind === 'rest' ? t('Rest.OncePerDay') : '', tough(data) ? t('Rest.Toughness') : ''].filter(Boolean).join(' · ')
      case 'newDay': return t('Rest.NewDayHint')
      case 'adrenalin': return t('Rest.AdrenalinHint')
      default: return ''
    }
  }

  function finish() {
    const chosen = effects.filter((effect) => possible(effect) && !skipped[effect.key])
    change(character, (draft) => rest(draft, chosen))
    const summary = chosen.map((effect) => `${title(effect)} ${effect.from} → ${effect.to}`).join(', ')
    report(`${t(kind === 'sleep' ? 'Rest.Sleep' : 'Rest.Rest')}${summary ? `: ${summary}` : ''}`)
    skipped = {}
    panel.close()
  }
</script>

<Panel bind:this={panel} name="rest" title={t('Rest.Title')}>
  <fieldset class="choices">
    <label><input type="radio" name="rest-kind" checked={kind === 'sleep'} onchange={() => (kind = 'sleep')}> <strong>{t('Rest.Sleep')}</strong> <small>{t('Rest.SleepHint')}</small></label>
    <label><input type="radio" name="rest-kind" checked={kind === 'rest'} onchange={() => (kind = 'rest')}> <strong>{t('Rest.Rest')}</strong> <small>{t('Rest.RestHint')}</small></label>
  </fieldset>

  {#if kind === 'rest'}
    <label class="hours">
      <span class="caption">{t('Rest.Hours')}</span>
      <input type="number" min="1" max="24" bind:value={hours}>
    </label>
  {/if}

  <label class="switch"><input type="checkbox" role="switch" bind:checked={armor}> {t('Rest.InArmor')} <small>{t('Rest.InArmorHint')}</small></label>

  <!-- what changes: the value before and after; untick what didn't happen -->
  <ul class="rest-effects">
    {#each effects as effect (effect.key)}
      {@const enabled = possible(effect)}
      {@const note = hint(effect)}
      <li class:disabled={!enabled}>
        <label>
          <input type="checkbox" disabled={!enabled} checked={enabled && !skipped[effect.key]} onchange={(event) => (skipped = { ...skipped, [effect.key]: !event.currentTarget.checked })}>
          <span class="effect">
            <strong>{title(effect)}</strong>
            <span class="change">{effect.from} → {effect.to}</span>
            {#if note}<small>{note}</small>{/if}
          </span>
        </label>
      </li>
    {/each}
  </ul>

  {#if key === 'alchemist'}<p class="hint">{t('Rest.AlchemistHint')}</p>{/if}
  {#if kind === 'rest' && (key === 'ranger' || key === 'wizard')}<p class="hint">{t('Rest.NoMindHint')}</p>{/if}

  <button class="primary" onclick={finish}>{t(kind === 'sleep' ? 'Rest.TakeSleep' : 'Rest.TakeRest')}</button>
</Panel>
