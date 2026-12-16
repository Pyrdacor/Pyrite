---
title: Particles
description: Sparks, smoke, dust and trails from particle emitters on nodes.
sidebar:
  order: 6
---

Many small things that fly, fade and vanish — sparks, smoke, dust, embers — are **particles**. A
[`ParticleEmitter`](../../reference/particles/particleemitter/) describes them; a node shows it, and `Scene.Update`
moves them.

## A burst

```cshift
var sparks = ParticleEmitter.Sparks(Color.FromRgb(0xFFE36Bu));
sparks.RemoveWhenDone = true;
var node = Scene.Add(Node.Particles("sparks", sparks).At(x, y).OnLayer(3));
Scene.Burst(node, 20);
```

`Scene.Burst(node, count)` emits particles at once. With `RemoveWhenDone` the node removes itself when its last
particle is gone, so a game can fire and forget: an explosion, a collected coin, dust where a jump lands.

## A steady stream

```cshift
var smoke = ParticleEmitter.Smoke(Color.FromRgb(0x9AA4B0u), 45.0);   // 45 puffs a second
smoke.Emitting = false;
var trail = Scene.Add(ship, Node.Particles("trail", smoke).At(0.0, 8.0));

// in Update
Scene.SetEmitting(trail, thrust);
```

While `Emitting`, an emitter emits `Rate` particles a second. Stopping it lets the particles in the air fly on.

## Where particles live

`Space` decides what happens when the emitter's node moves:

- `ParticleSpace.World` (the default): a particle stays in the world where it was emitted. The smoke of a ship stays
  behind as a trail; sparks of a moving object do not follow it.
- `ParticleSpace.Local`: particles live in the node's space and move and turn with it — a glow around a pickup, a
  flame fixed to an engine.

The emitter's `Direction` is in the node's space in both cases: an exhaust that blows "down" (`Math.PI / 2`) out of a
ship blows backwards however the ship turns.

## The settings

An emitter is a struct with public fields; `ParticleEmitter.Create()` sets sensible defaults, `Sparks(color)` and
`Smoke(color, rate)` are presets to start from.

| Field | |
|---|---|
| `Rate`, `Emitting` | particles a second, and whether that stream is on |
| `LifeMin`, `LifeMax` | how long a particle lives, in seconds |
| `SpeedMin`, `SpeedMax` | the start speed in pixels a second |
| `Direction`, `Spread` | the middle direction (radians, 0 = right, `-Math.PI / 2` = up) and the width of the fan around it |
| `Gravity`, `Drag` | an acceleration (down is +y) and the part of the speed lost each second |
| `SpinMin`, `SpinMax` | how fast a particle turns |
| `Area` | the size of the box particles start in, centered on the node (zero: a point) |
| `SizeStart`, `SizeEnd` | the size in pixels, changing over the life |
| `ColorStart`, `ColorEnd` | the color, changing over the life — a transparent end fades out |
| `Shape` | `Square`, `Circle`, or `Image` (`WithImage(image, source)`: a sprite, tinted with the color) |
| `MaxParticles` | the most alive at once |
| `RemoveWhenDone` | remove the node when it is finished |

Dust for a landing, from the Sandbox:

```cshift
var dust = ParticleEmitter.Create();
dust.LifeMin = 0.25;
dust.LifeMax = 0.5;
dust.SpeedMin = 15.0;
dust.SpeedMax = 45.0;
dust.Direction = -Math.PI / 2.0;            // up ...
dust.Spread = Math.PI * 0.9;                // ... and to both sides
dust.Gravity = Vector2.Create(0.0, 120.0);
dust.Drag = 3.0;
dust.Area = Vector2.Create(PlayerWidth, 0.0);
dust.SizeStart = 3.0;
dust.SizeEnd = 1.0;
dust.ColorStart = Color.FromRgb(0xE8DCC0u);
dust.ColorEnd = Color.FromRgb(0xE8DCC0u).WithAlpha(0);
dust.RemoveWhenDone = true;
Scene.Burst(Scene.Add(Node.Particles("dust", dust).At(feet.X, feet.Y)), 20);
```

## Good to know

- Particles are drawn with their node: by its layer, in the order of the graph, and multiplied with its
  [tint](../tweens-and-timers/#opacity-and-tint) — fading the node fades its particles.
- Every emitter gets its own random numbers. `Seeded(seed)` makes them repeatable (the same particles every run).
- To fill the screen from the start (embers on a title), advance the emitter before adding it:
  `for (...) embers.Update(0.1, Matrix2D.Identity());`
- `Scene.ParticleCount(node)` tells how many are alive. Copies of an emitter share their particles.
