<script lang="ts">
  import type { Character, CharacterSnapshot } from '../lib/character'
  import { t } from '../lib/labels'
  import { dialogs } from '../lib/dialogs.svelte'
  import { addFromLibrary, copyKeys } from '../lib/library'
  import { calculatedSpeed } from '../lib/rules'
  import Reference from '../lib/Reference.svelte'

  let { character, snapshot }: { character: Character, snapshot: CharacterSnapshot } = $props()

  const model = $derived(snapshot.model)
  const data = $derived(model.data)
  const portrait = $derived(character.resolvePath(model.image))
  const speed = $derived(calculatedSpeed(data))

</script>

<!-- race's and profession's button, only an icon: a pencil to change the choice, a plus to make
     one; its name (Změnit, Vybrat) the tooltip and the accessible name -->
{#snippet pick(chosen: boolean, onclick: () => void)}
  {@const name = t(chosen ? 'Common.Change' : 'Common.Choose')}
  <button class="outline icon-button" title={name} aria-label={name} {onclick}>
    {#if chosen}
      <!-- Lucide's pencil (ISC) -->
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" /><path d="m15 5 4 4" /></svg>
    {:else}
      <!-- Lucide's plus (ISC) -->
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14" /><path d="M12 5v14" /></svg>
    {/if}
  </button>
{/snippet}

<!-- a number's caption; with a short form, the full one where the header has room and the short
     one where it's packed into one row (sheet.css, 768px to 1023px) -->
{#snippet caption(key: string, short?: string)}
  <span class="caption">{#if short}<span class="full">{t(key)}</span><span class="short">{t(short)}</span>{:else}{t(key)}{/if}</span>
{/snippet}

<header class="sheet-title">
  {#if portrait}<img class="portrait" alt={t('Character.Portrait')} src={portrait}>{/if}

  <div class="identity">
    <!-- the name, and in the top right corner a rest: sleep or rest by the hour (components/Rest) -->
    <div class="name-row">
      <label class="name">
        <span class="caption">{t('Character.Name')}</span>
        <input type="text" class="title" use:EP.field={{ store: character, path: 'name' }}>
      </label>
      <!-- on a phone only the icon (sheet.css), its name the tooltip and the accessible name -->
      <button class="outline rest-button" title={t('Rest.Title')} aria-label={t('Rest.Title')} onclick={() => (dialogs.open = 'rest')}>
        <!-- the icon: Lucide's tent (ISC) -->
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 21 14 3" /><path d="M20.5 21 10 3" /><path d="M15.5 21 12 15l-3.5 6" /><path d="M2 21h20" /></svg>
        <span class="label">{t('Rest.Title')}</span>
      </button>
    </div>

    <!-- one row under the name: race and profession, then the scrolls around the name on the
         printed deník; the player and size are in the O postavě tab (components/Notes) -->
    <div class="details">
      <div class="choices">
        <div class="choice">
          <span class="caption">{t('Entity.Race')}</span>
          <div class="row">
            <strong>{#if data.race?.name}<Reference entry={data.race} />{:else}<span class="empty">–</span>{/if}</strong>
            {@render pick(Boolean(data.race?.name), () => addFromLibrary(character, 'data.race', 'Race', copyKeys.Race, false))}
          </div>
        </div>
        <div class="choice">
          <span class="caption">{t('Entity.Profession')}</span>
          <div class="row">
            <strong>{#if data.profession?.name}<Reference entry={data.profession} />{:else}<span class="empty">–</span>{/if}</strong>
            <!-- the copy keeps the profession's key, which picks the deník the sheet lays out -->
            {@render pick(Boolean(data.profession?.name), () => addFromLibrary(character, 'data.profession', 'Profession', copyKeys.Profession, false))}
          </div>
        </div>
      </div>

      <div class="basics">
        <label>{@render caption('Common.Level')}<input type="number" min="1" max="30" use:EP.field={{ store: character, path: 'data.level' }}></label>
        <label>{@render caption('Common.Experience', 'Common.ExperienceShort')}<input type="number" min="0" use:EP.field={{ store: character, path: 'data.xp' }}></label>
        <label>{@render caption('Character.Fatigue')}<input type="number" min="0" use:EP.field={{ store: character, path: 'data.fatigue' }}></label>
        <label>{@render caption('Common.Speed', 'Common.SpeedShort')}<input type="number" min="0" placeholder={speed !== undefined ? String(speed) : ''} title={t('Character.SpeedHint')} use:EP.field={{ store: character, path: 'data.speed' }}></label>
      </div>
    </div>
  </div>
</header>
