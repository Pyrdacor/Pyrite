# Pyrite

A game framework in CShift (the user's own C#-like language: structs only, ARC, no exceptions). Use the `cshift`
skill for the language; files end in `.cshift`.

## Commands

The compiler is `C:\Users\Robert\source\repos\Tools\cshiftc.exe` (not on PATH).

```sh
cshiftc check Pyrite     # fast type check
cshiftc test Pyrite      # library tests (test blocks in Pyrite/src/Tests)
cshiftc build Sandbox    # the sample game -> Sandbox/bin/Sandbox.exe
cd site && CSHIFTC=<cshiftc> npm run build   # the documentation site -> site/dist (see site/README.md)
```

The site (`site/`) is published to GitHub Pages by `.github/workflows/pages.yml` on a push to main. Its guide pages
(`site/src/content/docs/guide`) are written by hand: update them when an API they show changes; the API reference is
generated from the `///` comments (`cshiftc doc` rejects `@error` with free text: it needs an error enum value).

## Decisions

- Target: PC only for now (Windows/Linux, maybe the browser). Not the Amiga, so `double` math is fine.
- Math uses `double` and `System.Drawing.Vector2`, like the standard library (`Math.Sin` etc. take `double`).
- Scene graph: nodes live in a `SlotMap<Node>`, linked by handles (parent, first/last child, siblings), because
  CShift has no references. `slotMap[h].Field = x` does not compile: read, change, write back (the `Scene` methods
  do this).
- `Node.Visual` is a `union`; the zero value (empty) means a group node. An empty union cannot be compared with
  `null`: use a `switch`.
- The renderer rasterizes rotated/scaled sprites and rectangles itself (`Canvas` only does quarter turns).
- Screens of a game: `union Screens : IScreen<Screens> { ... }`, each screen `struct X : IScreen<Screens>`, switching
  with `frame.SwitchTo(...)` inside `Update(ref Frame<Screens> frame)`; `App.Run(settings, ref screen)`. A
  single-screen game is `struct MyGame : IScreen<MyGame>`. Needs CShift 0.59 or newer (interfaces with a union as
  type argument): 0.58 and older report "struct ... contains itself by value".
- Animations: `AnimatedSpriteVisual` keeps its own time; `Scene.Update(dt)` advances every animated node, so a game
  calls it once a frame. `Scene.Play` restarts only when the animation's `Name` differs (or it has finished).
- Tile maps: positions are in the map's pixels (a map node at the origin makes them world positions). `TileMap.Move`
  moves across first, then vertically, scans every cell on the way, and treats positions within a millionth of a cell
  of an edge as on it (rounding after a collision must not let a box sink into a wall). Copies of a map share cells.
- Assets: the Sandbox embeds `Sandbox/assets/*` and loads them through `Assets.Create("assets", ...)`, so the exe
  runs alone, and the folder wins while developing. The PNGs in `assets/` are the sources now (made once by a scratch
  program; edit them in a paint program). Screens get the loaded `Art` in their `Create` and pass it on when they
  switch, because a screen's `Create` cannot use `try`.
- Input: a game names its actions in an enum and asks an `InputMap<Action>` for them (`map.Read(frame.Input)`),
  never for keys; the Sandbox's keys are `DefaultControls()` changed by `assets/controls.txt` and live in `Art.Controls`.
  Hints on the screen are made from the bindings, so they follow a rebinding. The mouse wheel stays raw input
  (notches, not held).
- Tweens live in the scene (`SlotMap<Tween>`, `Handle<Tween>`) and play in `Scene.Update`; a tween takes its start
  value when it begins (after its delay), and its fields that the scene needs are public with `@internal` (privacy is
  per struct). Nodes have a `Tint` (set to white by the factories) that the renderer multiplies down the tree; a node
  made with `Node { ... }` directly is invisible until its `Tint` is set. `Timer` is a plain value for screens.
- Particles: a `ParticleEmitter` lives in a node's `ParticlesVisual`; `Scene.Update` moves them (with the node's world
  matrix, for particles in world space) and writes the visual back, like animated sprites. World-space particles are
  drawn through the camera alone. Each emitter seeds its `Random` from a global counter.
- Sound: `Pyrite/src/Audio` on `System.Audio.AudioOutput` (44100 Hz stereo, opened by `App.Run`, filled about 60 ms
  ahead after each `Update`, more after an underrun). The `Mixer` keeps its state in a one-element array, so copies
  (`frame.Audio`) share it, and every method tolerates the zero value (`new Frame<T>()` in tests). A machine without
  sound gets a silent mixer that still advances its voices. `PlayMusic` of the playing music changes nothing (compared
  by `Sound.Id`: arrays cannot be compared with `==`), so screens ask for their music every frame. The Sandbox's
  effects are WAVs in `assets/` made once by a scratch program with `Synth` (now sources); its music is made from
  notes at load time (`Sounds.cshift`).
- 3D: a raycaster with per-cell floor/ceiling heights (`Pyrite/src/Raycasting`), not a sector renderer. A closed cell
  (ceiling <= floor) is a wall; under the sky (`CeilingTexture` -1) `Ceiling` is how high the neighbors' walls reach.
  Doors are cells whose ceiling moves between floor and the top of the opening (`GridMap.AddDoor`/`Update`); the
  door panel (`GridCell.HasDoor/DoorTexture/DoorTop`) is drawn only between the ceiling and `DoorTop`, stretched over
  the opening, so it slides into the lintel; the wall around keeps `WallTexture`. Lifts are cells whose floor moves
  (`AddLift`); riders need no special case (feet on `FloorUnder`; the Sandbox keeps feet less than 0.06 above the
  floor on it, so riding down does not hop). `Update` returns `MapEvent`s (doors and lifts) only for changes it makes
  itself (the game plays the sound for its own `ToggleDoor`/`ToggleLift`). Texture animations (`AnimateTexture`, whose
  frames are other texture indices; `ScrollTexture`) run on `GridMap.Time`; the renderer resolves them once a frame.
  Directional billboards: `DirectionalSprite` (sheet column = side clockwise from the front, row = frame; `mirrored`
  keeps front..back only); the renderer picks the side from the camera position (`Billboard.Seen`). The Sandbox's
  `duck.png` is rendered from an ellipsoid model by the scratch program, and `quack.wav` made with `Synth`.
  The 3D view can be a scene node (`Node.View3D`, `View3DVisual` with its own picture and `Raycaster.Create(w, h)`,
  whose buffers its copies share, since the renderer only has a const node); `Scene.SetView3D` each frame. The
  courtyard draws everything through `CourtyardHud` (view node + HUD, tweens for effects). Sprites, animated sprites
  and rectangles are centered on their node; `ImageTextVisual.Anchor` keeps labels aligned after `SetText`.
  The renderer narrows the open rows of each column (floor spans set the bottom, ceiling spans and lintels the top;
  open-sky ceilings do not, so tall things show above low walls) and keeps a depth per pixel for billboards. The fog
  takes the cell's light. Pillars that should rise above the walls are raised floors (`Open(1.8, 2.0, ...)`), not
  walls. The Sandbox's courtyard is `assets/courtyard.txt` + a legend in `CourtyardScreen.MakeMap`, built in
  `Art.Load` (screens' `Create` cannot `try`); its textures, sky and billboards are PNGs made once by a scratch program.
- Checking what a window program draws without a screen: render screens into `Renderer2D.Screen` from a small
  program and `Image.Save` them as PNG (a scratch project can list single source files of the Sandbox).
