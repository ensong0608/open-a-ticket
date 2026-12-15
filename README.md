# OPEN A TICKET

> **An HD-2D pixel-art office survival RPG where the hardest boss fight is keeping your job until Friday.**

Play the live browser build right now (desktop & mobile):  
**https://ensong0608.github.io/open-a-ticket/**

---

## What Is This Game?

Think ***Pokémon Black & White* / *Eastward* / *Yuppie Psycho*** meets ***Office Space*** and ***Papers, Please***.

You are the sole IT / Help Desk employee at a chaotic office-and-warehouse company. Survive your 9:00 AM – 5:00 PM shift, close tickets, pay rent, dodge coworker `[!]` hallway ambushes, survive your snorting desk mate Kevin, and fight your own intrusive thoughts when your Sanity drops.

### Implemented in v1
- **HD-2D Pixel Art + Dynamic Lighting:** Crisp pixel-art tilemap & animated sprites with real atmospheric light pools (amber Breakroom, buzzing fluorescent Cubicle Pit, glass HR Fishbowl, blinking Server Closet, moody concrete Warehouse, dust motes, coffee steam, and printer sparks).
- **Pokémon-Style `[!]` Sightline Ambushes:** Cross Wendy's or Jermaine's line of sight and they spot you with a bouncing `[!]` + retro alert jingle before marching up to ambush you.
- **Intrusive Thought Encounter System:** Every encounter offers 4 paths — `[1]` **Professional**, `[2]` **Suck Up**, `[3]` **Sabotage**, and `[P]` **Intrusive Thought**. As your Sanity drops, the Professional button shrinks and trembles while the red `[P]` button grows and pulses.
- **Win98 Fake Desk OS & Tactile Mini-Tasks:** Check incoming tickets and Slack pings at your IT desk (with a **Fake Excel** panic toggle), crawl under desks for unplugged power strips, kick the cursed Warehouse Printer, or hack Server Rack #3.
- **4 Playable Endings:**
  1. **Operations Manager** *(Corporate Rat)*
  2. **Burned It From Within** *(The Insider)*
  3. **Legendary Crashout** *(Sanity hits 0% → red alarm chase dodging Officer Paul to the South Exit!)*
  4. **Fired & Evicted** *(Caught by Security / blown HR heat)*
- **Procedural Retro Web Audio SFX & Chase Music** + **Mobile Touch Controls** (`PAD` toggle).

---

## Controls

| Action | Desktop | Mobile / Touch |
| :--- | :--- | :--- |
| Move | `W A S D` or Arrow Keys | On-screen D-Pad (`PAD` button toggles) |
| Sprint | Hold `Shift` | Hold `RUN` |
| Interact / Talk | `E` or `Space` | Tap `E` button or bottom prompt pill |
| Encounter Choices | `1`, `2`, `3`, `P` (or Click) | Tap any choice button |
| Fake Excel (at Desk PC) | `Tab` | Tap `FAKE EXCEL` button |
| Close Modal / Menu | `Esc` | Tap `X` / `ESC` |

---

## Quick Start (Run Locally in 60 Seconds)

### Prerequisites
Make sure you have these two free tools installed:
1. **Git** — https://git-scm.com/downloads
2. **Node.js (v20 or newer)** — https://nodejs.org/ (includes `npm`)

