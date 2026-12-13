---
title: Tweens and timers
description: Moving, turning, scaling, fading and tinting nodes over time along easing curves; timers.
sidebar:
  order: 5
---

A **tween** changes a value of a node from where it is to a target over a time, along a curve: a menu slides in, a
collected coin floats up and fades out, a title pops up. You say where to and how long; `Scene.Update` works out every
frame in between.

## Starting a tween

Make a [`Tween`](../../reference/tweens/tween/) with a factory, adjust it, and give it to `Scene.Start`:

```cshift
Scene.Start(Tween.MoveTo(menu, Vector2.Create(40.0, 30.0), 0.5).Eased(Ease.OutCubic));
```

It plays in `scene.Update(dt)`, which the game calls once a frame anyway (for the animations).

| Factory | Changes |
|---|---|
| `MoveTo(node, position, s)`, `MoveBy(node, delta, s)` | the position (relative to the parent) |
| `RotateTo(node, radians, s)`, `RotateBy(node, radians, s)` | the rotation |
| `ScaleTo(node, factor, s)`, `ScaleTo(node, Vector2, s)` | the scale |
| `FadeTo(node, opacity, s)` | the opacity: 1 opaque, 0 invisible — with the children |
| `TintTo(node, color, s)` | the tint, the color that multiplies the node's colors and its children's |
| `Wait(node, s)` | nothing: for an end action or for what follows |

A tween starts from the value the node has **when it starts** (after its delay). `From(...)` gives another start:
`Tween.ScaleTo(title, 3.0, 0.7).From(0.0)` grows the title out of nothing. `MoveBy` and `RotateBy` add to the value at
the start.

## How it plays

| | |
|---|---|
| `Eased(Ease.OutBack)` | the curve — see below |
| `Delayed(0.5)` | waits half a second before it starts |
| `Repeated(3)`, `Forever()` | plays three times, or until it is stopped |
| `Yoyo()` | every second play goes back: a pulse, a blink, a swing |
| `ThenHide()`, `ThenRemove()` | hides or removes the node (with its children) at the end |
| `Then(next)` | starts `next` at the end; `a.Then(b).Then(c)` plays one after another |

Tweens that are started together play at the same time. A collected coin in the Sandbox:

```cshift
Scene.Start(Tween.ScaleTo(coin, 1.4, 0.25).Eased(Ease.OutBack));
Scene.Start(Tween.MoveBy(coin, Vector2.Create(0.0, -18.0), 0.5).Eased(Ease.OutQuad));
Scene.Start(Tween.FadeTo(coin, 0.0, 0.5).Eased(Ease.InQuad).ThenRemove());
```

The title screen: the title pops up, then the hint fades in and pulses forever:

```cshift
scene.SetOpacity(hint, 0.0);
scene.Start(Tween.ScaleTo(title, 3.0, 0.7).From(0.0).Eased(Ease.OutBack)
    .Then(Tween.FadeTo(hint, 1.0, 0.3))
    .Then(Tween.FadeTo(hint, 0.35, 0.9).Eased(Ease.InOutSine).Yoyo().Forever()));
```

## Easing curves

[`Ease`](../../reference/tweens/ease/) shapes the way. `Linear` keeps the same speed, which looks mechanical; most
movements look better with a curve:

| Curve | Feels like | Good for |
|---|---|---|
| `Out...` (`OutQuad`, `OutCubic`, `OutSine`, `OutExpo`) | fast, then braking | things that arrive: menus, cameras, pickups |
| `In...` | slow, then speeding up | things that leave or fall |
| `InOut...` | soft at both ends | pans, swings, pulses |
| `OutBack` | overshoots a little and settles | buttons and titles that pop up |
| `OutElastic` | swings like a spring | something that snaps into place |
| `OutBounce` | bounces like a dropped ball | things that land |

`Quad`, `Cubic` and `Expo` get stronger in that order; `Sine` is the gentlest. `Easing.Apply(ease, t)` gives a curve's
value for your own calculations.

## Controlling tweens

`Scene.Start` returns a `Handle<Tween>`:

| | |
|---|---|
| `scene.IsRunning(tween)` | still playing (false once it ended, was stopped, or its node was removed) |
| `scene.Stop(tween)` | stops it where it is: no end action, nothing that follows starts |
| `scene.Finish(tween)` | jumps to its end: the end value, the end action, and what follows starts |
| `scene.SetPaused(tween, paused)` | stops or continues its time |
| `scene.StopTweens(node)` | stops all tweens of a node — before new ones take over |
| `scene.IsTweening(node)` | whether any tween plays on the node |

Removing a node ends its tweens.

## Opacity and tint

Every node has a `Tint`: a color that multiplies its own colors and those of all its children. White keeps them, a
lower alpha fades them, red makes them red. `scene.SetOpacity(node, 0.5)` and `scene.SetTint(node, color)` set it
directly; fading a group fades everything in it — a whole menu at once.

## Timers

A [`Timer`](../../reference/tweens/timer/) is a plain value that counts down; keep it in a field of the screen:

```cshift
Timer Spawn = ...;            // Timer.Every(1.5) in Create

void Update(ref Frame<Screen> frame)
{
    if (Spawn.Update(frame.DeltaTime))
        _SpawnEnemy();
}
```

- `Timer.After(seconds)` goes off once, `Timer.Every(seconds)` again and again.
- `Update(dt)` is true when it went off; `Advance(dt)` says how often (a repeating timer can go off several times in a
  long frame).
- `Progress()`, `Remaining()`, `IsDone()`, `Restart()`, and `Paused`.

The dropped boxes of the Sandbox each keep a fuse:

```cshift
if (box.Fuse.Update(dt))
    _Explode(box);
else if (!box.Warned && box.Fuse.Remaining() <= 1.2)
{
    Scene.Start(Tween.TintTo(box.Node, Color.FromRgb(0xFF2020u), 0.15).Yoyo().Forever());   // flash red
    box.Warned = true;
}
```

For something that happens to a node after a while, a tween does the bookkeeping:
`Scene.Start(Tween.Wait(explosion, boom.Duration()).ThenRemove())` removes an explosion when its animation is over.
`Tween.Wait(new(), seconds)` is a timer of the scene without a node; ask `scene.IsRunning` for it.
