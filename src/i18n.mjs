// The page and data files carry the English text. Display translations never
// change the underlying answer keys, portable packs or progress records.
import { germanTitle, germanWork, germanExplanation } from './repertoire-de.mjs'

const de = {
  'Gradus by': 'Gradus von',
  'Music and Arts University of the City of Vienna': 'Musik und Kunst Privatuniversität der Stadt Wien',
  Patterns: 'Satzmodelle',
  'Gradus · Classical ear training': 'Gradus · Klassische Gehörbildung',
  'Train your harmonic ear with classical repertoire. Find the missing chords and recognize harmonic patterns.':
    'Schule dein harmonisches Gehör mit klassischer Musik. Finde die fehlenden Akkorde und erkenne Satzmodelle.',
  Main: 'Hauptnavigation',
  Practice: 'Üben',
  'Song search': 'Titelsuche',
  Progress: 'Fortschritt',
  Language: 'Sprache',
  'Correct answers in a row': 'Richtige Antworten in Folge',
  'Experience points': 'Erfahrungspunkte',
  Settings: 'Einstellungen',
  'Exercise type': 'Aufgabentyp',
  'Missing chords': 'Fehlende Akkorde',
  'Choose practice collection': 'Sammlung auswählen',
  'Loading repertoire…': 'Repertoire wird geladen…',
  'Loading the song index…': 'Titel werden geladen…',
  'Excerpt details, recordings and export': 'Details, Aufnahmen und Export',
  'Playback position': 'Wiedergabeposition',
  'Loop excerpt': 'Ausschnitt wiederholen',
  'Playback speed': 'Wiedergabegeschwindigkeit',
  'Play excerpt': 'Ausschnitt abspielen',
  'Pause excerpt': 'Wiedergabe pausieren',
  'Four-part chorale': 'Vierstimmiger Choral',
  'Listen to': 'Stimme',
  'All voices': 'Alle Stimmen',
  Soprano: 'Sopran',
  Alto: 'Alt',
  Hint: 'Tipp',
  Skip: 'Überspringen',
  'Chord progression': 'Akkordfolge',
  'Analysis notation': 'Analyseform',
  'Roman numerals': 'Stufen',
  Functions: 'Funktionen',
  'Figured bass': 'Generalbass',
  Adaptive: 'Adaptiv',
  Foundation: 'Einstieg',
  Intermediate: 'Mittelstufe',
  Advanced: 'Fortgeschritten',
  'Full analysis': 'Vollanalyse',
  'One missing chord': 'Ein Akkord fehlt',
  'About a third hidden': 'Etwa ein Drittel fehlt',
  'About two thirds hidden': 'Etwa zwei Drittel fehlen',
  'All chords hidden': 'Alle Akkorde fehlen',
  'Follows your progress': 'Je nach Fortschritt',
  '{n} of {total} hidden': '{n} von {total} verdeckt',
  'Classical mix': 'Klassik-Mix',
  'Christmas songs': 'Weihnachtslieder',
  'Advent calendar': 'Adventskalender',
  'Secret collection': 'Geheime Sammlung',
  'Open a door and find the missing chords in a Christmas song.':
    'Öffne ein Türchen und finde die fehlenden Akkorde im Weihnachtslied.',
  'Open door {n}': 'Türchen {n} öffnen',
  'Back to calendar': 'Zurück zum Kalender',
  'Close all doors': 'Alle Türchen schließen',
  Today: 'Heute',
  'Mixed round · {n} songs': 'Gemischte Runde · {n} Lieder',
  '{n} of {total} solved': '{n} von {total} gelöst',
  Solved: 'Gelöst',
  'Exit calendar': 'Kalender verlassen',
  'Melody with piano accompaniment': 'Melodie mit Klavierbegleitung',
  'Listen to the tune with a Gradus harmonization, then isolate the chords or the bass.':
    'Höre die Melodie mit einer Harmonisierung von Gradus. Höre dann die Akkorde oder den Bass einzeln.',
  Melody: 'Melodie',
  Traditional: 'Überliefert',
  'Pattern studies': 'Modellstudien',
  'Corelli, Mozart and Beethoven · score and reduction': 'Corelli, Mozart und Beethoven · Notentext und Reduktion',
  'Classical expansion': 'Klassik-Erweiterung',
  'Bach chorales': 'Bach-Choräle',
  'YouTube excerpts': 'YouTube-Ausschnitte',
  'Romantic listening': 'Romantik',
  'My imports': 'Meine Importe',
  'Selected song': 'Gewählter Titel',
  Selection: 'Auswahl',
  'Practice collection': 'Sammlung auswählen',
  'Classical repertoire and studies': 'Klassisches Repertoire und Etüden',
  '20 selected Sheet Sage passages': '20 ausgewählte Ausschnitte aus Sheet Sage',
  '100 BCMH reductions and 12 complete voice excerpts':
    '100 Reduktionen aus BCMH und 12 Ausschnitte mit vollständiger Stimmführung',
  'All four voices with passing notes': 'Alle vier Stimmen mit Durchgangstönen',
  'Classical and Romantic performances': 'Einspielungen aus Klassik und Romantik',
  'Mixture, altered chords and modulations': 'Dur-Moll-Wechsel, alterierte Akkorde und Modulationen',
  'The searchable Sheet Sage collection': 'Die durchsuchbare Sammlung von Sheet Sage',
  'Packs opened in this tab': 'In diesem Tab geöffnete Sammlungen',
  'Search by title or artist': 'Nach Titel oder Interpret suchen',
  Recording: 'Aufnahme',
  'Performance on YouTube': 'Aufnahme auf YouTube',
  'Original recording': 'Originalaufnahme',
  seconds: 'Sekunden',
  '{n}s excerpt': 'Ausschnitt von {n} s',
  'Replay excerpt': 'Erneut abspielen',
  'Play piano version': 'Klavierfassung abspielen',
  Close: 'Schließen',
  'Open on YouTube': 'Auf YouTube öffnen',
  'Close recording': 'Aufnahme schließen',
  '{n} correct in a row': '{n} richtige Antworten in Folge',
  Puzzle: 'Aufgabe',
  of: 'von',
  Difficulty: 'Schwierigkeit',
  'Play chord {n}': 'Akkord {n} abspielen',
  'Which pattern do you hear?': 'Welches Satzmodell hörst du?',
  'Find the missing chords': 'Welche Akkorde fehlen?',
  'Identify every chord': 'Bestimme alle Akkorde',
  Undo: 'Zurück',
  'Review your chords': 'Deine Akkordfolge',
  'Check answers': 'Antworten prüfen',
  'Which chord is missing?': 'Welcher Akkord fehlt?',
  'Choose a pattern': 'Satzmodell wählen',
  'Choose chord {n} of {total}': 'Akkord {n} von {total} wählen',
  'Choose a chord': 'Akkord wählen',
  Space: 'Leertaste',
  'Play / pause': 'Start / Pause',
  Answer: 'Antwort',
  Enter: 'Eingabe',
  Continue: 'Weiter',
  'Chord {n} has {bass} in the bass and {count} distinct notes.':
    'Bei Akkord {n} hörst du {bass} im Bass und insgesamt {count} verschiedene Töne.',
  'Follow the bass down in steps or in repeating pairs of falling fifths and rising seconds.':
    'Hör auf den absteigenden Bass. Er geht stufenweise abwärts oder wechselt zwischen Quintfall und Sekundanstieg.',
  'Listen for a chain of roots falling by fifths, even when the bass changes direction.':
    'Achte auf die Quintfälle der Grundtöne, auch wenn der Bass die Richtung wechselt.',
  'Listen for two resolutions. The second lands a step lower, usually changing from minor to major.':
    'Hör auf zwei Auflösungen. Die zweite liegt eine Stufe tiefer, meist mit einem Wechsel von Moll nach Dur.',
  'Follow the arrival chords. Each new pair aims a step higher than the last.':
    'Verfolge die Zielakkorde. Jedes neue Paar zielt eine Stufe höher als das vorige.',
  'Listen for a bridge on the dominant. The bass keeps returning to scale degree 5 while the upper parts change.':
    'Achte auf eine Überleitung auf der Dominante. Die fünfte Stufe bleibt im Bass präsent, während die Oberstimmen wechseln.',
  'Sing 6–5–4–3 in the upper voice against 4–3–2–1 in the bass.':
    'Sing die Stufen 6–5–4–3 der Oberstimme zu 4–3–2–1 im Bass.',
  'Listen high for two falling semitones, 1–7 followed by 4–3.':
    'Achte in der Oberstimme auf zwei fallende Halbtonschritte, zuerst 1–7, dann 4–3.',
  'Over a tonic pedal, hear the lowered seventh fall to 6 and the leading tone rise to 1.':
    'Über dem Orgelpunkt auf der Tonika fällt die erniedrigte siebte Stufe zur sechsten. Dann steigt der Leitton zum Grundton.',
  'Follow the minor bass down four notes from the tonic to the dominant.':
    'Verfolge in Moll die vier absteigenden Basstöne von der Tonika zur Dominante.',
  'Listen for a fifth opening into a sixth above each step of a rising bass.':
    'Hör auf den Wechsel von Quinte zu Sexte über jeder Stufe des aufsteigenden Basses.',
  'Half XP': 'Halbe XP',
  'Correct!': 'Richtig!',
  'Skipped · Solution': 'Übersprungen · Lösung',
  'You chose {answer} · Solution': 'Deine Wahl war {answer} · Lösung',
  'See results': 'Ergebnis anzeigen',
  'Next puzzle': 'Nächste Aufgabe',
  'Session complete': 'Runde beendet',
  '{n} of {total} correct': '{n} von {total} richtig',
  'XP earned': 'XP gesammelt',
  'Review missed puzzles': 'Fehler wiederholen',
  'Play again': 'Noch eine Runde',
  'Practice settings': 'Übungseinstellungen',
  'Show chord names under the analysis': 'Akkordnamen unter der Analyse anzeigen',
  'How to play': 'So geht’s',
  'Adaptive raises the level after three unassisted wins. Mistakes bring easier puzzles back.':
    'Im adaptiven Modus steigt der Schwierigkeitsgrad nach drei richtigen Lösungen ohne Tipp. Bei Fehlern werden die Aufgaben wieder leichter.',
  'Only Foundation shows the bass clues.': 'Die Basstöne siehst du nur auf der Einstiegsstufe.',
  'Full analysis starts with every chord blank.': 'Bei der Vollanalyse ist keine einzige Stufe vorgegeben.',
  'Play the excerpt and choose the pattern you hear. Tap a chord to hear it alone.':
    'Hör dir den Ausschnitt an und wähle das passende Satzmodell. Tippe auf einen Akkord, um ihn einzeln zu hören.',
  'Tap any chord to hear it. Fill the highlighted gap. For several gaps, use Undo to revise your choices before checking them.':
    'Tippe auf einen Akkord, um ihn zu hören. Fülle die markierte Lücke. Bei mehreren Lücken kannst du mit „Zurück“ deine Eingaben vor dem Prüfen ändern.',
  'Solve a puzzle for {min}–{max} XP. Hints halve the reward. A miss or skip breaks your streak. Progress is saved in this browser.':
    'Für jede gelöste Aufgabe erhältst du {min}–{max} XP. Mit einem Tipp bekommst du die Hälfte. Eine falsche oder übersprungene Aufgabe beendet deine Serie. Dein Fortschritt bleibt in diesem Browser gespeichert.',
  'Salamander Grand Piano by': 'Salamander Grand Piano von',
  'Samples are repitched and mixed during playback.':
    'Bei der Wiedergabe werden die Samples transponiert und gemischt.',
  'The staves show the four pitches at each chord onset. Select a voice to hear its line.':
    'Die Notensysteme zeigen die vier Töne zu Beginn jedes Akkords. Wähle eine Stimme, um ihren Verlauf zu hören.',
  'The piano also plays the moving notes between these attacks.':
    'Das Klavier spielt auch die Töne zwischen den Akkordwechseln.',
  'This is a four-part harmonic reduction.': 'Du hörst eine vierstimmige harmonische Reduktion.',
  'The piano plays the arpeggios of the opening four bars.':
    'Das Klavier spielt die Arpeggien der ersten vier Takte.',
  'The piano plays a harmonic reduction. The original rhythm and texture may differ.':
    'Das Klavier spielt eine harmonische Reduktion. Rhythmus und Satz können vom Original abweichen.',
  'Hear recording': 'Aufnahme anhören',
  'on YouTube': 'auf YouTube',
  Analysis: 'Analyse',
  'Adapted from annotations by': 'Nach den Analysen von',
  'Original TheoryTab': 'Original bei TheoryTab',
  'Adapted four-part reduction': 'Bearbeitete vierstimmige Reduktion',
  Score: 'Notentext',
  'Piano playback': 'Klavierwiedergabe',
  Reduction: 'Reduktion',
  'Compare the score on piano with the harmonic reduction or its bass line. The key shown is local.':
    'Vergleiche den am Klavier wiedergegebenen Notentext mit der harmonischen Reduktion oder ihrer Basslinie. Angegeben ist die lokale Tonart.',
  'Piano reduction and pattern analysis by Gradus.': 'Klavierauszug und Bestimmung des Satzmodells von Gradus.',
  'Explore The Music Arcade’s Chorale Ear Trainer': 'Zum Choraltrainer von The Music Arcade',
  'Export excerpt as JSON': 'Ausschnitt als JSON exportieren',
  'Classroom view': 'Unterrichtsansicht',
  'Reveal one chord at a time': 'Akkorde einzeln aufdecken',
  'Classroom set': 'Unterrichtsreihe',
  'Use the filtered list or clear it and select excerpts in the order you want. Press Enter for the next excerpt and Shift+Enter to go back.':
    'Übernimm die gefilterte Liste oder hebe die Auswahl auf und wähle die Ausschnitte in der gewünschten Reihenfolge. Mit der Eingabetaste geht es weiter, mit Umschalt+Eingabe zurück.',
  'Imported excerpts are only available in this tab and cannot be linked.':
    'Importierte Ausschnitte sind nur in diesem Tab verfügbar und lassen sich nicht verlinken.',
  'Select all': 'Alle auswählen',
  '{n} selected': '{n} ausgewählt',
  'Open set': 'Reihe öffnen',
  'Classroom link': 'Link zur Unterrichtsreihe',
  'Copy link': 'Link kopieren',
  'Link copied': 'Link kopiert',
  Collection: 'Sammlung',
  'All collections': 'Alle Sammlungen',
  'Search works, composers, or patterns': 'Werke, Komponisten, Satzmodelle',
  'Search repertoire': 'Repertoire durchsuchen',
  Period: 'Epoche',
  'All periods': 'Alle Epochen',
  Baroque: 'Barock',
  Classical: 'Klassik',
  Romantic: 'Romantik',
  Studies: 'Etüden',
  'Search HookTheory': 'HookTheory durchsuchen',
  'Practice selection': 'Auswahl üben',
  'Further listening': 'Weiterhören',
  'Bruckner at Open Music Academy': 'Bruckner bei Open Music Academy',
  excerpts: 'Ausschnitte',
  excerpt: 'Ausschnitt',
  'Details for': 'Details zu',
  'Import excerpts': 'Ausschnitte importieren',
  'Open a Gradus JSON pack for this tab. The file stays on this device. Export an excerpt to see the format.':
    'Öffne eine Gradus-JSON-Datei für diesen Tab. Die Datei bleibt auf deinem Gerät. Exportiere einen Ausschnitt, um das Format zu sehen.',
  'For Sheet Sage HookTheory files, first use the':
    'Für HookTheory-Dateien aus Sheet Sage verwende zuerst den',
  'local converter': 'lokalen Konverter',
  'Added {n} excerpts. Existing IDs were kept.':
    '{n} Ausschnitte hinzugefügt. Bestehende IDs bleiben erhalten.',
  'Added one excerpt. Existing IDs were kept.':
    'Ein Ausschnitt hinzugefügt. Bestehende IDs bleiben erhalten.',
  'Total XP': 'XP insgesamt',
  'Puzzles played': 'Aufgaben',
  Accuracy: 'Trefferquote',
  'Best streak': 'Beste Serie',
  'Adaptive levels': 'Adaptive Stufen',
  'Recent puzzles': 'Letzte Aufgaben',
  'Complete a puzzle to see your results here.': 'Löse eine Aufgabe, um hier deine Ergebnisse zu sehen.',
  'Progress is stored in this browser.': 'Dein Fortschritt bleibt in diesem Browser gespeichert.',
  'Find a song': 'Titel finden',
  'Search {n} titles and turn a passage into a piano puzzle.':
    'Durchsuche {n} Titel und erstelle aus einem Ausschnitt eine Klavieraufgabe.',
  'Song title, artist or composer': 'Titel, Interpret oder Komponist',
  'Search HookTheory songs': 'Titel bei HookTheory suchen',
  'Four Seasons': 'Vier Jahreszeiten',
  'Surprise me': 'Zufallsauswahl',
  'Show more': 'Mehr anzeigen',
  'This searchable snapshot contains {n} piano passages. For songs without a compatible chord passage, open the original TheoryTab.':
    'Diese Sammlung enthält {n} Klavierbeispiele. Gibt es keinen passenden Ausschnitt, kannst du das Original bei TheoryTab öffnen.',
  'Passage from': 'Ausschnitt aus',
  chords: 'Akkorde',
  'Generate puzzle': 'Aufgabe erstellen',
  'View TheoryTab': 'TheoryTab öffnen',
  song: 'Titel',
  songs: 'Titel',
  'Classical picks': 'Klassik-Auswahl',
  'No match. Try a shorter title or an artist’s last name.':
    'Kein Treffer. Versuche es mit einem kürzeren Titel oder einem Nachnamen.',
  'Piano could not load. Press play to retry.':
    'Das Klavier konnte nicht geladen werden. Drücke auf Start, um es erneut zu versuchen.',
  'Playback unavailable. Check your audio settings and try again.':
    'Wiedergabe nicht möglich. Prüfe deine Audioeinstellungen und versuche es erneut.',
  'Local storage is unavailable. Progress will last until you close this tab.':
    'Lokaler Speicher ist nicht verfügbar. Dein Fortschritt bleibt bis zum Schließen dieses Tabs erhalten.',
  'This song passage is unavailable': 'Dieser Ausschnitt ist nicht verfügbar',
  'This excerpt is unavailable': 'Dieser Ausschnitt ist nicht verfügbar',
  'Reload to try again.': 'Lade die Seite erneut.',
  'Could not load the repertoire. Refresh to try again.':
    'Das Repertoire konnte nicht geladen werden. Lade die Seite erneut.',
  'Could not load {file}': '{file} konnte nicht geladen werden',
  'Choose a pack smaller than 4 MB.': 'Wähle eine Datei mit weniger als 4 MB.',
  'All excerpt IDs are already in your repertoire.': 'Alle Ausschnitte sind bereits im Repertoire.',
  'Limit this tab to 500 imported excerpts.': 'Du kannst in diesem Tab bis zu 500 Ausschnitte importieren.',
  'Choose a Gradus pack with up to 500 new pieces.': 'Wähle eine Gradus-Datei mit bis zu 500 neuen Stücken.',
  'Duplicate piece IDs': 'Doppelte Werk-IDs',
  'Invalid piece metadata': 'Ungültige Werkangaben',
  'Invalid source': 'Ungültige Quelle',
  'Invalid recording window': 'Ungültiger Aufnahmezeitraum',
  'Invalid target index': 'Ungültige Position der Lücke',
  'Expected five-note arpeggio': 'Arpeggio mit fünf Tönen erwartet',
  'Excerpts must be at most one minute at normal speed':
    'Bei normalem Tempo darf ein Ausschnitt höchstens eine Minute dauern.',
  'Invalid event': 'Ungültiger Akkord oder Zeitwert',
  'Invalid score notes': 'Ungültiger Notentext',
  'Invalid pedal': 'Ungültiger Orgelpunkt',
  'Missing SATB pitches': 'Tonhöhen der vier Stimmen fehlen',
  'Invalid SATB voicing': 'Ungültiger vierstimmiger Satz',
  'Expected a local key': 'Lokale Tonart erwartet',
  'Expected a Roman numeral': 'Römische Stufenzahl erwartet',
  'Expected four complete voices': 'Vier vollständige Stimmen erwartet',
  'Expected seventh chord': 'Septakkord erwartet',
  'Expected a key such as C major or Bb minor': 'Tonart wie „C major“ oder „Bb minor“ erwartet',
  'Unsupported accidental': 'Unbekanntes Vorzeichen',
  'Invalid JSON file.': 'Ungültige JSON-Datei.',
  'Invalid exercise file.': 'Ungültige Übungsdatei.',
  'Unsupported harmony': 'Nicht unterstützter Akkord',
  'Voicing disagrees with': 'Die Töne passen nicht zu',
}

