# CLAUDE.md

Design decisions for the Dračí Hlídka system (`draci-hlidka`). General system guidance is in [../CLAUDE.md](../CLAUDE.md).

## Sources

- Rules: `rules/dh-lite.md` (players' lite rulebook, Pravidla pro začátečníky, Příručka hráče 1.1) and `rules/dh-lite-pj.md` (the game master's, Příručka vypravěče), first level only, converted to Markdown. They're the publisher's text, so `rules/` is git-ignored: a local reference that's never committed. `resources/` (local test artwork) is ignored too.
- Content and its structure come from the publisher's Sirael API, through `modules/draci-hlidka-lite` (`npm run fetch`, `npm run convert`). The API needs a personal access token; never write one into a file in this repository or the module.

## Language

- Develop in English: keys, schema fields, enum keys, comments and docs.
- Czech is the primary language, English the translation. `config.json` sets `language: cs`, but the app (5.3.1) didn't apply it as a default; Czech is picked in the system settings. Every key goes into both `lang/cs.json` and `lang/en.json`.
- Use the handbooks' Czech terms in `lang/cs.json` (Životy, Útočné číslo, Základní obrana, Vyšší moc, Pohyblivost, Zvláštní schopnosti…). Grep `rules/` for the term before inventing one.
- Content text is never translated.

## Data model

- Enum keys in `types.json` are the Sirael API codes (`basic_equipment`, `short_action`, `magic_creature`…), so the converter copies values without mapping. Keep it that way when the API adds values.
- Attributes are base values; modifiers are calculated (`modifier` filter). Don't store modifiers.
- Monster stat blocks are written as printed, like the bestiary: attack and defense lines keep the API's `text` beside their parts.
- Spells, prayers, tricks and recipes are one `Spell` type, told apart by `data.type` and `data.profession`. Don't add separate entity types for them.
- NPCs (cizí postavy) and companions (přítelíčci) are the `NPC` and `Companion` types, which extend `Monster`: same schema, form, view and transform, their own library lists, and a neutral and a friendly combat role. The entity type replaces the API's `mon_type`, so monsters have no `data.type`. Give a type its own definition file only when it needs to differ from monsters.
- Special abilities are embedded in races, professions and monsters (`Ability` in `schemas/partials/common.json`), not entities of their own.

## Views

- Look: dark brown ink (`#3A2203`) on parchment, gold rules, Crimson Text. All headings, entity names and list labels (`dl.properties`, `dl.stats`) are ink, like the native views. The primary color is a darker gold (`--dark-gold-color`, `#97701F`) for the rules under h2 and h4, the box rules, attribute captions and roll pills; the plain gold (`--decor-color`) is for thin decorative rules. Monster and character stat blocks list stats in the bestiary's order.
- Not shipped yet: change schemas freely, and tell the user which existing data to fix by hand.

## Character sheet

- `sheets/default/` is the sheet, built like Daggerheart's (Svelte 5, Vite, the sheet SDK). Run `npm run check` and `npm run build` there after changing it or `schemas/character.json`, and commit `dist/`. Its styles are `styles/sheet.css`, on top of `default.css`.
- The layout is a first pass: bordered boxes standing in for the printed deník's artwork. The deník's design comes in steps; so far, a tab panel's title is `PanelTitle` (`src/lib/PanelTitle.svelte`): a Lucide icon (ISC) in a round emblem and the title on a parchment ribbon across the panel's top edge, as the deník prints them. Add new icons to its map.
- Profession differences (the resource box, the list's columns) live in `layout()` in `src/lib/rules.ts`, keyed by the profession copy's `key` (`data.profession.key`). A Profession entry carries it (`data.key`, set by the module's converter; a specialization has its base's), so the deník follows the chosen profession and there is no picker for it on the sheet.
- Lists the sheet edits (`weapons`, `skills`, `spells`, `equipment`, `magicItems`, `abilities`) have `"ids": true` and are addressed `data.skills[<id>]`.

