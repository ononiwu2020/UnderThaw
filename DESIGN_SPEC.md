# UNDERTHAW — Agent-Ready Game Design Spec (v2)

> **Jam Theme**: *Snow Surprise — something unexpected waiting under the snow. A gift, a monster, a secret, a twist.*

## 1. Elevator Pitch
**UNDERTHAW** is a tactile **snowplow excavation arcade roguelite** with a real-time 3D-shaded height-map snowfield. You pilot a vintage animated **thermal snowplow** across sculpted drifts to uncover **20 unique surprises**, rescue helpful critters, chain explosive pops, ping hidden threats with Sonar, and freeze-and-ram hand-crafted monsters hiding beneath the frost.

## 2. Full Snowplow Moveset & Abilities
| Move | Input | Effect |
|---|---|---|
| **Drive Snowplow** | Mouse / touch-drag / **WASD** or arrows | Steers the rotating vintage snowplow, throws directional powder plumes off the angled blade, and leaves tread tracks on cleared ground. |
| **Thermal Surge** | Hold on-screen **Attack** / Left-Click | Superheats the blade wider & hotter to rip through deep drifts, melt Shard-Spider frost-webs, unwrap gifts faster, and shatter frozen foes. |
| **Frost-Snap** | On-screen **Freeze** / Right-Click / **Space** | Radial cryo-nova that freezes waking/active monsters in faceted crystal ice (and jackpot-pops Cryo-Eggs!). |
| **Turbo Ram** | On-screen **Ram** / **Shift** / **Q** | Rocket dash plowing a wide trench with brief i-frames + afterimages; **automatically SHATTERS** frozen foes (even 1-shots Frost Yetis!). |
| **Sonar Bell** | On-screen **Sonar** / **E** | Acoustic pulse revealing silhouettes & icons of all buried surprises across the field — **unmasks disguised Gift Mimics**! |
| **Fever Thaw** | Chain **x8+** or Cocoa Thermos | Ignites golden Overdrive blade glow with faster ability cooldowns and bonus heat. |

## 3. Interactive Boot Camp Tutorial & Field Bounties
- **4-Step Interactive Tutorial** (auto-plays on first run, skippable, replayable from `?` Moveset modal):
  1. Drive the Snowplow → 2. Thermal Surge to unwrap a gift → 3. Sonar Bell (`E`) → 4. Freeze (`Space`) & Turbo Ram (`Shift`/`Q`) a Frost-Crab.
- **Field Bounties**: Live rolling bonus objectives (e.g., *Shatter 2 frozen foes*, *Ping 3 hidden items*, *Use Turbo Ram 2x*) granting score & Warmth refills.

## 4. The 20 Snow Surprises (`src/data.js`)
- **Treasures (6)**: Ribbon Gift, Music Box, Lost Postcard (collectible cozy notes), Golden Pinecone (launches 5 digging acorn sparks), Mirror Present, Cocoa Thermos (free 5s Overdrive).
- **Critters (4)**: Puff-Owl (orbits & puffs snow), Clockwork Robin (pings buried gifts), Snow-Mole (tunnels lanes), Snow-Cat (bounds into waking monsters & bonks them into ice!).
- **Relics / Contraptions (5)**: Steam Vent (cross blast), Spark Cracker (huge crater boom), Clockwork Bell (free Sonar + resets all cooldowns), Cryo-Egg (freeze nova / perfect snap), Aurora Lantern (permanent clear sanctuary ring).
- **Custom Vector-Animated Threats & Bosses (5 — `src/sprites.js`)**:
  - **Frost-Crab**: Segmented icy carapace, animated snapping pincers, 6 scuttling legs, crimson eyes.
  - **Gift Mimic**: Looks like a Ribbon Gift until exposed — pops open hinged lid with icicle fangs, staring eyes, and violet tongue!
  - **Shard-Spider**: Fast 8-legged crystal skitterer spinning **frost-webs** that slow the plow until melted.
  - **Frost Yeti**: Horned heavy brute (2 Freeze+Shatter HP, or **1 Turbo Ram** shatter!) with telegraphed frost stomps.
  - **Snow-Wyrm (Layer 3+ Boss)**: Articulated serpent cruising under snow leaving raised glowing ridges.

## 5. Tech Architecture (Zero-Build ES Modules)
```
index.html        # Full-viewport canvas + frosted HUD, Tutorial card, Ability bar, Moveset, Almanac
styles.css        # Cozy twilight-winter frosted-glass styling & responsive layouts
src/
  data.js         # Layer themes, 20 Surprises, 10 Upgrades, Bounties, Tutorial steps, persistence
  audio.js        # Procedural Web Audio foley (plow crunch, turbo ram, sonar, cracker, yeti stomp)
  snow.js         # Dirty-rect Float32 height-map snowfield with real-time NW directional shading
  sprites.js      # Custom Canvas2D vector sprites (Snowplow, Crab, Mimic, Spider, Yeti, Wyrm, Ice Cage)
  engine.js       # Simulation, Snowplow controller, abilities, tutorial, bounties, webs, acorns, VFX
  main.js         # Input bindings, clickable ability bar, HUD/modal sync, rAF loop
```
