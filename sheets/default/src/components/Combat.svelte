<script lang="ts">
  import type { Character, CharacterSnapshot } from '../lib/character'
  import { set } from '../lib/change'
  import { t, tf } from '../lib/labels'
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

  /** Marks a weapon shot or thrown (Útočné číslo with OBR) or swung (with SIL). */
  function setRanged(id: string, properties: string[] = [], ranged: boolean) {
    const rest = properties.filter((property) => !['melee', 'ranged', 'throwing'].includes(property))
    set(character, `data.weapons[${id}].properties`, [...rest, ranged ? 'ranged' : 'melee'])
  }
</script>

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
              <th class="number" title={t('Item.Attack')}>{t('Abr.Attack')}</th>
              <th class="number" title={t('Item.Damage')}>{t('Abr.Damage')}</th>
              <th class="number" title={t('Item.Defense')}>{t('Abr.Defense')}</th>
              <th class="number" title={t('Character.RangedHint')}>{t('Character.Ranged')}</th>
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

    <!-- ZBROJ A ŠTÍT: one of each, with its kvalita; ZO = OBR + kvalita zbroje -->
    <section class="panel">
      <PanelTitle title={t('Character.ArmorAndShield')} icon="shield" />
      <div class="armor-rows">
        {#each [{ path: 'data.armor', entry: data.armor, quality: 'armorQuality', title: 'Character.Armor', keys: copyKeys.Armor }, { path: 'data.shield', entry: data.shield, quality: 'shieldQuality', title: 'Character.Shield', keys: copyKeys.Shield }] as row}
          <div class="armor-row">
            <span class="caption">{t(row.title)}</span>
            {#if row.entry?.reference}
              <strong class="name"><Reference entry={row.entry} /></strong>
            {:else}
              <input type="text" class="name" aria-label={t(row.title)} placeholder={t('Common.Name')} use:EP.field={{ store: character, path: `${row.path}.name` }}>
            {/if}
            <label class="quality">
              <span class="caption">{t('Character.Quality')}</span>
              <input type="number" aria-label={`${t(row.title)} – ${t('Character.Quality')}`} use:EP.field={{ store: character, path: `${row.path}.${row.quality}` }}>
            </label>
            <button class="outline small" onclick={() => addFromLibrary(character, row.path, 'Item', row.keys, false)}>{t('Common.FromLibrary')}</button>
            {#if row.entry?.name || row.entry?.reference}
              <RemoveButton name={row.entry?.name} onremove={() => character.remove(row.path)} />
            {/if}
          </div>
        {/each}
      </div>
      <div class="defense-summary">
        <div class="shield big">
          <span class="value">{defense}</span>
          <span class="caption">{t('Abr.BasicDefense')}</span>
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
