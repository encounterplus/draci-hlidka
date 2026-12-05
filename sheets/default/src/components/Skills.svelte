<script lang="ts">
  import type { Character, CharacterSnapshot } from '../lib/character'
  import { t } from '../lib/labels'
  import PanelTitle from '../lib/PanelTitle.svelte'
  import { addFromLibrary, copyKeys } from '../lib/library'
  import { attributeKey, attributes, checkRoll, signed, skillTotal } from '../lib/rules'
  import Reference from '../lib/Reference.svelte'
  import RemoveButton from '../lib/RemoveButton.svelte'
  import RollLink from '../lib/RollLink.svelte'

  let { character, snapshot }: { character: Character, snapshot: CharacterSnapshot } = $props()

  const data = $derived(snapshot.model.data)
</script>

<!-- DOVEDNOSTI: hod na dovednost = 1k10 + součet, součet = oprava atributu + stupeň dovednosti -->
<section class="panel">
  <div class="panel-header">
    <PanelTitle title={t('Common.Skills')} icon="hammer" />
    <label class="skill-points">
      <span class="caption">{t('Character.SkillPoints')}</span>
      <input type="number" min="0" use:EP.field={{ store: character, path: 'data.skillPoints' }}>
    </label>
    <div class="actions">
      <button class="outline" onclick={() => addFromLibrary(character, 'data.skills', 'Skill', copyKeys.Skill)}>{t('Common.FromLibrary')}</button>
      <button class="outline" onclick={() => character.insert('data.skills', { name: '', value: 1 })}>{t('Common.Add')}</button>
    </div>
  </div>
  <p class="hint">{t('Character.SkillRollHint')}</p>
  <div class="table-responsive">
    <table class="skills">
      <thead>
        <tr>
          <th>{t('Common.Name')}</th>
          <th class="attribute">{t('Common.Attribute')}</th>
          <th class="number">{t('Character.Degree')}</th>
          <th class="number total">{t('Character.SkillTotal')}</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        {#each data.skills ?? [] as skill (skill.id)}
          {@const total = skillTotal(data, skill)}
          <tr>
            <td>
              {#if skill.reference}
                <strong><Reference entry={skill} /></strong>
              {:else}
                <input type="text" aria-label={t('Common.Name')} placeholder={t('Common.Name')} use:EP.field={{ store: character, path: `data.skills[${skill.id}].name` }}>
              {/if}
              {#if skill.knowledge}<small class="tag" title={t('Skill.KnowledgeHint')}>{t('Skill.Knowledge')}</small>{/if}
            </td>
            <td class="attribute">
              <!-- the library's attributes first; no choice uses the first of them -->
              <select aria-label={t('Common.Attribute')} use:EP.field={{ store: character, path: `data.skills[${skill.id}].attribute` }}>
                <option value="">{skill.attributes?.length ? skill.attributes.map((attribute) => t(attributeKey(attribute, true))).join(' / ') : '–'}</option>
                {#each attributes as attribute}<option value={attribute}>{t(attributeKey(attribute, true))}</option>{/each}
              </select>
            </td>
            <td class="number"><input type="number" min="0" aria-label={t('Character.Degree')} use:EP.field={{ store: character, path: `data.skills[${skill.id}].value` }}></td>
            <td class="number total"><RollLink formula={checkRoll(total)} label={skill.name}>{signed(total)}</RollLink></td>
            <td><RemoveButton name={skill.name} onremove={() => character.remove(`data.skills[${skill.id}]`)} /></td>
          </tr>
        {:else}
          <tr><td colspan="5" class="empty">{t('Character.NoSkills')}</td></tr>
        {/each}
      </tbody>
    </table>
  </div>
</section>
