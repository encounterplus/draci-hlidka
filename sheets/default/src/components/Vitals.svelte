<script lang="ts">
  import type { Character, CharacterSnapshot } from '../lib/character'
  import { change, set } from '../lib/change'
  import { t, tf } from '../lib/labels'
  import { during } from '../lib/notice.svelte'
  import { deathThreshold, drawMana, layout, pray, prayers, startingHitPoints } from '../lib/rules'
  import PanelTitle, { type PanelIcon } from '../lib/PanelTitle.svelte'
  import Pips from '../lib/Pips.svelte'

  let { character, snapshot }: { character: Character, snapshot: CharacterSnapshot } = $props()

  const data = $derived(snapshot.model.data)
  const key = $derived(data.profession?.key)
  const sheet = $derived(layout(key))
  const resource = $derived(sheet.resource ? t(sheet.resource) : '')

  /** The resource box's icon, by profession; mana without one. An alchemist's mana has the deník's
      lightning, its flask is the Suroviny box's. */
  const resourceIcons: Record<string, PanelIcon> = { warrior: 'flame', ranger: 'zap', alchemist: 'zap', wizard: 'wand', thief: 'drama', cleric: 'sun' }
  const resourceIcon = $derived(resourceIcons[key ?? ''] ?? 'droplet')

  const hp = $derived(data.hp?.current ?? data.hp?.maximum ?? 0)
  const threshold = $derived(deathThreshold(data))
  /** 0 životů or fewer is unconsciousness, below the Hranice smrti death. */
  const state = $derived(data.hp?.current === undefined ? null : hp < threshold ? 'dead' : hp <= 0 ? 'unconscious' : null)

  const prayerLabels = { morning: 'Prayer.Morning', afternoon: 'Prayer.Afternoon', evening: 'Prayer.Evening' }

  /** Steps a pool's current value; one never written is full, at its maximum. */
  function step(path: 'hp' | 'mana' | 'materials', delta: number) {
    const current = data[path]
    if (current?.current === undefined) {
      set(character, `data.${path}.current`, (current?.maximum ?? 0) + delta)
    } else {
      character.increment(`data.${path}.current`, delta)
    }
  }

  /** A wizard's draw: 1k6 of mana from the winds, as many a day as the level. */
  async function draw() {
    const roll = await during(tf('Common.RollingName', { name: t('Wizard.Draw') }), () => EP.roll('1d6', { label: t('Wizard.Draw') }).catch(() => null))
    if (roll?.result !== undefined) {
      change(character, (draft) => drawMana(draft, roll.result!))
    }
  }
</script>

<!-- a pool's maximum and current value, the current one with steppers -->
{#snippet pool(path: 'hp' | 'mana' | 'materials', title: string, capped = true, placeholder = '')}
  <div class="pool">
    {#if capped}
      <label class="maximum">
        <span class="caption"><span class="full">{t('Common.Maximum')}</span><span class="short">{t('Common.MaximumShort')}</span></span>
        <input type="number" min="0" {placeholder} aria-label={`${title} – ${t('Common.Maximum')}`} use:EP.field={{ store: character, path: `data.${path}.maximum` }}>
      </label>
    {/if}
    <div class="current">
      <span class="caption">{t('Common.Current')}</span>
      <div class="stepper">
        <button class="step" aria-label={tf('Character.Lower', { name: title })} onclick={() => step(path, -1)}>−</button>
        <input type="number" aria-label={`${title} – ${t('Common.Current')}`} use:EP.field={{ store: character, path: `data.${path}.current` }}>
        <button class="step" aria-label={tf('Character.Raise', { name: title })} onclick={() => step(path, 1)}>+</button>
      </div>
    </div>
  </div>
{/snippet}

<!-- Životy, the profession's resource and, for an alchemist, Suroviny: a row under the attributes -->
<div class="vitals">
  <!-- ŽIVOTY: Max and Aktuální, the maximum starting at 10 + ODO; the Hranice smrti, −(10 + ODO),
       is calculated, so it's only in the hint -->
  <section class="box hit-points" class:unconscious={state === 'unconscious'} class:dead={state === 'dead'}>
    <PanelTitle title={t('Common.HitPoints')} icon="cross" />
    <div class="row">
      {@render pool('hp', t('Common.HitPoints'), true, String(startingHitPoints(data)))}
    </div>
    <p class="hint">
      {#if state === 'dead'}<strong>{t('Character.Dead')}</strong>
      {:else}
        {#if state === 'unconscious'}<strong>{t('Character.Unconscious')}</strong>{:else}{t('Character.UnconsciousHint')}{/if}
        · <span class="threshold">{t('Character.DeathThresholdName')} <strong>{threshold}</strong></span>
      {/if}
    </p>
  </section>

  <!-- the profession's box: MANA, PŘÍZEŇ, DUŠEVNÍ SÍLA, ADRENALIN, KOSTÝMY -->
  {#if key === 'thief'}
    <section class="box resource">
      <PanelTitle title={t('Thief.Costumes')} icon={resourceIcon} />
      <textarea rows="3" aria-label={t('Thief.Costumes')} use:EP.field={{ store: character, path: 'data.costumes' }}></textarea>
    </section>
  {:else}
    <section class="box resource">
      <!-- sleep, meditation and a new day are the rest panel's (components/Rest, the header's button) -->
      <PanelTitle title={resource} icon={resourceIcon} />
      <div class="row">
        {@render pool('mana', resource, !sheet.uncapped)}
        {#if key === 'wizard'}
          <!-- beside the pool: úroveň × a 1k6 draw a day, the button over its checkboxes; full
               after sleep and a meditation (the rest panel). Where it wraps under the pool, the
               checkboxes go beside the button, which on a phone leaves out its dice (sheet.css) -->
          <div class="refills">
            <button class="outline small" disabled={(data.manaDraws ?? 0) >= (data.level ?? 1)} title={`${t('Wizard.Draw')} (1k6)`} onclick={draw}>{t('Wizard.Draw')} <span class="dice">(1k6)</span></button>
            <Pips value={data.manaDraws} boxes={data.level ?? 1} label={t('Wizard.Draws')} onchange={(count) => change(character, (draft) => { draft.manaDraws = count })} />
          </div>
        {/if}
      </div>

      {#if key === 'cleric'}
        <!-- three prayers a day, each a third of the maximum (rounded up) -->
        <div class="prayers">
          <span class="hint">{t('Cleric.PrayersHint')}</span>
          {#each prayers as prayer}
            <label>
              <input type="checkbox" checked={Boolean(data.prayers?.[prayer])} onchange={(event) => change(character, (draft) => pray(draft, prayer, event.currentTarget.checked))}>
              {t(prayerLabels[prayer])}
            </label>
          {/each}
        </div>
      {:else if key === 'wizard'}
        <p class="hint">{t('Wizard.RefillHint')}</p>
      {:else if key === 'ranger'}
        <p class="hint">{t('Ranger.RefillHint')}</p>
      {:else if key === 'warrior'}
        <p class="hint">{t('Warrior.AdrenalinHint')}</p>
      {/if}
    </section>
  {/if}

  <!-- an alchemist's SUROVINY, a box of its own as the deník prints it -->
  {#if key === 'alchemist'}
    <section class="box materials">
      <PanelTitle title={t('Resource.Materials')} icon="flask" />
      <div class="row">
        {@render pool('materials', t('Resource.Materials'))}
      </div>
    </section>
  {/if}
</div>
