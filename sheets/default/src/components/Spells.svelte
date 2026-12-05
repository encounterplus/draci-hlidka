<script lang="ts">
  import type { Character, CharacterSnapshot } from '../lib/character'
  import { t } from '../lib/labels'
  import PanelTitle from '../lib/PanelTitle.svelte'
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
            <td class="note"><input type="text" aria-label={t('Character.Note')} use:EP.field={{ store: character, path: `data.spells[${spell.id}].note` }}></td>
            <td><RemoveButton name={spell.name} onremove={() => character.remove(`data.spells[${spell.id}]`)} /></td>
          </tr>
        {:else}
          <tr><td colspan={sheet.columns.length + 3} class="empty">{t('Character.NoSpells')}</td></tr>
        {/each}
      </tbody>
    </table>
  </div>
</section>
