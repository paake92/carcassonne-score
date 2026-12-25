# Carcassonne Score Tracker

Open `index.html` with its neighboring scripts, styles, fonts, images and sounds in place. No build or server is required for a downloaded copy.

## Playing on a TV or tablet

Under **Settings → Appearance → Layout**, choose List, Two columns or TV scoreboard. The grids open a centered scoring panel. TV starts at full width and remembers its own width setting. Narrow windows automatically reduce the column count. Setup always uses a list. Long names shrink individually and can wrap to two lines. Hover over a name to read the full text.

**Settings → Game management → Keep screen awake** is enabled by default on supported browsers. It requests a screen wake lock during visible gameplay and releases it in setup. If the device releases the lock, the app retries after 1, 4 and 12 seconds. A Retry button appears if the lock remains unavailable. Check the status under the toggle. Device power policies can override the request. This does not control a separate TV’s sleep timer.

## Offline use

On GitHub Pages or localhost, open the app online once and wait for **Ready for offline use** at the bottom of Settings. The service worker caches the app and its assets for that browser profile. Reopen the same URL to play offline. The downloaded copy also works directly from disk, with no service worker.

## Saved games

The app saves confirmed actions, player details and game mode in browser storage. Pending calculations survive switching players and closing the panel. Cancel clears one calculation. Reloading or leaving gameplay clears pending taps. Settings are stored separately. Saves belong to the current browser profile and site. A local file and the hosted site use different storage.

- `carcassonneState` holds the version 1 game. The app reads the old player array and separate `gameStarted` flag on first upgrade. Old numeric history supports per-player undo.
- `carcassonneRecovery` mirrors the latest save. If the main save is missing or damaged, the app tries this copy, then the most recent readable game or roster snapshot. It preserves damaged input under `carcassonneStateBackup` when storage permits.
- **Settings → Game management → Restore previous game** previews the snapshot taken before reset or rematch. **Restore previous roster** has a separate slot for player removal. Either restoration replaces the full scoreboard, including scores, and swaps the current game into the selected slot. Each slot holds one snapshot. If the backup cannot be verified, the app asks before proceeding.
- New rosters are limited to 11 players. Occupied colors are disabled. Repeated names are flagged but allowed. Existing rosters are preserved.
- Tabs sharing browser storage synchronize committed changes. Web Locks serialize changes where supported, and the app checks for stale data before saving. A conflicting action may need to be retried. Different devices do not synchronize.

Clearing site data can erase both games and offline files. Backups do not sync across devices.

## Development

- `index.html` contains the page and dialogs. `styles.css` controls layout and appearance.
- `app.js` handles gameplay, rendering and settings. `game-store.js` handles validation, migration and recovery.
- `sw.js` lists the offline assets. Update that list if paths change and bump the cache revision when releasing changes to cached files. Update the displayed version in `index.html`. The app offers **Update now** or **Later** when a new worker is waiting. Deferred updates can be applied from Settings or when all tabs close. The cache is verified on load, on reconnect and when opening Settings.

With Node.js 20 or later, npm and Microsoft Edge installed, run from the project root:

```sh
npm ci
npm test
```

The tests cover save compatibility, recovery, gameplay, settings, rendering and a fresh offline visit after stopping a temporary loopback server. They use isolated browser profiles. The app itself has no npm runtime dependencies.

## Assets

[IM Fell English SC](https://github.com/google/fonts/tree/main/ofl/imfellenglishsc) and [Almendra SC](https://github.com/google/fonts/tree/main/ofl/almendrasc) are bundled with their SIL Open Font Licenses in `fonts/`. Wood Pattern by Alexey Usoltsev is from [Transparent Textures](https://www.transparenttextures.com/), based on [Wood Pattern at Subtle Patterns](https://www.toptal.com/designers/subtlepatterns/wood-pattern/). The texture is bundled unchanged.
