# Changelog

Alle wichtigen Änderungen am **Cello Intonation Coach** werden in dieser Datei dokumentiert.

## [1.8.1] – 2026-12-05
### Hinzugefügt
- **Gemeinfreie Game-Musik (`Game-Musik`):** *Korobeiniki (Traditionell)*, *Tanz der Zuckerfee (Tschaikowski)*, *Toreador-Marsch (Bizet)*, *Mondscheinsonate 1. Satz (Beethoven)*, *Eine Nacht auf dem kahlen Berge (Mussorgski)*, *Toccata und Fuge d-Moll (Bach)*, *Csikós Post (Necke)* und *Can-Can (Offenbach)* als kurze Melodien hinzugefügt.
- **Gemeinfreie Klassik für Cello-Anfänger (`Klassik (Cello)`):** *Präludium aus der Cello-Suite Nr. 1 (Bach, BWV 1007)*, *Menuett in G (Anna Magdalena Bach)*, *Der Schwan (Saint-Saëns)*, *Largo „Aus der Neuen Welt“ (Dvořák)*, *Barcarolle (Offenbach)*, *Bourrée aus der Wassermusik (Händel)* sowie *Morgen kommt der Weihnachtsmann* und *Bruder Jakob* ergänzt (*Ode an die Freude* bereits unter *Melodien* enthalten).

## [1.8.0] – 2026-12-05
### Hinzugefügt
- **Melodie-Ansicht umschaltbar (`🎻 Cello + Noten` | `🎸 Gitarre + Tab` | `🎹 Klavier + Noten`):** Im Melodie-Modus kann direkt zwischen Cello-Griffbrett + Bassschlüssel, 6-saitigem Gitarren-Griffbrett + Tabulatur (`drawGuitarFretboard` / `drawGuitarTabSheet`) und Klaviertastatur + Grand-Staff-Notation (`drawPianoKeyboard` / `drawPianoSheet`) gewechselt werden – jeweils inkl. Orange-Vorschau, `<`/`>`-Anzeige und Durchlauf-Farben.
- **Rechtefreie Genre-Übungen (`generate_midis.py`):** 13 neue lizenzfreie / Public-Domain-Stücke und Riffs in den Kategorien **Pop**, **Rock**, **Techno**, **Filmmusik** und **Memes** (inkl. automatischer BPM-Übernahme).

## [1.7.0] – 2026-12-05
### Hinzugefügt
- **✏️ Neue Seite „Editor“:** Große interaktive Notenblatt-Ansicht mit kompakter Wiedergabe-/Aufnahme-/Bearbeitungsleiste am unteren Bildrand.
- **Maus- & Touch-Bearbeitung:** Noten direkt per Ziehen hoch/runter in der Tonhöhe oder links/rechts in der Reihenfolge verschieben, per `×`-Badge / `🗑 Note` / `Entf` löschen sowie über Feinbuttons (Halbton, Position, Notenlänge, `🧹` Auto-Bereinigen) anpassen.
- **Automatische Übernahme & Anfügen:** Die zuletzt in *Aufnahme* eingespielte Aufnahme (inkl. Abweichungsfarben via `avgCents` in `MidiRecorder`) wird automatisch in den Editor übernommen; gespeicherte Stücke lassen sich per Dropdown laden und neue Aufnahmen mit **⏺ Anhängen** ans bestehende Stück anhängen.
- **Notenblatt-Export:** Neben **💾 Speichern** und **⬇ .mid** exportiert **🖼 Notenblatt** ein druckfertiges weißes Notenblatt als `.png`-Bilddatei.

## [1.6.3] – 2026-12-05
### Hinzugefügt & Behoben
- **🧹 Auto-Bereinigen (`Lage` & `Aufnahme`):** Neuer Button bereinigt Lese- und Spielfehler automatisch: schnelle Oktavsprünge innerhalb gehaltener Noten werden zur unteren Oktave zusammengeführt, und in viele schnelle Einzelnoten zerfallene gehaltene Töne werden wieder zu entsprechend langen Notenwerte summiert (`cleanupNoteSequence`).
- **Stille-Schwellenwert gegen tiefe Geistertöne:** Standard-Rauschschwelle (`rmsThreshold`) erhöht, untere YIN-Suchgrenze verengt (`lowestMidi - 1.5`), unplausible Ausreißer (`> 125 Cent`) verworfen und in **⚙️ Einstellungen → Stille-Schwellenwert** einstellbar gemacht, sodass bei Stille keine zu tiefen 200–300-Cent-Töne mehr erscheinen.

## [1.6.2] – 2026-12-05
### Hinzugefügt & Behoben
- **Melodie-Durchlauf-Feedback:** Neue Box (`#melodyFeedbackBox`) unter dem Griffbrett zeigt nach jedem vollständigen Melodie-Durchlauf die durchschnittliche Abweichung in Prozent (`Ø Abweichung: … %`) sowie die 3 Noten mit der höchsten Abweichung.
- **Nach-Durchlauf-Färbung bei Stille:** Sobald ein Melodie-Durchlauf beendet ist und Stille erkannt wird, werden alle Punkte auf dem Griffbrett und alle Noten im Notenfenster anhand der Lage-Farblogik (`getIntonationColor`: Blau, Grün, Orange, Rot) eingefärbt.
- **iPad-Ansicht (`100dvh`):** Dynamische Viewport-Höhe verhindert das Abschneiden der Versions-Fußzeile bei eingeblendeter Safari-Leiste; Dev-Server setzt `Cache-Control: no-cache, must-revalidate`.

