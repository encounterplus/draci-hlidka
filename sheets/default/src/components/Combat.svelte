<script lang="ts">
  import type { Character, CharacterSnapshot } from '../lib/character'
  import { set } from '../lib/change'
  import { t, tf } from '../lib/labels'
  import { report } from '../lib/notice.svelte'
  import PanelTitle from '../lib/PanelTitle.svelte'
  import { addFromLibrary, copyKeys } from '../lib/library'
  import { attackNumber, attributeModifier, basicDefense, defenseNumber, fightRoll, isRanged, shieldDefense, signed } from '../lib/rules'
  import Reference from '../lib/Reference.svelte'
  import RemoveButton from '../lib/RemoveButton.svelte'
  import RollLink from '../lib/RollLink.svelte'

  let { character, snapshot }: { character: Character, snapshot: CharacterSnapshot } = $props()

  const data = $derived(snapshot.model.data)
  const initiative = $derived(attributeModifier(data, 'dexterity'))
  const defense = $derived(basicDefense(data))

  /** Picks an item from the library and puts it in the armor or the shield slot, by its category
      (or, without one, by the kvalita it has); anything else is refused in the status line. */
  async function addArmorOrShield() {
    const entry = await EP.pick({ entity: 'Item' })
    if (!entry) return
    const { entries } = await EP.query({ entity: 'Item', ids: [entry.id], keys: ['data.category', 'data.armorQuality', 'data.shieldQuality'], limit: 1 })
    // the keys asked for come nested under `data`, as stored: `data.category` is `data.category`
    const item = (entries[0]?.data ?? {}) as { category?: string, armorQuality?: number, shieldQuality?: number }
    const slot = item.category === 'shield' || item.category === 'armor' ? item.category
      : item.shieldQuality !== undefined ? 'shield'
      : item.armorQuality !== undefined ? 'armor'
      : null
    if (!slot) {
      report(tf('Character.NotArmorOrShield', { name: entry.name }))
      return
    }
    await character.embed(`data.${slot}`, entry, slot === 'armor' ? copyKeys.Armor : copyKeys.Shield).catch(() => {})
  }

  /** Marks a weapon shot or thrown (Útočné číslo with OBR) or swung (with SIL). */
  function setRanged(id: string, properties: string[] = [], ranged: boolean) {
    const rest = properties.filter((property) => !['melee', 'ranged', 'throwing'].includes(property))
    set(character, `data.weapons[${id}].properties`, [...rest, ranged ? 'ranged' : 'melee'])
  }
</script>

