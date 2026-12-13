---
title: Sprites and animation
description: Sprite sheets, animations, playing and switching them, mirroring.
sidebar:
  order: 4
---

## Sprite sheets

A `SpriteSheet` (from CShift's `System.Graphics`) is an image cut into frames of equal size, counted row by row from
0. Load one with [`Assets.LoadSheet`](../../reference/assets/assets/):

```cshift
var player = try assets.LoadSheet("player.png", 16, 16);   // 16 x 16 pixels a frame
```

## Animations

A [`SpriteAnimation`](../../reference/scene/spriteanimation/) is a list of frames, a speed, and whether it loops:

```cshift
var stand = SpriteAnimation.Looping("stand", [0], 1.0);
var run = SpriteAnimation.Looping("run", [1, 2, 3, 4], 12.0);         // 12 frames a second
var boom = SpriteAnimation.Once("boom", SpriteAnimation.Range(0, 8), 16.0);
```

A node plays it:

```cshift
var hero = scene.Add(Node.Animated("hero", player, stand).At(40.0, 80.0));
```

Animated nodes keep their own time. Call `scene.Update(dt)` **once a frame**: it advances every animated node of the
scene.

## Switching animations

`scene.Play(node, animation)` starts an animation — unless one with the same `Name` is already playing (and has not
finished). So a game can simply say every frame what the player should look like:

```cshift
if (!map.StandsOn(body))
    Scene.Play(Player, Jumping());
else if (Math.Abs(velocity.X) > 5.0)
    Scene.Play(Player, Running());
else
    Scene.Play(Player, Stand());
Scene.Update(dt);
```

`scene.Restart(node)`, `scene.SetPaused(node, paused)` and `scene.IsAnimationFinished(node)` (for animations that play
once: remove an explosion when it is done) complete it.

:::note
CShift has no static fields with initializers. Make animations that you use in several places static methods:
`static SpriteAnimation Running() { return SpriteAnimation.Looping("run", [1, 2, 3, 4], 12.0); }`.
:::

## Facing the other way

`scene.SetFlip(node, Flip.Horizontal)` mirrors a sprite or an animated sprite: draw a character looking right, and
flip it when it runs left.

```cshift
double direction = actions.Axis(Action.Left, Action.Right);
if (direction != 0.0)
    Scene.SetFlip(Player, direction < 0.0 ? Flip.Horizontal : Flip.None);
```

## Where the feet are

An animated sprite is centered on its node. For a character whose position is the middle of its collision box, move
the `Origin` so that the feet in the picture meet the bottom of the box:

```cshift
if (scene.Get(player).Visual is AnimatedSpriteVisual sprite)
{
    sprite.Origin = Vector2.Create(8.0, 16.0 - PlayerHeight / 2.0);
    scene.SetVisual(player, sprite);
}
```
