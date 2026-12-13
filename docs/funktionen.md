# SoMi – Funktionen (Version 0.5.11, Stand 13.11.2026)

Hinweis: Die Abschnitte unten beschreiben den Stand ab 0.4.10. Neuere Änderungen stehen im folgenden Abschnitt und in `AENDERUNGEN.md`. Weicht der Code ab, gilt der Code.

## Neu in 0.6.9 (29.11.2026)
- **Kriterien-Spalten:** Übersicht und Notenliste zeigen den Schnitt je Kriterium. ↗/↘ = besser/schwächer geworden (neuere gegen ältere Hälfte der Einträge, ab 4 Einträgen, Unterschied ab einem Drittel Note).
- **Rückmeldung** auf der Kürzel-Seite und im PDF pro Kürzel: Stärken (Kriterien deutlich besser als der eigene Schnitt oder ab 1,8, mit Ankertext „gut“), Entwicklungsfelder (deutlich schwächer oder ab 3,7, mit nächstem Ziel aus dem Anker), Tendenz insgesamt. Nicht bei Förderplanzielen.

## Neu in 0.6.6 (29.11.2026)
- **Studientage:** Lerngruppe → „+ Studientag“. Kürzel antippen = Aufgaben abgegeben (✓). Titel und Datum unter „Bearbeiten“. Liegt bei den Rückläufen (Art „Studientag“), zählt nicht zur Note, erscheint nicht als Hinweis auf „Heute“. Steht im PDF pro Kürzel und in der Notenliste. Beim Import alter Noten wird eine Spalte „Studientag“ übernommen.
- **Arbeitsorte (ab 0.6.10, nur Mathe):** Lerngruppe → Erfassen → „Arbeitsorte“. Oben Ort wählen (Flur, Treppenhaus, Bibliothek, Sofa, Stehpult, Kopfhörer), dann Kürzel antippen. „Klasse“ holt zurück. Danach „✗ klappt nicht“ wählen und antippen, bei wem es nicht geklappt hat. Jede Kachel zeigt unten, wo es früher nicht geklappt hat (z. B. „✗ Fl2“), über alle Lerngruppen. Ist der gewählte Ort darunter, ist die Kachel gestrichelt gelb, beim Zuweisen kommt ein Hinweis. Ein Eintrag je Lerngruppe und Tag (Datum oben änderbar), „Übersicht“ zeigt frühere Tage mit Name, Kürzel und Ort je Kind (ab 0.6.11). „Orte anpassen“: umbenennen, Kurzform, ausschalten (bleibt im Verlauf lesbar), neue Orte (max. 12). Kürzel-Seite: Karte „Arbeitsorte“. Zählt nicht zur Note, nicht im PDF. Daten: `db.ao`, `db.orte`, geprüft mit `okAo`/`okOrte`.
- **PDF pro Kürzel:** eigener Abschnitt für gesonderte Leistungen (Präsentation, Mappe, Heft, Übung bzw. punktuelle Überprüfungen).

## Neu in 0.6.4 (29.11.2026)
- **Alte Noten einfügen** (Lerngruppe → Leistungen und Listen): Tabelle kopieren und einfügen oder CSV wählen. Eine Zeile je Kind (erste Spalte Vorname, Kürzel oder Nummer), eine Spalte je Datum oder Leistung. Zuordnung über Namensliste, Kürzel oder Reihenfolge. Arten: SoMi „Übernommene Note“ oder ein Kriterium, Klassenarbeit/Prüfung nur mit Note, Präsentation, Portfolio/Heft, punktuelle Überprüfung, im Sport nur Stundenstatus. Datum aus der Überschrift (Jahr aus dem Schuljahr). Spalte ohne Überschrift mit p/m = Tendenz zur Spalte davor. Kürzel wie f, na, v: gefehlt bzw. sportunfähig (änderbar). Doppelte werden übersprungen. Ab 0.6.5 zeigt „Kontrolle ›“ vorher alle erkannten Noten als Tabelle Kürzel × Spalten; erst „Übernehmen“ speichert.
- **Notenliste (PDF)** (Lerngruppe → Auswerten): immer eine Seite A4 hoch (ab 0.6.8; Schrift und Spalten werden bei Bedarf kleiner, Hinweis bei sehr kleiner Schrift), Einzelnoten je Überprüfung und gesonderter Leistung (Schalter), leere Spalten zum Eintragen, Namen nur per Schalter. Dieselbe Karte steht weiter in der Übersicht.

