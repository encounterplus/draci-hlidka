<script lang="ts">
  import type { Character, CharacterSnapshot } from '../lib/character'
  import { t } from '../lib/labels'
  import PanelTitle from '../lib/PanelTitle.svelte'
  import { castEntry, checkLabel } from '../lib/casting'
  import { addFromLibrary, copyKeys } from '../lib/library'
  import { layout } from '../lib/rules'
  import Reference from '../lib/Reference.svelte'
  import RemoveButton from '../lib/RemoveButton.svelte'

  let { character, snapshot }: { character: Character, snapshot: CharacterSnapshot } = $props()

  const data = $derived(snapshot.model.data)
  const key = $derived(data.profession?.key)
  const sheet = $derived(layout(key))

  /** A row written by hand: the deník's columns to fill in, costed in the profession's resources. */
  function addEntry() {
    character.insert('data.spells', {
      name: '',
      type: sheet.entry.type,
      ...(key ? { profession: key } : {}),
      costs: sheet.entry.costs.map((resource) => ({ resource, cost: '' }))
    })
  }
</script>

<!-- KOUZELNÍKOVA KOUZLA, KLERIKOVY PROSBY, ZLODĚJOVY TRIKY…: the columns its deník prints
     (lib/rules layout), then the player's note. A library copy shows its values and opens its
     entry; a row written by hand is filled in here. -->
<section class="panel">
  <div class="panel-header">
    <PanelTitle title={t(sheet.list)} icon="sparkles" />
    <div class="actions">
      <button class="outline" onclick={() => addFromLibrary(character, 'data.spells', 'Spell', copyKeys.Spell)}>{t('Common.FromLibrary')}</button>
      <button class="outline" onclick={addEntry}>{t('Common.Add')}</button>
    </div>
  </div>
  <div class="table-responsive">
    <table class="spells">
      <thead>
        <tr>
          <th>{t('Common.Name')}</th>
          {#each sheet.columns as column}<th class:narrow={column.narrow}>{column.label}</th>{/each}
          {#if sheet.cast}<th></th>{/if}
          <th class="note">{t('Character.Note')}</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        {#each data.spells ?? [] as spell (spell.id)}
          <tr>
            <td>
              {#if spell.reference}
                <strong><Reference entry={spell} /></strong>
              {:else}
                <input type="text" aria-label={t('Common.Name')} placeholder={t('Common.Name')} use:EP.field={{ store: character, path: `data.spells[${spell.id}].name` }}>
              {/if}
            </td>
            {#each sheet.columns as column}
              {@const path = spell.reference ? undefined : column.path?.(spell)}
              <td class:narrow={column.narrow}>
                {#if path}
                  <input type="text" aria-label={column.label} use:EP.field={{ store: character, path: `data.spells[${spell.id}].${path}` }}>
                {:else}
                  {column.value(spell) || '–'}
                {/if}
              </td>
            {/each}
            <!-- the list's action: pays the costs from the resource box (and an alchemist's Suroviny);
                 before the note, so a phone shows it without scrolling -->
            {#if sheet.cast}
              {@const action = `${t(sheet.cast)}: ${spell.name || '–'}`}
              <td class="cast">
                <!-- round, only an icon (Lucide's sparkles, ISC, as the list's emblem); the action's
                     name, Seslat, Vzývat, Použít or Vyrobit, the tooltip and the accessible name -->
                <button class="cast-button" title={action} aria-label={action} onclick={() => castEntry(character, snapshot, spell)}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z" /><path d="M20 2v4" /><path d="M22 4h-4" /><circle cx="4" cy="20" r="2" /></svg>
                </button>
              </td>
            {/if}
            <td class="note"><input type="text" aria-label={t('Character.Note')} use:EP.field={{ store: character, path: `data.spells[${spell.id}].note` }}></td>
            <td><RemoveButton name={spell.name} onremove={() => character.remove(`data.spells[${spell.id}]`)} /></td>
          </tr>
        {:else}
          <tr><td colspan={sheet.columns.length + (sheet.cast ? 4 : 3)} class="empty">{t('Character.NoSpells')}</td></tr>
        {/each}
      </tbody>
    </table>
  </div>
  <!-- the check the list's action rolls after paying (lib/casting), against each entry's Obtížnost -->
  {#if sheet.check}<p class="hint">{t('Spell.Check')}: {checkLabel(snapshot)} vs {t('Spell.Difficulty').toLowerCase()}</p>{/if}
</section>
