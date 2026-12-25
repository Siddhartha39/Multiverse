# Multiverse 039

Siddhartha Singh’s interactive 3D portfolio. Explore five worlds, discover résumé entries on billboards and visit the landmarks to trigger character animations. Clearing the five worlds unlocks Nevermore. Choose **View résumé** on the opening screen for direct access to the portfolio.

## Run locally

Clone the repository and start a static HTTP server from its root.

```sh
git clone https://github.com/Siddhartha39/Multiverse.git
cd Multiverse
python3 -m http.server 5501 --bind 127.0.0.1
```

Open [the portfolio](http://127.0.0.1:5501/) in a WebGL-capable browser. If you already have the project, run just the server command in the folder containing `index.html`. The site uses local Three.js and plain JavaScript. There is no package installation or build step. Opening the HTML file directly can block model requests.

## Worlds

| World | Hero | Portfolio section | Landmark interaction |
| --- | --- | --- | --- |
| Ember City | Spider-Man | About and education | Hang from a web |
| Arc Forge | Iron Man | Projects | Run suit diagnostics |
| Mirror Rift | Doctor Strange | Skills | Meditate |
| Verdant Core | Hulk | Experience | Unleash a gamma roar |
| Solar Crown | Thor | Achievements | Sit on the throne |
| Nevermore | Vesper | Secret archive | Summon ravens |

## Controls

| Input | Action |
| --- | --- |
| WASD or arrow keys | Move |
| Hold C / Shift while moving | Walk / sprint |
| Drag | Rotate the camera |
| Space | Jump or rise in flight |
| Q / E / X | Use hero powers. Check the in-world prompts for each hero |
| F | Interact nearby. Press again to leave the throne or end a landmark sequence |
| M / R | Open the map / inspect the character |
| B | Toggle the cinematic power sequence |
| N / V | Switch time of day / cycle weather |
| Escape | Exit the current interaction or return to the cards |

In Ember City, use **Q** to start or release a continuous swing and **E** to zip to a roof. In Arc Forge, use **Q** to fly, **C** to descend and **Shift** to boost. On touchscreens, move with the left joystick and drag the view with a second finger. Push past the joystick rim to sprint or boost in flight. Release to brake.

## Loading and performance

- The opening percentage covers startup scripts, curtain preparation and all five hero models. Start becomes available after the heroes are ready. Retry loading resumes with the missing hero. Model downloads report byte progress when the server supplies a usable content length. World assets can continue loading after Start.
- Tap **Click to start** to enable music. Phones begin buffering the Doctor Strange and Hulk tracks during the opening. Skipping the intro enables music for the first world selection. Touching a card starts buffering its song. Mobile browsers decide how much audio they preload. Data Saver defers world tracks until selection. All five hero worlds have music. Mirror Rift uses Christine & Stephen and Verdant Core uses Come and Get Your Love. The web copies omit embedded cover art and preserve the original audio. Nevermore remains quiet.
- Choose Low, Medium or High beside Skip intro. Changing the selection restarts loading and saves the preference in this browser. High loads the original models, including the curtain actors, with higher rendering resolution and shadows. On phones, texture dimensions are capped at 2048 pixels on High and 1024 otherwise. Phones and desktops use the same hero geometry at each setting and 40-frame card animations. The opening waits for each hero to load, so first visits can take longer on slow connections. Skip intro remains available. Reduced Motion still skips the entrance. Low and Medium can use alternate models if a primary file fails to load.
- The follow camera eases into turns and jumps and pulls back during sprints. The system’s reduced-motion setting disables the extra sprint zoom. Open [the performance view](http://127.0.0.1:5501/?stats) to inspect frame rate, draw calls and triangle count in a world.

## Project layout

| Files | Purpose |
| --- | --- |
| `index.html`, `play.css`, `resume.js` | Page, interface and portfolio content |
| `entrance.js`, `arrivals.js`, `seats.js`, `card-jump.js`, `orbit.js` | Curtain, hero cards, transitions and space background |
| `game.js`, `worlds.js`, `portals.js` | Game loop, input, camera, environments and portals |
| `glb.js`, `characters.js`, `motion/` | Model loading, rig controls, fallback characters and movement |
| `landmarks.js`, `moments.js`, `abilities.js`, `fight.js`, `street.js` | Interactions, powers and cinematic scenes |

For static hosting, publish the repository root and preserve asset paths and filename case. Serve GLBs with a content length when possible and enable byte ranges for audio. The included LICENSE covers Three.js. Check rights for models, artwork and music before redistributing them.