## Neu in 0.6.2 (29.11.2026)
- **Praktische Prüfungen Sport** (ersetzen das Anlegen schriftlicher Überprüfungen): Lerngruppe → „Praktische Prüfungen“ → „+ Praktische Prüfung“. Titel, Datum, 1 bis 6 Kriterien mit Gewicht 1× bis 5×. Bewerten: pro Kürzel jedes Kriterium vierstufig, fehlt / holt nach. Note = gewichteter Schnitt der Notenwerte der Stufen, gerundet wie der Notenvorschlag, erst wenn alle Kriterien bewertet sind. Zählt im Gesamtvorschlag mit dem Anteil unter Einstellungen → Noten berechnen (Sport Start 30 %, 10 bis 60 %). Ältere schriftliche Überprüfungen bleiben gültig. Gespeichert in `db.ka` mit `pk=[{id,t,w}]`, Ergebnis `r[sid].v`.
- **Ab 0.6.3:** Gruppen (Riegen) wie bei punktuellen Überprüfungen (`a.rg`, `rgOk`). Neue Prüfungen übernehmen die Gruppen der letzten Prüfung mit Gruppen.

## Neu in 0.6.1 (29.11.2026)
- **Stunden:** Lerngruppe → Auswerten → „Stunden“: alle Tage mit Einträgen im gewählten Zeitraum, neueste zuerst, mit Kurzinfo. Eine Stunde (Lerngruppe + Datum) zeigt eine Tabelle Kürzel × Kriterien (Stufen, Förderplanziele in Spalte „Ziele“), Störungen (Anzahl, Notizen nur bei „Noten zeigen“), Stichworte, „ohne Eintrag“ und Leistungen an diesem Tag; Sport zusätzlich Stundenstatus und ohne Schulplaner. Nur ansehen (Nicks Wahl), Zeile antippen öffnet die Kürzel-Seite. „nicht anwesend“ in der Mathe-Runde wird nicht gespeichert. Erreichbar auch über „Zusammenfassung“ am Ende von Runde und Stundenstatus.
- **Auswertung einer Überprüfung:** beste und schwächste Note, Punktspanne, Schnitt in %, Anteil Note 5/6; Klassenarbeit Mathe: Hinweis, wenn mehr als ein Drittel unter ausreichend liegt (ohne Paragrafen, die APO-S I enthält dazu keine Regel); punktuelle Überprüfungen: Schnitt und Spanne je Gruppe. Karte „PDF“ erzeugt ein A4-PDF der Überprüfung.

## Neu in 0.5.9 bis 0.5.11 (Durchsicht 13.11.2026)
- **Speicher:** Daten in IndexedDB (Schlüssel `somi-v1` bzw. `somi-beta` im Objektspeicher `h`), nicht mehr im localStorage. Alte Daten werden beim ersten Start umgezogen. Einstellungen → Sperre und Daten zeigen die Datenmenge.
- **Zurücklegen statt Löschen:** Einträge, die die Prüfung nicht bestehen, landen in `db.quar` und kommen zurück, sobald sie wieder gültig sind.
- **Sperre:** Beim Sperren verlassen Schlüssel, Noten und Namen den Arbeitsspeicher. „Vergessen?“ löscht nur nach Eintippen von LÖSCHEN.
- **Namens-Warnung** nur, wenn ein Wort aus der eigenen Namensliste vorkommt.
- **Erfassen** immer in normaler Schriftgröße. Einzeln bewerten mit Nummern-Kacheln; LE-Kürzel mit Förderplanzielen führen zur Zielbewertung. Sichtschutz zeigt auf den Knöpfen ++ + o − statt Notenwerten. iPad: größere Knöpfe und Sprungleiste.
- **Punkte eintragen** als Vollbild mit eigenem Ziffernfeld.
- **Lerngruppe** in Abschnitten; **Einstellungen** mit Unterseiten „Sperre und Daten“ und „Noten berechnen“; **PDF der Lerngruppe** in der Übersicht.
- **Tests:** `tests/rauchtest.js` und `tests/bildschirmtest.js` (Bilder in `tests/bilder/`, nicht im Repo).

