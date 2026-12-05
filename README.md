![Dračí Hlídka](dh-banner.png)

# Dračí Hlídka game system for Encounter+

Game system for **Dračí Hlídka** ("Dragon Watch"), a Czech fantasy roleplaying game published by Black Tower ([dracihlidka.cz](https://www.dracihlidka.cz)). Characters of seven races and six professions explore the wilderness, dungeons and ruins; checks roll 1k10 + attribute modifier + skill degree, attacks add 1k6 to the attack number.

The game is Czech, so the system is too: Czech is the default language and English is a translation. The system itself, its keys, schemas and code, is written in English.

The system holds definitions only. The rules text and content (races, professions, skills, spells, items, monsters) come from the [draci-hlidka-lite](../../modules/draci-hlidka-lite) module, generated from the publisher's Sirael API.

## Entity types

| Entity | Label | Contents |
| --- | --- | --- |
| Monster | `monster` | Monsters, as the bestiary prints a stat block |
| NPC | `npc` | NPCs (cizí postavy). Extends Monster: the same data, view, form and transform, listed apart and neutral in combat |
| Companion | `companion` | Companions (přítelíčci): a ranger's animal, a wizard's familiar, a cleric's messenger. Extends Monster like NPC, friendly in combat |
| Character | `character` | Player characters: the Osobní deník. Race and profession copies, attributes, Životy, the profession's resource, weapons, armor, skills, spells, equipment. Edited in the sheet (`sheets/default/`) |
| Spell | `spell` | Spells, cleric prayers, warrior tricks and alchemist recipes (`data.type`), by profession (`data.profession`) |
| Item | `item` | Equipment, weapons, armor and shields |
| Race | `race` | The seven playable races |
| Profession | `profession` | Base professions and their specializations |
| Skill | `skill` | General and professional skills |
| Table | `table` | Roll tables |

## Layout

```
system.json, manifest.json   system metadata and release manifest
config.json                  entity behavior: HTML views, combat bars, initiative, default language
entities.json, types.json    entity types and value sets (enum keys follow the Sirael API codes)
filters.json                 library filters, groups and sorts
schemas/                     the data shape of each entity type, shared definitions in partials/
forms/                       editors, shared parts in partials/
views/                       HTML views (Stencil templates), partials/ and transforms/
sheets/default/              the character sheet: a Svelte app, its build in dist/ (see its README)
styles/                      default.css, sheet.css (the character sheet), pico.min.css and themes/night.css
lang/cs.json, lang/en.json   translations, the same keys in both
themes/, icons/, images/, fonts/
rules/                       the players' and game master's lite rulebooks as Markdown, a local development reference (git-ignored)
```

## Language

Pick Czech under the system's settings → Language; the settings form offers every file in `lang/`. `config.json` also sets `"language": "cs"`, but in testing (Encounter+ 5.3.1) the app didn't use it as the default, so a new install opens in the device language. Every display string is a key (`Common.HitPoints`, `MonsterKind.Undead`) with a value in both `lang/cs.json` and `lang/en.json`. When you add a key, add it to both files.

Content stays in Czech in either language: the translation covers the interface, labels and enum values.

## Views

Every entity type renders with the HTML renderer (`views/<label>.html`, extending `views/partials/base.html`). The look follows the handbooks: dark brown ink on parchment, headings and labels in dragon red, Crimson Text (SIL Open Font License, `fonts/OFL-CrimsonText.txt`) as the book face. `styles/themes/night.css` is the dark version for the night view theme.

While the app runs, views render with real data at `http://localhost:8080/<label>/<slug>`, for example `/monster/goblin`.

## Character sheet

A character opens as the GM card (`views/character.html`), whose "Otevřít deník" link opens the sheet, `sheets/default/`: a Svelte app over the Encounter+ sheet SDK, built into `dist/` (committed; `npm run build` in that folder). It lays out the printed Osobní deník: the name, race, profession and basics, the attributes, Životy and the profession's resource always in view, then tabs for combat, skills, the profession's list (kouzla, prosby, triky, recepty), special abilities, equipment and O postavě (the player, size, look, story and notes). The profession's key (`data.profession.key`, copied from the library's profession, whose `data.key` the module's converter sets) picks which profession's deník it follows; a profession without one is the universal deník. Its README lists what each deník adds.

## Mechanics in the data

- **Attributes** are stored as base values (Síla 14). Modifiers are `floor(value / 2) - 5`, the template filter `modifier`, so views compute them.
- **Initiative** is 1k6 + OBR: `views/transforms/monster.json` and `character.json` compute `data.initiativeBonus` from Obratnost.
- **Character numbers** are calculated, never stored: Hranice smrti −(10 + ODO) and Základní obrana OBR + kvalita zbroje in `views/transforms/character.json`; a weapon's Útočné číslo (útočnost + SIL, or + OBR shooting and throwing), its Obranné číslo (ZO + obrana zbraně + štít) and a skill's součet (oprava atributu + stupeň) in the sheet's `src/lib/rules.ts`.
- **Combat bars** are `data.hp` (Životy) and `data.mana`. A monster stores the maximum as an integer, a character stores `{current, maximum}`. A character's `data.mana` is whatever its profession calls it (types.json `ResourceName`: adrenalin, duševní síla, mana, přízeň); an alchemist's suroviny are `data.materials`.
- **Monster attack and defense lines** keep the printed text (`(0 +4/+1) = 4/+1 (krátký meč)`) next to the numbers it's made of. `views/transforms/monster.json` adds up each line's number (`total`).
- **Roll links**: tapping an attribute rolls 1k10 + its modifier (a plain check or a trap roll, *hod proti pasti*); on a monster, a pill after each attack line rolls Útočné číslo + 1k6 and one after each Obranné číslo line rolls it + 1k6. Základní obrana isn't rolled. The k6 explodes, as the rules say: every 6 rolls again and adds (`1d6!`). Damage has no roll of its own: it's (Útok − Obrana) + the weapon's damage, the number after the slash (`4/+1`).
