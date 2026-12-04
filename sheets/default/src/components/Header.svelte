<script lang="ts">
  import type { Character, CharacterSnapshot } from '../lib/character'
  import { set } from '../lib/change'
  import { label, t } from '../lib/labels'
  import { addFromLibrary, copyKeys } from '../lib/library'
  import { calculatedSpeed, carriedWeight, professionKeyOf } from '../lib/rules'
  import Reference from '../lib/Reference.svelte'

  let { character, snapshot }: { character: Character, snapshot: CharacterSnapshot } = $props()

  const model = $derived(snapshot.model)
  const data = $derived(model.data)
  const portrait = $derived(character.resolvePath(model.image))
  const speed = $derived(calculatedSpeed(data))
  const weight = $derived(carriedWeight(data))

  const sizes = ['A0', 'A1', 'A', 'B', 'C', 'D', 'E', 'F']
  const professions = ['warrior', 'ranger', 'alchemist', 'wizard', 'thief', 'cleric']

  async function chooseProfession() {
    await addFromLibrary(character, 'data.profession', 'Profession', copyKeys.Profession, false)
    // the deník follows the profession; one the sheet doesn't know keeps the chosen deník
    const key = professionKeyOf(character.model.data.profession)
    if (key) {
      set(character, 'data.professionKey', key)
    }
  }
</script>

<header class="sheet-title">
  {#if portrait}<img class="portrait" alt={t('Character.Portrait')} src={portrait}>{/if}

  <div class="identity">
    <label class="name">
      <span class="caption">{t('Character.Name')}</span>
      <input type="text" class="title" use:EP.field={{ store: character, path: 'name' }}>
    </label>

    <div class="choices">
      <div class="choice">
        <span class="caption">{t('Entity.Race')}</span>
        <div class="row">
          <strong>{#if data.race?.name}<Reference entry={data.race} />{:else}<span class="empty">–</span>{/if}</strong>
          <button class="outline small" onclick={() => addFromLibrary(character, 'data.race', 'Race', copyKeys.Race, false)}>{t(data.race?.name ? 'Common.Change' : 'Common.Choose')}</button>
        </div>
      </div>
      <div class="choice">
        <span class="caption">{t('Entity.Profession')}</span>
        <div class="row">
          <strong>{#if data.profession?.name}<Reference entry={data.profession} />{:else}<span class="empty">–</span>{/if}</strong>
          <button class="outline small" onclick={chooseProfession}>{t(data.profession?.name ? 'Common.Change' : 'Common.Choose')}</button>
        </div>
      </div>
      <!-- which printed deník the sheet lays out: its resource and its list (lib/rules layout) -->
      <label class="choice">
        <span class="caption">{t('Character.Sheet')}</span>
        <select use:EP.field={{ store: character, path: 'data.professionKey' }}>
          <option value="">{t('Character.UniversalSheet')}</option>
          {#each professions as key}<option value={key}>{label('ProfessionKey', key)}</option>{/each}
        </select>
      </label>
    </div>
  </div>

  <!-- the scrolls around the name on the printed deník -->
  <div class="basics">
    <label><span class="caption">{t('Common.Level')}</span><input type="number" min="1" max="30" use:EP.field={{ store: character, path: 'data.level' }}></label>
    <label><span class="caption">{t('Common.Experience')}</span><input type="number" min="0" use:EP.field={{ store: character, path: 'data.xp' }}></label>
    <label><span class="caption">{t('Character.Load')}</span><input type="number" min="0" step="0.1" placeholder={weight ? String(weight) : ''} title={t('Character.LoadHint')} use:EP.field={{ store: character, path: 'data.load' }}></label>
    <label><span class="caption">{t('Character.Fatigue')}</span><input type="number" min="0" use:EP.field={{ store: character, path: 'data.fatigue' }}></label>
    <label>
      <span class="caption">{t('Common.Size')}</span>
      <select use:EP.field={{ store: character, path: 'data.race.size' }}>
        <option value=""></option>
        {#each sizes as size}<option value={size}>{label('Size', size)}</option>{/each}
      </select>
    </label>
    <label><span class="caption">{t('Common.Speed')}</span><input type="number" min="0" placeholder={speed !== undefined ? String(speed) : ''} title={t('Character.SpeedHint')} use:EP.field={{ store: character, path: 'data.speed' }}></label>
    <label class="player"><span class="caption">{t('Character.Player')}</span><input type="text" use:EP.field={{ store: character, path: 'data.player' }}></label>
  </div>
</header>