## [1.6.1] – 2026-12-05
### Geändert
- **Klatsch-Erkennung kalibriert:** Standard-Empfindlichkeit von `1.4` auf `1.0` (*Mittel (Standard)*) und Basisschwelle angehoben (`minPeak`, `minRms`, `jumpRatio`, `crest`), damit Bogengeräusche und normale Spielimpulse nicht versehentlich auslösen.
- **Aufnahme- & Melodie-Schutz:** Während einer laufenden Aufnahme (Aufnahme-Modus, WAV-/Feedback-Aufnahme) sowie im Melodie-Modus werden Klatsch-Erkennung und Tap-Tempo automatisch pausiert, um laufende Übungen/Aufnahmen nicht zu unterbrechen.
- **Melodie-Farbgebung:** Der aktuell erwartete Ton wird im kräftigen Orange (`#f59e0b`) dargestellt, der direkt folgende Ton (`→`) in einem abgeschwächten Orange auf Notenblatt und Griffbrett.
- **Erkannter Ton auf dem Griffbrett:** Statt eines verwechselbaren zweiten Punktes erscheint bei Intonationsabweichung ein `<` (zu tief) bzw. `>` (zu hoch) – bei nur knapper Abweichung (`≤ 25 Cent`) optisch abgeschwächt, bei sauberem Treffer (`≤ 12 Cent`) als grüner Leuchtring.

## [1.6.0] – 2026-12-05
### Hinzugefügt
- Sichtbare Versionsnummer mit Statusleiste am unteren Rand aller App-Ansichten (`Lage`, `Melodie`, `Aufnahme`).
- Automatische Versionsprüfung alle 10 Minuten (`versionChecker.js` gegen `version.json` mit Network-Only-Ausnahme im Service Worker) inklusive Update-Button bei neueren Versionen und manuellem Prüf-Button.
- In-App-Changelog-Ansicht (`📋 Changelog`) direkt aus der Fußzeile aufrufbar, gespeist aus `CHANGELOG.md`.

## [1.5.0] – 2026-12-05
### Geändert & Hinzugefügt
- **Melodie-Modus überarbeitet:** Breites Notenfenster (`1000 × 175`) oben, darunter Griffbrett und Tuner nebeneinander; aktueller Zielton (blau) und nächster erwarteter Ton (Amber/Orange mit `→`) werden sowohl im Notenbild als auch auf dem Griffbrett markiert.
- **Melodie-Wiedergabe:** Eigene Steuerleiste im Melodie-Modus mit Wiedergabe über die 6 integrierten MIDI-Instrumente (*Cello, Klavier, Chor, Violine, Orgel, Marimba*), Neustart-Button und Synchronisation mit dem Aufnahme-Instrument.
- **Aufnahme-Modus überarbeitet:** Kompaktes Nebeneinander von Griffbrett und Tuner oben über dem großen scrollenden Notenfenster; Start per 4× Klatschen mit direkter Tap-Tempo-Übernahme, Bestätigungs-Piep und 1 Takt Einzählen; automatischer Metronom-Stopp beim Beenden der Aufnahme.
- **Metronom & Klatschen:** Umschalter `👏 Tap / 🔒 Fix` direkt am Metronom sowie einstellbare Klatsch-/Klopf-Empfindlichkeit in den Einstellungen.
- **Hilfe-Dialog:** Neue `❓ Hilfe`-Ansicht mit *Erste Schritte*-Kurzanleitung, Fehlerbehebung und Funktionsübersicht.

## [1.4.0] – 2026-12-05
### Hinzugefügt
- **Live-Notenverlauf (1 oder 4 Zeilen):** Töne bleiben bei Stille erhalten und werden im Ringpuffer ersetzt, sobald die gewählte Zeilenzahl voll ist; automatischer Metronom-/Aufnahme-Stopp bei längerer Stille.
- **Klatsch-Steuerung:** Schneller Doppel-Klatsch schaltet das Metronom an/aus, mehrfaches Klatschen setzt das Tempo.
- **Audio-Puffer & Instrumente:** Rollender 30-Sekunden-Audiopuffer (`🔊 Anhören`), parallele Audio- und MIDI-Aufnahme sowie 6 synthetisierte MIDI-Wiedergabe-Instrumente.

## [1.3.0] – 2026-12-05
### Hinzugefügt
- Ausgelagertes Einstellungs-Modal, abgeschwächt dargestellte Strecktöne auf dem Griffbrett und passwortgeschützter Feedback-Dialog mit optionalem WAV-Audiobeispiel.

## [1.2.0] – 2026-12-05
### Hinzugefügt
- Verbesserte Tiefsaiten-Tonerkennung (C- und G-Saite) für iPad-Mikrofone sowie integrierte Roh-Audio-Diagnose (WAV-Aufnahme und Upload).

## [1.0.0] – 2026-12-02
### Hinzugefügt
- Erste Version des Cello Intonation Coach mit Echtzeit-Tuner, Griffbrett-Visualisierung, Lagen-Filter, Melodie-Übungsmodus, MIDI-Aufnahme, Metronom und PWA-/Offline-Unterstützung (`sw.js`).
