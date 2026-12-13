---
title: Getting started
description: Install CShift, add Pyrite to a project and run a first game.
sidebar:
  order: 1
---

## What you need

- **CShift 0.59 or newer.** Download `cshiftc` for Windows or Linux from the
  [CShift releases](https://github.com/Robert-Schneckenhaus/CShift/releases). The `-standalone` files are a single
  executable with the standard library inside.
- **Pyrite** itself: clone the [repository](https://github.com/Pyrdacor/Pyrite). Libraries in CShift are shared as
  source, so a game refers to the `Pyrite` folder.

```sh
git clone https://github.com/Pyrdacor/Pyrite.git
cd Pyrite
cshiftc test Pyrite        # the library's tests
cshiftc build Sandbox      # the sample game -> Sandbox/bin/Sandbox(.exe)
```

## A project of your own

A game is a CShift project with a `cshift.json` that depends on the Pyrite folder and opens its namespace:

```json
{
	"name": "Hello",
	"type": "executable",
	"sources": ["src"],
	"output": "bin/Hello",
	"dependencies": ["../Pyrite"],
	"usings": ["System", "System.Drawing", "System.Graphics", "System.Image", "Pyrite"]
}
```

`System.Drawing` has `Color`, `Vector2` and `Rect`, `System.Graphics` the window, `Input` and `Key`, `System.Image`
loads PNG files.

## The first game

`src/Main.cshift`: a ship made of two rectangles that turns with the arrow keys (or A and D), and Escape quits.

```cshift
enum Action : int32 { Left, Right, Quit }

struct Hello : IScreen<Hello>
{
    Scene Scene;
    Handle<Node> Ship;
    InputMap<Action> Controls;

    static Hello Create()
    {
        var scene = Scene.Create();
        scene.Background = Color.FromRgb(0x1A1423u);
        // a group that turns, with a body and a gun: the children turn with it
        var ship = scene.Add(Node.Group("ship").At(160.0, 90.0));
        scene.Add(ship, Node.Rectangle("body", 12.0, 12.0, Color.FromRgb(0x3FA7F5u)));
        scene.Add(ship, Node.Rectangle("gun", 2.0, 8.0, Color.FromRgb(0xF2B233u)).At(0.0, -9.0));

        var controls = InputMap<Action>.Create();
        controls.Bind(Action.Left, Key.Left);
        controls.Bind(Action.Left, Key.A);
        controls.Bind(Action.Right, Key.Right);
        controls.Bind(Action.Right, Key.D);
        controls.Bind(Action.Quit, Key.Escape);
        return Hello { Scene = scene, Ship = ship, Controls = controls };
    }

    void Update(ref Frame<Hello> frame)
    {
        var actions = Controls.Read(frame.Input);
        Scene.Rotate(Ship, actions.Axis(Action.Left, Action.Right) * 3.0 * frame.DeltaTime);
        if (actions.JustPressed(Action.Quit))
            frame.Quit();
    }

    void Draw(ref Renderer2D renderer)
    {
        renderer.Draw(Scene);
    }
}

Error<int> Main()
{
    var game = Hello.Create();
    try App.Run(AppSettings.Create("Hello Pyrite", 320, 180), ref game);
    return 0;
}
```

```sh
cshiftc build Hello
./Hello/bin/Hello
```

The game draws into a picture of 320 x 180 pixels, and the window shows it three times as large with sharp pixels
(`AppSettings.Scale`). Everything is measured in the pixels of that picture.

## How it fits together

- [`App.Run`](../../reference/app/app/) opens the window and calls `Update` and `Draw` of the current
  **screen** once a frame — see [Screens and the game loop](../screens/).
- The **scene** holds the nodes; the renderer draws them through the scene's camera — see
  [The scene graph](../scene-graph/).
- The game asks an **input map** for its actions instead of asking for keys — see [Input actions](../input/).

:::note[CShift is not C#]
There are no classes: everything is a struct, and assigning a struct copies it. Arrays, strings, lists and
dictionaries are shared references. Errors are values (`Error<T>`, unwrapped with `try`). The
[CShift language guide](https://robert-schneckenhaus.github.io/CShift/v0/language/) explains the differences.
:::
