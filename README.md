# G1350: Ember Theodolite

A dark-fantasy mechanical & optical puzzle game built with vanilla HTML5 Canvas, CSS3, ES6 JavaScript, and the procedural Web Audio API.

Aim the brass **Cinder-Hearth Theodolite**, channel glowing ember laser beams across subterranean blacksmith chasms, synchronize interconnected gear trains and puzzle rings, rotate optical mirrors, evade moving charcoal drafts, and awaken **The Ember Core** across five increasingly intricate forge sectors.

---

## Key Features

- **5 Hand-Crafted Underground Sectors**
  1. **Sector 01 — The First Alignment**: Beginner bellows chamber with an interactive 5-step tutorial introducing scope aiming, laser alignment, and energy transfer.
  2. **Sector 02 — The Moving Ashes**: Introduces coupled gear trains with real tooth ratios, neighboring synchronized puzzle rings, and predictable moving charcoal draft hazards with stage recovery.
  3. **Sector 03 — The Mirror Foundry**: Multi-bounce mathematical laser reflection through interactive rotating mirrors, moving shuttle/carrier platforms, and ordered receiver sequences (`#1 → #2 → #3`).
  4. **Sector 04 — The Furnace of Trials**: Multi-stage central furnace puzzle combining dual gear trains, gear-driven rotating gates, vertical/horizontal/triangular charcoal drafts, and dual-beam convergence.
  5. **Sector 05 — The Ember Core**: Dual-emitter giant central Theodolite, 3 gear rings, 6+ optical mirrors, multi-stage awakening sequence, unstable Core final challenge (`Final 1/3 – 3/3`), shockwave restoration animation, and full campaign Victory Screen.
- **Real Physics & Optical Logic**: Ray-segment/circle/rectangle intersection, true law of reflection, gear tooth ratio momentum transfer, and stage-locked validation.
- **Full HUD & Telemetry**: Live bearing readout, rotation direction, laser & alignment states, sequential receiver & stage trackers, progress bar, gameplay timer (paused automatically in modals/pause), score, mistake counter, and tailored per-stage hints.
- **Scoring, Ratings & Persistence**: Objective-based non-repeatable scoring, speed and precision bonuses, `Bronze` / `Silver` / `Gold` / `Perfect` performance ratings, overall campaign statistics, progressive sector unlocking, and corruption-safe `localStorage` persistence with a Reset Progress confirmation dialog.
- **Procedural Audio Engine**: Zero external audio files required. Synthesizes adaptive background music (`menu`, `gameplay`, `victory` moods), 19 mechanical & optical sound effects, mute toggle, separate Master / Music / SFX volume sliders, Reduced Motion toggle, and automatic tab-visibility handling.
- **Desktop & Mobile Ready**: Responsive scaling canvas (`960×540` logical coordinate space with high-DPI backing), desktop keyboard + mouse aiming, and touch buttons on mobile/tablet viewports.

---

## Controls

| Action | Desktop (Keyboard / Mouse) | Mobile / Touch |
| :--- | :--- | :--- |
| **Aim Theodolite / Mirror** | Move mouse over canvas (hover) or drag | Drag on canvas |
| **Rotate Left / Right** | `A` / `←` / `Q` / `J` and `D` / `→` / `E` / `L` | Hold **Rotate Left** / **Rotate Right** buttons |
| **Activate / Toggle Laser** | `Space` | Tap **Interact** button |
| **Switch Target (Scope / Mirrors)** | Click mirror on canvas, press `Tab` / `M`, or click `Control:` HUD button | Tap mirror or `Control:` HUD button |
| **Pause / Resume** | `P` or `Escape` | Tap **Pause** |
| **Field Hint** | `H` | Tap **Hint** |
| **Restart Sector** | `R` | Tap **Restart** |

---

## Technologies Used

- **HTML5** (`index.html` single static entry point)
- **CSS3** (`style.css` dark-fantasy metallic styling & responsive media queries)
- **Vanilla JavaScript (ES6+)** modular architecture under `window.G1350`:
  - `src/utils/` — 2D ray/segment geometry math & safe `localStorage` state persistence
  - `src/entities/` — `Theodolite`, `Laser`, `LaserEmitter`, `EnergyReceiver`, `Mirror`, `Gear`, `PuzzleRing`, `GearSystem`, `MovingPlatform`, `RotatingPlatform`, `Hazard`, `Player`
  - `src/world/` — Cached multi-layer forge `Environment` & sector palettes
  - `src/core/` — `Level`, `GameManager`, and Web Audio `AudioManager`
  - `src/levels/` — Sector 01–05 definitions & `LevelRegistry`
  - `src/ui/` — `MenuManager`, `HUDManager`, `TutorialManager`, `WorkshopBackground`
- **Web Audio API** — Procedural music & SFX synthesis (no external `.mp3`/`.wav` assets or third-party dependencies)

---

## Running the Game Locally

Because the game uses standard `<script defer src="...">` tags with zero build steps or external dependencies, you can run it immediately in any modern browser:

### Option 1: Static Local Server (Recommended)
Run any static file server from the project root directory (`2D game 2`):

```bash
# Node.js
npx serve .

# OR Python 3
python -m http.server 8080
```

Then open `http://localhost:8080` (or the printed URL) in Chrome, Edge, Firefox, or Safari.

### Option 2: Direct File Open
Open `index.html` directly in a modern desktop browser. *(Serving over `http://localhost` is recommended for full Web Audio / Fullscreen compatibility across strict browser policies.)*

---

## Publishing Online (GitHub & GitHub Pages)

The project is completely static (`index.html` at the repository root with relative links to `style.css` and `src/...`) and requires no bundler or backend.

1. **Upload to GitHub**:
   - Create a new GitHub repository (e.g. `ember-theodolite`).
   - Push the repository root containing `index.html`, `style.css`, `README.md`, and `src/`.
2. **Enable GitHub Pages**:
   - Go to **Repository Settings → Pages**.
   - Under **Build and deployment**, set **Source** to `Deploy from a branch`.
   - Select your main branch (e.g. `main`) and folder `/ (root)`, then click **Save**.
   - Your playable build will go live at `https://<your-username>.github.io/<repo-name>/`.
3. **Alternative Static Hosts**:
   - Works identically by uploading or connecting the root folder to **Netlify**, **Vercel**, **Cloudflare Pages**, or **itch.io** (HTML5 `.zip` containing `index.html`, `style.css`, and `src/`).
