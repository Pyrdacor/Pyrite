# Pyrite

A game framework for [CShift](https://github.com/Robert-Schneckenhaus/CShift). It builds on CShift's standard
library (window, input, canvas, images) and adds scenes with a scene graph, 2D transformations that children inherit
from their parents, a camera, and a game loop.

2D comes first; a 3D renderer in the style of the early 90s (rays cast through a map with floors and ceilings of
different heights, billboards for objects) is planned on top of the same scenes.

## Layout

| Folder | What |
|---|---|
| `Pyrite/` | the library (`namespace Pyrite;`), with its tests |
| `Sandbox/` | a small game that uses the library: a title screen and a level |

## Building

Needs a CShift compiler newer than 0.58 (built from CShift master after the fix for interfaces with a union as type
argument).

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
  rectangle, circle, text or nothing), a layer and a hidden flag. Nodes are values: change them through the scene
  (`SetPosition`, `Rotate`, `SetScale`, ...) or with `Get`/`Set`.
- **Animations**: an `AnimatedSpriteVisual` plays a `SpriteAnimation` (frames of a `SpriteSheet`, looping or once).
  `scene.Update(frame.DeltaTime)` advances all of them; `scene.Play(node, walk)` switches (an animation of the same
  name keeps going, so it can be called every frame), `scene.IsAnimationFinished(node)` tells when one played once.

  ```csharp
  var sheet = SpriteSheet.Create(try Image.Load("hero.png"), 16, 16);
  var walk = SpriteAnimation.Looping("walk", SpriteAnimation.Range(0, 4), 8.0);
  var hero = scene.Add(Node.Animated("hero", sheet, walk).At(40.0, 80.0));
  ```
- **Renderer2D**: draws a scene into the picture of the game: sorted by layer, then in the order of the graph.
  Sprites and rectangles can be turned and scaled freely. `renderer.Canvas` draws directly (a HUD).
- **App / IScreen / Frame**: `App.Run` opens the window and calls `Update` and `Draw` of the current screen once a
  frame. A game with several screens lists them in a union, `union Screens : IScreen<Screens> { Title, Level }`, and
  a screen switches with `frame.SwitchTo(Level.Create())` (see `Sandbox/src`). This needs a CShift compiler newer than
  0.58 (0.57 reports "contains itself by value").
