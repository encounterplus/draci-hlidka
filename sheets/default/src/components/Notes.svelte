<script lang="ts">
  import type { Character, CharacterSnapshot } from '../lib/character'
  import { label, t } from '../lib/labels'
  import PanelTitle from '../lib/PanelTitle.svelte'
  import Markdown from '../lib/Markdown.svelte'

  let { character, snapshot }: { character: Character, snapshot: CharacterSnapshot } = $props()

  // the entity's description and notes as the app renders them
  const view = $derived(snapshot.view as Record<string, any>)

  const sizes = ['A0', 'A1', 'A', 'B', 'C', 'D', 'E', 'F']
</script>

<!-- O POSTAVĚ: the character's details (who plays it, its size and look) beside its story, then
     the player's notes across the page -->
<div class="notes-columns">
  <section class="panel details-panel">
    <PanelTitle title={t('Character.Details')} icon="scroll" />
    <div class="fields">
      <label class="player"><span class="caption">{t('Character.Player')}</span><input type="text" use:EP.field={{ store: character, path: 'data.player' }}></label>
      <label>
        <span class="caption">{t('Common.Size')}</span>
        <select use:EP.field={{ store: character, path: 'data.race.size' }}>
          <option value=""></option>
          {#each sizes as size}<option value={size}>{label('Size', size)}</option>{/each}
        </select>
      </label>
      <label class="appearance">
        <span class="caption">{t('Character.Appearance')}</span>
        <textarea rows="4" use:EP.field={{ store: character, path: 'data.appearance' }}></textarea>
      </label>
    </div>
  </section>
  <section class="panel">
    <PanelTitle title={t('Character.Backstory')} icon="book" />
    <textarea rows="7" aria-label={t('Character.Backstory')} use:EP.field={{ store: character, path: 'data.backstory' }}></textarea>
  </section>
</div>

<section class="panel journal">
  <PanelTitle title={t('Common.Notes')} icon="feather" />
  <textarea rows="14" aria-label={t('Common.Notes')} use:EP.field={{ store: character, path: 'data.journal' }}></textarea>
</section>

{#if view.descrHTML}
  <!-- the entity's own description: written in the app -->
  <section class="panel">
    <Markdown html={view.descrHTML} />
  </section>
{/if}
