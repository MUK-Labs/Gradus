// Translate editorial descriptions. Keep original song titles and attributions.
const titles = {
  'Trio Sonata': 'Triosonate',
  'Prelude in C Major': 'Präludium in C-Dur',
  'Prelude in C Minor': 'Präludium in c-Moll',
  'The Art of Fugue': 'Die Kunst der Fuge',
  'Canon in D': 'Kanon in D-Dur',
  'Sonata Tempest': 'Sturmsonate',
  'Moonlight Sonata': 'Mondscheinsonate',
  'Waltz in C♯ Minor': 'Walzer in cis-Moll',
  'Nocturne in C Minor': 'Nocturne in c-Moll',
  'Waltz of the Flowers': 'Blumenwalzer',
  'The Four Seasons · Winter': 'Die vier Jahreszeiten · Winter',
  'The Four Seasons · Spring': 'Die vier Jahreszeiten · Frühling',
  'The Four Seasons · Summer': 'Die vier Jahreszeiten · Sommer',
  'The Four Seasons · Autumn': 'Die vier Jahreszeiten · Herbst',
}
const numbered = {
  'Piano Sonata': 'Klaviersonate',
  Symphony: 'Sinfonie',
  'Brandenburg Concerto': 'Brandenburgisches Konzert',
  'String Quartet': 'Streichquartett',
  'Piano Concerto': 'Klavierkonzert',
  Gymnopédie: 'Gymnopédie',
}
export function germanTitle(title) {
  if (Object.hasOwn(titles, title)) return titles[title]
  const match = title.match(/^(.+) No\. (\d+)$/)
  if (match && Object.hasOwn(numbered, match[1])) return numbered[match[1]] + ' Nr. ' + match[2]
  return title.replace(/^Harmony Study ([A-Z])$/, 'Harmonieübung $1')
}
export function germanWork(work) {
  return work
    .replace(/\bBars? (\d+)/g, 'T. $1')
    .replace('Pickup to bar', 'Auftakt bis Takt')
    .replace('After the introduction', 'Nach der Einleitung')
    .replace('After HWV', 'Nach HWV')
    .replace('Ground bass variant', 'Variante des Ostinatobasses')
    .replace('Ground bass', 'Ostinatobass')
    .replace('Opening', 'Anfang')
    .replace('Local key', 'Lokale Tonart')
    .replace('Piano reduction', 'Klavierauszug')
    .replace('Sunrise', 'Sonnenaufgang')
    .replace('Continuation', 'Fortsetzung')
    .replace('The Nutcracker', 'Der Nussknacker')
    .replace('Tarnhelm motif', 'Tarnhelm-Motiv')
    .replace(/Act (I+)/, '$1. Akt')
    .replace(/\bNo\. /g, 'Nr. ')
    .replace(/\bK\. /g, 'KV ')
}

