# Character sheet

The Dračí Hlídka character sheet (Osobní deník), written in Svelte 5 over the Encounter+ sheet SDK
(`/_app/js/ep.js`, typed by `../../cache/ep.d.ts`, which the app writes when it loads the system).
Opened for a character at `/sheets/default/?id=<character-id>`, in the app and in a browser; the GM
card (`views/character.html`) links to it.

This folder is the sheet's own Node project. The app serves only the build, `dist/` (`sheet.json`),
so `dist/` is committed and the system needs no Node; `node_modules/` is not.

```sh
npm install        # once
npm run build      # dist/
npm run watch      # rebuilds dist/ on every change; reload the sheet to see it
npm run dev        # Vite with live reload, forwarding to the app's web server
npm run check      # svelte-check: types, including the model's from cache/schemas/character.d.ts
```

`npm run dev` serves the sheet at `http://localhost:5173/?id=<character-id>` and forwards the SDK,
system files, content and the API to the app's web server, `EP_SERVER` (default
`http://localhost:8080`); the SDK's web socket goes there directly. To sign in to that server, set
`EP_ACCESS_TOKEN` (`EP_ACCESS_TOKEN=… npm run dev`) or open the sheet with `#accessToken=…`; the
build never includes the token.

## Layout

The printed deníky (one per profession, and the universal Osobní deník) share one page: name, race,
profession and the basics, attributes, Životy and the profession's resource, weapons, armor and
shield, skills, money. They differ in the resource box and the list on the left page. The sheet
follows the profession's key, `data.profession.key`, which the copy keeps from the library's profession:

| Profession | Resource box | List and its columns |
| --- | --- | --- |
| Válečník | Adrenalin (no maximum) | Bojové triky: adrenalin, použití |
| Hraničář | Duševní síla, full after sleep | Kouzla: duševní síla, obtížnost |
| Alchymista | Mana, and Suroviny in a box of their own | Recepty: mana, suroviny, základ, obtížnost |
| Kouzelník | Mana: meditation after sleep, and draws (úroveň × 1k6 a day) | Kouzla: mana, obtížnost |
| Zloděj | Kostýmy | Triky: četnost, použití, ověření |
| Klerik | Přízeň, three prayers a day (⅓ each) | Modlitby: přízeň, obtížnost |
| none | Mana | Kouzla a schopnosti: cena, obtížnost |

Every list has the player's Poznámka column.

The header keeps what play needs in view: the name and the rest button, then race, profession,
Úroveň, Zkušenosti, Naložení, Únava and Pohyblivost in one row where there's room. The player's
name and the size are in the O postavě tab, with the look, the story and the notes.

The header's Odpočinek button opens the rest panel (`components/Rest.svelte`): spánek (at least
eight hours: 2 životy, −10 únavy) or odpočinek by the hour (−1 únava an hour, 1 život once a day),
halved in medium or heavy armor, with a barbarian's Houževnatost (+2 životy). It lists what the rest
changes, each with its value before and after, and the player unticks what didn't happen. After
sleep, a ranger's duševní síla is full, a wizard meditates to full mana (not after sleeping in
armor), a warrior's adrenalin is gone, and a new day brings back a cleric's prayers and a
wizard's draws.

- `src/lib/` — the store (`character.ts`), labels, the rules the sheet applies (`rules.ts`:
  modifiers, combat numbers, skill totals, rolls, resource refills, rests), library picking
  (`library.ts`), the rest panel's frame (`Panel.svelte`, `dialogs.svelte.ts`).
- `src/components/` — the header (name, basics, attributes, vitals) and the tabs.

Inputs write model paths (`data.hp.current`); displays read the model, except the values
`views/transforms/character.json` adds (`data.deathThreshold`, `data.basicDefense`, ability
Markdown). The app checks every write against `schemas/character.json`. The styles are the
system's: `styles/default.css` and the sheet's own `styles/sheet.css`.