*(Recommended editor: **VS Code** — https://code.visualstudio.com/)*

### Setup & Run
```bash
# 1. Clone the repository
git clone https://github.com/ensong0608/open-a-ticket.git
cd open-a-ticket

# 2. Install dependencies
npm install

# 3. Start the local dev server (hot reload enabled!)
npm run dev
```

Open **http://localhost:5189/** in your browser. Any edit you save in `src/` refreshes automatically.

### Useful Scripts
```bash
npm run dev       # Start local dev server on http://localhost:5189
npm run build     # Type-check with TypeScript + build production bundle into dist/
npm run preview   # Preview the compiled dist/ production build locally on port 5189
```

---

## Tech Stack

- **TypeScript + Vite** — fast builds, strict type checking, zero framework bloat.
- **HTML5 2D Canvas (Hybrid HD-2D Pipeline)** — pixel-art world rendered at crisp 16×16 tile scale, composited through a dynamic 2D lighting/bloom pass, then overlaid with native-resolution crisp UI/nametags.
- **Web Audio API** — procedural retro chiptune SFX and Crashout chase music (zero external audio asset dependencies).

---

## Codebase Map (Where Everything Lives)

```text
open-a-ticket/
├── index.html                  # App shell, HUD, Encounter Box, Win98 Desk OS, Shop & Endings markup
├── vite.config.ts              # Vite config (port 5189, base './' for GitHub Pages)
├── package.json                # Scripts & dev dependencies
└── src/
    ├── main.ts                 # Entry point — mounts GameEngine onto #game-canvas
    ├── styles.css              # Retro pixel RPG UI, Win98 Desk OS, Sanity distortion animations & touch pad
    └── game/
        ├── types.ts            # All TypeScript interfaces (GameState, NPCs, Tickets, Encounters, Gear)
        ├── palette.ts          # Cohesive 32-color Eastward/Yuppie-Psycho inspired pixel palette
        ├── pixelSprites.ts     # 16×16 floor/wall/prop tileset & 4-dir animated character sprites
        ├── portraits.ts        # 64×64 multi-expression pixel-art character portraits + talking frames
        ├── worldMap.ts         # 34×22 office/warehouse layout, collision map, interactables & lights
        ├── lighting.ts         # Dynamic HD-2D lighting pass (ambient tint, light cones, bloom, dust motes)
        ├── encounters.ts       # All NPC dialogue scripts, 4-option choices, outcomes & comedy writing
        ├── gameEngine.ts       # 60fps loop: movement, [!] ambushes, Kevin snorts, physics, Paul chase, renderer
        ├── uiController.ts     # HUD updates, Encounter Box + Sanity UI twist, Desk OS, Mini-tasks, Shop, Endings
        └── audio.ts            # Procedural Web Audio retro SFX (alert, snort, punch, Slack ping, chase music)
```

---

## How to Collaborate (Pick Your Lane!)

You don't need to know the whole codebase to contribute. Pick the area that fits what you enjoy:

### 1. Comedy Writers & Story Designers
- **File:** `src/game/encounters.ts` and `src/game/gameEngine.ts` (Slack pings & tickets)
- Add hilarious new choices, funnier reactions, new Slack messages, or brand-new coworker encounters.
- Keep choices snappy and punchy: `[1]` Professional, `[2]` Suck Up, `[3]` Sabotage, `[P]` Intrusive Thought.

### 2. Pixel Artists & Visual Polish
- **Files:** `src/game/palette.ts`, `src/game/pixelSprites.ts`, `src/game/portraits.ts`
- Upgrade sprites, add office clutter (whiteboards, water coolers, forklifts, bathroom mirrors, posters), or replace procedural portraits with handcrafted PNGs inside `public/assets/portraits/`.
- Tip: Stick to the palette in `palette.ts` so new art blends naturally with the HD-2D lighting!

### 3. Map & Level Designers
- **Files:** `src/game/worldMap.ts`, `src/game/lighting.ts`
- Expand the building (e.g., Executive Suite, Parking Lot, Loading Dock, Conference Room), place new light sources, or tune patrol waypoints in `gameEngine.ts -> createNpcs()`.

### 4. Gameplay & Audio Engineers
- **Files:** `src/game/gameEngine.ts`, `src/game/uiController.ts`, `src/game/audio.ts`
- Build richer interactive mini-games (cable plugging, printer rhythm kick, stealth server hack), new shop gear, multi-day escalation (Tuesday–Friday), or new chiptune tracks.

---

## Team Git Workflow (No Overwriting Each Other!)

Please **never push unfinished work straight to `main`**. Use a feature branch + Pull Request:

```bash
# 1. Always sync the latest main before starting
git checkout main
git pull origin main

# 2. Create a branch for your feature or fix
git checkout -b feat/add-coffee-spills

# 3. Make your changes and test locally
npm run dev

# 4. Verify TypeScript & production build pass with zero errors!
npm run build

# 5. Commit and push your branch
git add .
git commit -m "Add coffee spill hazard in breakroom"
git push -u origin feat/add-coffee-spills
```

Then open a **Pull Request** on GitHub (`https://github.com/ensong0608/open-a-ticket/pulls`) so the squad can review and merge it into `main`!

---

## Publishing Updates to the Live Site (GitHub Pages)

The live site at **https://ensong0608.github.io/open-a-ticket/** serves the static build on the `gh-pages` branch.

After merging changes into `main`:
1. Run `npm run build` to generate fresh files in `dist/`.
2. Push the contents of `dist/` (plus an empty `.nojekyll` file) to the `gh-pages` branch.
3. GitHub Pages automatically redeploys in ~20 seconds.

---

## Roadmap & Ideas Backlog (Claim a Task!)

- [ ] **Full 5-Day Campaign (Mon → Fri):** Unique escalating events each day leading up to Friday Rent Day.
- [ ] **More Coworkers & Patrols:** The Micromanaging Boss, the Microwaved-Fish Breakroom Guy, Warehouse Forklift Driver.
- [ ] **Interactive Mini-Games:** Click-and-drag cable plugging, *Office Space* printer bash meter, stealth timing bar in the Server Closet.
- [ ] **Handcrafted PNG Portraits & Tile Spritesheets:** Upgrade character portraits and props with custom sprite art.
- [ ] **Bonus Mode — "Night Shift":** Lights-out horror-comedy twist after hours.
- [ ] **Desktop / Steam Packaging:** Wrap the web build in Electron or Tauri once the 5-day campaign is locked in.
