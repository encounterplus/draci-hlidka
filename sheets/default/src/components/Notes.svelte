<script lang="ts">
  import type { Character, CharacterSnapshot } from '../lib/character'
  import { t } from '../lib/labels'
  import Markdown from '../lib/Markdown.svelte'

  let { character, snapshot }: { character: Character, snapshot: CharacterSnapshot } = $props()

  // the entity's description and notes as the app renders them
  const view = $derived(snapshot.view as Record<string, any>)
</script>

<!-- POZNÁMKY: the player's notes across the page, then the character's look and story -->
<section class="panel journal">
  <h3>{t('Common.Notes')}</h3>
  <textarea rows="14" aria-label={t('Common.Notes')} use:EP.field={{ store: character, path: 'data.journal' }}></textarea>
</section>

<div class="notes-columns">
  <section class="panel">
    <h3>{t('Character.Appearance')}</h3>
    <textarea rows="6" aria-label={t('Character.Appearance')} use:EP.field={{ store: character, path: 'data.appearance' }}></textarea>
  </section>
  <section class="panel">
    <h3>{t('Character.Backstory')}</h3>
    <textarea rows="6" aria-label={t('Character.Backstory')} use:EP.field={{ store: character, path: 'data.backstory' }}></textarea>
  </section>
</div>

{#if view.descrHTML}
  <!-- the entity's own description: written in the app -->
  <section class="panel">
    <Markdown html={view.descrHTML} />
  </section>
{/if}
