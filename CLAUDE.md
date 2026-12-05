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
- Corners are square everywhere (`--box-radius` and `--pico-border-radius` are 0); only the round emblems (panel titles, the phone's menu button, which takes the emblem's style) stay round. Fields have a small hard shadow (`--field-shadow`, Pirate Borg's offset in a light ink). Panels and boxes are torn parchment, as the deník's: their top and bottom edges are alpha masks (`images/panel-edge-*.png`, the line and its shading; `images/panel-fill-*.png`, the paper's shape inside the line) on `::before` (the paper, side borders) and `::after` (the edges), colored with `--edge-color`, so a state can recolor them (Životy when unconscious or dead).
- The layout is a first pass: bordered boxes standing in for the printed deník's artwork. The deník's design comes in steps; so far, a tab panel's title is `PanelTitle` (`src/lib/PanelTitle.svelte`): a Lucide icon (ISC) in a round emblem and the title on a parchment ribbon across the panel's top edge, as the deník prints them. Add new icons to its map. An attribute's oprava sits on the deník's horned shield (`.crest`, `images/attribute-shield.webp`: the gray artwork recolored to the palette, gold metal, ink outline, parchment field and banner), the value in its field and the abbreviation on its banner. Each attribute card is laid out as the deník prints it (the name on a band in the panel titles' dark ribbon, the stupeň box under it, the shield on the right, centered on the card's height, over the band's end and the right edge and, where it's taller than the card, a little over its top and bottom) wider than a phone (576px and up; under 1024px the shield, the stupeň box and the gaps grow with the window to the wide sizes, the shield from 3rem to 4.8rem, and the name is a little smaller, so INTELIGENCE fits beside it), and stacked on a phone only (575px and under) (the card only around the band and the stupeň box, the shield under it, smaller, its horns over the card's bottom edge: `--crest-overlap`). The five always share one row; a card too narrow for its name (a phone) shows the abbreviation in the band. The sheet is at most 59rem (about 1060px) wide; under the attributes, Životy, the profession's resource and an alchemist's Suroviny (a box of its own) are a row of as many columns as boxes; on a phone Životy and the resource stay side by side, compact, and Suroviny goes under them. The longest name, INTELIGENCE, sets that width: check it still fits beside the shield after changing the card's sizes.
- The header is two rows from 768px: the name and Odpočinek, then race, profession and four numbers (Úroveň, Zkušenosti, Únava, Pohyblivost). Naložení isn't in the header: it changes only with the gear, so it's a field under the Vybavení table, the gear's weight its placeholder. Between 768px and 1023px, two numbers show short captions (`Common.ExperienceShort`, `Common.SpeedShort`: Zkuš., Pohyb), and race and profession get more width. Between 576px and 767px the fields wrap under the portrait. On a phone (575px and under), the header has three rows on twelve columns: the name and Odpočinek beside a portrait as tall as that row, then race, profession and Úroveň (4, 5 and 3 columns), then Zkušenosti, Únava and Pohyblivost (4 each). Check that a long profession name still fits at 768px after changing those columns.
- Tables (weapons, skills, spells, equipment) are clean: only the column labels, in the captions' style, and the rows on the paper; no header band and no rules. Every other row is a darker shade of the paper (`--row-shade`, 14% of the primary color) that fades in at its top and bottom edges (`--row-fade`, 0.35rem). Calculated columns (ÚČ, OČ, Součet) are bold roll links, not tinted.
- Profession differences (the resource box, the list's columns) live in `layout()` in `src/lib/rules.ts`, keyed by the profession copy's `key` (`data.profession.key`). A Profession entry carries it (`data.key`, set by the module's converter; a specialization has its base's), so the deník follows the chosen profession and there is no picker for it on the sheet.
- Rests are the header's Odpočinek panel (`components/Rest.svelte`, `restEffects` and `rest` in `src/lib/rules.ts`), as Pirate Borg's: spánek or odpočinek, what each changes by the rules and the profession, with values before and after. Refills that follow a rest (sleep, meditation, a new day) belong there, not as buttons in the vitals boxes; those keep only what happens in play (a wizard's draws, a cleric's prayers).
- Lists the sheet edits (`weapons`, `skills`, `spells`, `equipment`, `magicItems`, `abilities`) have `"ids": true` and are addressed `data.skills[<id>]`.

