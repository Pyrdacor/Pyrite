---
title: The scene graph
description: Scenes, nodes, handles, transformations, layers and the camera.
sidebar:
  order: 3
---

A [`Scene`](../../reference/scene/scene/) is a tree of [`Node`](../../reference/scene/node/)s under one root,
a [camera](#the-camera), and a background color.

## Nodes and handles

CShift has no references between structs, so the nodes live inside the scene, in a slot map, and you hold on to them
with a **handle**, `Handle<Node>`. `scene.Add` returns one:

```cshift
var scene = Scene.Create();
var ship = scene.Add(Node.Sprite("ship", shipImage).At(160.0, 90.0).OnLayer(5));
var turret = scene.Add(ship, Node.Rectangle("turret", 2.0, 7.0, Color.Gray()).At(0.0, 1.0));
```

The first `Add` puts a node under the root, the second under `ship`. A handle of a removed node becomes **stale**:
`scene.Contains(handle)` is then false, even when its slot is reused by a new node.

Nodes are values. To change one, use the methods of the scene — `SetPosition`, `Move`, `Rotate`, `SetRotation`,
`SetScale`, `SetVisible`, `SetLayer`, `SetVisual`, `SetText`, `SetFlip` — or take a copy with `Get`, change it, and give
it back with `Set`:

```cshift
var node = scene.Get(turret);
node.Layer = 2;
scene.Set(turret, node);
```

## What a node shows

A node's `Visual` is one of:

| Visual | Made with |
|---|---|
| nothing (a group) | `Node.Group(name)` |
| [`SpriteVisual`](../../reference/scene/spritevisual/) | `Node.Sprite(name, image)` or `Node.Sprite(name, image, sourceRect)` |
| [`AnimatedSpriteVisual`](../../reference/scene/animatedspritevisual/) | `Node.Animated(name, sheet, animation)` — see [Sprites and animation](../sprites-and-animation/) |
| [`RectVisual`](../../reference/scene/rectvisual/) | `Node.Rectangle(name, width, height, color)` |
| [`CircleVisual`](../../reference/scene/circlevisual/) | `Node.Circle(name, radius, color)` |
| [`TextVisual`](../../reference/scene/textvisual/) | `Node.Label(name, text, font, color)` with a bitmap `Font` |
| [`ImageTextVisual`](../../reference/scene/imagetextvisual/) | `Node.Label` / `Node.CenteredLabel` / `Node.AnchoredLabel` with an [`ImageFont`](../assets-and-fonts/) |
| [`TileMapVisual`](../../reference/scene/tilemapvisual/) | `Node.Tiles(name, map)` — see [Tile maps](../tile-maps/) |
| [`ParticlesVisual`](../../reference/particles/particlesvisual/) | `Node.Particles(name, emitter)` — see [Particles](../particles/) |
| [`View3DVisual`](../../reference/scene/view3dvisual/) | `Node.View3D(name, width, height)` — a first-person view, see [3D with the raycaster](../raycasting/#the-3d-view-in-a-scene) |

Sprites, rectangles and centered labels are centered on the node's position; their `Origin` says which of their
points lies there (and is the point they turn around). A centered or anchored label keeps its alignment when
`SetText` changes its text: its `Anchor` is the share of its size that lies at the node, (1, 0) for a number at the
right edge of the screen. To turn a turret around its foot:

```cshift
if (scene.Get(turret).Visual is RectVisual rect)
{
    rect.Origin = Vector2.Create(1.0, 7.0);
    scene.SetVisual(turret, rect);
}
```

## Transformations

Every node has a [`Transform2D`](../../reference/math/transform2d/) relative to its parent: it is scaled first, then
rotated, then moved to its `Position`. A child inherits everything its parents do — a solar system is just nested
groups:

```cshift
var system = scene.Add(Node.Group("system"));
scene.Add(system, Node.Circle("sun", 26.0, Color.FromRgb(0xFFC43Du)));
var orbit = scene.Add(system, Node.Group("planet orbit"));
var planet = scene.Add(orbit, Node.Circle("planet", 9.0, Color.FromRgb(0x3D8BFFu)).At(130.0, 0.0));

// in Update: the orbit carries the planet around the sun
scene.Rotate(orbit, 0.15 * frame.DeltaTime);
```

Rotations are in radians, clockwise on the screen (y points down). `scene.WorldPosition(node)`,
`scene.ToWorld(node, point)` and `scene.FromWorld(node, point)` convert between a node's space and the world;
`scene.SetParentKeepWorld(node, newParent)` moves a node to another parent without moving it on the screen.

## Opacity and tint

A node's `Tint` multiplies its colors and those of its children: `scene.SetOpacity(node, 0.5)` makes a node and
everything below it half transparent, `scene.SetTint(node, Color.Red())` makes it red. [Tweens](../tweens-and-timers/)
fade and tint over time.

## Drawing order

Nodes are drawn by **layer** first (`OnLayer`, `SetLayer`; relative to the parent's layer, higher is on top), then in
the order of the tree: a parent before its children, earlier siblings before later ones. `scene.BringToFront(node)`
moves a node to the end of its siblings. A hidden node (`SetVisible(node, false)`) hides its children too.

## The camera

`scene.Camera` is a [`Camera2D`](../../reference/scene/camera2d/): which part of the world the screen shows.

```cshift
Scene.Camera.Zoom = 2.0;
Scene.Camera.Rotation = Scene.Rotation(Ship);                       // the world turns, the ship points up
Scene.Camera.CenterOn(Scene.WorldPosition(Ship), frame.Width, frame.Height);
Scene.Camera.KeepInside(map.Bounds(), frame.Width, frame.Height);   // never show beyond the level
var world = Scene.Camera.ScreenToWorld(mousePosition, frame.Width, frame.Height);
```

## Finding nodes

`scene.Find(name)` searches the whole tree depth first, `scene.FindBelow(node, name)` a part of it; both return an
`Optional<Handle<Node>>`. Names need not be unique. `scene.Children(node)` lists the children in drawing order.
