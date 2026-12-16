---
title: Assets and fonts
description: Loading images, sheets, text and fonts from a folder or from the executable; image fonts.
sidebar:
  order: 11
---

## Files by name

[`Assets`](../../reference/assets/assets/) loads the files of a game by name, from a folder, from files embedded in the
executable, or both:

```cshift
const ReadOnlySlice<ReadOnlySlice<uint8>> AssetFiles = embed("../assets/*");
const ReadOnlySlice<string> AssetNames = embed_filenames("../assets/*");

Error<int> Main()
{
    var assets = Assets.Create("assets", AssetNames, AssetFiles);
    var tiles = try assets.LoadSheet("tiles.png", 16, 16);
    ...
}
```

`embed` builds the files of `assets/` into the executable when it is compiled (the path is relative to the source
file), so the game is one file that runs anywhere. `Assets.Create` still looks for a **folder** named `assets` first —
in the current directory, next to the executable, and one folder above it — and takes a file from there when it
exists. While you develop, change a picture and start the game again: no rebuild needed.

`Assets.FromFolder(folder)` uses only a folder, `Assets.Embedded(names, files)` only the embedded files.

| Method | Gives |
|---|---|
| `Exists(name)` | whether the file is there |
| `LoadBytes(name)` | `uint8[]` |
| `LoadText(name)`, `LoadLines(name)` | the UTF-8 text, or its lines without line ends |
| `LoadImage(name)` | an `Image` (PNG, BMP or PPM); every image is loaded once and then shared |
| `LoadSheet(name, w, h)` | a `SpriteSheet` with frames of `w` x `h` |
| `LoadImageFont(name, w, h, characters, proportional)` | an [`ImageFont`](#image-fonts) |
| `LoadFont(name, w, h)` | a bitmap `Font` of the standard library, from text |
| `LoadSound(name)` | a [`Sound`](../sound/) from a WAV file; loaded once, like images |

All of them return `Error<T>`; the message names the file that is missing or broken. Load everything once in `Main`
and pass it to the screens (see [Screens](../screens/#several-screens)).

## Image fonts

An [`ImageFont`](../../reference/text/imagefont/) draws text with glyphs from a picture: the characters lie in a grid
of equal cells, row by row, in the order of a string. `ImageFont.Ascii` is the usual order of font images — from the
space to `~`.

```cshift
var font = try assets.LoadImageFont("font.png", 8, 10, ImageFont.Ascii, true);
```

- Glyphs keep their colors — outlines, gradients — and are multiplied with the color of the text: white keeps them
  as they are.
- A **proportional** font measures every glyph by its pixels, so an `i` is narrower than an `m`; `Spacing` is the gap
  between glyphs. Otherwise the cells stand side by side.
- A character the font does not have falls back to its uppercase or lowercase letter, then to `?`.

Use it on the screen directly, or as a node that moves, turns and scales:

```cshift
// a HUD: straight into the picture
renderer.DrawText(font, 4, 4, $"Coins {collected}/{total}", Color.White());

// a title three times as large that sways
var title = scene.Add(Node.CenteredLabel("title", "PYRITE", font, Color.White()).At(160.0, 82.0).Scaled(3.0));
scene.SetRotation(title, 0.06 * Math.Sin(frame.Time * 1.5));
scene.SetText(title, "PAUSED");   // still centered
```

`font.Measure(text)` and `font.MeasureSize(text)` give the size in pixels (text can have several lines).
