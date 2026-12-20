# Sunway Runner 3D — Complete Game Design & Development Prompt

## 1. Visual Style & Natural Color Rules
- **Resolution & Clarity**: Full HD (1080p+) 3D subway runner using `THREE.ACESFilmicToneMapping`, warm sunlight key light, cool sky/earth `HemisphereLight`, `RoomEnvironment` PBR reflections, and horizon-matched fog.
- **Strict Natural Palette**: Daylight sky blue (`#4B9FD4` → `#DFF1F9`), warm sunlight (`#FFF1CF`), natural concrete (`#DCD5C9`), timber sleepers (`#755B43`), earthy grounds (`#A88F70`), green trees/foliage (`#3E7340`–`#7CBB62`), terracotta accents (`#C85A3F`), brushed gold coins (`#F0BD36`), harbor steel blue (`#367291`), and warm espresso UI text (`#332D26`).
- **Strictly Prohibited**: Zero pure black (`#000000`), zero purple/violet/indigo themes, and zero neon accents anywhere in 3D materials, skyboxes, particles, or UI.

## 2. Game Modes & Progression
1. **First Level (Educational Purpose Only)**: A gentle 260m runway introducing:
   - Lane switching (`A`/`D` or `Left`/`Right`)
   - Jumping over low barriers (`Space`/`W`/`Up`)
   - Sliding under overhead transit signs (`S`/`Down`)
   - Following coin trails
   - Activating the Skateboard Shield (double-tap / double-click / `E` / `Shift`)
   - Reading incoming train lanes before transitioning seamlessly to Infinity Way.
2. **Infinity Way (Subway Series — Infinite World Loop)**: Endless escalating speed loop that alternates incoming-train action sections (always preserving at least one open lane) with scenic **coin-only meadow stretches** containing zero incoming trains.
3. **Dynamic City Models**: Seamless distance-driven transitions between:
   - **Modern City**: Warm brick and sandstone mid-rises, oak street trees, classic cream/terracotta/steel commuter trains.
   - **Future City**: White limestone eco-towers with vertical cedar fins, rooftop gardens, solar canopy lights, and aerodynamic cream-and-teal trains.

## 3. Main Menu, HUD & Score Board
- **Main Menu**: Live 3D daylight camera tour with top-left shortcuts for **Characters**, **Shop**, **Settings**, and **Scores**, plus high-distance readout, coin balance, and clear **Play Infinity Way** and **First Level** actions.
- **HUD**: Minimal corner layout (zero `backdrop-filter` over WebGL) showing Distance (m), Best Distance, City Zone, Speed, Coins, Vitality Hearts + temporary Skateboard Heart, Skateboard & Magnet timer bars, and utility icon buttons (Mute, Restart, Pause).
- **Score Board**: Persists high distance record, total runs, total distance, and recent run history table in `localStorage`.

## 4. Characters & Skateboard Shield Mechanic
- **Playable Characters**:
  1. **Alex** (All-Rounder Sprinter — starter)
  2. **Victor** (Track Explorer — 110 coins)
  3. **Enea** (Skyline Glider — 135 coins)
  4. **Vengil** (Coastal Cruiser — 165 coins)
- **Skateboard (Double-Tap Activation)**:
  - Double-tap screen, double-click canvas, or press `E`/`B`/`Shift` to mount the equipped skateboard.
  - Grants **+1 temporary Heart shield** for the duration of the ride (`10s–17s+` depending on board & character level).
  - Absorbs one crash safely (breaks skateboard, grants 1.4s invulnerability + hitstop + particle burst) or cleanly disappears when the timer expires.

## 5. Shop, Chests & Economy
- **Chests** (medium prices, rotating discounts, transparent odds totaling 100%):
  - **Wooden Trail Chest (60c)**: Coins 45–85 (52%), Board Charges +2 (28%), Upgrade Token (15%), Jackpot 120–160c (5%).
  - **Sunlit Bronze Chest (130c)**: Coins 95–155 (38%), Board Charges +3 (26%), Upgrade Tokens +2 (22%), Gear Unlock/190c (14%).
  - **Horizon Emerald Chest (220c)**: Coins 165–260 (30%), Upgrade Tokens +3 (28%), Board Charges +5 (16%), Gear Unlock/280c (26%).
- **Upgrades & Gear**: Character upgrades (coins or 2 tokens), 4 Skateboards (Classic Maple, Bamboo Cruiser, River Cedar, Aero Birch), and 4 Skateboard Shoes (Trail Runners, Canyon Sneakers, Meadow High-Tops, Horizon Boots).

## 6. Modular Architecture
```text
src/
  App.tsx                  # Shell connecting SubwayEngine, persistent save, HUD, and modals
  index.css                # Natural daylight palette tokens and button styles (no black/purple)
  game/
    types.ts               # Shared interfaces, physics constants, natural palette hex tokens
    catalog.ts             # Characters, skateboards, shoes, chests, odds, discounts
    engineMath.ts          # Pure decoupled physics, collisions, shield, magnet, city morphing, track planner
    engineMath.test.ts     # Fast node:test unit tests covering core rules & economy
    storage.ts             # localStorage save/load, run history, shop actions, chest rolls
    audio.ts               # Procedural Web Audio SFX synthesizer
    textures.ts            # Procedural CanvasTexture PBR maps & daylight sky domes
    models.ts              # Composite 3-12 part 3D models (runners, boards, trains, trees, buildings)
    SubwayEngine.ts        # Three.js engine with software-WebGL guard, zero-GC particles, input hub
  components/
    Icons.tsx              # Custom SVG title lockup & world-matched icons
    MainMenu.tsx           # Clean title screen with top-left shortcuts
    HudOverlay.tsx         # Distance, coins, hearts, skateboard timer, tutorial guide
    CharacterModal.tsx     # Character selector & upgrades
    ShopModal.tsx          # Chests, upgrades, boards, shoes, discounts, reward reveal
    SettingsModal.tsx      # Audio, shake, lane guides, tutorial replay, reset
    ScoreboardModal.tsx    # High score & run history table
    StatusModal.tsx        # Pause, First Level Complete, Game Over
```
