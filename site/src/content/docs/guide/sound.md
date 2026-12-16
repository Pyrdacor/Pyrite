---
title: Sound
description: Sound effects and music — WAV files, sounds made by a synthesizer, a mixer with volumes, panning, pitch and fades.
sidebar:
  order: 10
---

A [`Sound`](../../reference/audio/sound/) is a sound in memory: loaded from a WAV file, or made by a
[`Synth`](../../reference/audio/synth/). The [`Mixer`](../../reference/audio/mixer/) plays sounds, many at once. A
screen finds the game's mixer in `frame.Audio`.

## Playing a sound

```cshift
var jump = try assets.LoadSound("jump.wav");

void Update(ref Frame<Screens> frame)
{
    if (actions.JustPressed(Action.Jump))
        frame.Audio.Play(jump);
}
```

`App.Run` opens the sound output when the game starts, keeps it filled after every `Update`, and closes it at the end.
A computer without a sound device gets a **silent** mixer. Everything still works and nothing is heard;
`frame.Audio.Problem()` says why. `AppSettings.Audio = false` makes the mixer silent on purpose.

## Volume, panning and pitch

A [`Voice`](../../reference/audio/voice/) is a sound as it plays. `Voice.Of(sound)` makes one, and its methods return
changed copies:

```cshift
frame.Audio.Play(Voice.Of(Art.Explosion)
    .At(0.8)                                 // volume: 1 as the sound is
    .Panned(-0.5)                            // -1 left, 0 the middle, 1 right
    .Pitched(0.9 + 0.2 * random.NextDouble()));   // 1 as it is, 2 an octave higher and twice as fast
```

A slightly random pitch makes a sound that repeats often, such as steps, shots or coins, less tiring.
`Play(sound, volume, pan)` is the short form.

`Play` returns a `Handle<Voice>`. With it the game can change the voice while it plays:

| Method | |
|---|---|
| `IsPlaying(voice)` | false once it has ended or was stopped |
| `Stop(voice)`, `Stop(voice, seconds)` | at once, or after a fade-out |
| `FadeTo(voice, volume, seconds)` | changes the volume gradually |
| `SetVolume`, `SetPan`, `SetPitch`, `SetPaused` | at once |
| `VoiceOf(voice)` | the voice as it is now, or `null` |

### A loop that follows the game

An engine, wind or a machine is a looping voice whose volume and pitch follow the game. In the Sandbox the engine
loops all the time and is silent while it is off:

```cshift
if (!audio.IsPlaying(Engine))
    Engine = audio.Play(Voice.Of(Art.Sounds.Thrust).Looped().At(0.0));
audio.FadeTo(Engine, thrust ? 0.7 : 0.0, 0.12);
audio.SetPitch(Engine, 0.8 + Math.Min(Velocity.Length() / 250.0, 0.6));
```

## Music

```cshift
frame.Audio.PlayMusic(Art.Theme, 1.0);
```

`PlayMusic` loops the music in the group `Music` and fades it in over the given seconds, while the music before it
fades out. Asking for the music that already plays changes nothing. So a screen can ask for its music in **every
frame**: the title and the first level that share a theme let it play on, and a level with other music fades over to
it. `StopMusic(seconds)` fades it out.

## Groups and the whole mixer

Every voice belongs to a `SoundGroup`: `Effects` (the default), `Music` or `Interface` (`Voice.Of(click).In(SoundGroup.Interface)`).
An options menu sets the volume of each group:

```cshift
audio.SetGroupVolume(SoundGroup.Music, 0.5);
audio.SetVolume(0.8);       // everything
audio.SetMuted(true);       // nothing heard, the voices go on
audio.SetPaused(true);      // every voice waits: a pause menu
```

At most 32 voices play at once (`SetMaxVoices`). When another one starts, the oldest effect stops; the music always
stays.

## Sounds from a synthesizer

A [`Synth`](../../reference/audio/synth/) makes sounds from a waveform (square, triangle, sawtooth, sine, noise),
a frequency that can slide, jump and wobble, and a volume envelope (attack, hold, release). The presets are starting
points:

```cshift
var coin = Synth.Coin().Render();
var boom = Synth.Explosion().Render();

var laser = Synth.Laser();
laser.Frequency = 1800.0;   // higher
laser.Slide = 0.1;          // falls further
var shot = laser.Render();
```

The presets are `Blip`, `Coin`, `Jump`, `Laser`, `Explosion`, `Hit` and `PowerUp`. Render a sound once, when the
game loads, not in every frame. `sound.ToWav()` saves it as a WAV file. The effects of the Sandbox were made that way
and can now be edited in any sound editor.

### Melodies

`Melody` plays notes one after the other with the settings of the synth:

```cshift
var lead = Synth.Create(Wave.Triangle, 0.0, 0.2);
var bass = Synth.Create(Wave.Triangle, 0.0, 1.0);
double beat = 0.22;   // seconds
Sound[] parts =
[
    try lead.Melody("A4 C5 E5 A5 G5 E5 C5 E5 | F4 A4 C5 F5 E5 C5 A4 C5", beat),
    try bass.Melody("A2:8 | F2:8", beat),
];
var theme = Sound.Mix(parts);
```

A note is a letter, maybe `#` or `b`, and an octave: `C4` is middle C, `A4` is 440 Hz. `-` is a rest. `:2` after a
note or rest makes it 2 beats long, and `|` between bars is only for reading. The sound is exactly as long as its
beats, and the end of the last note wraps around to the start, so the melody loops without a seam.
`Sound.Mix` lays the parts over each other, and `a.Then(b)` plays one after the other.

## WAV files

`Sound.FromWav(bytes)` and `assets.LoadSound(name)` read PCM WAV files with 8, 16, 24 or 32 bits, or 32-bit floating
point, in mono or stereo. Compressed files are refused with an error that says so; save them as PCM. A sound plays at
its own sample rate, whatever the rate of the mixer is (44100 frames a second).

## Good to know

- `App.Run` writes about 60 ms ahead. If a frame takes longer than that, the output runs dry for a moment. The mixer
  then keeps more ahead, up to 200 ms; `Underruns()` counts how often it happened.
- The mixer works without an output too: `Mixer.Silent(rate)`. `Update(seconds)` advances its voices, and
  `Mix(frames)` gives their samples. That is how the tests check panning and fades.
- A sound shares its samples with its copies, like an array. `Sound.Id` tells sounds apart, and `PlayMusic` uses it to
  see that the music already plays.