Quelldatei: `quelle/somi.html`. Eine einzelne Datei, offline im Browser, für iPad, Handy und PC.

## Bereiche
- **Heute (ab 0.5.5):** Kopf in einer Zeile (Logo, Heute, Datum). Eine Zeile pro aktiver Lerngruppe: Name (tippen öffnet die Gruppe) mit Zusatzinfo „x noch ohne Eintrag“ (Kinder ohne Beobachtung im laufenden Halbjahr), rechts zwei Knöpfe: Mathe „Runde“ und „Einzeln“, Sport „Status“ (Stundenstatus) und „Runde“. Auf dem iPad quer zwei Spalten. Beispielgruppen erscheinen hier nur, solange es keine eigenen aktiven Gruppen gibt. Darunter offene Rückläufe als einzeilige Zeilen. Hinweise nur bei Bedarf: Einrichtung, Sicherung fällig (einzeilig, nach 3 Tagen), abgelaufene Aufbewahrungsfristen. Mit bis zu 6 Gruppen und einem Rücklauf passt alles ohne Scrollen aufs iPhone SE. Keine Zähler und kein Versionstext mehr (Version steht in den Einstellungen).
- **Lerngruppen:** anlegen mit Fach (Mathe, Sport), Klasse und Kurs (ohne, E, G). Archiv eingeklappt.
- **Lerngruppe:** Schüler:innen per Kürzel hinzufügen (Vorschlag: nächste freie Nummer, z. B. 7B-03), aus den Klassenlisten wählen (ab 0.4.9, alle Klassen), archivieren, wieder aktivieren, löschen (nur archiviert, vor Fristende mit doppelter Rückfrage).
- **Schüler:in:** Symbol, Profil (Regel, Nachteilsausgleich mit Freitext, zieldifferent mit Schalter „Note im Zeugnis“), aus der Gruppe entfernen mit Rückgängig.
- **Einstellungen:** Erscheinungsbild, Schriftgröße, App-Sperre, Sicherung speichern und laden, Beispielklasse, Aufbewahrung, Datenschutz.

## Sonstige Mitarbeit Mathe (ab 0.2)
- **Erfassen:** Kriterium wählen (SILP Mathe 4.2: Qualität der Beiträge, Kontinuität, Selbstständigkeit, Kooperation, Fachsprache, Werkzeuge, Präsentation, Portfolio/Heft, Schriftliche Übung; Hausaufgaben/LZ-Aufgaben nur, wenn in den Einstellungen eingeschaltet). Ankertexte „gut“ und „ausreichend“ aufklappbar. Ein oder mehrere Kürzel antippen, dann Note tippen (1+ bis 6). Die Notentasten bleiben beim Scrollen unten sichtbar. Optional Stichwort, Datum (auch nachträglich), Schalter „nur Rückmeldung“ (zählt nicht). Die App merkt sich das letzte Kriterium pro Gruppe. Haken auf dem Kürzel: heute schon in diesem Kriterium erfasst. Rückgängig über den Hinweis.
- **Übersicht pro Lerngruppe:** Halbjahr (ab 1.8. bzw. 1.2.), Schuljahr oder alles. Pro Kürzel: Zahl der zählenden Noten (+ Rückmeldungen), Durchschnitt, Verlauf der letzten 6 Noten, letzter Eintrag; rot, wenn seit 2 Wochen kein Eintrag.
- **Zeitraum (ab 0.5.13):** Halbjahr, Schuljahr, Alles oder „Ab …“ mit frei wählbarem Stichtag. Die Wahl gilt gleich für Übersicht, Kürzel-Seite (Einträge, Notenvorschlag, Klassenarbeiten-Schnitt, Störungen) und beide PDFs.
- **Runde fortsetzen (ab 0.5.13):** Öffnest du „Ganze Klasse“ am selben Tag erneut (z. B. weil iOS die App beendet hat), sind die heutigen Einträge markiert und SoMi macht hinter dem letzten bewerteten Kürzel weiter. „Neue Runde“ beginnt bewusst von vorn.
- **Kürzel-Seite:** alle Einträge der Gruppe mit Datum, Kriterium, Note und Stichwort; Durchschnitt je Kriterium; „zählt“/„zählt nicht“ umschalten; löschen mit Rückgängig.
- **Sichtschutz:** Noten sind nach jedem Start verborgen (●●). „Noten zeigen“ blendet sie ein, bis du sie wieder verbirgst oder SoMi neu startest. Beim Erfassen nennt der Hinweis die Note nur, wenn Noten gezeigt werden.
- **Hinweis „Seit 2 Wochen ohne Eintrag“** beim Erfassen.
- Sport: Noten kommen in Version 0.5.

