# F1 Klassement for Windows

Give the organizer a single setup EXE. Double-clicking installs for the current Windows user, adds a Start menu shortcut and opens the app. Reopen the last season automatically. Offer newer versions in the app and install them with one click.

## Organizer workflow

Use Dutch labels to match the reports. Keep a season selector, saved status and **PDF maken** visible across three tabs.

1. **Seizoen** — On first launch offer a new year or import an existing season folder. Show a preview with counts and any errors before saving. For a new year allow copying the driver list, leaving predictions and results empty.
2. **Deelnemers** — Show one row per entry with number, name, P1–P10 and pole. Add, duplicate, edit or remove a line. Duplicating assigns a fresh number. Allow repeated names and show the number everywhere. Provide searchable driver selectors, keyboard navigation and the ability to add a driver offline. Prevent duplicate top-ten picks while allowing pole to match any driver. Explain that editing predictions changes scores for every completed race.
3. **Races** — Add or edit round, name, Dutch report label, country and date. Show scheduled, draft and completed states. Enter the finishing order and pole using the same selectors. Save partial results as drafts. Require ten distinct finishers and a pole to finalize a manual result. Confirm before reopening or excluding a completed race. Show the effect on standings immediately after saving.
4. **Klassement** — Show rank, entry number, name, points per round and total. Always show the latest completed results. Pin Deelnemer on the left and Punten on the right while race columns scroll.
5. **PDF maken** — Use the latest completed results for the selected season, suggest the existing filename pattern such as `kampioenschap-2026-abu-dhabi.pdf`, remember the last export folder, confirm replacement and offer to open the saved file. Preserve Dutch labels and A4 landscape layout. Repeat headers on additional pages and split wide seasons across pages with entry identifiers repeated.

## Implementation sequence

### 1. Capture the existing rules

Extract pure JavaScript functions from `2026/standings.mjs` and `2026/report.mjs`. Pass season data explicitly and remove hardcoded years, file reads and CLI actions from those functions. Keep the original folder untouched.

Award one point for each exact finishing position and one for pole, up to 11 per race. Count completed races in round order. Sort by descending total then ascending entry number. Compare driver IDs after resolving imported names and accent variants. Flag ambiguous names for review. Use stable race IDs for scores so renaming a race cannot lose points.

Use the existing standings as a regression fixture. Verify all 598 individual scores, 26 totals and ranking order. Test ties, empty seasons, unfinished races, repeated participant names and a perfect score.

### 2. Build local storage and import

Use Electron with a fixed user data directory at `%APPDATA%\F1 Klassement`. Store each year in `seasons\2026.json` or its equivalent. Keep preferences separately. Each versioned season document contains:

- Year, schema version and last save time
- Drivers with stable IDs, display names and aliases
- Entries with unique line numbers, names, ten ordered driver IDs and pole driver ID
- Races with stable IDs, unique rounds, labels, dates, status, ordered results, pole and source information

Recompute standings from saved data. Import `deelnemers-YYYY.json` and `races-YYYY.json` together, preserving line numbers and completion flags. Protect existing seasons from accidental replacement. Provide **Back-up maken** and **Herstellen** for moving a season to another PC. Validate before writing, save via a temporary file and atomic replacement, retain recent good copies and offer recovery if loading fails. Prevent concurrent writers.

### 3. Deliver the offline workflow

Build the tabs and forms with local HTML, CSS and JavaScript. Keep filesystem access, API calls and PDF generation in Electron's main process. Expose only specific validated operations through an isolated preload bridge. Escape user-entered text in reports. Render the report in a hidden window and use Chromium's printToPDF with CSS page sizing. Bundle the runtime, styles and assets so Node, Edge, internet and a terminal are unnecessary for manual operation.

### 4. Add optional online updates

Adapt `2026/update-races.mjs` for the selected year. Keep calendar updates separate from results. Offer two results actions:

- **Ontbrekende uitslagen ophalen** (default) — Request results and qualifying only for races due by today without a complete saved result. Skip completed races from both manual entry and previous downloads before making any per-round requests. Retry missing results on the next run. If nothing is missing, show “Alle uitslagen zijn al ingevuld” without contacting the API.
- **Alle uitslagen opnieuw controleren** — Only when explicitly clicked, recheck all rounds due by today in the selected season, including completed races. Use this for corrections, penalties or disqualifications. Show changed positions and pole side by side with saved values, flag manual entries and let the organizer select which changes to apply. Never remember this as the default or fall back to it automatically.

The current script rebuilds the entire race file, so never run it directly against saved seasons. Fetch into temporary records, match by year and round, flag conflicting names or dates and show a change preview. Require explicit selection to replace any saved result, including drafts. Preserve manual labels and custom races. Keep qualifying P1 with grid P1 as fallback and identify fallback values. Never replace saved results with missing or partial responses. Keep local data intact on cancellation or network failure. After approval, back up the season, save accepted changes and recalculate standings.

Test with mocked API requests. With 23 completed races, a default fetch must make zero requests. Add one due race and one future race and verify only the due round is queried. Simulate a disqualification in an earlier round and verify only an explicit full recheck discovers it, cancellation preserves the season and accepting it updates the standings and next PDF.

### 5. Package and test the handoff

Use electron-builder for the app folder and [Velopack](https://velopack.io) (`pack.ps1`) for the per-user installer and update package. The package ID is `F1Klassement`. Velopack installs into `%LOCALAPPDATA%\<package ID>` and empties that folder when it installs or uninstalls, so never store data there.

To release, raise `version` with `npm version minor --no-git-tag-version` and merge that into `main`. The Windows workflow installs, updates and uninstalls the app with `test-installer.js`, then publishes a [GitHub release](https://github.com/jonasbo/f1/releases) if that version has none yet. Installed apps find it at their next start.

`app/icon.svg` is the design of the icon. `app/icon-small.svg` is a bolder version for 16 to 32 pixels. `icon.ico` holds both and `icon.png` is the large one; make them again when you change a drawing.

Keep personal season files outside the distribution. Supply the organizer with a separate 2026 season export. Sign the release if a certificate is available and check Windows warnings on a clean machine.

Test as a standard Windows user without developer tools. Import 2026, compare standings and inspect the PDF against the Abu Dhabi report. Create another year offline, add two lines for one person, enter a race, correct the pole, export, restart and verify persistence. Test failed fetches, conflicting updates, backup restoration, long names, multi-page output and an app upgrade without data loss.