export let language = 'en'
export function chooseLanguage(link, preference, browser) {
  return (
    [link, preference].find((value) => value === 'en' || value === 'de') ??
    (/^de\b/i.test(browser) ? 'de' : 'en')
  )
}
export function setLanguage(value) {
  language = value === 'de' ? 'de' : 'en'
}
export function t(text, values) {
  const pattern = language === 'de' && Object.hasOwn(de, text) ? de[text] : text
  return values ? pattern.replace(/\{(\w+)\}/g, (_, key) => values[key]) : pattern
}
export const number = (n) => n.toLocaleString(language === 'de' ? 'de-DE' : 'en-US')
export function errorText(error) {
  if (error instanceof SyntaxError) return t('Invalid JSON file.')
  if (error instanceof TypeError) return t('Invalid exercise file.')
  for (const prefix of ['Unsupported harmony', 'Voicing disagrees with']) {
    if (error.message.startsWith(prefix + ' ')) return t(prefix) + error.message.slice(prefix.length)
  }
  return t(error.message)
}

export function pitch(name, lang = language) {
  if (lang !== 'de') return name
  return name.replace(/[A-G][♭♯]*/g, (note) => {
    if (note === 'B♭') return 'B'
    const root = note[0] === 'B' ? 'H' : note[0]
    return (root + note.slice(1).replaceAll('♯', 'is').replaceAll('♭', 'es'))
      .replace(/^Aes/, 'As')
      .replace(/^Ees/, 'Es')
  })
}
export function keyName(key, lang = language) {
  const display = key.replace('b', '♭').replace('#', '♯')
  if (lang !== 'de') return display
  const [root, mode] = display.split(' ')
  const tonic = pitch(root, lang)
  return mode === 'major' ? tonic + '-Dur' : tonic.toLowerCase() + '-Moll'
}
export const pieceTitle = (p, lang = language) => (lang === 'de' ? p.titleDe || germanTitle(p.title) : p.title)
export const workName = (p, lang = language) => (lang === 'de' ? germanWork(p.work) : p.work)
export function composerName(p) {
  if (language === 'de' && p.composer === 'Gradus études') return 'Gradus-Etüden'
  return p.composer === 'Traditional' ? t('Traditional') : p.composer
}
export function explanation(p) {
  if (language !== 'de') return p.explanation
  if (typeof p.explanationDe === 'string') return p.explanationDe
  if (p.id.startsWith('bcmh-')) {
    const bass = p.chords.map((c) => pitch(c.bass)).join(' – ')
    return (
      'Singe die Basslinie ' +
      bass +
      '. Vergleiche bei jedem Akkord den tiefsten Ton mit dem Grundton, um die Umkehrungen zu hören.'
    )
  }
  if (p.id.startsWith('ht-') && p.source?.id === p.id.slice(3)) {
    const roots = p.chords.map((c) => pitch(c.names[0])).join(' – ')
    return 'Hör auf die Basslinie in ' + keyName(p.key) + '. Die Grundtöne der Akkorde sind ' + roots + '.'
  }
  return germanExplanation(p)
}

export function patternName(name, lang = language) {
  if (lang === 'en') {
    if (name === 'Quintfallsequenz') return 'Falling fifths'
    if (name === 'Lamentobass') return 'Lament bass'
    if (name === '5–6-Konsekutive') return 'Rising 5–6'
  }
  return name
}
