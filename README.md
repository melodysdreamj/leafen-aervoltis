# Aervoltis

A vertical arcade shooter for one to four pilots on [Leafen](https://github.com/leafen-org/leafen). Fly solo in a browser or share a room link with a squad. [Korean guide](GUIDE.ko.md)

![Aervoltis title screen](screenshots/desktop-1.jpg)

## Fly the campaign

There are ten stages, and each brings an enemy or a hazard of its own. A flight takes two to four minutes, with waves, a mid-boss and a boss. Every stage has three medals: win it, do its feat, show some skill.

- **Choose in flight** — Four to seven times a flight you pick one of three modules. There are 72 in eight families. Two, four or six of a family add a set effect, and 60 pairs of modules fuse into something new.
- **Resonance** — Once both weapons reach level 4 they resonate. Each of the 256 pairs of a primary and a secondary weapon has its own effect.
- **Everything is open** — Every fighter, weapon, module, paint, stage and difficulty can be chosen from the first start. Nothing has to be earned first. A new pilot finds a ready loadout and the first stage selected, and the hangar has a practice range to try everything else.
- **Difficulty** — Each stage can be flown on Rookie, Normal or Ace, or as a remix with one changed rule. The endless front adds rules as it goes on.
- **Collection** — Pairs, fusions, sets and medals fill up as you find them. The collection is a record of what you have seen and won. It opens nothing.

![Choosing a module](screenshots/desktop-2.jpg)

## In combat

The white dot is your hitbox. Collect P and S to power up the whole squad. Each weapon gains its specialization at level 4 and evolves at level 10. Take out a boss's side modules to expose the core, and watch for new patterns at two-thirds and one-third health.

In a squad, stay in the rescue circle for 1.5 seconds to revive a teammate. Trigger ultimates within four seconds of each other for a linked attack.

![Boss fight over the caldera](screenshots/desktop-3.jpg)

## Play

Open `dist/Aervoltis.html` for solo play with full graphics. `ui/index.html` also runs from disk, with simpler graphics, because browsers do not let such a page use picture files in WebGL. Use arrows, WASD or drag to move. Hold Shift for fine movement. Firing is automatic. Press X, Space or the lightning button for your ultimate, and 1, 2 or 3 to take a module, or click or tap it. Escape pauses solo play and opens the co-op menu while the battle continues.

For co-op, an administrator installs the signed `aervoltis-3.0.0.zip` release on a Leafen server, version 0.10.1 or later. Choose Co-op and create a room. Server members can enter the eight-character room code. To invite up to three guests, enable guest links for this app and share the link from the lobby. Guests need to be able to reach the server. Links expire in two hours.

The host simulates combat and needs to keep the game open. A pilot who joins mid-flight can play the next mission. Everyone brings the fighter and weapons they like and chooses their own module during a short countdown.

A room runs on the server for a limited time. It starts afresh by itself in the lobby, on the results page or, on the endless front, during a choice. If that happens in the middle of a flight, the game waits for a few seconds and goes on with everyone in the same seat.

Use the globe on the title screen to search 58 languages by local or English name. Leafen starts with the interface language when supported and otherwise uses English. The standalone game starts in Korean. The translations are machine-assisted, including equipment notes and mission briefings. Some arcade labels and callsigns remain in English. Corrections from native speakers are welcome.

## Progress

- **Leafen** keeps the career of each member in the app database of the server, tied to their account. It follows them to every device. Two devices that flew at the same time are joined, so nothing is lost. The record holds flights and wins, medals, the best endless result, discoveries, play statistics, the chosen loadout, a few settings (language, sound, assistance, last mission) and a save counter. A record from version 3.0.0 or earlier also keeps its experience, its unlocked equipment and how often each weapon was flown. The game no longer uses these.
- **Standalone** keeps it in browser storage. Clearing browser data removes it.
- **Guests** keep it for one visit.

A career that cannot be read any more is put aside, not deleted.

## Leaderboards

Open the trophy on the title screen or the results screen. Pick the stage, difficulty and starting party size, or the endless front. The top ten show the fighter, primary weapon, support weapon and mission outcome. Equal scores share a rank.

- **Seasons** — The campaign with modules is season two. Scores from the earlier rules stay as season one and can still be read.
- **Leafen** keeps one best score per member per category in this installation. A squad entry belongs to the flight leader, even if a teammate disconnects. Guests see the leader’s best rank and score at the end of the flight. Only members can browse the server boards.
- **Standalone** keeps ten solo flights per category in browser storage. If storage is unavailable, records last until the tab closes or reloads. Clearing browser data or moving the HTML file may remove access to them.
- **Privacy** — The app database associates a member ID with a random game callsign. Other players see the callsign and flight details. Names, guest links and account IDs stay off the leaderboard.
- **Scoring** — Victories and defeats with a positive score count. Leaving early and hangar practice do not count. The server checks that the category and the equipment exist and that the score is in range. The flight leader’s browser simulates combat, so treat scores as friendly competition.

## Translation files

Edit the matching file in `locales/` and run `node tools/locales.cjs` to rebuild the scripts in `ui/words/`. The game loads one language at a time. Run `node tools/locales.cjs --check` to verify all 58 sets of 815 messages.

## Graphics

The field is drawn with WebGL2. `ui/stagecraft.js` renders it from the game state, with its shaders in `ui/shaders.js`. Resolution adapts to hold 60 frames per second. Without WebGL2, on very slow devices or after a lost graphics context, `ui/paint.js` draws the field on a plain canvas instead. The reduced motion setting turns off screen shake, distortion and full-screen flashes. `ui/marquee.js` adds moving light to the title picture.

The pictures are WebP files in `ui/art/` and load when they are needed. `tools/prepare-art.cjs` cuts new source pictures into panels, sprites and icons and needs the `sharp` package. The sources of the newer pictures are in `art/source/`, with their prompts in `art/prompts.txt`. Run `node tools/pack-art.cjs` after changing positions in `art/*.json` to rebuild `ui/artwork.js`.

Run `node tools/standalone.cjs` to write `dist/Aervoltis.html`, one file with every picture and language in it.

![A linked attack in four-player co-op](screenshots/desktop-6.jpg)

## Tests

These need Node 24. `check-worker.cjs` also needs Go.

| Command | What it proves |
| --- | --- |
| `node tools/check-rules.cjs` | Everything can be chosen with an empty and with an old career, careers join and survive, old scores stay, squadron frames are safe |
| `node tools/check-combos.cjs` | Every module, fusion, set and weapon pair fires and changes the fight |
| `node tools/check-worker.cjs <go>` | The server lets everything fly that the game has, and nothing else |
| `node tools/balance.cjs stages 40` | How often three kinds of simulated pilots win each stage, with any equipment |
| `node tools/balance.cjs pairs 8 average` | How often each pair of weapons wins a stage with the same modules |
| `node tools/balance.cjs stages 40 1 10 1 fresh start` | The same for newcomers with the equipment that is selected at first |

## Build from source

Use the Leafen 0.10.2 CLI and Go 1.27.5. From this repository's root, with Go on the path, run

```sh
leafen app build . -o ../aervoltis-3.0.0.zip
```

The build compiles `worker/` to WebAssembly. The browser loads the JavaScript, CSS and art directly from `ui/`. No asset server or JavaScript build step is needed. Release signing is separate. A local build does not carry the publisher's signature.

### Release

Put the version and `changes` in `leafen-service-app.json` on `main`, then push its tag, such as `v1.2.3`. GitHub Actions ([release.yml](.github/workflows/release.yml)) checks and builds the tag, waits for a person to approve the signing, signs the package and publishes the release with its SHA-256, the one-page game and the pictures in `screenshots/`. The key is a secret of the `release` environment, which only the approved job can read. Run by hand, the workflow is a trial: it does all but the signing with the real key and the release.

## Permissions and licensing

Fullscreen is used by the display button. Clipboard write copies an invitation after a user action. The worker relays room input and game state through Leafen and saves careers and scores in the app’s own database. There are no ad or analytics services.

[MIT](LICENSE) applies to the project's original contributions. See [NOTICE](NOTICE) for the art provenance and the Leafen SDK and Go licenses. Please report bugs in this repository's Issues without posting private room links.
