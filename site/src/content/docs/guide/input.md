---
title: Input actions
description: Naming what the player does in an enum, binding keys and mouse buttons, rebinding from a file.
sidebar:
  order: 9
---

A game that asks "is the space bar down?" has its keys baked in. Pyrite lets the game ask "does the player jump?"
instead, and keeps the keys in an [`InputMap`](../../reference/input/inputmap/) that can change — from a file, or from
an options menu.

## Actions are an enum

```cshift
enum Action : int32 { Left, Right, Jump, Pause }
```

Because the actions are an enum of your game, a misspelled action is a compile error, not a silent bug.

## Binding keys

```cshift
var controls = InputMap<Action>.Create();
controls.Bind(Action.Left, Key.Left);
controls.Bind(Action.Left, Key.A);
controls.Bind(Action.Right, Key.Right);
controls.Bind(Action.Right, Key.D);
controls.Bind(Action.Jump, Key.Space);
controls.Bind(Action.Jump, MouseButton.Left);
controls.Bind(Action.Pause, Key.Escape);
```

An action can have any number of keys and mouse buttons. `Unbind(action, binding)` removes one, `Clear(action)`
all of them.

## Reading actions

Once a frame, apply the map to the frame's input and ask the [`Actions`](../../reference/input/actions/):

```cshift
var actions = controls.Read(frame.Input);

velocity.X = actions.Axis(Action.Left, Action.Right) * speed;   // -1, 0 or 1
if (actions.JustPressed(Action.Jump) && onGround)
    velocity.Y = -jumpSpeed;
if (actions.JustReleased(Action.Jump) && velocity.Y < 0.0)
    velocity.Y *= 0.5;
```

| | |
|---|---|
| `IsDown(a)` | any binding of `a` is held |
| `JustPressed(a)` | `a` went down in this frame — once, and not again when a second key of the same action is pressed while the first is still held |
| `JustReleased(a)` | the last held binding of `a` was let go |
| `Axis(negative, positive)` | -1, 0 or 1 |
| `Direction(left, right, up, down)` | a `Vector2` at most 1 long: moving diagonally is not faster |

A key that is tapped so quickly that it goes down and up between two frames still counts as `JustPressed`.

## Keys from a file

[`InputMap.Apply(text)`](../../reference/input/inputmap/#apply) reads lines of the form `action = keys`:

```text
# the keys of the player
Left  = Left, A
Right = Right, D
Jump  = Space, Up, MouseLeft
Pause = Escape, P
```

- Key names are those of `Key` in `System.Graphics`: `A`–`Z`, `D0`–`D9` (digits), `F1`–`F12`, `Left`, `Up`,
  `Space`, `Enter`, `Escape`, `Tab`, `Plus`, `Minus`, … Mouse buttons are `MouseLeft`, `MouseRight`, `MouseMiddle`.
  Case does not matter.
- Actions that the text does not mention keep their bindings, so a file can change just a few keys over the defaults
  of the game. `Jump =` with nothing after it unbinds an action.
- A line that cannot be read is an error that names the line — and then the map is not changed at all.

The Sandbox binds its defaults in code and then applies `assets/controls.txt`:

```cshift
var controls = DefaultControls();
if (assets.Exists("controls.txt"))
    try controls.Apply(try assets.LoadText("controls.txt"));
```

`controls.ToText()` writes all actions in the same format, in the order of the enum — save it when the player has
chosen new keys.

## A "press a key" menu

[`Binding.FirstPressed(input)`](../../reference/input/binding/#firstpressed) returns the first key or mouse button
that went down in this frame (held keys repeating do not count), or `null`:

```cshift
if (Binding.FirstPressed(frame.Input) is Binding pressed)
{
    edited.Clear(Action.Jump);
    edited.Bind(Action.Jump, pressed);
}
```

Copies of an `InputMap` share their bindings. Let a menu change `controls.Copy()`, and keep that copy only when the
player confirms.

## Hints on the screen

`controls.Describe(Action.Jump)` gives `"Space/Up/MouseLeft"`; a binding's `ToString()` gives a single name. Build
the hints of your HUD from them, and they stay right after the player changes the keys.

:::note
The mouse wheel turns in notches and is not something that is held, so it is no action: read `frame.Input.Wheel`
directly. Gamepads will be bindings as well once CShift's standard library reports them.
:::
