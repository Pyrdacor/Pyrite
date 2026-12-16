---
title: The Sandbox
description: The sample game of the repository and where to find each feature in it.
sidebar:
  order: 13
---

The [Sandbox](https://github.com/Pyrdacor/Pyrite/tree/main/Sandbox) is a small game that uses everything in Pyrite.
Build it with `cshiftc build Sandbox` and run `Sandbox/bin/Sandbox`.

## Its screens

| Screen | Shows | Source |
|---|---|---|
| Title | an image font that pops up (a tween) and sways, a hint that pulses, rising embers (particles), a ring of turning squares, the theme music | `TitleScreen.cshift` |
| Solar system | nested transformations (sun, planet, moon), a ship with a turret and a flame, a camera that follows, zooms and turns, a smoke trail behind the ship, an engine sound that follows the thrust, boxes with a fuse (a timer) that pop up, flash and explode in sparks, heard where they are on the screen | `LevelScreen.cshift` |
| Courtyard | first-person 3D: a walled garden with a pool of rippling, flowing water, a platform with steps and a waving flag, pillars, trees and flickering lanterns (animated billboards), ducks that waddle about and run from the player (directional billboards from 8 sides), a house with a low room and a tall hall with a dais behind doors that slide up (the hall's is locked until five crystals are found), and a lift up to the hall's gallery; six crystals to find; the 3D view as a node of a 2D scene with the HUD over it: a counter that pops with a flash of light, messages that fade, a minimap, a fade from black at the start and a shaking view after a hard landing | `CourtyardScreen.cshift`, `CourtyardHud.cshift` |
| Platforms | a tile map from text, collision, an animated player, coins that sparkle and float away when collected, dust where a jump lands, a camera that stays inside the level, its own music that fades in, sounds for jumps, coins, landings and falls | `PlatformScreen.cshift` |

## Its keys

| Where | Keys |
|---|---|
| Title | Enter: solar system · P: platforms · C: courtyard · Escape: quit |
| Solar system | arrows or WASD: fly · Q / E: turret · + / − / wheel: zoom · R: camera turns with the ship · click: drop a box · Escape: title |
| Platforms | arrows or A / D: run · Space, Up or W: jump (hold it for a higher jump) · Escape: title |
| Courtyard | arrows or W / S: walk · arrows or A / D: turn · Q / E: step aside · Space: jump · F or click: open or close the door ahead, send the lift you stand on or look at · right mouse button held, Page Up / Page Down: look · Escape: title |
| Everywhere | M: sound on and off |

The keys are input actions (`Controls.cshift`). Change them in `Sandbox/assets/controls.txt`, then start the Sandbox
again — no rebuild, because a folder `assets` next to the program wins over the embedded copies.

## Its files

| File | |
|---|---|
| `Main.cshift` | embeds `assets/`, loads `Art`, runs the title screen |
| `Art.cshift` | loads the pictures, the font, the level, the keys and the sounds; makes a few pictures in code |
| `Sounds.cshift` | loads the sound effects and makes the music from notes |
| `Controls.cshift` | the `Action` enum and its default keys |
| `assets/tiles.png`, `player.png`, `font.png` | the tile set, the player's frames, the golden font |
| `assets/level1.txt` | the platform level as text |
| `assets/controls.txt` | the keys |
| `assets/courtyard.txt` | the courtyard as text; its legend is in `CourtyardScreen.MakeMap` |
| `assets/textures.png`, `sky.png`, `things.png`, `crystal.png`, `duck.png` | the textures (with the lift's plate and three more pictures of the water), the sky and the billboards (with the lantern's flicker and the flag) of the courtyard; the duck from 5 sides in 3 frames, drawn from a small 3D model |
| `assets/*.wav` | the sound effects (made once by a `Synth`) |
