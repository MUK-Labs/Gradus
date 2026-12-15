# Stufen

[Play Stufen](https://muk-labs.github.io/Stufen/) · [Repertoire](https://muk-labs.github.io/Stufen/#repertoire) · [📝 ToDo](https://trello.com/c/nJwmxiqA/85-stufen)

An ear trainer for tonal harmony. Start the player and listen for the missing chord, or choose **Satzmodelle** to identify a Fonte, Monte, Romanesca or Quintfallsequenz. Switch between Roman numerals (Stufen), harmonic functions and figured bass. Select a chord in the timeline to hear it by itself.

The starter collection has 14 repertoire excerpts and nine short studies. The piano plays reductions, with the original arpeggio pattern in the opening of Bach’s BWV 846. **Recording** opens a separate performance for 12 excerpts. Video windows are approximate and depend on YouTube availability. The piano timeline follows the local rendering.

## Practice

- Use **Space** to play or pause, **1–4** to answer, **H** for a hint and **Enter** to continue. Tap the waveform to seek. Speed changes preserve pitch.
- A session contains five puzzles. At the end, replay just the ones you missed. Progress and preferences stay in your browser.
- Adaptive difficulty tracks the two modes independently. A correct answer adds one skill point, a wrong answer subtracts two, and hints or skips leave skill unchanged. The three levels start at 0, 3 and 6. Recently missed excerpts get extra weight when they return to the pool.
- Higher levels include harder harmonies, closer alternatives and up to two gaps. At Foundation level, the pattern exercise shows the bass. The settings menu also lets you hold a difficulty fixed.
- Earn 20, 30 or 40 XP per correct puzzle. Hints halve the reward. A miss or skip breaks the streak.

## Puzzle files

In **Repertoire**, export the filtered list or open an excerpt’s information panel to export one piece. Import a JSON pack to practice it locally until reload. The importer keeps existing IDs, adds up to 500 new excerpts per tab and limits files to 4 MB. Use new IDs for edited versions.

[The repertoire file](data/repertoire.json) is a working example of the `stufen/1` format. A minimal pack looks like this.

```json
{
  "format": "stufen/1",
  "pieces": [{
    "id": "cadence-in-f",
    "composer": "Keyboard studies",
    "title": "Short cadence",
    "work": "Study 1",
    "period": "Studies",
    "key": "F major",
    "level": 1,
    "bpm": 76,
    "events": [
      {"roman": "I", "beats": 2, "function": "T"},
      {"roman": "ii6", "beats": 2, "function": "Sp₃"},
      {"roman": "V7", "beats": 2, "function": "D⁷"},
      {"roman": "I", "beats": 4, "function": "T"}
    ],
    "targets": [1, 2],
    "explanation": "The bass rises a step from B♭ to C before returning to F."
  }]
}
```

Each event is a chord with a duration in beats. Its onset is the sum of preceding durations. Use 3–8 events, 0.125–16 beats each, a tempo of 30–240 BPM and up to one minute at normal speed. Use a single local key such as `Eb major` or `G minor`. Levels run from 1 to 3.

- Roman numerals encode quality and inversion. Examples include `ii4/2`, `V6/5`, `iiø7`, `IVmaj7` and `V4/2/ii`. Minor degrees use natural minor, with the raised leading tone in diminished vii chords. Letter names use international spelling. Functions are contextual readings. Supply `function` for ambiguous chords. The app disables that display for incomplete analyses.
- Optional `notes` are ascending MIDI pitches with the correct bass and all chord tones. The default is a block chord. The `waltz` texture splits bass and upper voices. The `prelude` texture requires five notes per event.
- Optional `targets` lists zero-based gap candidates. The default is the interior chords. Set `model` to a supported pattern to include the excerpt in Satzmodelle. Optional `source` and `recording` objects carry attribution and a YouTube window in seconds. No performance audio is embedded in the JSON.

## HookTheory

The [Chord Crush guide](https://www.hooktheory.com/support/chordcrush) describes puzzles based on TheoryTab. The [Hooktheory API](https://www.hooktheory.com/api/trends/docs) documents progression searches and probabilities. I could not verify a public Chord Crush puzzle-file specification.

The offline converter supports [Sheet Sage’s HookTheory release](https://github.com/chrisdonahue/sheetsage#hooktheory-dataset) by Chris Donahue and collaborators. Download its [annotation file](https://github.com/chrisdonahue/sheetsage-data/raw/refs/heads/main/hooktheory/Hooktheory.json.gz) separately. With Node.js 20 or newer, run the following command and then import the output in **Repertoire**.

```sh
node tools/hooktheory.mjs ~/Downloads/Hooktheory.json.gz ~/Downloads/practice.json 20
```

The count is optional and defaults to 20 (maximum 500). Add a TheoryTab ID after the count to select a specific entry. The destination must be a new file. The tool reads compressed or plain JSON locally, keeps 4–8 consecutive supported chords at the start of a single-key major or minor section, and stops at rests or unsupported harmonies. It preserves chord lengths, inversions, attribution and the source beat range. Tempo is averaged from alignment points or defaults to 90 BPM. Melody, audio, modulation and tempo changes are omitted. Converted analyses are automatic and worth checking by ear.

The Sheet Sage dataset is distributed under [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/). Keep attribution and license information with adapted packs and respect the noncommercial and share-alike terms. No Sheet Sage entries or Chord Crush assets are included in this repository.

## Development

Serve the repository root over HTTP. No build or package installation is needed. GitHub Pages serves the root of `main`.

```sh
python3 -m http.server 8147 --bind 127.0.0.1
node --test tests/*.mjs
```

Open [the local site](http://127.0.0.1:8147/). The app uses Web Audio and browser storage. Only the optional recording player loads content from YouTube.

## Credits

The individual references are attached to the excerpts. They include Robert Hutchinson’s [Music Theory for the 21st-Century Classroom](https://musictheory.pugetsound.edu/mt21c/) and the Mozart example from [Grzeschik and Kaiser](https://openmusic.academy/docs/U4ebkK3nBPKDYzHBBDuqGH/kurzanleitung-perspektiven-auf-harmonik). See [Open Music Theory](https://openmusictheory.github.io/schemataSummary.html) for background on galant schemata.

[Asset credits](assets/CREDITS.md) cover the piano samples, illustration and fonts.