### Zwei Wege zum Erfassen (ab 0.2.1, Runde ab 0.2.2)
- **Eine Bewertung pro Stunde (ab 0.6.12, Standard):** Runde („Ganze Klasse“) und „Einzeln“ in Mathe und Sport zeigen nur „Sonstige Mitarbeit“ (`som` bzw. `sos`). In der Runde speichert ein Tippen und geht weiter, „Weiter“ überspringt ohne Eintrag, ‹ zurück und neu tippen ersetzt. Störung und im Sport Status/„o. Planer“ vorher tippen. Gewicht Start 3× (Sport 5×), alte Einträge der einzelnen Kriterien zählen weiter. Notenvorschlag ab 3 Einträgen mit Sonstiger Mitarbeit (sonst 3 in 2 Kriterien). Einstellungen → Noten berechnen → „Einzelne Kriterien bewerten“ (`db.rvoll`) holt die Runde wie bis 0.6.11 zurück. Kinder mit Förderplanzielen unverändert. Datenübernahme prüft `node tests/datenuebernahme.js`.
- **Ganze Klasse nacheinander:** Zuerst „Was hast du heute beobachtet?“: ein oder mehrere Kriterien antippen (die letzte Auswahl ist vorbelegt), dann „Runde starten“. Ab 0.4.2 zeigt die App pro Kürzel alles auf einem Bildschirm: jedes gewählte Kriterium mit seinen vier Stufen, darunter immer Arbeitsverhalten und Sozialverhalten (+ / ○ / −). Dann „Weiter ›“.
  - Tippen speichert sofort; eine andere Stufe ersetzt sie, nochmal tippen nimmt sie zurück. Nicht Beobachtetes leer lassen.
  - „nicht anwesend“: das ganze Kürzel überspringen, Getipptes wird entfernt.
  - „‹ Zurück“ zeigt das vorige Kürzel mit seiner Auswahl. „Kriterien ändern“ führt zurück zur Auswahl.
  - Stichwort: gilt für alles, was du danach bei diesem Kind tippst; bei „Weiter“ auch für vorher Getipptes ohne Stichwort.
- **Einzeln bewerten:** Kürzel-Kacheln antippen (auch mehrere), dann Note. Wie in 0.2.0.

## Sport: Stundenstatus (ab 0.2.2)
- Runde durch die Gruppe: aktiv, ohne Sportsachen, sportunfähig, nicht anwesend. „Alle übrigen: aktiv“ füllt den Rest. Pro Tag ein Status je Kürzel; erneutes Tippen ersetzt ihn.
- **Sport-Runde mit Status (ab 0.5.8):** „Runde“ bzw. „Ganze Klasse“ zeigt pro Kürzel oben den Status (aktiv vorausgewählt, o. Sachen, unfähig, nicht da), darunter die Kriterien-Matrix, unten „⚠ Störung“, „o. Planer“ und „Weiter ›“. Ohne Tippen wird bei „Weiter“ „aktiv“ gespeichert. „nicht da“ speichert und geht weiter; eine Stufe tippen setzt das Kind wieder auf aktiv. Zurück über ‹ neben dem Zähler. Status und Bewertung landen in denselben Daten wie bisher (`db.att`, `db.obs`). Der reine Status-Durchgang („Status“) bleibt für Stunden ohne Bewertung.
- Übersicht pro Halbjahr/Schuljahr: Anzahl je Status, ab 3 markiert.
- Daten: `db.att = [{id,gid,sid,d,st,upd}]`, geprüft mit `okAtt`, in Sicherung und Import enthalten.

