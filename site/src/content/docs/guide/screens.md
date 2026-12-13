---
title: Screens and the game loop
description: App.Run, IScreen, Frame, and switching between a title, levels and menus.
sidebar:
  order: 2
---

## The loop

[`App.Run(settings, ref screen)`](../../reference/app/app/) opens a window and, once a frame:

1. reads the input of the window,
2. calls `screen.Update(ref frame)`,
3. calls `screen.Draw(ref renderer)`,
4. shows the picture, scaled up.

It returns when the window is closed or a screen calls `frame.Quit()`. A screen is any struct that implements
[`IScreen<T>`](../../reference/app/iscreen/):

```cshift
interface IScreen<T>
{
    void Update(ref Frame<T> frame);
    void Draw(ref Renderer2D renderer);
}
```

## What a frame has

[`Frame<T>`](../../reference/app/frame/) is what `Update` gets:

| Field | |
|---|---|
| `Input` | the keyboard and the mouse (better: read it through an [input map](../input/)) |
| `Mouse` | the mouse in pixels of the picture, already scaled back from the window |
| `DeltaTime` | the seconds since the last frame, at most 0.1 |
| `Time`, `Number` | the seconds since the start, the number of the frame |
| `Width`, `Height` | the size of the picture |

Move things by speed × `DeltaTime`, so that the game runs equally fast at any frame rate.

## Several screens

A game with a title, levels and menus lists its screens in a **union** that implements `IScreen` with itself as the
type argument. Each screen implements `IScreen` of the union, so that it can switch to any other screen:

```cshift
union Screen : IScreen<Screen> { TitleScreen, LevelScreen }

struct TitleScreen : IScreen<Screen>
{
    Art Art;

    void Update(ref Frame<Screen> frame)
    {
        if (frame.Input.JustPressed(Key.Enter))
            frame.SwitchTo(LevelScreen.Create(Art));
    }

    void Draw(ref Renderer2D renderer) { ... }
}

Error<int> Main()
{
    var art = try Art.Load(assets);
    Screen screen = TitleScreen.Create(art);
    try App.Run(AppSettings.Create("My Game", 320, 180), ref screen);
    return 0;
}
```

`frame.SwitchTo(next)` takes effect after the current frame has been drawn, so a screen can switch in the middle of
its `Update` and `return`.

:::tip[Load once, pass it on]
A screen's `Create` returns the screen itself, not an `Error`, so it cannot use `try`. Load the files of the game once
in `Main` (where `try` works), keep them in a struct such as `Art`, and pass that struct to every screen you switch to.
:::

A game with one screen needs no union: `struct MyGame : IScreen<MyGame>`.

:::caution
Screens in a union need CShift 0.59 or newer; older compilers report "struct ... contains itself by value".
:::

## Window settings

[`AppSettings.Create(title, width, height)`](../../reference/app/appsettings/) gives a picture of `width` x `height`,
a window 3 times as large and 60 frames a second; change `Scale` and `FrameRate` before you pass it to `App.Run`.