const notes = {
  bwv846:
    'Unter dem d-Moll-Septakkord bleibt der Bass auf C und geht dann abwärts zum H. Das H ist die Terz von G7 und führt zurück zum C.',
  'op2-3':
    'Achte auf das F, das den G-Dur-Dreiklang zu G7 erweitert. Es strebt abwärts zum E, während der Bass zum C zurückkehrt.',
  'op34-1':
    'Der Bass geht von As nach Des und steigt dann um eine Stufe zum Es. Jeder Takt beginnt mit dem Grundton des Akkords.',
  rigoletto:
    'Beim letzten Akkord bleibt das Fis im Bass liegen. Der H-Dur-Dreiklang steht dadurch in der zweiten Umkehrung.',
  k283: 'Derselbe Dominantseptakkord erklingt zweimal. Achte darauf, wie der Bass vom A zum Fis absteigt und dann zum G führt.',
  k525: 'Der e-Moll-Septakkord über G bereitet die Dominante vor. Die Phrase endet auf A-Dur, also mit einem Halbschluss.',
  k492: 'Über dem F lösen sich Quarte und Sexte in die Dominante auf. Dann steigt der Bass zum G, statt zum B zurückzukehren.',
  k550: 'Unter A–C–Es–G bleibt das G im Bass liegen. Dann geht der Bass abwärts zum Leitton Fis. Beide Dominantakkorde haben den Grundton D.',
  pathetique:
    'Die Grundtöne C, F und B folgen einander im Quintfall. Das As im Bass zeigt die erste Umkehrung des f-Moll-Septakkords an.',
  k282: 'A–C–Es über C weist nach B-Dur. Später führt das aufgelöste E zum F, während die Septime von C7 vom B zum As fällt.',
  pachelbel:
    'Die ersten drei Akkordpaare wiederholen dieselbe Quintbewegung jeweils eine Stufe tiefer. Die letzten beiden Akkorde führen den Bass zum Anfang zurück.',
  passacaglia:
    'Verfolge die Grundtöne G–C–F–B–Es–A–D–G. Die Umkehrungen verkleinern die Basssprünge, während die Grundtöne weiter in Quinten fallen.',
  k545: 'Die Grundtöne fallen jeweils um eine diatonische Quinte. Durch wechselnde Umkehrungen bewegt sich der Bass in kleineren Schritten.',
  bwv1047:
    'Im e-Moll-Septakkord erklingt ein H. Achte auf das Cis in der folgenden Dominante, bevor d-Moll zurückkehrt.',
  'study-a':
    'Mit F im Bass steht d-Moll in der ersten Umkehrung. D und F bleiben im G7 liegen. Das F löst sich dann abwärts zum E auf.',
  'study-b':
    'Der Bass hält das G, während sich die Oberstimmen auflösen. Statt des erwarteten C-Dur-Akkords erklingt a-Moll.',
  'study-c':
    'Das Gis in E7 führt zum A. Dadurch klingt a-Moll kurz wie die Tonika. D7 führt zurück nach G-Dur.',
  quintfall:
    'Verfolge die Quintfälle der Grundtöne. Die verminderte Quinte von F nach H hält die Sequenz in C-Dur.',
  fonte: 'Cis steigt zum D, dann H zum C. Die erste Kadenz in Moll wiederholt sich eine Stufe tiefer in Dur.',
  monte: 'H steigt zum C und Cis zum D. Jeder Leitton führt zu einer neuen lokalen Tonika eine Stufe höher.',
  romanesca:
    'Der Bass geht sechs Schritte abwärts. Der Wechsel zwischen Grundstellung und erster Umkehrung ergibt die schrittweise Romanesca.',
  fonte2: 'G7 löst sich nach c-Moll auf. Eine Stufe tiefer führt F7 mit derselben Wendung nach B-Dur.',
  monte2:
    'Das erste Akkordpaar macht G zur vorübergehenden Tonika. Das zweite wiederholt die Wendung eine Stufe höher auf A.',
  'rom-strauss-dur-moll':
    'Die leere Quinte lässt Dur und Moll offen. Das E macht C-Dur hörbar und sinkt dann zum Es, während C und G liegen bleiben.',
  'rom-strauss-mollsubdominante':
    'Der Bass bleibt auf F, während A zum As sinkt. D–F–As–C ist aus c-Moll entlehnt. Der Ausschnitt endet mit C-Dur über G.',
  'rom-tschaikowsky-blumenwalzer':
    'Durch das B entsteht ein verminderter Septakkord auf dem Leitton. Das D bleibt als Orgelpunkt unter dem Akkord liegen.',
  'rom-brahms-sinfonie3':
    'Achte auf das As in den verminderten Septakkorden über dem Orgelpunkt C. Beim letzten verminderten Dreiklang fehlt die Septime.',
  'rom-wagner-tarnhelm':
    'Gis-Moll und e-Moll haben das H gemeinsam. Es verbindet zwei Mollakkorde im Abstand einer großen Terz. Der Schlussklang H–Fis hat keine Terz.',
  'rom-schubert-wegweiser':
    'Über dem liegenden Es im Bass wird Fis–A–C zu G–A–Cis. Die übermäßige Sexte Es–Cis löst sich nach außen in die Oktave D–D auf.',
  'rom-schumann-sommermorgen':
    'Ges und E streben nach außen zum F. Das Cis steigt zum D, wenn über F der kadenzierende Quartsextakkord erklingt.',
  'rom-schumann-wanderer':
    'E-Dur über Gis ist zugleich V⁶ in A-Dur und I⁶ in E-Dur. Das Dis in H7 festigt die neue Tonart.',
  'rom-schubert-kriegers-ahnung':
    'Die Phrase in c-Moll hält auf G-Dur inne. Die nächste Phrase beginnt unmittelbar in As-Dur, ohne gemeinsamen Umdeutungsakkord.',
  'rom-schubert-liebesbotschaft':
    'Die ersten verminderten Septakkorde erklingen über E. Der Orgelpunkt wechselt dann zum C, das unter dem neuen Dominantseptakkord liegen bleibt.',
  'rom-beethoven-op110':
    'Des-Moll über Fes lässt sich als cis-Moll über E umdeuten. Als vi⁶ führt dieser Akkord nach E-Dur.',
  'rom-schubert-fruehlingssehnsucht':
    'Es7 über G wirkt zunächst als neapolitanischer Septakkord in d-Moll, dann als V⁶₅ in as-Moll. Der Ausschnitt endet auf der neuen Dominante.',
  'satb-01-bwv269':
    'Nach zwei Durchgangsakkorden in Umkehrung kehrt die Tonika über G zurück. Das abschließende D-Dur lässt die Phrase offen.',
  'satb-02-bwv184-5':
    'Der Dominantseptakkord führt zunächst nach h-Moll. Beim zweiten Anlauf löst sich die Dominante nach D-Dur auf.',
  'satb-03-bwv267':
    'Achte zuerst auf die Septime der Dominante. Vor der Kadenz kommt auch zum a-Moll-Dreiklang eine Septime hinzu.',
  'satb-04-bwv153-1':
    'Der Leitton Gis weist immer wieder zum A. Achte darauf, wie oft im Bass ein anderer Ton als der Grundton erklingt.',
  'satb-05-bwv17-7':
    'Die Septime von E7 fällt im Bass vom D zum Cis. Die Tonika kehrt dadurch in der ersten Umkehrung zurück.',
  'satb-06-bwv281': 'Das Es im Bass ist die Septime von F7. Es sinkt zum D, der Terz des B-Dur-Dreiklangs.',
  'satb-07-bwv302': 'Das Gis im E-Dur-Dreiklang strebt zum A. Die zusätzliche Septime verstärkt diesen Zug.',
  'satb-08-bwv248-12-2':
    'Die erste Kadenz steht in G-Dur. Beim Übergang nach D-Dur wird das G im Bass zur Septime von A7.',
  'satb-09-bwv40-8':
    'F-Moll ist zugleich die vi. Stufe in As-Dur. Beim folgenden verminderten Dreiklang liegt die Quinte Des im Bass.',
  'satb-10-bwv145-5':
    'H-Dur ist zuerst die IV. Stufe in fis-Moll und wird dann zur lokalen Tonika. Achte auf das Dis bei der Rückkehr des H-Dur-Akkords.',
  'satb-11-bwv277':
    'Das d-Moll des Anfangs wird zur iv. Stufe in a-Moll. Am Ende macht das Cis aus der Molltonika einen Durdreiklang.',
  'satb-12-bwv351':
    'Es und Cis umspielen die Dominante D. Gegen Ende ist Cis der Grundton eines verminderten Septakkords, der zum D führt.',
}
export const germanExplanation = (p) => (Object.hasOwn(notes, p.id) ? notes[p.id] : p.explanation)
