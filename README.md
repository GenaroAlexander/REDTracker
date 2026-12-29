# Flex Tracker

A combat and initiative tracker for Cyberpunk RED, built for a GM using a Galaxy Z Fold.
It is a static web app: no accounts, no server, and it works offline once installed.

## Using it

- **+ Add** a combatant: name, PC or NPC, REF, max and current HP, armor SP, notes.
- **Roll initiative** rolls REF + 1d10 for everyone, sorts the list and starts round 1.
- Tap a row to target it. Type a number on the keypad, then **Damage**, **Heal** or **Set init**.
  **Roll init** rolls for that combatant alone, for late arrivals.
- **Next turn** moves down the list and counts rounds.
- **Encounter** saves and loads fights by name, and exports or imports them as JSON.

When the phone is half-folded, the turn order fills the top half and the controls fill the
bottom half. Otherwise everything is one scrolling column. The **Split** button (or
`?split=1` in the address) forces the two-half layout anywhere.

### Rules as implemented

| Rule | Behavior |
| --- | --- |
| Damage | Armor stops damage up to its SP. Anything more removes 1 SP and takes `damage − SP` (the SP before the hit) off HP. |
| Healing | Stops at max HP. |
| Seriously Wounded | HP below half of max. |
| Mortally Wounded | HP at 0 or below. |
| Initiative ties | Higher REF first, then whoever was added first. |
| Skill check | STAT + SKILL + 1d10. A 10 adds one more d10, a 1 subtracts one. The extra die does not explode again. |

Wound thresholds, SP ablation and dice sizes are in [`src/config.ts`](src/config.ts).
Wound badges are reminders only; the app does not apply wound penalties to rolls.

## Running it

Needs [Node.js](https://nodejs.org) 22.12 or newer (24 LTS is a good choice).

```sh
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests for the rules, turn order and import/export
npm run build      # type-check, then build into dist/
npm run preview    # serve the build, including the service worker
```

The service worker is only registered in a build, so test offline use and installing
with `npm run preview`, not `npm run dev`.

### Testing the folded layout on a desktop

1. Open the app in Chrome, then DevTools (F12) and the device toolbar (Ctrl+Shift+M).
2. Pick a foldable from the device list, such as **Galaxy Z Fold 5**.
3. Change the posture control in the device toolbar from **Continuous** to **Folded**.

In other browsers, add `?split=1`.

### Testing on the phone over USB

Turn on USB debugging, connect the phone, open `chrome://inspect/#devices` on the computer and
forward port `5173` (or `4173` for `preview`) to `localhost:5173`. Then open
`localhost:5173` in Chrome on the phone. Using `localhost` matters: installing and offline
support need HTTPS or localhost, so a plain `http://192.168.x.x` address will not do.

## Deploying to GitHub Pages

[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) tests, builds and publishes on
every push to `main`.

1. On GitHub, open **Settings → Pages** and set **Source** to **GitHub Actions**.
2. Merge or push to `main`.
3. Open `https://<your-user>.github.io/<repo>/` on the phone, then Chrome menu (⋮) →
   **Add to Home screen → Install**.

After a new deploy, the installed app downloads the update while you use it and shows it the
next time you open it.

## Your data

Everything is stored in this browser's `localStorage` on this device. Clearing Chrome's site
data for the app deletes it, and nothing syncs between devices, so export anything you would
hate to lose.

## Layout of the code

```
src/config.ts    rule constants
src/logic/       pure functions, no DOM: dice, damage, turns, encounter format
src/store.ts     localStorage
src/ui/          turn list, controls, dialogs
src/sw.js        service worker (the file list is filled in by vite.config.ts)
tests/           Vitest
```
