---
title: 3D with the raycaster
description: A first-person view of a grid map with floor and ceiling heights per cell, textures, sky, fog and billboards.
sidebar:
  order: 8
---

Pyrite draws first-person 3D in the style of the early 90s. A [`GridMap`](../../reference/raycasting/gridmap/) of
square cells is seen through a [`Camera3D`](../../reference/raycasting/camera3d/) and drawn by a
[`Raycaster`](../../reference/raycasting/raycaster/). Every cell has its own floor and ceiling height. That gives
steps, platforms, pools, low doorways, tall halls and open courtyards under the sky. Things and characters are
[`Billboard`](../../reference/raycasting/billboard/)s: pictures that always face the camera.

## Cells

A [`GridCell`](../../reference/raycasting/gridcell/) has a floor and a ceiling height (one unit is the side of a
cell), a texture for each of them and one for its sides, and a brightness:

| Made with | Is |
|---|---|
| `GridCell.Room(floor, ceiling, floorTexture, ceilingTexture, wallTexture)` | a room |
| `GridCell.Open(floor, wallHeight, floorTexture, wallTexture)` | open ground under the sky |
| `GridCell.Wall(texture)` | a wall, as high as the cell it is seen from |
| `cell.Lit(0.6)` | a darker copy (1 is full light) |

The **sides** of a cell show its `WallTexture` wherever a neighbor sees them:
- the side of a higher floor, which is a step or a platform;
- the lintel above a lower ceiling, which is a doorway;
- a whole wall.

Under the sky, `Ceiling` is the height that the walls of the neighbors reach, such as the top of the wall around a
courtyard or of the facade above a door. A cell whose ceiling is not above its floor is closed: a wall.

## A map from text

```cshift
var legend = Dictionary<char, GridCell>.Create();
legend.Set('#', GridCell.Wall(0));
legend.Set('.', GridCell.Room(0.0, 1.0, 1, 2, 0));
legend.Set('=', GridCell.Room(0.3, 1.0, 1, 2, 0));    // a platform, 0.3 high
legend.Set('d', GridCell.Room(0.0, 0.8, 1, 2, 0));    // a doorway, lower than the rooms
legend.Set('w', GridCell.Open(-0.5, 1.3, 3, 0));      // a pool under the sky

var map = try GridMap.FromRows(try assets.LoadLines("level.txt"), legend);
map.AddTextures(try assets.LoadSheet("textures.png", 32, 32));   // textures 0, 1, 2, ...
map.Sky = try assets.LoadImage("sky.png");
map.FogColor = Color.FromRgb(0xBCD4E6u);
map.FogDistance = 22.0;
```

Positions are in cells: `(2.5, 3.5)` is the middle of the cell in column 2, row 3. x grows to the east, y to the
south. The **sky** picture goes once around (its width is a full turn), and its bottom row lies at the horizon. Without
one, the sky is a gradient from `SkyColor` to the fog color. The **fog** takes the light of the cell it is seen in, so
it darkens in dark rooms instead of glowing.

## Drawing

```cshift
var raycaster = Raycaster.Create();

void Draw(ref Renderer2D renderer)
{
    var camera = Camera3D.Create(Position, Feet + 0.55, Angle);   // where, the height of the eye, the direction
    camera.Pitch = Pitch;                                         // looking up (+) or down (-)
    raycaster.Render(renderer.Screen, Map, camera, billboards);
    renderer.Canvas.Text(font, 4, 4, "HEALTH 100", Color.White());   // a HUD on top
}
```

That is all a HUD of text and bars needs. For one that moves, fades and pops with
[tweens](../tweens-and-timers/), draw a scene after the view: [`Scene.Overlay()`](../../reference/scene/scene/) has a
transparent background, so it leaves the 3D picture as it is, and its camera puts positions on the screen's pixels.

```cshift
raycaster.Render(renderer.Screen, Map, camera, billboards);
renderer.Draw(Hud);   // Hud = Scene.Overlay(), with labels, sprites and rectangles
```

