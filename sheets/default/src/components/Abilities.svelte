<script lang="ts">
  import type { Character, CharacterSnapshot } from '../lib/character'
  import { label, t } from '../lib/labels'
  import Markdown from '../lib/Markdown.svelte'
  import PanelTitle from '../lib/PanelTitle.svelte'
  import RemoveButton from '../lib/RemoveButton.svelte'

  let { character, snapshot }: { character: Character, snapshot: CharacterSnapshot } = $props()

  const data = $derived(snapshot.model.data)
  // the abilities with their Markdown, `textHTML` (views/transforms/character.json)
  const view = $derived(snapshot.view.data)
</script>

<!-- an ability as its race or profession prints it: name, action length and check, text, and the
     professional skills it grants -->
{#snippet card(ability: Record<string, any>, source: string)}
  <div class="ability-card">
    <div class="ability-header">
      <strong>{ability.name ?? ''}</strong>
      <small>{[source, ability.actionLength ? label('ActionLength', ability.actionLength) : '', ability.check ?? ''].filter(Boolean).join(' · ')}</small>
    </div>
    <Markdown html={ability.textHTML} />
    {#if ability.skills?.length}
      <ul class="ability-skills">
        <!-- the check names the skill: "Lov (OBR) vs. X" -->
        {#each ability.skills as skill}<li>{skill.check || skill.name}</li>{/each}
      </ul>
    {/if}
  </div>
{/snippet}

<!-- ZVLÁŠTNÍ SCHOPNOSTI: the race's (rodová) and the profession's from their copies, then the
     character's own, written here; side by side from a tablet (sheet.css) -->
<div class="ability-columns">
  <section class="panel">
    <PanelTitle title={t('Character.RaceAndProfession')} icon="biceps" />
    {#if view.race?.ability?.name}
      {@render card(view.race.ability, `${t('Character.RacialAbility')} · ${view.race.name ?? ''}`)}
    {/if}
    {#each view.profession?.abilities ?? [] as ability}
      {@render card(ability, view.profession?.name ?? t('Entity.Profession'))}
    {/each}
    {#if !view.race?.ability?.name && !view.profession?.abilities?.length}
      <p class="empty">{t('Character.NoRaceOrProfession')}</p>
    {/if}
  </section>

  <section class="panel">
    <div class="panel-header">
      <PanelTitle title={t('Character.OtherAbilities')} icon="biceps" />
      <div class="actions">
        <button class="outline" onclick={() => character.insert('data.abilities', { name: '' })}>{t('Common.Add')}</button>
      </div>
    </div>
    {#each data.abilities ?? [] as ability (ability.id)}
      <div class="ability-card editable">
        <div class="row">
          <input type="text" class="name" aria-label={t('Common.Name')} placeholder={t('Common.Name')} use:EP.field={{ store: character, path: `data.abilities[${ability.id}].name` }}>
          <input type="text" class="check" aria-label={t('Spell.Check')} placeholder={t('Spell.Check')} use:EP.field={{ store: character, path: `data.abilities[${ability.id}].check` }}>
          <RemoveButton name={ability.name} onremove={() => character.remove(`data.abilities[${ability.id}]`)} />
        </div>
        <textarea rows="3" aria-label={t('Common.Description')} placeholder={t('Common.Description')} use:EP.field={{ store: character, path: `data.abilities[${ability.id}].text` }}></textarea>
      </div>
    {:else}
      <p class="empty">{t('Character.NoOtherAbilities')}</p>
    {/each}
  </section>
</div>
