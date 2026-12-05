<script lang="ts">
  import type { Character } from './lib/character'
  import { t } from './lib/labels'
  import { layout } from './lib/rules'
  import { section, openSection } from './lib/section.svelte'
  import Header from './components/Header.svelte'
  import Attributes from './components/Attributes.svelte'
  import Vitals from './components/Vitals.svelte'
  import Combat from './components/Combat.svelte'
  import Skills from './components/Skills.svelte'
  import Spells from './components/Spells.svelte'
  import Abilities from './components/Abilities.svelte'
  import Equipment from './components/Equipment.svelte'
  import Notes from './components/Notes.svelte'
  import Footer from './components/Footer.svelte'
  import Status from './components/Status.svelte'
  import Rest from './components/Rest.svelte'
  import Cast from './components/Cast.svelte'

  // the sheet renders from the store's snapshots; inputs write through `EP.field` and the store
  let { character }: { character: Character } = $props()

  /** The profession's list is Kouzla, Triky, Recepty or Prosby, as its deník names it. */
  const spellTab = $derived(t(layout($character.model.data.profession?.key).tab))

  const sections = $derived([
    { id: 'combat', title: t('Character.Combat'), component: Combat },
    { id: 'skills', title: t('Common.Skills'), component: Skills },
    { id: 'spells', title: spellTab, component: Spells },
    { id: 'abilities', title: t('Common.SpecialAbilities'), component: Abilities },
    { id: 'equipment', title: t('Character.Equipment'), component: Equipment },
    { id: 'notes', title: t('Character.About'), component: Notes }
  ])

  /** The open section; one remembered from an earlier sheet that no longer exists opens the first. */
  const open = $derived(sections.some(({ id }) => id === section.open) ? section.open : 'combat')

  $effect(() => {
    document.title = $character.model.name || t('Entity.Character')
  })
</script>

<!-- `sheet` tells it from the GM card (views/character.html), which shares `#character` (default.css) -->
<main id="character" class="container-fluid sheet">
  <!-- the deník's right page, always in view: who the character is, the attributes, Životy and
       the profession's resource -->
  <div class="sheet-header">
    <Header {character} snapshot={$character} />
    <Attributes {character} snapshot={$character} />
    <Vitals {character} snapshot={$character} />
  </div>

  <!-- the tabs; in the compact layout a menu that the round button in the corner opens (sheet.css) -->
  <button class="sections-button" popovertarget="sections" aria-label={t('Character.Sections')} title={t('Character.Sections')}>
    <!-- the icon: Lucide's layout-grid (ISC) -->
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect width="7" height="7" x="3" y="3" rx="1" />
      <rect width="7" height="7" x="14" y="3" rx="1" />
      <rect width="7" height="7" x="14" y="14" rx="1" />
      <rect width="7" height="7" x="3" y="14" rx="1" />
    </svg>
  </button>
  <div class="tab-bar" role="tablist" id="sections" popover="auto">
    {#each sections as { id, title }}
      <button role="tab" id="tab-{id}" aria-controls={id} aria-selected={open === id} popovertarget="sections" popovertargetaction="hide" onclick={() => openSection(id)}>{title}</button>
    {/each}
  </div>

  {#each sections as { id, component: Section }}
    <div {id} role="tabpanel" aria-labelledby="tab-{id}" hidden={open !== id}>
      <Section {character} snapshot={$character} />
    </div>
  {/each}

  <hr>
  <Footer {character} snapshot={$character} />

  <Rest {character} snapshot={$character} />
  <Cast {character} snapshot={$character} />
</main>
<Status {character} snapshot={$character} />