### The 3D view in a scene

The 3D view can also be a node of a 2D scene: [`Node.View3D(name, width, height)`](../../reference/scene/view3dvisual/)
draws it into a picture of its own size, which the scene shows like a sprite (its top left corner at the node).
So it moves, scales, turns and takes its node's tint, and tweens work on it:

```cshift
var hud = Scene.Create();
// a view of 128 x 72 pixels, shown twice as large in a frame of 320 x 180 (sprites are centered on their node)
var frame = hud.Add(Node.Sprite("frame", art.Frame).At(160.0, 90.0));
var view = hud.Add(Node.View3D("view", 128, 72).At(32.0, 12.0).Scaled(2.0));
hud.Add(Node.Label("health", "100", art.Font, Color.White()).At(8.0, 4.0));

void Draw(ref Renderer2D renderer)
{
    hud.SetView3D(view, Map, camera, billboards);   // what it shows, each frame
    renderer.Draw(hud);
}

// the player is hit: red for a moment; a hard landing: the view shakes
hud.Start(Tween.TintTo(view, Color.White(), 0.4).From(Color.FromRgb(255, 90, 90)));
hud.Start(Tween.MoveTo(view, Vector2.Create(0.0, 0.0), 0.35).From(Vector2.Create(0.0, 6.0)).Eased(Ease.OutElastic));
```

A smaller view is drawn faster (at half the size it has a quarter of the pixels) and looks more like the games of that
time. A view in a frame, as in a role-playing game, leaves the rest of the screen to the 2D scene. Until
`SetView3D` gives it a map, it shows nothing. It draws with its own `Raycaster`.

`Angle` is in radians: 0 looks east, π/2 south, and growing turns right. `FieldOfView` is 66 degrees. `Pitch` moves
the horizon by a share of the picture, so the walls stay upright, as in the games of that time.
`camera.Project(point, z, width, height)` tells where a point of the world appears in the picture: for names over
heads, or markers.

How it works: for each column of the picture, a ray walks across the cells. In each cell it draws the floor and the
ceiling between the cell's edges. Where the next floor is higher, it draws a step; where the next ceiling is lower,
it draws a lintel. Each time, it narrows the rows of the column that are still open, until they close or a wall
stops the ray. Every pixel keeps its distance, so a billboard is covered pixel by pixel, also above a low wall.
At 320 x 180 a frame takes about a millisecond.

## Billboards

```cshift
var tree = Billboard.Create(art.Things, 0, Vector2.Create(4.5, 2.5), 0.0, 1.0, 1.5);   // frame 0, 1 x 1.5 cells
var gem = Billboard.Animated(art.Crystal, turning, time, position, floor + hover, 0.22, 0.33);
```

