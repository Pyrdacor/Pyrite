---
title: Tile maps and collision
description: Levels from rows of text, solid tiles, moving boxes through the map, a platformer.
sidebar:
  order: 5
---

## A map from text

A [`TileMap`](../../reference/tiles/tilemap/) is a grid of cells; each cell holds a tile number. 0 is empty, tile `n`
shows frame `n - 1` of the tile set (a sprite sheet whose frame size is the cell size).

The easiest way to make one is from rows of text and a **legend**: the letter at position `n` of the legend is tile
`n`, so its first letter means "empty". Letters that are not in the legend are empty as well — use them to mark where
things start.

```text
............................
...........o.o..............
..P.......BBBBB......o......
.................=====......
######...########...########
######...########...########
```

```cshift
string[] rows = try assets.LoadLines("level1.txt");
var map = TileMap.FromRows(rows, ".#B=", tiles);   // '#' tile 1, 'B' tile 2, '=' tile 3
map.SetSolid(1, true);
map.SetSolid(2, true);                                // the fence '=' stays decoration
scene.Add(Node.Tiles("level", map));
```

Positions in a map are in its pixels; a map node at the origin makes them world positions. `map.CellBounds(x, y)`
gives the area of a cell — find the start and the coins by walking over the rows:

```cshift
for (var y = 0; y < rows.Length; y += 1)
{
    for (var x = 0; x < rows[y].Length; x += 1)
    {
        if (rows[y][x] == 'P')
            start = map.CellBounds(x, y).Center();
    }
}
```

`map.Set(x, y, tile)` changes a cell while the game runs (a block that breaks). Copies of a map share their cells, so
the node shows the change.

## Moving through the map

Bodies are [`Box`](../../reference/math/box/)es: rectangles with `double` coordinates. `map.Move(box, delta)` moves a
box until it meets a solid cell and returns a [`TileMove`](../../reference/tiles/tilemove/): the new box, and which
sides hit something.

```cshift
var move = map.Move(body, velocity.Scale(dt));
body = move.Box;
if (move.HitBottom || move.HitTop)
    velocity.Y = 0.0;
if (move.HitLeft || move.HitRight)
    velocity.X = 0.0;
```

It moves across first, then up or down, so a body slides along walls and floors. It checks every cell on the way, so
even a fast body cannot pass through a wall one tile thin.

- `map.StandsOn(box)` — whether the box stands on a solid cell (it may jump).
- `map.Overlaps(box)` — whether the box overlaps a solid cell.
- `box.Intersects(other)` — two bodies touch (a coin, an enemy).
- `map.SolidOutside = true` closes the level at its edges; otherwise boxes can leave it (and fall into a pit).

## A platformer in a few lines

From the Sandbox's platform level:

```cshift
const double RunSpeed = 110.0;       // pixels a second
const double RunAcceleration = 900.0;
const double Gravity = 900.0;        // pixels a second squared
const double JumpSpeed = 300.0;
const double MaxFall = 420.0;

void Update(ref Frame<Screen> frame)
{
    var actions = Controls.Read(frame.Input);
    // a long frame (the window was dragged) must not make the player jump through a floor
    double dt = Math.Min(frame.DeltaTime, 1.0 / 30.0);

    // run: accelerate towards the speed of the pressed direction
    double target = actions.Axis(Action.Left, Action.Right) * RunSpeed;
    double step = RunAcceleration * dt;
    Velocity.X = Velocity.X < target ? Math.Min(Velocity.X + step, target) : Math.Max(Velocity.X - step, target);

    // jump; letting go of the key early makes a lower jump
    if (actions.JustPressed(Action.Jump) && Map.StandsOn(Body))
        Velocity.Y = -JumpSpeed;
    double gravity = Velocity.Y < 0.0 && !actions.IsDown(Action.Jump) ? 2.5 * Gravity : Gravity;
    Velocity.Y = Math.Min(Velocity.Y + gravity * dt, MaxFall);

    var move = Map.Move(Body, Velocity.Scale(dt));
    Body = move.Box;
    if (move.HitBottom || move.HitTop)
        Velocity.Y = 0.0;
    if (move.HitLeft || move.HitRight)
        Velocity.X = 0.0;

    Scene.SetPosition(Player, Body.Center());
    Scene.Camera.CenterOn(Body.Center(), frame.Width, frame.Height);
    Scene.Camera.KeepInside(Map.Bounds(), frame.Width, frame.Height);
}
```