## Stufen und Notenvorschlag (ab 0.2.4)
- Beobachtungen in 4 Stufen: ++ übertroffen, + erfüllt (SILP-Anker „gut“), o teilweise, − kaum erfüllt (Anker „ausreichend“ nicht erreicht); unter jedem Knopf klein der Notenwert. Notenvorschlag erst ab 3 zählenden Beobachtungen in mind. 2 Kriterien. Notenvorschlag: Mittel je Kriterium, dann gewichtet (1×–3×, Einstellungen). Gespeichert als `o.s` ("4" bis "1"); alte Einträge mit Note `o.n` bleiben gültig.
- Umrechnung: jede Stufe hat einen Notenwert (Standard 1 / 2 / 3,5 / 5, Einstellungen → „Umrechnung Stufen → Note“, gespeichert als `db.stw`). Der Mittelwert der zählenden Einträge wird auf Drittel gerundet: 2,33 → 2−, 2,67 → 3+; genau in der Mitte zugunsten der Schüler:innen.
- Übersicht und Kürzel-Seite zeigen den Notenvorschlag, verborgen durch den Sichtschutz.

## Klassenarbeiten Mathe (ab 0.3)
- In der Lerngruppe „Klassenarbeiten“: anlegen mit Titel, Datum, Höchstpunktzahl und Notenschlüssel (vorbelegt nach Kurs der Gruppe, pro Arbeit änderbar).
- Punkte eintragen Kürzel für Kürzel: Zahl tippen, Enter oder „Speichern und weiter“. Halbe Punkte mit Komma. „nicht mitgeschrieben“ und „schreibt nach“ statt Punkten. Tippen auf eine Zeile der Tabelle springt zu diesem Kürzel.
- Notenschlüssel nach SILP Mathe 4.3 (Mindestprozent für 1 bis 5): ohne Kurs 85/70/55/40/20, E- und G-Kurs 87/73/59/45/18. Mindestpunkte auf halbe Punkte gerundet. Tendenz + und −: jede Note in drei gleich große Punktbereiche geteilt (nicht im SILP; abschaltbar unter Einstellungen → Klassenarbeiten, `db.kaTend`).
- Profil Nachteilsausgleich: Schalter „gewährt“ plus kurzer Vermerk je Arbeit. Profil zieldifferent: eigene Höchstpunktzahl je Kürzel (angepasste Arbeit), gleicher Prozentschlüssel.
- Notenspiegel (ganze Noten) und Schnitt, verborgen durch den Sichtschutz, ebenso Punkte und Noten in der Tabelle.
- Ab 0.3.3 auch in Sport als „Schriftliche Überprüfungen“ (ohne Gesamtvorschlag bis Version 0.5).
- Gesamtvorschlag: Anteil schriftlich je Fach einstellbar (`db.kaw`, 20 bis 70 %, Standard Mathe 60 % nach SILP, Sport 20 %), Rest Sonstige Mitarbeit. Mit + und −, ins Zeugnis kommt eine ganze Note. Erscheint in der Übersicht (Spalten SoMi, KA, Gesamt, sobald es im Zeitraum eine Arbeit gibt) und auf der Kürzel-Seite. Nur wenn beides vorliegt.
- Daten: `db.ka = [{id,gid,t,d,max,sk,r:{sid:{p,st,mx,na,nat}},upd}]`, geprüft mit `okKa`, in Sicherung und Import enthalten. Die Beispielklasse hat eine fiktive Arbeit.

## Sport: Sonstige Leistungen (ab 0.4.6)
- Kriterien nach SILP Sport Kap. 3 (Stand 03/2021): Motorik, Wissen, Sozialverhalten, Arbeitsverhalten. Ankertexte angelehnt, nicht wörtlich.
- Gewicht-Vorschlag 5 : 1 : 2 : 2 (= 50/10/20/20 %), in Einstellungen 1× bis 5× änderbar.
- Erfassen mit Umschalter Status / Ganze Klasse / Einzeln. Übersicht Sonstige Leistungen und Übersicht Stundenstatus getrennt.