<!-- a column label, and its short form for a phone (sheet.css), where the table is narrow -->
{#snippet label(key: string, short: string)}
  <span class="full">{t(key)}</span><span class="short">{t(short)}</span>
{/snippet}

<div class="combat-columns">
  <div class="column">
    <!-- ZBRANĚ: útočnost, zranění and obrana as the weapon table prints them; ÚČ and OČ calculated,
         each rolled with 1k6 -->
    <section class="panel">
      <div class="panel-header">
        <PanelTitle title={t('Character.Weapons')} icon="swords" />
        <div class="actions">
          <button class="outline" onclick={() => addFromLibrary(character, 'data.weapons', 'Item', copyKeys.Weapon)}>{t('Common.FromLibrary')}</button>
          <button class="outline" onclick={() => character.insert('data.weapons', { name: '', properties: ['melee'] })}>{t('Common.Add')}</button>
        </div>
      </div>
      <div class="table-responsive">
        <table class="weapons">
          <thead>
            <tr>
              <th>{t('Common.Name')}</th>
              <th class="number" title={t('Item.Attack')}>{@render label('Abr.Attack', 'Abr.AttackShort')}</th>
              <th class="number" title={t('Item.Damage')}>{@render label('Abr.Damage', 'Abr.DamageShort')}</th>
              <th class="number" title={t('Item.Defense')}>{@render label('Abr.Defense', 'Abr.DefenseShort')}</th>
              <th class="number" title={t('Character.RangedHint')}>{@render label('Character.Ranged', 'Character.RangedShort')}</th>
              <th class="number total" title={t('Monster.AttackNumber')}>{t('Abr.AttackNumber')}</th>
              <th class="number total" title={t('Monster.DefenseNumber')}>{t('Abr.DefenseNumber')}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {#each data.weapons ?? [] as weapon (weapon.id)}
              {@const attack = attackNumber(data, weapon)}
              {@const parry = defenseNumber(data, weapon)}
              <tr>
                <td>
                  {#if weapon.reference}
                    <strong><Reference entry={weapon} /></strong>
                  {:else}
                    <input type="text" aria-label={t('Common.Name')} placeholder={t('Common.Name')} use:EP.field={{ store: character, path: `data.weapons[${weapon.id}].name` }}>
                  {/if}
                </td>
                <td class="number"><input type="number" aria-label={t('Item.Attack')} use:EP.field={{ store: character, path: `data.weapons[${weapon.id}].attack` }}></td>
                <td class="number"><input type="number" aria-label={t('Item.Damage')} use:EP.field={{ store: character, path: `data.weapons[${weapon.id}].damage` }}></td>
                <td class="number"><input type="number" aria-label={t('Item.Defense')} use:EP.field={{ store: character, path: `data.weapons[${weapon.id}].defense` }}></td>
                <td class="number"><input type="checkbox" aria-label={t('Character.Ranged')} checked={isRanged(weapon)} onchange={(event) => setRanged(weapon.id!, weapon.properties, event.currentTarget.checked)}></td>
                <td class="number total"><RollLink formula={fightRoll(attack)} label={tf('Character.AttackWith', { name: weapon.name || t('Character.Weapon') })}>{attack}</RollLink></td>
                <td class="number total"><RollLink formula={fightRoll(parry)} label={tf('Character.DefenseWith', { name: weapon.name || t('Character.Weapon') })}>{parry}</RollLink></td>
                <td><RemoveButton name={weapon.name} onremove={() => character.remove(`data.weapons[${weapon.id}]`)} /></td>
              </tr>
            {:else}
              <tr><td colspan="8" class="empty">{t('Character.NoWeapons')}</td></tr>
            {/each}
          </tbody>
        </table>
      </div>
      <p class="hint">{t('Character.DamageHint')}</p>
    </section>

    <!-- ZBROJ A ŠTÍT: one of each, with its kvalita; ZO = OBR + kvalita zbroje. One Z knihovny
         button for both, the picked item going where its category says -->
    <section class="panel">
      <div class="panel-header">
        <PanelTitle title={t('Character.ArmorAndShield')} icon="shield" />
        <div class="actions">
          <button class="outline" onclick={addArmorOrShield}>{t('Common.FromLibrary')}</button>
        </div>
      </div>
      <!-- the rows, and ZO on the deník's shield beside them (from 576px; under them on a phone,
           with the hint) -->
      <div class="armor-layout">
        <!-- each row the deník's picture, the name and the kvalita, both captioned, and a remove
             button; the rows share their columns, so the fields line up -->
        <div class="armor-rows">
          {#each [{ slot: 'armor', entry: data.armor, quality: 'armorQuality', title: 'Character.Armor' }, { slot: 'shield', entry: data.shield, quality: 'shieldQuality', title: 'Character.Shield' }] as row}
            {@const path = `data.${row.slot}`}
            <div class="armor-row">
              <span class="armor-icon {row.slot}" aria-hidden="true"></span>
              <div class="name">
                <span class="caption">{t(row.title)}</span>
                {#if row.entry?.reference}
                  <strong><Reference entry={row.entry} /></strong>
                {:else}
                  <input type="text" aria-label={t(row.title)} placeholder={t('Common.Name')} use:EP.field={{ store: character, path: `${path}.name` }}>
                {/if}
              </div>
              <label class="quality">
                <span class="caption">{t('Character.Quality')}</span>
                <input type="number" aria-label={`${t(row.title)} – ${t('Character.Quality')}`} use:EP.field={{ store: character, path: `${path}.${row.quality}` }}>
              </label>
              {#if row.entry?.name || row.entry?.reference}
                <RemoveButton name={row.entry?.name} onremove={() => character.remove(path)} />
              {/if}
            </div>
          {/each}
        </div>
        <div class="defense-crest" title={t('Monster.BasicDefense')}>
          <span class="caption">{t('Abr.BasicDefense')}</span>
          <span class="value">{defense}</span>
        </div>
        <p class="hint">{t('Character.BasicDefenseHint')}</p>
      </div>
    </section>
  </div>

  <div class="column">
    <!-- the deník's reference box, each line a roll where it is one -->
    <section class="panel rules-box">
      <PanelTitle title={t('Character.CombatRules')} icon="scroll" />
      <dl class="formulas">
        <div>
          <dt>{t('Common.Initiative')}</dt>
          <dd><span class="formula">{t('Formula.Initiative')}</span> <RollLink formula={`1d6${signed(initiative)}`} label={t('Common.Initiative')}>1k6 {signed(initiative)}</RollLink></dd>
        </div>
      </dl>
      <h4>{t('Character.Melee')}</h4>
      <dl class="formulas">
        <div><dt>{t('Character.CharacterAttack')}</dt><dd>{t('Formula.Attack')}</dd></div>
        <div><dt>{t('Abr.AttackNumber')}</dt><dd>{t('Formula.MeleeAttackNumber')}</dd></div>
        <div><dt>{t('Character.CharacterDefense')}</dt><dd>{t('Formula.Defense')}</dd></div>
        <div><dt>{t('Abr.DefenseNumber')}</dt><dd>{t('Formula.MeleeDefenseNumber')}</dd></div>
      </dl>
      <h4>{t('Character.RangedCombat')}</h4>
      <dl class="formulas">
        <div><dt>{t('Character.CharacterAttack')}</dt><dd>{t('Formula.Attack')}</dd></div>
        <div><dt>{t('Abr.AttackNumber')}</dt><dd>{t('Formula.RangedAttackNumber')}</dd></div>
        <div>
          <dt>{t('Character.CharacterDefense')}</dt>
          <dd><span class="formula">{t('Formula.RangedDefense')}</span> <RollLink formula={fightRoll(shieldDefense(data))} label={t('Character.RangedDefense')}>{shieldDefense(data)} + 1k6</RollLink></dd>
        </div>
      </dl>
    </section>
  </div>
</div>
