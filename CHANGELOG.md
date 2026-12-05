# Changelog

Alle wichtigen Änderungen am **Cello Intonation Coach** werden in dieser Datei dokumentiert.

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