## Sport: Punktuelle Überprüfungen (ab 0.5.0)
- In der Sport-Gruppe „Punktuelle Überprüfungen“. Anlegen mit Titel, Datum, Art (Demonstration, Motorischer Test, Aufwärmen gestalten, Sportabzeichen, Bundesjugendspiele, Sonstiges) und Bereich (Motorik, Wissen, Sozialverhalten, Arbeitsverhalten; Standard Motorik).
- Je Kürzel direkt eine Note 1+ bis 6, oder „fehlt“ / „holt nach“. Die Note zählt als Eintrag im gewählten Bereich der Sonstigen Leistungen (kein eigenes Gewicht).
- Gruppen (Riegen): „Einteilen“ ordnet jedem Kürzel Gruppe 1 bis 6 zu. Oben „Alle / Gr. 1 / Gr. 2 …“ wählt, wer beim Eintragen drankommt; am Ende „Weiter mit Gruppe …“. Eine neue Überprüfung übernimmt die Gruppen der letzten.
- Eintragen (ab 0.5.1) ist ein Vollbild-Schritt ohne Menüleiste und passt ohne Scrollen auf alle iPhones (gilt auch für Präsentation und Heft). Die Übersichtsseite zeigt Gruppen, „Einteilen“, Notenspiegel und Tabelle.
- Gespeichert in db.ka mit k:"pue", b (Bereich), art, rg {Kürzel-ID: Gruppe}. Geprüft in okKa/okRg.

## PDF pro Kürzel (ab 0.5.2)
- Seite eines Kürzels in einer Lerngruppe → Karte „PDF“: Zeitraum wählen, optional „Name ins PDF“ (nur wenn ein Name hinterlegt ist), „PDF erstellen“.
- Inhalt: Kürzel, Lerngruppe, Zeitraum, Profil, ggf. Nachteilsausgleich; Kriterien mit Anzahl, Schnitt, Gewicht; Notenvorschlag; alle Einträge mit Datum und Stichwort; Klassenarbeiten/schriftliche Überprüfungen mit Punkten, Note, NA-Vermerk, Gesamtvorschlag; Sport: Stundenstatus; Störungen mit Notiz.
- SoMi baut die PDF selbst (Helvetica, Pdf-Klasse aus Pfad). Auf dem iPad öffnet sich das Teilen-Fenster („In Dateien sichern“, „Drucken“), sonst Download. Fußzeile „vertraulich“.

## Förderplanziele LE (ab 0.5.3)
- Nur bei Profil „zieldifferent (LE)“: auf der Seite des Kürzels unter „Förderplanziele <Fach>“ 2 bis 4 Ziele (höchstens 120 Zeichen, ohne Diagnosen). Gespeichert in s.lez {Fach: [{id,t}]}, geprüft mit okLez.
- Runde: Für dieses Kürzel Zeilen je Ziel statt der Kriterien. Eintrag k:"lez", z = Ziel-ID. Einzeln bewerten bietet keine Ziele; auf der Seite des Kürzels „Ziele für … bewerten“ öffnet die Runde bei diesem Kürzel.
- Zählt: nur die Ziel-Einträge (zaehl). Notenvorschlag ab 3 Einträgen in 2 Zielen, Ziele gleich gewichtet. „Note im Zeugnis“ aus → kein Vorschlag, Übersicht zeigt „Bericht“.
- Textbaustein je Ziel aus dem Schnitt der Stufen: ab 3,5 „sicher erreicht“, ab 2,75 „erreicht“, ab 1,75 „teilweise erreicht“, sonst „noch nicht erreicht“. Auf der Seite und im PDF.
- Ziel löschen: Einträge bleiben, zählen aber nicht mehr.
- Ab 0.5.4: Schalter „Nach Förderplanzielen bewerten“ je Fach. Aus (s.lezAus enthält das Fach): Kürzel wird wie alle anderen nach den Kriterien bewertet, Ziele bleiben gespeichert.

## Erfassen auf dem iPhone (ab 0.4.5, Matrix ab 0.4.6, volle Höhe ab 0.4.8)
- Die Erfassen-Seiten füllen genau den Bildschirm und scrollen nie. Getestet bei 375 × 548 (iPhone SE im Safari-Tab), 390 × 664 und 430 × 740. Bei „Einzeln“ mit großer Klasse scrollt nur die Kürzel-Liste.
- Runde als Matrix: oben einmal die Stufen, links die Kriterien, Knöpfe zeigen den Notenwert. Fragezeichen am Kriterium öffnet Hinweis und Ankertexte.
- Runde und Stundenstatus passen ohne Scrollen auf ein iPhone (Safari, 390 × 664). Kopf in einer Zeile, Menüleiste unten beim Erfassen aus (zurück über ‹).
- In der Runde keine Hinweise und Ankertexte. Die stehen weiter bei „Einzeln bewerten“. Stichwort und Datum stehen unter den Knöpfen. „Nur Rückmeldung“ gibt es ab 0.4.7 nicht mehr: Jeder neue Eintrag zählt.

