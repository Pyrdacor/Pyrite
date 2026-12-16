# Pyrite

A game framework for [CShift](https://github.com/Robert-Schneckenhaus/CShift). It builds on CShift's standard
library (window, input, canvas, images) and adds scenes with a scene graph, 2D transformations that children inherit
from their parents, a camera, tile maps with collisions, assets from files (or embedded in the program), image fonts,
input actions that the player can rebind, tweens and timers, particles, sound and music, a game loop, and a
first-person 3D view in the style of the early 90s (a raycaster).

**Documentation:** [pyrdacor.github.io/Pyrite](https://pyrdacor.github.io/Pyrite/) — a guide and the API reference.

The 3D view is a raycaster: a grid of cells, each with its own floor and ceiling height (steps, platforms, pools, low
doorways, open sky), textures, fog, doors and lifts, animated textures, and billboards for things that can show the side facing the camera.

## Layout

| Folder | What |
|---|---|
| `Pyrite/` | the library (`namespace Pyrite;`), with its tests |
| `Sandbox/` | a small game that uses the library: a title screen, a solar system with a ship, a platform level, a courtyard in 3D |
| `site/` | the documentation website (Astro Starlight), published on GitHub Pages by `.github/workflows/pages.yml` |

## Building

Needs CShift 0.59 or newer.

```sh
cshiftc test Pyrite              # the tests of the library
cshiftc build Sandbox            # -> Sandbox/bin/Sandbox.exe
```

## A game in a few lines

```csharp
struct MyGame : IScreen<MyGame>
{
    Scene Scene;
    Handle<Node> Ship;

    void Update(ref Frame<MyGame> frame)
    {
        if (frame.Input.IsDown(Key.Left))
            Scene.Rotate(Ship, -3.0 * frame.DeltaTime);   // the ship's children turn with it
        if (frame.Input.JustPressed(Key.Escape))
            frame.Quit();
    }

    void Draw(ref Renderer2D renderer)
    {
        renderer.Draw(Scene);
    }
}

Error<int> Main()
{
    var scene = Scene.Create();
    var ship = scene.Add(Node.Sprite("ship", try Image.Load("ship.png")).At(160.0, 90.0));
    scene.Add(ship, Node.Rectangle("gun", 2.0, 6.0, Color.Gray()).At(0.0, -6.0));
    var game = MyGame { Scene = scene, Ship = ship };
    try App.Run(AppSettings.Create("My Game", 320, 180), ref game);
    return 0;
}
```

## Concepts

- **Scene**: a graph of nodes under one root, a `Camera2D` and a background color. Nodes are kept in a `SlotMap`
  and reached by `Handle<Node>`; a handle of a removed node is recognised as stale.
- **Node**: a `Transform2D` (position, rotation, scale) relative to its parent, a `Visual` (sprite, animated sprite,
  rectangle, circle, text, image text, tile map, particles or nothing), a layer and a hidden flag. Nodes are values: change them through the scene
  (`SetPosition`, `Rotate`, `SetScale`, ...) or with `Get`/`Set`.
- **Animations**: an `AnimatedSpriteVisual` plays a `SpriteAnimation` (frames of a `SpriteSheet`, looping or once).
  `scene.Update(frame.DeltaTime)` advances all of them; `scene.Play(node, walk)` switches (an animation of the same
  name keeps going, so it can be called every frame), `scene.IsAnimationFinished(node)` tells when one played once.

  ```csharp
  var sheet = SpriteSheet.Create(try Image.Load("hero.png"), 16, 16);
  var walk = SpriteAnimation.Looping("walk", SpriteAnimation.Range(0, 4), 8.0);
  var hero = scene.Add(Node.Animated("hero", sheet, walk).At(40.0, 80.0));
  ```
- **TileMap**: a grid of tiles from a `SpriteSheet` (0 = empty, tile `n` = frame `n - 1`), made from rows of text
  with a legend; some tile numbers are solid. A node shows it (`Node.Tiles`), and `map.Move(box, delta)` moves a
  `Box` (a rectangle with `double` coordinates) until it meets a solid cell: across, then up or down, so bodies slide
  along walls and floors, and a fast one cannot pass through a thin wall. `map.StandsOn(box)` tells whether a body
  can jump; `box.Intersects(other)` is the collision of two bodies. `camera.KeepInside(map.Bounds(), w, h)` keeps
  the view inside the level.

  ```csharp
  var map = TileMap.FromRows(["#......#", "#..==..#", "########"], ".#=", tiles);
  map.SetSolid(1, true);                        // '#'
  scene.Add(Node.Tiles("level", map));
  var move = map.Move(player, velocity.Scale(dt));
  player = move.Box;
  if (move.HitBottom) velocity.Y = 0.0;
  ```
- **Assets**: images, sprite sheets, fonts and text files by name, from a folder or from the program's own embedded
  files; `Assets.Create(folder, names, files)` takes the folder first (changed files show without a rebuild) and the
  embedded copies for what is missing. A relative folder is also found next to the program and one folder above it.
  Every image is loaded once. Errors name the file.

  ```csharp
  const ReadOnlySlice<ReadOnlySlice<uint8>> Files = embed("../assets/*");
  const ReadOnlySlice<string> Names = embed_filenames("../assets/*");

  var assets = Assets.Create("assets", Names, Files);
  var hero = try assets.LoadSheet("hero.png", 16, 16);
  var font = try assets.LoadImageFont("font.png", 8, 10, ImageFont.Ascii, true);
  var level = try assets.LoadLines("level1.txt");
  ```
- **ImageFont**: a font from an image: characters in a grid of cells, in the order of a string (`ImageFont.Ascii`
  for the usual font images). Glyphs keep their colors (outlines, gradients) and are multiplied with the text's
  color; a proportional font measures each glyph by its pixels. `renderer.DrawText(font, x, y, text, color)` for a
  HUD; `Node.Label(name, text, font, color)` and `Node.CenteredLabel(...)` make text that turns and scales with its
  node; `scene.SetText(node, text)` changes it.
- **InputMap**: the actions of a game are an enum; an `InputMap<Action>` binds keys and mouse buttons to them
  (several per action), and the screens ask for actions. `map.Read(frame.Input)` gives the actions of a frame:
  `IsDown`, `JustPressed` (once, also when a second key of the same action goes down), `JustReleased`,
  `Axis(Left, Right)` (-1, 0, 1) and `Direction(...)` (at most 1 long). `map.Apply(text)` reads lines such as
  `Jump = Space, Up, MouseLeft` (a file of the player over the defaults), `map.ToText()` writes them,
  `Binding.FirstPressed(input)` finds the key for a "press a key" menu, `map.Describe(Action.Jump)` (`Space/Up`) is
  for hints.

  ```csharp
  enum Action : int32 { Left, Right, Jump }

  var controls = InputMap<Action>.Create();
  controls.Bind(Action.Left, Key.Left);
  controls.Bind(Action.Left, Key.A);
  controls.Bind(Action.Jump, Key.Space);
  try controls.Apply(try assets.LoadText("controls.txt"));

  var actions = controls.Read(frame.Input);
  velocity.X = actions.Axis(Action.Left, Action.Right) * speed;
  if (actions.JustPressed(Action.Jump)) ...
  ```
- **Tweens and timers**: `scene.Start(Tween.MoveTo(node, target, seconds))` changes a node over time — `MoveTo`/`By`,
  `RotateTo`/`By`, `ScaleTo`, `FadeTo`, `TintTo`, `Wait` — along an `Ease` curve (`OutBack`, `InOutSine`, ...), with
  `Delayed`, `Repeated`, `Forever`, `Yoyo`, `ThenRemove` and `Then(next)`; `scene.Update(dt)` plays them. Every node has
  a `Tint` that multiplies its colors and its children's (`SetOpacity` fades a whole group). A `Timer` (`After`,
  `Every`) is a plain value for things that happen later.

  ```csharp
  Scene.Start(Tween.MoveBy(coin, Vector2.Create(0.0, -18.0), 0.5).Eased(Ease.OutQuad));
  Scene.Start(Tween.FadeTo(coin, 0.0, 0.5).ThenRemove());
  if (spawn.Update(frame.DeltaTime)) SpawnEnemy();
  ```
- **Particles**: a `ParticleEmitter` (rate, life, speed, direction and spread, gravity, drag, size and color over the
  life; squares, circles or images) shown by `Node.Particles`. `scene.Burst(node, n)` emits at once, `SetEmitting`
  turns the stream on and off; particles stay in the world (a smoke trail) or move with the node. `Sparks(color)` and
  `Smoke(color, rate)` are presets; `RemoveWhenDone` makes a burst remove its node.

  ```csharp
  var sparks = ParticleEmitter.Sparks(Color.Yellow());
  sparks.RemoveWhenDone = true;
  scene.Burst(scene.Add(Node.Particles("sparks", sparks).At(x, y)), 30);
  ```
- **Raycaster (3D)**: a `GridMap` of `GridCell`s (floor and ceiling height, textures, light; `Room`, `Open` under
  the sky, `Wall`), seen by a `Camera3D` (position, eye height, angle, pitch) and drawn by `Raycaster.Render` into the
  picture, with `Billboard`s covered pixel by pixel. `GridMap.Move` slides a round body along walls and up steps,
  `Cast` follows a line of sight. Doors (`AddDoor`) are cells whose ceiling slides up and down; they close by
  themselves, can be locked, and do not come down on the player.

  ```csharp
  var map = try GridMap.FromRows(rows, legend);   // legend: char -> GridCell
  map.AddTextures(try assets.LoadSheet("textures.png", 32, 32));
  raycaster.Render(renderer.Screen, map, Camera3D.Create(position, feet + 0.55, angle), billboards);
  position = map.Move(position, delta, 0.2, feet, 0.7, 0.3);
  ```
- **Sound**: a `Sound` holds samples (from a WAV file, `assets.LoadSound`, or made by a `Synth` with presets such as
  `Coin`, `Jump` and `Explosion`, and melodies from notes). The `Mixer` in `frame.Audio` plays many voices at once with
  volume, panning and pitch, in groups (effects, music, interface); `PlayMusic` loops music and fades over to the next
  piece. Without a sound device the mixer is silent and everything still works.

  ```csharp
  frame.Audio.PlayMusic(Art.Theme, 1.0);   // once; asking again changes nothing
  frame.Audio.Play(Voice.Of(Art.Jump).Pitched(1.1));
  var theme = try Synth.Create(Wave.Triangle, 0.0, 0.2).Melody("A4 C5 E5 A5:2 | G5 E5:3", 0.25);
  ```
- **Renderer2D**: draws a scene into the picture of the game: sorted by layer, then in the order of the graph.
  Sprites and rectangles can be turned and scaled freely. `renderer.Canvas` draws directly (a HUD).
- **App / IScreen / Frame**: `App.Run` opens the window and calls `Update` and `Draw` of the current screen once a
  frame. A game with several screens lists them in a union, `union Screens : IScreen<Screens> { Title, Level }`, and
  a screen switches with `frame.SwitchTo(Level.Create())` (see `Sandbox/src`).
