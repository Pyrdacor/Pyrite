---
title: Rendering
description: Renderer2D, drawing a HUD, and checking pictures without a window.
sidebar:
  order: 12
---

## The renderer

[`Renderer2D`](../../reference/rendering/renderer2d/) draws into the picture of the game, `renderer.Screen` (an
`Image`). `renderer.Draw(scene)` clears it with the scene's background and draws every visible node through the
camera — sorted by layer, then in the order of the tree.

It rasterizes rotated and scaled pictures itself, with sharp pixels: sprites, rectangles, text and tile maps can have
any transformation. When something is only moved, it takes the fast path of plain copies.

Draw single things with a `Matrix2D`:

```cshift
var matrix = Matrix2D.Translation(100.0, 50.0).Multiply(Matrix2D.Rotation(angle));
renderer.DrawImage(image, Rect.Create(0, 0, 16, 16), matrix, Flip.None);
renderer.DrawImage(image, source, matrix, Flip.None, Color.Red());   // tinted
renderer.FillRect(matrix, 10.0, 4.0, Color.White());
```

## A HUD

What is drawn after the scene lies on top of it and ignores the camera. `renderer.Canvas` is a `Canvas` of the
standard library on the picture:

```cshift
void Draw(ref Renderer2D renderer)
{
    renderer.Draw(Scene);
    renderer.DrawText(Art.Font, 4, 4, $"Coins {collected}", Color.White());
    renderer.Canvas.FillRect(Rect.Create(0, Height - 12, Width, 12), Color.Black().WithAlpha(150));
    renderer.Canvas.Text(Font.Tiny5x7(), 4, Height - 10, "SPACE: JUMP", Color.White());
}
```

A HUD with more life is a scene of its own, drawn after the game's: `Scene.Overlay()` makes one with a transparent
background, which leaves what is already on the screen. Its labels, sprites and rectangles can fade and pop with
tweens, and its camera stays where it is, while the game's camera follows the player.

```cshift
var hud = Scene.Overlay();
var coins = hud.Add(Node.AnchoredLabel("coins", "0", font, Color.White(), Vector2.Create(1.0, 0.0)).At(316.0, 4.0));

hud.SetText(coins, $"{collected}");                                   // stays at the right edge
hud.Start(Tween.ScaleTo(coins, 1.0, 0.3).From(1.5).Eased(Ease.OutBack));   // and pops

renderer.Draw(Scene);
renderer.Draw(hud);
```

The [3D view](../raycasting/#the-3d-view-in-a-scene) can be a node of such a scene too.

## Pictures without a window

A screen draws into a `Renderer2D` whether a window shows it or not. That makes screenshots and tests easy: make a
renderer, give the screen a `Frame` with an `Input` of your own, and save the picture.

```cshift
var renderer = Renderer2D.Create(320, 180);
var level = PlatformScreen.Create(art);
var input = Input.Create();
input.Held.Add(Key.Right);                     // the player holds Right
var frame = Frame<Screen> { Input = input, DeltaTime = 1.0 / 60.0, Width = 320, Height = 180 };
level.Update(ref frame);
level.Draw(ref renderer);
try renderer.Screen.Save("shot.png");
```

`input.HeldBefore` is what was held in the frame before: with it, `JustPressed` and `JustReleased` work as in a
window. The screenshots on the home page of this site were made like this.