## Kriterien und Runde (ab 0.4.3)
- Runde „Ganze Klasse nacheinander“ ohne Kriterienwahl: pro Kürzel immer Qualität der Beiträge, Beteiligung (SILP: Kontinuität), Selbstständigkeit, Kooperation; dazu Werkzeuge und Hausaufgaben, wenn unter Einstellungen eingeschaltet (`db.werkz`, `db.hausa`). Darunter der Knopf „massive Unterrichtsstörung“. Dann „Weiter ›“.
- Fachsprache und Kontinuität als eigene Kriterien entfallen bzw. heißen jetzt „Beteiligung“; alte Einträge zählen weiter. Fachsprache gehört ab 0.4.4 zur Qualität (Hinweis und Anker). „Werkzeuge“ (SILP: Geodreieck, Zirkel, Taschenrechner, GeoGebra, Tabellenkalkulation) ist zuschaltbar.
- Gewicht: Qualität standardmäßig 2× (`KGW0`), alles andere 1×, unter Einstellungen änderbar.

## Präsentation, Heft, Übung (ab 0.4.3)
- In der Mathe-Lerngruppe „Präsentation, Heft, Übung“: anlegen wie eine Klassenarbeit, Art Präsentation, Portfolio/Heft oder Schriftliche Übung.
- Präsentation, Portfolio/Heft: je Kürzel direkt eine Note (1+ bis 6), „fehlt“, „holt nach“. Schriftliche Übung: Punkte mit Notenschlüssel wie Klassenarbeiten.
- Zählen zur Sonstigen Mitarbeit als ihr Kriterium (Gewicht unter Einstellungen), nicht zu den Klassenarbeiten. Erscheinen in Übersicht und Kürzel-Seite als „gesondert“.
- Daten: in `db.ka` mit Feld `k` (praes, port, sue); bei praes/port ohne `max`/`sk`, Ergebnis `r[sid].n`. Geprüft mit `okKa`.

## Massive Unterrichtsstörungen (ab 0.4.3)
- Knopf in der Runde (Mathe), beim Einzeln-Bewerten und im Stundenstatus (Sport). Notiz ist Pflicht (ab 0.4.4): Der Knopf fragt „Was ist passiert?“, ohne Text wird nichts gespeichert. Zählt nicht zur Note.
- Spalte „Stör.“ in den Übersichten, Liste auf der Kürzel-Seite (löschen mit Rückgängig), verborgen durch den Sichtschutz.
- Daten: `db.asv` mit `m:"stoer"`, `v:"-"`. Einträge zu Arbeits-/Sozialverhalten aus 0.4.0–0.4.2 bleiben lesbar und löschbar.

## Rücklauf-Listen (ab 0.4.1)
- In der Lerngruppe „Rückläufe“: Liste anlegen mit Titel, Art (Unterschrift, Geld, Formular), Betrag pro Kind (nur Geld), ausgegeben am, fällig bis (freiwillig).
- Je Kürzel „erledigt“ antippen; nochmal tippen macht es wieder offen. Bei Geld „Teilbetrag“: gezahlter Betrag, die App zeigt, was fehlt.
- Oben: wer noch fehlt; bei Geld eingesammelt, Soll, Fehlbetrag. Es zählen die aktuellen Mitglieder der Gruppe.
- „Liste abschließen“: nur lesbar, unter „Abgeschlossen“; „Wieder öffnen“ geht. Löschen mit Rückgängig.
- „Heute“ zeigt offene Listen; nach dem Fälligkeitsdatum rot. Keine Erinnerungen an Eltern.
- Daten: `db.rl = [{id,gid,t,art,aus,bis,ct,r:{sid:{st,pc}},arch,upd}]` (Beträge in Cent), geprüft mit `okRl`, in Sicherung und Import enthalten.

