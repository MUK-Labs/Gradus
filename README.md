# Gradus

[Play Gradus](https://muk-labs.github.io/Gradus/) · [Song search](https://muk-labs.github.io/Gradus/#songs) · [Repertoire](https://muk-labs.github.io/Gradus/#repertoire) · [📝 ToDo](https://trello.com/c/nJwmxiqA)

An ear trainer for tonal harmony. Start the player and listen for the missing chord, or choose **Patterns** (**Satzmodelle**) to identify a Fonte, Monte, Romanesca or a sequence of falling fifths (Quintfallsequenz). Switch between Roman numerals (Stufen), harmonic functions and figured bass. Select a chord in the timeline to hear it by itself.

Choose **EN** or **DE** in the header to change languages during a session. Gradus starts in your browser’s language when supported and remembers your choice on this device. Share an [English](https://muk-labs.github.io/Gradus/?lang=en) or [German](https://muk-labs.github.io/Gradus/?lang=de) link to set the language explicitly. German uses H for B natural and B for B flat. The underlying data uses international note names in both languages.

Open [Akkorde](https://muk-labs.github.io/Gradus/?mode=akkorde) for missing chords (the default) or [Satzmodelle](https://muk-labs.github.io/Gradus/?mode=satzmodelle) for harmonic patterns. Switching modes updates the address so you can share it. Combine the mode with a language and a collection, for example [German pattern practice in the classical expansion](https://muk-labs.github.io/Gradus/?lang=de&mode=satzmodelle#practice/expansion). Put the parameters before the `#`. A linked collection or excerpt with no pattern analysis opens in chord mode.

## Choose a collection

The collection menu above the player switches between practice sets. **Repertoire** lets you filter the 167 built-in excerpts and practice a selection. The sets overlap.

- [Classical mix](https://muk-labs.github.io/Gradus/#practice/classical) starts with 14 repertoire excerpts and nine studies, plus the 20-piece [classical expansion](https://muk-labs.github.io/Gradus/#practice/expansion), 12 Romantic excerpts and 12 Bach excerpts with independent voices.
- [Bach chorales](https://muk-labs.github.io/Gradus/#practice/bach) includes 100 four-part reductions and the 12 [Coursework-G excerpts](https://muk-labs.github.io/Gradus/#practice/satb). The staves show the four pitches at each chord onset. Play the full texture or isolate soprano, alto, tenor or bass. The 12 course excerpts also play the notes between chord changes.
- [YouTube excerpts](https://muk-labs.github.io/Gradus/#practice/recordings) opens a timed performance alongside each of 12 Classical and 12 [Romantic listening](https://muk-labs.github.io/Gradus/#practice/romantic) examples from Coursework-G. Start the video to hear the performance. **Replay excerpt** returns to the selected window. The piano button plays a separate reduction with its own timeline. Video timing is approximate and access depends on YouTube and the uploader.
- [Song search](https://muk-labs.github.io/Gradus/#songs?q=Four%20Seasons) looks up titles, artists and composers. Choose a passage and select **Generate puzzle** or press Enter for the first playable result. Try [Vivaldi’s Winter](https://muk-labs.github.io/Gradus/#song/ht-yvmrqLGvoOW). The URL identifies the passage and a new playthrough can move the gap. A session stays with that song. [HookTheory practice](https://muk-labs.github.io/Gradus/#practice/hooktheory) draws from the full playable catalogue.

## Practice

- Use **Space** to play or pause, **1–4** to answer, **H** for a hint and **Enter** to continue. Tap the waveform to seek. Speed changes preserve pitch.
- A session contains five puzzles. At the end, replay just the ones you missed. Progress and preferences stay in your browser.
- Adaptive difficulty tracks the two modes independently. A correct answer adds one skill point, a wrong answer subtracts two, and hints or skips leave skill unchanged. The three levels start at 0, 3 and 6. Recently missed excerpts get extra weight when they return to the pool.
- Higher levels include harder harmonies, closer alternatives and up to two gaps. At Foundation level, the pattern exercise shows the bass. The settings menu also lets you hold a difficulty fixed.
- Earn 20, 30 or 40 XP per correct puzzle. Hints halve the reward. A miss or skip breaks the streak.

## Puzzle files

In **Repertoire**, export the filtered list or open an excerpt’s information panel to export one piece. Import a JSON pack to practice it locally until reload. The importer keeps existing IDs, adds up to 500 new excerpts per tab and limits files to 4 MB. Use new IDs for edited versions.

[The repertoire file](data/repertoire.json) is a working example of the `gradus/1` format. Gradus also reads earlier `stufen/1` packs. A minimal pack looks like this.

```json
{
  "format": "gradus/1",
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

Each event is a chord with a duration in beats. Its onset is the sum of preceding durations. Use 3–16 events, 0.125–16 beats each, a tempo of 30–240 BPM and up to one minute at normal speed. A piece has a key such as `Eb major` or `G minor`. An event’s optional `key` overrides it for that event alone. A two-gap puzzle stays within a single local key. Levels run from 1 to 3.

- Roman numerals encode quality and inversion. Examples include `ii4/2`, `V6/5`, `iiø7`, `IVmaj7` and `V4/2/ii`. Minor degrees use natural minor, with the raised leading tone in diminished vii chords. Letter names use international spelling. Functions are contextual readings. Supply `function` for ambiguous chords. The app disables that display for incomplete analyses.
- Optional `notes` are ascending MIDI pitches with the correct bass and all chord tones. The default is a block chord. The `waltz` texture splits bass and upper voices. The `prelude` texture requires five notes per event.
- For `texture` set to `satb`, supply four MIDI pitches in each event’s `voices` array in soprano, alto, tenor, bass order. For independent rhythms use a piece-level `parts` array instead. Each of the four parts contains consecutive `[startBeat, durationBeats, midiPitch]` triples covering the whole excerpt. See [the reductions](data/bach.json) and [the moving parts](data/chorales.json).
- The [Romantic examples](data/romantic.json) include selected augmented-sixth and open-fifth spellings and use `pedal: true` for a tonic pedal under the upper harmony.
- Optional `targets` lists zero-based gap candidates. The default is the interior chords. Set `model` to a supported pattern to include the excerpt in **Patterns**. Optional `source` and `recording` objects carry attribution and a YouTube window in seconds. No performance audio is embedded in the JSON.

## HookTheory

The [Chord Crush guide](https://www.hooktheory.com/support/chordcrush) describes puzzles based on TheoryTab. The [Hooktheory API](https://www.hooktheory.com/api/trends/docs) documents progression searches and probabilities. Gradus uses its own portable format. Direct Chord Crush file compatibility is unverified.

Search runs in the browser over a snapshot from [Sheet Sage’s HookTheory release](https://github.com/chrisdonahue/sheetsage#hooktheory-dataset). It loads on demand. The 26,175 annotated sections correspond to 15,213 artist/title pages. Of these, 10,623 have at least one usable section, giving 16,351 playable passages including the 20 curated excerpts. Other titles link to TheoryTab. The snapshot does not update live.

To make a separate practice pack, download the [annotation file](https://github.com/chrisdonahue/sheetsage-data/raw/refs/heads/main/hooktheory/Hooktheory.json.gz). With Node.js 20 or newer, run the following command and then import the output in **Repertoire**.

```sh
node tools/hooktheory.mjs ~/Downloads/Hooktheory.json.gz ~/Downloads/practice.json 20
```

The count is optional and defaults to 20 (maximum 500). Add a TheoryTab ID after the count to select a specific entry. The destination must be a new file. The converter reads compressed or plain JSON locally. It prefers the opening, then searches later in the section for 4–8 consecutive supported harmonies in a single major or minor key. It stops at rests, unsupported chords and key changes. Chord lengths, inversions, attribution and the source beat range are retained. Tempo is averaged from alignment points or defaults to 90 BPM. The piano plays a generated reduction. Melody, recorded audio and tempo changes are omitted. Automatic analyses are worth checking by ear.

The adapted Sheet Sage data in [expansion.json](data/expansion.json), [sheetsage.json](data/sheetsage.json) and [song-index.json](data/song-index.json) and the corresponding exported analyses are distributed under [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/). Credit the original TheoryTab annotators listed per entry and Chris Donahue, John Thickstun and Percy Liang, *Melody Transcription via Generative Pre-training*, ISMIR 2022. Gradus selects and compacts passages, normalizes titles and harmonic labels, assigns practice levels and adds selected pattern labels. Keep attribution and license information when sharing adaptations and observe the noncommercial and share-alike terms.

## Development

Serve the repository root over HTTP. No build or package installation is needed. GitHub Pages serves the root of `main`.

```sh
python3 -m http.server 8147 --bind 127.0.0.1
node --test tests/*.mjs
```

Open [the local site](http://127.0.0.1:8147/). The app uses Web Audio and browser storage. Only the optional recording player loads content from YouTube.

To rebuild the search index and the 100 reductions, use the Sheet Sage annotation file above and the [BCMH archive](https://raw.githubusercontent.com/MusicCogCompLab/BCMH/master/BCMH_dataset.zip). The Bach importer uses `unzip`. Run from the repository root.

```sh
node tools/build-catalogue.mjs ~/Downloads/Hooktheory.json.gz
node tools/build-bach.mjs ~/Downloads/BCMH_dataset.zip
node --test tests/*.mjs
```

## Credits

Gradus by [Adrian Artacho](https://muk.ac.at/studienangebot/lehrende/details/adrian-artacho.html) · [MUK – Music and Arts University of the City of Vienna](https://muk.ac.at/en/)

The [Bach Chorales Melody-Harmony Corpus](https://github.com/MusicCogCompLab/BCMH) is used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [100 excerpts](data/bach.json) adapt the corpus reductions, based on KernScores encodings edited by Craig Stuart Sapp. Gradus selects continuous passages, checks the four pitches against the harmony, and normalizes keys, figures and durations.

Sears, D. R. W., Verbeten, J. E., & Percival, H. M. (2023). [Does order matter? Harmonic priming effects for scrambled tonal chord sequences](https://doi.org/10.1037/xhp0001103). *Journal of Experimental Psychology: Human Perception and Performance*.

The 12 additional Bach excerpts use [music21’s Bach corpus](https://github.com/cuthbertLab/music21/tree/master/music21/corpus/bach), with encodings by Margaret Greentree and analyses by Andrew Jones and Dmitri Tymoczko, revised by Tymoczko and Hamish Robb. Each excerpt links to its score and analysis. Gradus’s player, notation and exercises are independent implementations. For further practice see [The Music Arcade’s Chorale Ear Trainer](https://themusicarcade.com/chorale-ears.html), [G Major Music Theory](https://www.gmajormusictheory.org/Listening/progressions/Progressions.html) and [Open Music Academy’s Bruckner material](https://openmusic.academy/docs/knLez34g2TU49obiYFoJpD).

The individual references are attached to the excerpts. They include Robert Hutchinson’s [Music Theory for the 21st-Century Classroom](https://musictheory.pugetsound.edu/mt21c/) and the Mozart example from [Grzeschik and Kaiser](https://openmusic.academy/docs/U4ebkK3nBPKDYzHBBDuqGH/kurzanleitung-perspektiven-auf-harmonik). See [Open Music Theory](https://openmusictheory.github.io/schemataSummary.html) for background on galant schemata.

[Asset credits](assets/CREDITS.md) cover the piano samples, illustration and fonts.
