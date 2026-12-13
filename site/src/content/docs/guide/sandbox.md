---
title: The Sandbox
description: The sample game of the repository and where to find each feature in it.
sidebar:
  order: 10
---

The [Sandbox](https://github.com/Pyrdacor/Pyrite/tree/main/Sandbox) is a small game that uses everything in Pyrite.
Build it with `cshiftc build Sandbox` and run `Sandbox/bin/Sandbox`.

## Its screens

| Screen | Shows | Source |
|---|---|---|
| Title | an image font that pops up (a tween) and sways, a hint that pulses, a ring of turning squares | `TitleScreen.cshift` |
| Solar system | nested transformations (sun, planet, moon), a ship with a turret and a flame, a camera that follows, zooms and turns, boxes with a fuse (a timer) that pop up, flash and explode | `LevelScreen.cshift` |
| Platforms | a tile map from text, collision, an animated player, coins that float away when collected, a camera that stays inside the level | `PlatformScreen.cshift` |

## Its keys

| Where | Keys |
|---|---|
| Title | Enter: solar system · P: platforms · Escape: quit |
| Solar system | arrows or WASD: fly · Q / E: turret · + / − / wheel: zoom · R: camera turns with the ship · click: drop a box · Escape: title |
| Platforms | arrows or A / D: run · Space, Up or W: jump (hold it for a higher jump) · Escape: title |

The keys are input actions (`Controls.cshift`). Change them in `Sandbox/assets/controls.txt`, then start the Sandbox
again — no rebuild, because a folder `assets` next to the program wins over the embedded copies.

## Its files

| File | |
|---|---|
| `Main.cshift` | embeds `assets/`, loads `Art`, runs the title screen |
| `Art.cshift` | loads the pictures, the font, the level and the keys; makes a few pictures in code |
| `Controls.cshift` | the `Action` enum and its default keys |
| `assets/tiles.png`, `player.png`, `font.png` | the tile set, the player's frames, the golden font |
| `assets/level1.txt` | the platform level as text |
| `assets/controls.txt` | the keys |