## Klassenlisten (ab 0.4.9)
- Unter „Lerngruppen“ → „Klassenlisten“. Eine Klassenliste sind alle Kürzel mit derselben Klasse (`s.cls`), auch die, die über eine Lerngruppe angelegt wurden.
- „+ Klassenliste“: Klasse (z. B. 75) und Liste einfügen, eine Zeile pro Kind (höchstens 60). Zeilen mit Ziffer (z. B. 75-01) gelten als Kürzel. Alle anderen Zeilen gelten als Name: SoMi vergibt das nächste Kürzel (75-01, 75-02 … in der Reihenfolge der Liste) und legt den Namen in die Namensliste. Das geht nur mit App-Sperre. Doppelte Zeilen und vorhandene Namen werden übersprungen.
- Klassenseite: alle Kürzel mit Name und Lerngruppen, „Namen eintragen“, „+ Weitere Kinder einfügen“, löschen nur für Kürzel ohne Lerngruppe (auch alle auf einmal).
- Lerngruppe → „Aus Klassenlisten wählen“: alle Kürzel, die noch nicht in der Gruppe sind, nach Klasse (eigene Klasse zuerst), nichts vorausgewählt, Knopf „alle“ je Klasse. Beispielkinder nur in Beispielgruppen. Für Kurse aus mehreren Klassen als Klasse z. B. „7“ eintragen.
- Schuljahreswechsel (ab 0.4.10): Klassenseite → „Klasse versetzen“. Vorschlag: 75 → 85, 7B → 8B, änderbar. Kürzel mit der alten Klasse vorne bekommen die neue (75-01 → 85-01), Namen, Profile und Einträge bleiben (hängen an der inneren Kennung). Auch archivierte Lerngruppen zeigen danach das neue Kürzel. Gibt es ein Kürzel schon, bricht SoMi ab.
- Ab August zeigt „Lerngruppen“ aktive Lerngruppen aus früheren Schuljahren mit „Alle archivieren“.
- Daten: `s.kl = true` = steht auf einer Klassenliste. Solche Kürzel bleiben, wenn eine Lerngruppe gelöscht wird. Geprüft in `okSus`.

## Namensliste (ab 0.2.3)
- In der Lerngruppe „Namen eintragen“: zu jedem Kürzel ein Name. Geht nur mit App-Sperre.
- Gespeichert getrennt von den Noten (eigener Speicherplatz `somi-v1-namen` bzw. `somi-beta-namen`), verschlüsselt mit dem Schlüssel der App-Sperre. Nach dem Entsperren sichtbar.
- Anzeige klein unter dem Kürzel (Kacheln, Runde, Übersicht, Lerngruppe, Kürzel-Seite). „Namen verbergen“ blendet sie für diese Sitzung aus.
- Nicht in der normalen Sicherung. Eigene Datei unter Einstellungen → „Namensliste sichern“ (gleiches Passwort, Namen der Beispielklasse nicht dabei). Laden über „Namensliste laden“; übernimmt nur Namen zu vorhandenen Kürzeln.
- App-Sperre ausschalten, „Code vergessen“ oder „Alles löschen“ löscht die Namen.

## Einrichtung
Drei Schritte: Code für die App-Sperre, fiktive Beispielklasse, erste Sicherung.

## Kürzel
Nur Buchstaben, Ziffern, Binde- und Unterstrich, 2 bis 20 Zeichen, mit mindestens einer Ziffer. Namen werden abgelehnt. Ein Kürzel gilt für alle Lerngruppen (z. B. Mathe und Sport), das Profil auch.

## Aufbewahrung
Archivierte Lerngruppen bleiben 5 Jahre ab Ende des Kalenderjahres der Archivierung. Danach erscheint auf „Heute“ ein Hinweis. Gelöscht wird nur nach Bestätigung.

## Sicherung
Verschlüsselt (AES-256-GCM, PBKDF2 310.000 Runden). Passwort einmal festlegen, auf Wunsch auf dem Gerät merken. Laden ergänzt: Neues kommt dazu, bei gleichen Einträgen gilt die neuere Fassung, Löschungen gelten. Die Beispielklasse ist nicht in der Sicherung.

## App-Sperre
4 bis 6 Ziffern, Daten im Browserspeicher dann verschlüsselt (PBKDF2 600.000 Runden). Sperren sofort, nach 1 oder 5 Minuten im Hintergrund. Nach 5 Fehlversuchen Wartezeit. Code vergessen: alles löschen, Sicherung laden.
