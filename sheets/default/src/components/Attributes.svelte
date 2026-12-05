<script lang="ts">
  import type { Character, CharacterSnapshot } from '../lib/character'
  import { t } from '../lib/labels'
  import PanelTitle from '../lib/PanelTitle.svelte'
  import { attributeKey, attributes, checkRoll, modifier, signed } from '../lib/rules'
  import RollLink from '../lib/RollLink.svelte'

  let { character, snapshot }: { character: Character, snapshot: CharacterSnapshot } = $props()

  const data = $derived(snapshot.model.data)
</script>

<!-- ATRIBUTY: the stupeň is written, the oprava (SIL, OBR…) calculated; tapping the oprava rolls an
     attribute check, 1k10 + oprava. Play always uses the oprava, never the stupeň. -->
<section class="box attributes-box">
  <PanelTitle title={t('Common.Attributes')} icon="star" />
  <div class="sheet-attributes">
    {#each attributes as attribute}
      {@const value = data.attributes?.[attribute]}
      <div class="attribute">
        <!-- the name, and the abbreviation in its place when the card is too narrow for it -->
        <span class="name" title={t(attributeKey(attribute))}><span class="full">{t(attributeKey(attribute))}</span><span class="short">{t(attributeKey(attribute, true))}</span></span>
        <label class="degree">
          <input type="number" min="0" aria-label={`${t(attributeKey(attribute))} – ${t('Character.Degree')}`} use:EP.field={{ store: character, path: `data.attributes.${attribute}` }}>
          <span class="caption">{t('Character.Degree')}</span>
        </label>
        <!-- the deník's horned shield: the oprava in its field, the abbreviation on its banner -->
        <div class="modifier crest">
          <span class="value">
            {#if value !== undefined}
              <RollLink formula={checkRoll(modifier(value))} label={t(attributeKey(attribute))}>{signed(modifier(value))}</RollLink>
            {:else}–{/if}
          </span>
          <span class="abbreviation">{t(attributeKey(attribute, true))}</span>
        </div>
      </div>
    {/each}
  </div>
</section>
