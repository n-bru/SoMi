# Übergabe SoMi (Stand 13.12.2026)

## Wo was liegt

| Was | Wo |
|---|---|
| Quelldatei | `quelle/somi.html` |
| Beta | `beta/` (wird gebaut, nicht von Hand ändern) |
| Hauptversion | `index.html`, `sw.js`, `manifest.webmanifest`, Symbole |
| Bauwege | `werkzeuge/beta-bauen.py`, `werkzeuge/hauptversion-freigeben.py` |
| Rauchtest | `tests/rauchtest.js` |
| Bildschirmtest | `tests/bildschirmtest.js` (Fotos in `tests/bilder/`, nicht im Repo) |
| Technik aus Pfad | `docs/technik-aus-pfad.md` |
| Fachliches Konzept | Claude Doc „SoMi-App – Konzept“: https://claude.ai/artifact/PgXX289nEGrioaSAxr1se8 |
| Übernahme aus Pfad | Claude Doc: https://claude.ai/artifact/1QVffW7b3J2oP6h2iNtkNZ |

## Stand

- Hauptversion 0.6.12 (13.12.2026): Pro Stunde eine Bewertung „Sonstige Mitarbeit“ in Mathe und Sport (Nick), ein Tippen speichert und geht weiter. Alte Kriterien-Einträge zählen weiter. Schalter „Einzelne Kriterien bewerten“. Neuer Test `tests/datenuebernahme.js` vor jeder Hauptversion laufen lassen, wenn sich Daten oder Kriterien ändern.
- Hauptversion 0.6.11 (29.11.2026): Arbeitsorte-Übersicht mit Namen, Kürzel und Ort je Tag.
- Hauptversion 0.6.10 (29.11.2026): Arbeitsorte (Nick): pro Stunde zuweisen, wer wo arbeitet, „klappt nicht“ antippen, beim nächsten Mal Hinweis je Kürzel. Orte anpassbar. Zählt nicht zur Note.
- Hauptversion 0.6.9 (29.11.2026): Kriterien-Spalten mit Tendenz, Stärken und Entwicklungsfelder (Nicks Wahl „Beides“).
- Hauptversion 0.6.8 (29.11.2026): Notenliste-PDF immer genau eine Seite A4 hoch (Nick), Schrift wird bei Bedarf kleiner.
- Hauptversion 0.6.6 (29.11.2026): Studientage abhaken (zählt nicht zur Note), Import der Studientag-Spalte, gesonderte Leistungen und Studientage in den PDFs.
- Hauptversion 0.6.5 (29.11.2026): Kontrollansicht vor dem Übernehmen alter Noten (Nicks Wunsch).
- Hauptversion 0.6.4 (29.11.2026, Nicks Kommando „wenn fertig, alles in die Hauptversion“) = Beta 0.6.4: „Alte Noten einfügen“ (Tabelle einfügen, lokal zuordnen) und „Notenliste (PDF)“ mit Einzelnoten und leeren Spalten. Nicks alte Liste: Zahlen sind Noten; f/na = gefehlt; ? bei Mappe/Heft = fehlt, keine 6 (Nick 29.11.); p/m = Tendenz; v = verletzt (sportunfähig); Reihenfolge = Namensliste. Offen: Nick importiert selbst auf dem iPhone.
- Hauptversion 0.6.3 (Freigabe durch Nick am 29.11.2026) = Beta 0.6.3: Riegen auch bei praktischen Prüfungen. Nick nutzt SoMi nur auf dem iPhone (13 Pro), Layout vor allem dafür prüfen. Davor 0.6.2: Stunden-Übersicht, Auswertung und PDF je Überprüfung (0.6.1), praktische Prüfungen Sport mit eigenen Kriterien und Gewicht, Anteil Sport 30 % (0.6.2).
- Hauptversion 0.6.0 (Freigabe durch Nick am 16.11.2026) = Beta 0.6.0: neues Aussehen nach den Designvorschlägen (https://claude.ai/artifact/84j1AKTpniuFAtDBxEB8VH, Nicks Auswahl A, B, C nur für Umschalter oben und in den Einstellungen, D). Sonst wie 0.5.13.
- Vorher: Hauptversion 0.5.13 (Freigabe durch Nick am 16.11.2026) = Beta 0.5.13. Enthält alle SoMi-Punkte aus dem zweiten Prüfbericht (https://claude.ai/artifact/NKkgN5dbQKkFBthLEazS7t): Runde wird nach Neustart fortgesetzt, ein Zeitraum für Übersicht, Kürzel-Seite und PDF mit freiem Stichtag „Ab …“, Sperre leert die Ansicht, Namensliste wird bei Lesefehler nicht überschrieben.
- Entscheidungen (03.11.2026): nur für Nick; eigene Adresse n-bru.github.io/SoMi; App-Sperre standardmäßig an; Klassenarbeiten gehören dazu; Hausaufgaben als abschaltbares Kriterium; Notenskala 1 bis 6 mit + und −; Aufbewahrung 5 Jahre, Löschen nur nach Rückfrage; LE kann Noten bekommen.
- Kriterien: Mathe nach SILP Mathe 4.2/4.3 (Stand 09/2026), Sport nach SILP Sport Kap. 3 (Stand 03/2021, veraltet).

## Offene Punkte

1. **iPhone-Test der Hauptversion 0.6.3** (Nick): Riegen bei praktischen Prüfungen. Stunden, Auswertung, PDF, praktische Prüfung anlegen und bewerten. Aus 0.6.0: neues Aussehen hell und dunkel, Rückfragen auf dem iPhone von unten. Außerdem aus 0.5.13: Runde beenden und neu öffnen (wird fortgesetzt), Zeitraum „Ab …“, Sperre, Punkte eintragen bei Sichtschutz.
6. **Speichern bei sehr großem Bestand** (Prüfbericht 2, S14): nur beobachten. Wird das Tippen nach einem Schuljahr träge, archivierte Lerngruppen getrennt speichern.
7. **Design:** Vorschläge nach dem Vorbild der Claude-iPhone-App liegen als Seite mit Bildern vor (Link im Thread „SoMi und Pfad komplett prüfen“), Nick wählt aus.
2. **Hauptversion** nur auf Nicks Kommando (`python3 werkzeuge/hauptversion-freigeben.py somi-<version>`). Vorher eine Sicherung speichern.
3. **LE-Note im Zeugnis:** Nick prüft, ob eine Note auf Grundlage der Förderplanziele gekennzeichnet werden muss (AO-SF).
4. **Sport-Gewichtung** 5:1:2:2 ist ein Vorschlag, von Nick noch nicht bestätigt.
5. Aufbewahrungsfrist bleibt bei 5 Jahren nach VO-DV I; Nick fragt die DSB nicht (06.11.2026). Freigabe durch SL/DSB hält Nick nicht für nötig (03.11.2026).
