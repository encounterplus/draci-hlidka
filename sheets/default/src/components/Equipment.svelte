<script lang="ts">
  import type { Character, CharacterSnapshot } from '../lib/character'
  import { t, tf } from '../lib/labels'
  import PanelTitle from '../lib/PanelTitle.svelte'
  import { addFromLibrary, copyKeys } from '../lib/library'
  import { carriedWeight } from '../lib/rules'
  import Reference from '../lib/Reference.svelte'
  import RemoveButton from '../lib/RemoveButton.svelte'

  let { character, snapshot }: { character: Character, snapshot: CharacterSnapshot } = $props()

  const data = $derived(snapshot.model.data)
  const weight = $derived(carriedWeight(data))

  const coins = [
    { key: 'gold', label: 'Coin.Gold' },
    { key: 'silver', label: 'Coin.Silver' },
    { key: 'copper', label: 'Coin.Copper' }
  ] as const

  /** The profession's starting equipment and money, copied once onto the character. */
  async function addStartingEquipment() {
    const reference = data.profession?.reference
    if (!reference) return
    const { entries } = await EP.query({ entity: 'Profession', where: { name: data.profession?.name ?? '' }, keys: ['data.equipment', 'data.money'], limit: 1 })
    const items = (entries[0]?.data?.['data.equipment'] ?? []) as { name?: string, quantity?: number }[]
    if (!items.length) return
    if (!(await EP.confirm(tf('Character.AddStartingEquipmentConfirm', { count: items.length }), { action: t('Common.Add') }))) return
    for (const item of items) {
      await character.insert('data.equipment', { name: item.name ?? '', quantity: item.quantity ?? 1 }).catch(() => {})
    }
  }
</script>

<div class="equipment-columns">
  <!-- VYBAVENÍ: what the character carries, and under it Naložení, which suggests the weights' sum
       (weapons and armor included) until it's written by hand -->
  <section class="panel">
    <div class="panel-header">
      <PanelTitle title={t('Character.Equipment')} icon="backpack" />
      <div class="actions">
        <button class="outline" onclick={() => addFromLibrary(character, 'data.equipment', 'Item', copyKeys.Equipment)}>{t('Common.FromLibrary')}</button>
        <button class="outline" onclick={() => character.insert('data.equipment', { name: '', quantity: 1 })}>{t('Common.Add')}</button>
        {#if data.profession?.reference}
          <button class="outline" onclick={addStartingEquipment}>{t('Character.StartingEquipment')}</button>
        {/if}
      </div>
    </div>
    <div class="table-responsive">
      <table class="items">
        <thead>
          <tr>
            <th>{t('Common.Name')}</th>
            <th class="number">{t('Abr.Pieces')}</th>
            <th class="number">{t('Common.Weight')}</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {#each data.equipment ?? [] as item (item.id)}
            <tr>
              <td>
                {#if item.reference}
                  <strong><Reference entry={item} /></strong>
                {:else}
                  <input type="text" aria-label={t('Common.Name')} placeholder={t('Common.Name')} use:EP.field={{ store: character, path: `data.equipment[${item.id}].name` }}>
                {/if}
              </td>
              <td class="number"><input type="number" min="0" placeholder="1" aria-label={t('Item.Count')} use:EP.field={{ store: character, path: `data.equipment[${item.id}].quantity` }}></td>
              <td class="number"><input type="number" min="0" step="0.1" aria-label={t('Common.Weight')} use:EP.field={{ store: character, path: `data.equipment[${item.id}].weight` }}></td>
              <td><RemoveButton name={item.name} onremove={() => character.remove(`data.equipment[${item.id}]`)} /></td>
            </tr>
          {:else}
            <tr><td colspan="4" class="empty">{t('Character.NothingCarried')}</td></tr>
          {/each}
        </tbody>
      </table>
    </div>
    <div class="load">
      <label>
        <span class="caption">{t('Character.Load')}</span>
        <span class="row"><input type="number" min="0" step="0.1" placeholder={weight ? String(weight) : ''} use:EP.field={{ store: character, path: 'data.load' }}> kg</span>
      </label>
      <p class="hint">{t('Character.LoadHint')}</p>
    </div>
  </section>

  <div class="column">
    <!-- PENÍZE: 1 zl = 10 st, 1 st = 10 md -->
    <section class="panel money">
      <PanelTitle title={t('Character.Money')} icon="coins" />
      <div class="coins">
        {#each coins as coin}
          <label><span class="caption">{t(coin.label)}</span><input type="number" min="0" use:EP.field={{ store: character, path: `data.money.${coin.key}` }}></label>
        {/each}
      </div>
      <p class="hint">{t('Character.MoneyHint')}</p>
    </section>

    <!-- MAGICKÉ PŘEDMĚTY -->
    <section class="panel">
      <div class="panel-header">
        <PanelTitle title={t('Character.MagicItems')} icon="roll" />
        <div class="actions">
          <button class="outline" onclick={() => addFromLibrary(character, 'data.magicItems', 'Item', copyKeys.MagicItem)}>{t('Common.FromLibrary')}</button>
          <button class="outline" onclick={() => character.insert('data.magicItems', { name: '' })}>{t('Common.Add')}</button>
        </div>
      </div>
      {#each data.magicItems ?? [] as item (item.id)}
        <div class="row magic-item">
          {#if item.reference}
            <strong class="name"><Reference entry={item} /></strong>
          {:else}
            <input type="text" class="name" aria-label={t('Common.Name')} placeholder={t('Common.Name')} use:EP.field={{ store: character, path: `data.magicItems[${item.id}].name` }}>
          {/if}
          <input type="text" class="note" aria-label={t('Character.Note')} placeholder={t('Character.Note')} use:EP.field={{ store: character, path: `data.magicItems[${item.id}].note` }}>
          <RemoveButton name={item.name} onremove={() => character.remove(`data.magicItems[${item.id}]`)} />
        </div>
      {:else}
        <p class="empty">{t('Character.NoMagicItems')}</p>
      {/each}
    </section>
  </div>
</div>