A billboard stands with the middle of its foot at `Position` and the height `Z`. Transparent pixels show what is
behind; half-transparent ones blend. `Billboard.Animated` takes the frame that a
[`SpriteAnimation`](../../reference/scene/spriteanimation/) shows at a time (see
[below](#animated-textures-and-billboards)). `WithFrame` switches the frame, `Mirrored` flips it, and `Hidden` leaves it
out. Pass all billboards to `Render` each frame; it sorts them itself.

### Billboards that turn

A thing that walks about looks odd if it always shows its front. A
[`DirectionalSprite`](../../reference/raycasting/directionalsprite/) has pictures of it from several sides, and the
renderer shows the side that faces the camera: its back when it walks away, its side when it walks past.

```cshift
// duck.png: a column for each side, a row for each frame (standing, two steps)
var duck = DirectionalSprite.Create(art.Duck, 8, true);
var waddle = SpriteAnimation.Looping("walk", [1, 0, 2, 0], 8.0);
billboards.Add(Billboard.Directional(duck, waddle, time, facing, position, floor, 0.42, 0.42));
```

`facing` is the angle the thing looks at, like `Camera3D.Angle`. Column `i` of the sheet shows it from `i` steps
clockwise around it (seen from above), starting at its front. With 8 directions that is: front, front right, right,
back right, back, back left, left, front left. Its right side shows it looking to the right of the picture. With
`mirrored` set to `true`, the sheet has only the 5 columns from the front to the back, and the left sides are the
right ones flipped, as in the games of the 90s. 4 or 16 directions work the same way.

`billboard.SideFrom(viewer)` tells which side someone sees, for example to know whether a guard sees the player
coming from behind. `billboard.Seen(viewer)` is the copy with that picture.

## Moving and looking

```cshift
// round body: radius 0.2, feet at Feet, 0.7 tall, steps up to 0.3
Position = Map.Move(Position, delta, 0.2, Feet, 0.7, 0.3);
double floor = Map.FloorUnder(Position, 0.2);      // where it stands
double ceiling = Map.CeilingUnder(Position, 0.2);  // OpenSky under the sky
```

`Move` goes across first, then up and down the map. It stops at cells the body cannot enter, so it slides along
walls: a floor higher than one step, or a ceiling too low for its height. Keep a move under half a cell and split
longer ones. Falling and jumping are up to the game: compare the feet with `FloorUnder` and add gravity. The
[Sandbox](../sandbox/) does it in `CourtyardScreen.cshift`.

`Map.Cast(from, direction, maxDistance, z)` follows a ray at the height `z` to the first cell that blocks it: a
line of sight, a shot, or the wall the player looks at.

## Doors

A [`Door`](../../reference/raycasting/door/) is a cell whose ceiling rises from its floor up to the top of its opening
and comes down again, like a gate. Shut, the cell is a wall. Halfway up, the door is a lintel that a body does not
fit under yet. So the renderer and `Move` need no special case: you pass once there is room for your head.

```cshift
// in the doorway (5, 3): opens up to its ceiling (0.8), at 1.6 units a second, closes after 4 seconds, texture 8
int door = map.AddDoor(5, 3, map.Get(5, 3).Ceiling, 1.6, 4.0, 8);
map.SetLocked(door, true);   // until the player finds the key
```

The door's picture is stretched over the opening and rises with the door: halfway open, its lower half still hangs in
the opening, and the rest has disappeared into the wall above. The wall around the door keeps the cell's
`WallTexture`.

Each frame, the game moves the doors and opens the one the player looks at:

```cshift
int ahead = map.FindDoor(position, forward, 1.2, feet + 0.35);   // the door within reach, or -1
if (actions.JustPressed(Action.Use) && ahead >= 0 && map.ToggleDoor(ahead))
    audio.Play(Art.Door);

Vector2[] bodies = [position];
foreach (var e in map.Update(dt, bodies, 0.2))   // what changed by itself
{
    if (e.Kind == MapEventKind.DoorClosing)
        audio.Play(Art.Door);
}
```

| Method | |
|---|---|
| `OpenDoor`, `CloseDoor`, `ToggleDoor` | start the movement; false when nothing starts (locked, already there) |
| `SetLocked(door, locked)` | a locked door does not open |
| `DoorAt(x, y)`, `FindDoor(from, direction, reach, z)` | the door in a cell, the door ahead |
| `Update(seconds, bodies, radius)` | moves the doors and lifts and returns the `MapEvent`s of the changes it made |
| `Doors[i].State`, `Doors[i].Openness(map)` | `Closed`, `Opening`, `Open`, `Closing`; 0 to 1 |

A door that comes down onto one of the `bodies` goes back up. One that should close by itself waits while someone
stands under it. Changes that the game starts itself (`ToggleDoor`) are not reported again by `Update`. Copies of a
map share their doors; `map.Copy()` makes one with its own cells, doors and lifts. That is how a level starts again
with every door shut.

A [`MapEvent`](../../reference/raycasting/mapevent/) has a `Kind` (`DoorOpening`, `DoorOpen`, `DoorClosing`,
`DoorClosed`, `LiftRising`, `LiftTop`, `LiftLowering`, `LiftBottom`) and the `Index` of the door or lift.
`IsDoor()` tells which list the index belongs to, and `IsStart()` whether something started to move.

## Lifts

A [`Lift`](../../reference/raycasting/lift/) is the opposite of a door: a cell whose *floor* moves between a low and a
high height. What stands on it rides along without a special case, because the game already puts the feet on
`FloorUnder` each frame.

```cshift
// in the cell (19, 14): from 0 up to 0.9 at 0.8 units a second, back down after 3 seconds at the top
int lift = map.AddLift(19, 14, 0.0, 0.9, 0.8, 3.0);
```

A lift starts at the bottom. `ToggleLift` sends it to its other end, also while it moves. With a waiting time of 0
it stays at the top until it is sent again. The player calls it from where they stand:

```cshift
int lift = map.LiftUnder(position, 0.0);   // the lift under the middle of the player
if (lift < 0)
    lift = map.FindLift(position, forward, 1.2, feet + 0.35);   // or the one ahead, at the top or the bottom
if (actions.JustPressed(Action.Use) && lift >= 0 && map.ToggleLift(lift))
    audio.Play(Art.Lift);
```

`Update` moves the lifts with the doors and reports `LiftTop`, `LiftLowering` (when it goes down by itself) and
`LiftBottom`. `SetLiftLocked` keeps a lift from being sent; it finishes its way first. `Lifts[i].Height(map)` is 0
at the bottom and 1 at the top.

Two things are up to the game:
- **Riding down.** The floor drops a little each frame, so feet that only fall under gravity would hop down. Keep
  the feet on the floor when they are just above it and not jumping:
  `standing = feet <= floor + 0.001 || (riseSpeed == 0.0 && feet - floor < 0.06)`.
- **Room above.** A lift rises without looking at what stands on it. Give its cell a ceiling high enough for
  everyone on it at the top, and put lifts indoors or below the walls around them: a closed wall is only as high as
  the cell it is seen from.

## Animated textures and billboards

Textures can change over time, like water that ripples and flows, lava, or a screen. The map keeps its own clock
(`map.Time`), which `Update` advances:

```cshift
// texture 5 shows the textures 5, 10, 11 and 12 in turn, 5 a second
map.AnimateTexture(5, SpriteAnimation.Looping("ripple", [5, 10, 11, 12], 5.0));
// and moves 0.05 texture widths east and 0.08 heights south a second
map.ScrollTexture(5, 0.05, 0.08);
```

The frames of a texture animation are other textures of the map, so every cell, side and door that uses texture 5
changes together. The renderer asks `map.TextureNow(5)` for the frame of the moment. Scrolling moves floors and
ceilings east and south, and walls along and down; it can go with an animation or alone, as for a waterfall.
Both survive `map.Copy()`.

Billboards show animations through `Billboard.Animated(sheet, animation, time, ...)`, which takes
`animation.FrameAt(time)`. The time is the game's: pass a different start for each thing, so that lanterns do not
flicker together:

```cshift
var flicker = SpriteAnimation.Looping("flicker", [2, 3, 2, 2, 4, 2], 9.0);
billboards.Add(Billboard.Animated(art.Things, flicker, time + phase, position, floor, 0.6, 0.9));
```

Directional billboards take an animation the same way (see [above](#billboards-that-turn)): its frames are the rows
of the sheet.

## Good to know

- Everything beyond the edges of the map is `map.Outside`, which is a wall at first.
- Textures repeat once per cell on floors and ceilings, and once per unit of height on walls. They are aligned to
  the world, so the bricks of neighboring walls meet.
- Sides that face north or south are drawn darker (`raycaster.SideShade`, 0.8), so corners stand out.
- Where a lintel faces the open sky, everything above the lintel is cut off. A tower far behind a doorway shows
  only below the top of the facade.
