# Pyrite

A game framework in CShift (the user's own C#-like language: structs only, ARC, no exceptions). Use the `cshift`
skill for the language; files end in `.cshift`.

## Commands

The compiler is `C:\Users\Robert\source\repos\Tools\cshiftc.exe` (not on PATH).

```sh
cshiftc check Pyrite     # fast type check
cshiftc test Pyrite      # library tests (test blocks in Pyrite/src/Tests)
cshiftc build Sandbox    # the sample game -> Sandbox/bin/Sandbox.exe
```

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
  single-screen game is `struct MyGame : IScreen<MyGame>`. Needs the CShift fix for interfaces with a union as type
  argument (branch `fix-interface-arg-cycle`, after 0.58): 0.57 reports "struct ... contains itself by value".
- Animations: `AnimatedSpriteVisual` keeps its own time; `Scene.Update(dt)` advances every animated node, so a game
  calls it once a frame. `Scene.Play` restarts only when the animation's `Name` differs (or it has finished).
- Checking what a window program draws without a screen: render screens into `Renderer2D.Screen` from a small
  program and `Image.Save` them as PNG (a scratch project can list single source files of the Sandbox).

## Plans

- 3D: a raycaster with per-cell floor/ceiling heights or a sector/portal renderer (Build-style); objects as
  billboards. Not decided yet.
- Sound later (System.Audio).
