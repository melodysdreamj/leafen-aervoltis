# Aervoltis

A vertical arcade shooter for one to four pilots on [Leafen](https://github.com/leafen-org/leafen). Fly solo in a browser or share a room link with a squad. [Korean guide](GUIDE.ko.md)

![Aervoltis title screen](screenshots/desktop-1.jpg)

## Build a loadout

Choose a fighter and try the firing range at levels 1, 4 and 10. Each of the 16 primary weapons and 16 secondary weapons has two specializations. Combine their families for one of 16 synergies, then pick one of eight ultimates.

- **First flight** — Try the second preset in the hangar. Its guided beam lets you focus on dodging.
- **In combat** — The white dot is your hitbox. Collect P and S to power up the whole squad. At level 4 your chosen perk activates. Get both weapons there for the synergy. Each evolves again at level 10.
- **Against bosses** — Take out the side modules to expose the core. Watch for new patterns at two-thirds and one-third health.
- **In a squad** — Stay in the rescue circle for 1.5 seconds to revive a teammate. Trigger ultimates within four seconds of each other for a linked attack.

![Boss over the castle](screenshots/desktop-2.jpg)

## Play

Open `ui/index.html` locally for solo play. Use arrows, WASD or drag to move. Hold Shift for fine movement. Firing is automatic. Press X, Space or the lightning button for your ultimate. Escape pauses solo play and opens the co-op menu while the battle continues.

For co-op, an administrator installs the signed `aervoltis-2.0.1.zip` release on a Leafen server. Choose Co-op and create a room. Server members can enter the eight-character room code. To invite up to three guests, enable guest links for this app and share the link from the lobby. Guests need to be able to reach the server. Links expire in two hours.

The host simulates combat and needs to keep the game open. A pilot who joins mid-flight can play the next mission. Scores and equipment choices last for the current session.

Use the globe on the title screen to switch between English, Korean, simplified Chinese and Japanese. In Leafen the game starts with your interface language when it is supported. The standalone edition starts in Korean.

![Four-player co-op](screenshots/desktop-4.jpg)

## Build from source

Use the Leafen 0.10.1 CLI and Go 1.27.5. From this repository's root, with Go on the path, run

```sh
leafen app build . -o ../aervoltis-2.0.1.zip
```

The build compiles `worker/` to WebAssembly. The browser loads the JavaScript, CSS and art directly from `ui/`. No asset server or JavaScript build step is needed. Release signing is separate. A local build does not carry the publisher's signature.

## Permissions and licensing

Fullscreen is used by the display button. Clipboard write copies an invitation after a user action. The worker relays room input and game state through Leafen. There are no ad or analytics services.

[MIT](LICENSE) applies to the project's original contributions. See [NOTICE](NOTICE) for the art provenance and the Leafen SDK and Go licenses. Please report bugs in this repository's Issues without posting private room links.
