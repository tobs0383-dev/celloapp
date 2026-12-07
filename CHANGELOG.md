# Changelog

Alle wichtigen Änderungen am **Cello Intonation Coach** werden in dieser Datei dokumentiert.

## [1.43.0] – 2026-12-07
### Neu & Verbessert
- **Handy-optimierte Spiele (`noteFlightGame.js`, `chordNinjaGame.js`, `frogLadderGame.js`, `style.css`, `app.js`):**
  - Eigene Hochformat- (`720×920`) und kompakte Querformat-Layouts (`960×540`) für kleine Bildschirme (`deviceMode === 'mobile'` oder `≤ 760 px`), größere Spielobjekte, vergrößerte HUD-Pille und durchgängig sichtbare Live-Feedback-Leiste unten (Zielton vs. gespielter Ton inkl. Richtungs-Hinweis).
  - Kleine Text-Sprechblasen (Noten-Flug Publikum & Frosch-Leiter Fliegen/Hunger-Text) werden auf schmalen Bildschirmen durch klare Comic-Icon-Badges ersetzt.
- **Noten-Flug Genre-Hintergrundmusik & neue Top-Kategorie (`noteFlightAudio.js`, `midiOut.js`, `midi/notenflug/*`, `midi/manifest.json`, `uicontroller.js`):**
  - Jedes der 6 Grafik-Sets (`classic`, `rock`, `punk`, `synthwave`, `rave`, `goth`) erhält passende Instrumente & Rhythmus-Patterns (inkl. neuer MIDI-Synth-Stimmen wie `harpsichord`, `rock_bass` und `synth_lead`).
  - Neue eigene Kategorie **`🚀 Noten-Flug (Mit Thema-Musik)`** ganz oben im Noten-Flug-Lademenü (`#selectNoteFlightExercise`).
  - Bei Stille sinkt die geflügelte Note kontrolliert langsam ab (`-2,35` Halbtöne/s nach `340 ms`).
- **Frequenz-sicheres Audio-Feedback (`audioEngine.js`, `frogLadderAudio.js`, `noteFlightAudio.js`):**
  - Bestätigungs-Piep & Frosch-Fang-Sounds (`≥ 2093 Hz`) liegen oberhalb des Instrumenten-Tiefpasses (`1350 Hz` Cello / `2200 Hz` Gitarre), tiefe Cartoon-SFX blenden die Tonerkennung kurz aus (`suppressPitchForMs`) und die Noten-Flug-Begleitmusik nutzt einen dynamischen Dual-Notch-Filter auf der aktiven Zieltonhöhe (plus Kollisions-Vermeidung & Sub-55-Hz-Kick).
- **Gekürzte Tutorials + Pause-Erklärung beim ersten Ereignis (`tutorials.js`, `index.html`, `uicontroller.js`, `app.js`):**
  - Spiel-Startpopups und Hilfetexte auf das Wesentliche gekürzt; Mechanik-Details erscheinen einmalig beim ersten Auftreten direkt im Spiel als kurze Pause-Karte (`#gameEventTipModal`) und lassen sich über **Tutorials zurücksetzen** erneut aktivieren.

## [1.42.1] – 2026-12-07
### Neu
- **Menüpunkt „ℹ️ Über diese App…“ (`❓ Hilfe → ℹ️ Über diese App…` · `index.html`, `uicontroller.js`, `app.js`):**
  - Entwurfstext zu Motivation, Zielgruppe/Einsatzzweck und Grenzen der App (mit deutlichem Eingangs-Hinweis, dass es sich um einen KI-generierten, noch ungeprüften Textentwurf handelt) sowie Direktlink zu **⚖️ Rechtliches & Lizenzen**.

## [1.42.0] – 2026-12-07
### Neu
- **Rechtliches, Datenschutz & Lizenzen (`❓ Hilfe → ⚖️ Rechtliches, Datenschutz & Lizenzen…` · `index.html`, `style.css`, `uicontroller.js`, `app.js`):**
  - Neuer Informationsbereich mit allen für einen App-Release relevanten Angaben: Anbieter-/Impressums-Platzhalter mit Release-Checkliste, lokaler Audio- & Speicher-Datenschutz, Übersicht genutzter Drittanbieter-Dienste & Plattform-APIs (GitHub Pages, Cloudflare Workers, Web Audio, Web MIDI, Wake Lock, Web Share) sowie vollständiger **MIT-Lizenztext** für Capacitor (`@capacitor/core`, `@capacitor/ios`, `@capacitor/cli`), YIN-Verfahrensnachweis und Haftungs-/Sicherheitshinweise.

## [1.41.0] – 2026-12-07
### Neu
- **Freier Audio-Upload (`❓ Hilfe → 🎙 Freier Audio-Upload…` · `index.html`, `uicontroller.js`, `app.js`):**
  - Passwortgeschützter Upload für beliebige freie Aufnahmen ohne Übungs- oder Tonleiter-Vorgabe (teilt sich das Freischalt-Passwort mit Tester-Feedback & Referenz-Aufnahme).
  - Ermöglicht direktes freies Aufnehmen (bis `45 s`), Übernehmen des letzten `35 s`-Puffers oder Auswählen einer bestehenden `.wav`-Datei – inklusive optionaler Notiz und direkter Audio-Vorschau.

## [1.40.1] – 2026-12-06
### Aktualisiert
- **„✨ Neu in der App“-Übersicht (`whatsNew.js`, `app.js`, `style.css`):** Highlights auf den aktuellen Stand gebracht – mit direktem Einstieg zu **🐸 Frosch-Leiter**, den Upgrades für **🚀 Noten-Flug & ⚔️ Akkord-Ninja**, **Saiten-Kalibrierung & Tipps zum Cello stimmen** sowie den wichtigsten **Bugfixes & Performance-Verbesserungen**.

## [1.40.0] – 2026-12-06
### Bugfixes (aus iPad-Referenzanalyse)
- **Halbton-Übergänge im Melodie-Modus (`audioEngine.js`, `app.js`):** Beim Wechsel auf eine neue Note wird nun `audioEngine.resetPitchHistory()` aufgerufen und der ausklingende Vorgängerton über `melodyPrevFinishedMidi` sauber herausgefiltert, solange die Frequenz noch näher am vorigen Halbton liegt. Verhindert die bisherigen systematischen `-70`-Cent-Fehlmessungen bei Halbtonschritten (`E→F`, `H→C`).
- **`RollingAudioBuffer.clear()` bei aktivem Mikrofon (`audioRecorder.js`):** Leert den Ringpuffer während einer laufenden Referenz-Aufnahme ohne `this.ring = null` zu setzen, sodass `.wav`-Anhänge auch bei Referenzläufen zuverlässig aufgezeichnet und übermittelt werden.

## [1.39.0] – 2026-12-06
### Neu
- **Bebilderter Einsteiger-Guide „🎻 Tipps zum Cello stimmen“ (`index.html`, `style.css`, `uicontroller.js`, `app.js`):**
  - Direkt über das Stimm-Tutorial (**„🎚 Stimmen ist wichtig“** & **„🎚 Stimmgerät“**) sowie im Stimmgerät-Modus über den Button **🎻 Tipps zum Cello stimmen** verlinkt.
  - Erklärt einsteigerfreundlich und mit SVG-Illustrationen die Verwendung von **Feinstimmern**, **Stimmwirbeln** (inkl. kräftigem Hineindrücken & Hochstimmen von unten), die **90°-Steg-Kontrolle**, Stimmreihenfolge (`A–D–G–C`), Bogen/Zupf-Tipps sowie Klima/Stimmstock-Hinweise.
  - Hebt zu Beginn klar hervor, beim ersten Kontakt mit dem Cello am besten **Lehrer oder Geigenbauer** hinzuzuziehen.

## [1.38.0] – 2026-12-06
### Performance & Ressourcen-Management
- **Sichtbarkeits-Gating beim Rendern (`app.js`):** `renderVisuals()` überspringt in ausgeblendeten Ansichten (`tuner`, `progress`, `teacher`, `audiomidi`, Spiele sowie unsichtbares Griffbrett im `editor` und in der späten Melodie-Gehör-Challenge) unnötige Griffbrett-Neuzeichnungen.
- **Bedarfsgerechte Mikrofon-/Ringpuffer-Nutzung (`app.js`, `audioEngine.js`, `audioRecorder.js`):**
  - `RollingAudioBuffer` (`ScriptProcessorNode` + `Float32Array`) wird nur noch in Aufnahme-/Übungsmodi (`position`, `melody`, `record`, `editor`) eingehängt und beim Wechsel in andere Modi abgekoppelt (leere Puffer direkt freigegeben).
  - Die 30-Hz-YIN-Tonerkennung pausiert in reinen Verwaltungsansichten (`progress`, `teacher`) per `audioEngine.setProcessingPaused(true)` und läuft beim Verlassen sofort ohne erneute Mikrofon-Abfrage weiter.
- **Saubere `AudioContext`-Freigabe (`noteFlightAudio.js`, `frogLadderAudio.js`, `midiOut.js`, `metronome.js`, `app.js`):** Eigene Spiel-/Synth-Kontexte und Rauschpuffer werden beim Verlassen von `notenflug`, `froschleiter` und `audiomidi` sauber geschlossen bzw. im Metronom nach Stopp pausiert.
- **Lazy-Refresh für Fortschritt & Lehrer-Dashboard (`app.js`):** `progressPanel` und `teacherPanel` werden nicht mehr nach jedem Melodie-Durchlauf im Hintergrund neu aufgebaut, sondern nur noch wenn der jeweilige Modus sichtbar ist.

## [1.37.1] – 2026-12-06
### Korrektur
- **Erststart-Tutorial „🎚 Stimmen ist wichtig“ (`tutorials.js`):** Formulierung im dritten Schritt instrumentenneutral angepasst („Während du dein Instrument stimmst …“ statt Nennung einzelner Saitensätze).

## [1.37.0] – 2026-12-06
### Neu & Verbessert
- **Erststart-Tutorial „🎚 Stimmen ist wichtig“ (`tutorials.js`, `index.html`, `uicontroller.js`, `app.js`):**
  - Erklärt direkt beim ersten Start (für stimmbare Saiteninstrumente wie Cello & Gitarre), warum ein schlecht gestimmtes Instrument die Tonerkennung verschlechtert und – noch wichtiger – **falsche Fingerpositionen** antrainiert.
  - Weist kompakt darauf hin, dass sich die App während des Stimmens automatisch auf das jeweilige Instrument kalibriert, und bittet um sorgfältiges Stimmen (inkl. Direkt-Button **🎚 Jetzt direkt stimmen**).
- **Automatischer Nachstimm-Hinweis bei verstimmten Leersaiten (`app.js`, `uicontroller.js`, `index.html`, `style.css`):**
  - Erkennt im Hintergrund in allen Übungs-, Aufnahme-, Editor- und Spiel-Modi (Melodie, Intonation, Aufnahme, Editor, Noten-Flug, Akkord-Ninja, Frosch-Leiter), wenn Leersaiten (`C2/G2/D3/A3` bzw. `E2–e4`) häufig zu tief oder zu hoch gespielt werden.
  - Zeigt nach Beenden der jeweiligen Übung, Runde oder Aufnahme einen dezenten Hinweis inkl. betroffener Saiten-Abweichung und **🎚 Jetzt stimmen**-Sprungbutton.
  - Bleibt für Instrumente mit fester Stimmung/Intonation (z. B. **🎹 Klavier / Keyboard**) konsequent deaktiviert.

## [1.36.0] – 2026-12-06
### Neu & Verbessert
- **Frosch-Leiter: Abnehmen bei Flucht, Fang-Quote & Hilfelinks (`frogLadderGame.js`, `index.html`, `uicontroller.js`, `app.js`):**
  - **Gewichtsverlust beim Verpassen:** Entwischt eine Fliege, nimmt der Frosch direkt wieder ab (`bellyFill - 1` inkl. `📉 abgenommen!`-Hinweis).
  - **Endbildschirm nach Fang-Quote:** Bewertet die Runde fair über das Verhältnis gefangener zu allen Fliegen: `0–20 %` *Verhungernder Frosch*, `21–40 %` *Hungriger Frosch*, `41–70 %` *Satter Frosch*, `71–100 %` *Glücklicher, fetter Frosch*.
  - **Direkthilfe bei niedriger Quote (`≤ 40 %`):** Blendet konkrete Aktions-Buttons ein für **🎚 Stimmung prüfen**, **🎯 Auto-Gain / Tonerkennung**, **👩‍🏫 Lehrer fragen** und **💬 Feedback senden**.
- **Individuelle Leersaiten-Kalibrierung pro Profil & Instrument (`profileStore.js`, `audioEngine.js`, `index.html`, `uicontroller.js`, `app.js`):**
  - Beim Stimmen der leeren Saiten im Modus **🎚 Stimmgerät** erfasst die App Frequenz, Pegel-Balance (tiefe vs. hohe Saiten) und Oberton-Stabilität (`yinVal`) jedes Instruments.
  - Die Kalibrierung wird getrennt nach **Nutzerprofil und Instrument** (`profile.instrumentCalibrations[instrument]`) gespeichert (ab 2 Saiten manuell bzw. automatisch nach allen Saiten) und passt `yinThreshold`, Bogenansatz-Toleranz (`onsetMaxDiff`), `lowShelf`-Bassanhebung und Rauschschwelle automatisch an, wenn man zwischen Profilen oder Instrumenten (z. B. Cello ↔ Gitarre) wechselt.

## [1.35.1] – 2026-12-06
### Neu & Verbessert
- **Cartoon-Soundeffekte & Hunger-Wachstum für „🐸 Frosch-Leiter“ (`frogLadderAudio.js`, `frogLadderGame.js`):**
  - **Je 3 zufällige Sound-Variationen:** Kurzes Fliegen-Surren (*„bsss“*) beim Erscheinen, fröhliches *„Yum!“* beim Verspeisen und freches Kichern/Lachen beim Entkommen einer Fliege.
  - **Sichtbare Bauch-Progression:** Der Frosch beginnt dünn und hungrig (inkl. sichtbarer Rippen und `*knurr…*`), nimmt mit jeder gefangenen Fliege sichtbar zu und wird am Ende zum dicken, vollgefressenen Königsfrosch mit Krone.
  - **Passendes Rundenende-Audio:** Ein satter/vollgefressener Frosch rülpst nach den 2 Minuten zufrieden (3 Variationen), bei einem noch hungrigen/verhungernden Frosch ertönt eine Cartoon-Fehlschlag-Melodie (3 Variationen).

## [1.35.0] – 2026-12-06
### Neu
- **Neues Fingerbrett-Spiel „🐸 Frosch-Leiter“ (`frogLadderGame.js`, `index.html`, `style.css`, `uicontroller.js`, `app.js`):**
  - **Saiten-Leiter & Fliegen-Positionen:** Ein Comic-Frosch sitzt links auf einer Leiter mit **4 Sprossen (`A–D–G–C`, 1. Lage)** beim Cello bzw. **6 Sprossen (`e–B–G–D–A–E`, Start ab 5. Bund auf `A2` der tiefen E-Saite)** bei der Gitarre. Rechts schweben Fliegen an den zugehörigen Griffbrett-Positionen einer zufällig (oder gezielt) gewählten Tonleiter.
  - **Elastische Froschzunge & Halte-Mechanik:** Beim Spielen streckt sich die Zunge passend zur Tonhöhe aus (zu hoch = Zunge zu lang, zu tief = zu kurz, Stille = fährt ein). Sobald sie auf der Fliege landet, muss der Ton kurz sauber gehalten werden, um die Fliege zu schnappen.
  - **Countdown & freche Fliegen-Sprüche:** Schafft man die Fliege nicht rechtzeitig (3,0 s Standard, je nach Schwierigkeit 2,2 s–4,5 s), entkommt sie mit einer passenden Comic-Sprechblase (*„Nanana, Zunge zu lang!“*, *„Zu kurz!“*).
  - **2-Minuten-Fütterung & 4 Comic-Ausgangsfrösche:** Am Ende der 2 Minuten zeigt ein eigenes Comic-Porträt je nach Punktzahl einen **verhungernden**, **hungrigen**, **satten** oder **glücklichen, fetten Frosch**.

## [1.34.2] – 2026-12-06
### Entfernt / Bereinigt
- **Klatsch-Steuerung vollständig entfernt (`audioEngine.js`, `app.js`, `uicontroller.js`, `index.html`, `style.css`, `tutorials.js`):**
  - Entfernt `ClapDetector`, den Breitband-Onset-Analyser sowie die zugehörigen UI-Schalter (`👏 Klatschen: AN/AUS`, Empfindlichkeit, `👏 Tap / 🔒 Fix`) und Hilfetexte zugunsten einer künftigen alternativen Steuerung.

## [1.34.1] – 2026-12-06
### Verbessert
- **Auto-Gain wartet auf erste Töne (`audioEngine.js`, `app.js`, `uicontroller.js`, `index.html`, `style.css`):**
  - Beim Starten der Auto-Gain-Einmessung startet das 4-Sekunden-Messfenster nicht mehr blind vorab, sondern wartet zunächst (`🎶 Warte auf erste Töne …`), bis ein Ton bzw. ein klares Instrumentensignal über dem Raumrauschen erkannt wird (optional auch per **▶ Jetzt messen** sofort startbar).

## [1.34.0] – 2026-12-06
### Verbessert
- **Noten-Flug: Fairer Kollisions-Abprall, Korrektur-Pfeile &amp; Griffbrett-Hilfe (`noteFlightGame.js`, `app.js`):**
  - **Rückprall &amp; neuer Anflug:** Bei Kollision prallt die Note weich zurück und fliegt dasselbe Tor erneut an, statt direkt daran vorbeizurutschen.
  - **Korrektur-Pfeile:** Animierte Pfeile über bzw. unter der Note zeigen sofort an, ob höher (`▲ HÖHER`) oder tiefer (`▼ TIEFER`) gespielt werden muss (oder `✓ HALTEN!`).
  - **Tor-Unverwundbarkeit:** Jede Tor-Kollision zählt nur einmal (Schutzschild-Aura bis das Tor durchflogen wurde), weitere Fehlversuche an demselben Tor kosten keine weiteren Herzen.
  - **Griffbrett-Hilfe ab 3. Fehlversuch:** Scheitert der Durchflug am selben Tor dreimal, blendet unten automatisch das Melodie-Modus-Griffbrett mit dem gesuchten Zielton und Live-Intonationshinweis ein, bis das Tor geschafft ist.
- **Akkord-Ninja: Bonus-Zeit bei Noten-Treffer (`chordNinjaGame.js`):**
  - Jede getroffene Note schenkt den verbleibenden aktiven Tönen des laufenden Akkords spürbare **⏱ Bonus-Zeit** (`+1,1s` bis `+1,8s` je nach Tempo) inklusive Leuchtring-Impuls und rettet bereits knapp sinkende Akkordnoten zurück ins Schweben.

## [1.33.2] – 2026-12-06
### Neu
- **Automatische Feature-Highlights beim Öffnen (`whatsNew.js`, `index.html`, `uicontroller.js`, `app.js`):**
  - Informiert Nutzer beim Start einmalig pro neuem Highlight-Stand kurz und übersichtlich über wichtige neue Funktionen – aktuell **🚀 Noten-Flug**, **⚔️ Akkord-Ninja** und **🎻 Instrument-Referenz aufnehmen** inkl. direkter Schnellstart-Buttons.
  - Öffnet erst nach abgeschlossener Geräte-/Profil-Auswahl und lässt sich jederzeit auch über **❓ Hilfe → ✨ Neuheiten & Highlights** wieder aufrufen.

## [1.33.1] – 2026-12-06
### Verbessert
- **Detail-Beschreibung im Instrument-Referenz-Dialog (`index.html`, `uicontroller.js`, `app.js`):**
  - Fragt beim Einmessen nun explizit nach **Bauart / Signalweg** (akustisch per Mikrofon, elektrisch per Kabel/Interface, über Verstärker oder Hybrid) sowie nach **genutzten Effekten** (Clean, Verzerrung/Overdrive/Distortion/Fuzz, Hall/Chorus/Delay, Kompressor/EQ/Oktaver oder Multi-FX).
  - Größeres Beschreibungsfeld mit Hinweis für genaue Details zu Instrument, Tonabnehmer, Mikrofonabstand und Effekten; alle Angaben erscheinen in der Abschluss-Zusammenfassung und werden in `meta.calibrationSample` mit übermittelt.

## [1.33.0] – 2026-12-06
### Neu
- **Instrument-Referenz zum Einlernen & Verbessern der Tonerkennung (`❓ Hilfe → 🎻 Instrument-Referenz aufnehmen…`):**
  - Neuer passwortgeschützter Menüpunkt auf Basis der Feedback-Funktion (`feedbackService.js`, `index.html`, `uicontroller.js`, `app.js`): Der Nutzer bzw. Lehrer nennt sein Instrument (Cello, E-Cello, Gitarre, Bratsche, Violine, Kontrabass, Klavier, Blasinstrument oder Freitext) und spielt **„C-Dur (2 Oktaven)“** im Melodie-Modus sauber durch.
  - Direkt nach dem letzten Ton öffnet sich die Vorschau mit Audio-Player (`.wav`), erzieltem Scoring (inkl. Einzelnoten-Cent-Abweichung), Mikrofon-Typ, Kammerton und App-Version zur Übermittlung für die stündliche Auswertung und Instrumenten-Optimierung.

## [1.32.2] – 2026-12-06
### Verbessert
- **Bereinigte Nutzertexte in UI & Anleitungen (`index.html`, `tutorials.js`, `noteFlightThemes.js`, `uicontroller.js`, `app.js`):**
  - Interne Entwicklungs-/Technikbegriffe (wie *„exakte Bassschlüssel-Linien“*, *„Paper-Cutout-Look“*, *„Melodie-Griffbrett“*, *„Software-Instrumente/-Synth“*, *„Pitch-Bewertung“*, *„Frames“*, *„Roh-Audio-Diagnose“* oder *„server.py“*) durch klare, natürliche Formulierungen für Musiker ersetzt.

## [1.32.1] – 2026-12-06
### Verbessert
- **Zentraler Comic-Akkordname in „⚔️ Akkord-Ninja“ (`chordNinjaGame.js`):**
  - Zeigt den aktiven Akkordnamen (z. B. `C-Dur`, `A-Moll`) groß und mittig zwischen Notenblatt und Griffbrett in passender Paper-Cutout-Serifenschrift (gold-verlaufend im Ruhezustand, smaragdgrün beim vollständigen Treffen des Dreiklangs).

## [1.32.0] – 2026-12-06
### Neu
- **Neuer Spielmodus „⚔️ Akkord-Ninja“ (`chordNinjaGame.js`, `index.html`, `style.css`, `uicontroller.js`, `app.js`):**
  - Fruit-Ninja-ähnliches Akkord-Training im Vollbild-Comic-Cutout-Stil unter **🎯 Modus → ⚔️ Akkord-Ninja**.
  - **Hochgeworfene Akkordnoten auf dem Bassschlüssel-Notenblatt:** Die 3 Noten jedes Akkords (z. B. `C3–E3–G3`) werden in Bogenbahn exakt auf ihre Notenlinien geworfen, schweben dort mit Warnring und fallen herab, wenn sie nicht rechtzeitig gespielt werden (4 Herzen).
  - **Bogen-Slash & Zerplatzen:** Treffer per Live-Cello-Ton (oder per **👆 Touch/Maus** zum Testen durch Wischen oder Antippen) zerschneiden die Note mit goldenem Cello-Bogen-Slash, lassen Comic-Saft/Funken spritzen und heilen beim kompletten Akkord 1 verlorenes Herz.
  - **Animierte Melodie-Griffbrett-Ansicht unten:** Verwendet das vertraute **A–D–G–C**-Griffbrett (inkl. Lagenzone, Bundzahlen `1..12` und Live-Intonationspfeil aus dem Melodie-Modus) im Comic-Cutout-Rahmen mit pulsierenden Zielpunkten, Finger-Hinweisen und grünen Treffer-Impulsringen.
  - **5 Akkord-Programme, 3 Tempi & Reihenfolge-Wahl:** Dur-Dreiklänge, Moll-Dreiklänge, Cello-Kadenz (`C·F·G·Am`), Tiefe Saiten (`C2/G2`) und Mix; wahlweise freie oder aufsteigende Spielreihenfolge. Klatsch-Erkennung ist während des Spiels automatisch pausiert.

## [1.31.0] – 2026-12-06
### Neu
- **4 Geschwindigkeitsstufen, Genre-Tanz & positive 3er-Serien-Sprechblasen in „🎮 Noten-Flug“ (`noteFlightThemes.js`, `noteFlightGame.js`, `index.html`):**
  - **Positive Genre-Sprechblasen bei 3er-Serien:** Werden 3 Tore in Folge bei voller Gesundheit durchflogen, jubelt das Publikum mit zum Genre passenden Lob-Sprechblasen (z. B. *„Bravissimo!“*, *„Rock on!“*, *„Pogo-Time!“*, *„Tubular!“*, *„MEGA DROP!“*, *„Erhaben!“*).
  - **4 Tempo-Stufen der Spielfigur im Genre-Stil:** Mit jeder 3er-Serie bei voller Gesundheit steigt das Tempo um eine Stufe (`1 → 2 → 3 → 4`): **👟 Stufe 1** (Zu Fuß mit Genre-Schuhen) → **⚡ Stufe 2** (Rollschuhe / Skates) → **🏎️ Stufe 3** (Genre-Auto/Motorrad: Streitwagen, Chopper, Punk-Scooter, Retro-DeLorean, Rave-Buggy, Bat-Hotrod) → **🦸 Stufe 4** (Genre-Rakete im Superman-Flug mit wehendem Cape).
  - **Beeindrucktes Tanz-Publikum:** Ab Geschwindigkeitstufe 2 (sowie bei 3er-Serien) tanzen die Zuschauer sichtbar im passenden Genre-Stil (Walzer, Headbanging mit Pommesgabeln, Pogo-Jump, 80er-Aerobics, Glowstick-Rave, Vampir-Tanz).
  - **Reset auf Stufe 1:** Jede Hindernis-Kollision setzt Geschwindigkeit und Serie sofort wieder auf Stufe 1 zurück.

## [1.30.1] – 2026-12-06
### Verbessert
- **Zufälliges Grafik-Set bei jeder neuen Runde (`noteFlightGame.js`, `noteFlightThemes.js`, `uicontroller.js`, `app.js`):**
  - **🎲 Zufällig (Standard – pro Runde)** ist ab sofort vorausgewählt: Beim Start jeder neuen Runde (*Mikrofon starten & Losfliegen*, *Touch/Maus testen* sowie *Nochmal fliegen*) wird automatisch ein anderes der 6 Comic-Grafik-Sets ausgelost (inkl. Themen-Anzeige im Start-Banner).
  - Wer möchte, kann weiterhin im Start-Popup fest auf eines der 6 Genre-Sets umstellen.

## [1.30.0] – 2026-12-06
### Neu
- **5 neue Comic-Parodie-Grafik-Sets für „🎮 Noten-Flug“ (`noteFlightThemes.js`, `noteFlightGame.js`, `index.html`, `uicontroller.js`, `app.js`, `style.css`):**
  - Neben **🏛️ Klassik (Antike Säulen & Holzschaukeln)** stehen im Start-Popup unter **🎨 Grafik-Set** ab sofort 5 weitere Genre-Welten im Paper-Cutout-Parodie-Stil bereit (inkl. Live-Vorschau `#noteFlightThemePreview` und Speicherung):
    - **🎸 Rock:** Marshall-Amp-Türme, Show-Truss mit Spotlights, Headbanger mit Bandana/Pommesgabel & E-Gitarren-Note.
    - **🧷 Punk:** Kellerclub-Ziegelmauer, Gaffa-verklebte PA-Boxen, Skateboard-Schaukel, Punks mit bunten Iros & Sicherheitsnadel-Flügel.
    - **🌴 80er Synthwave:** Retro-Neon-Sonne & Laser-Gitter, Vaporwave-Säulen, fliegende VHS-Kassette, Vokuhila & Keytar-Note.
    - **🎧 Rave:** 90er-Laserhalle, wummernde Subwoofer mit Acid-Smiley, Discokugel-Schaukel, Fischerhüte & leuchtende Glowsticks.
    - **🦇 Goth:** Vollmond-Kathedrale, Gruftsäulen mit Kerzen, Fledermaus-Flügel & blasse Toupet-Gruftis.

## [1.29.0] – 2026-12-06
### Verbessert
- **5-Punkte-Upgrade der Tonerkennung (`audioEngine.js`):**
  - **Confidence-Prüfung & Anstrich-Filter:** Verwirft kratzige oder verrauschte Bogen-/Zupfansätze beim Erstansatz (`diff > 0.18`, E-Cello `> 0.14`) statt sie in den Median aufzunehmen.
  - **Sofortiger Reset bei Tonwechseln (> 70 Cent):** Verhindert „Verschmieren“ zwischen zwei aufeinanderfolgenden Tönen bei Tonleitern, Melodien und *Noten-Flug*.
  - **Oktavsprung-Schutz & Hysterese:** Stabilisiert gehaltene Töne (`±8 %`-Tau-Hysterese) und erkennt schwache Grundwellen unter dominanten Obertönen (`2×tau`-Prüfung).
  - **Sub-Sample-Feinauflösung (`sampleStep = 1`):** Verfeinert den Bereich um `bestTau ± 3` nach der Grobsuche vollständig samplegenau vor der parabolischen Interpolation.
  - **Tiefton-Anhebung für kleine Mikrofone:** Sanfter `lowshelf`-Filter (+4,5 dB um 135 Hz für akustisches Cello, +2,5 dB für Gitarre, flat für E-Cello/Klavier) stärkt C2/G2 auf iPad & Handy.

## [1.28.1] – 2026-12-06
### Verbessert
- **Klatsch-Erkennung in „🎮 Noten-Flug“ deaktiviert (`app.js`):**
  - `isClapSuppressed()` pausiert die Klatsch- & Klopferkennung automatisch im gesamten `notenflug`-Modus, sodass perkussive Geräusche oder Begleitmusik kein versehentliches Metronom/Tap-Tempo auslösen.

## [1.28.0] – 2026-12-06
### Neu
- **Passende Hintergrundmusik & Tempo-Drumloops für „🎮 Noten-Flug“ (`noteFlightAudio.js`, `app.js`, `uicontroller.js`, `index.html`):**
  - **Eigene Hintergrundmusik für alle 11 Tonleitern:** *C-Dur*, *G-Dur*, *D-Dur*, *F-Dur*, *A-Dur*, *G-Moll*, *A-Moll*, *C-Moll (harmonisch)*, *D-Moll (harmonisch)*, *A-Moll Blues* und *Chromatisch (C2–D4)* erhalten jeweils eine zur Tonart und zum Charakter passende Bass-, Akkord- und Arpeggio-Begleitung bei 100 BPM.
  - **Tempo- & Genre-Drumloops für alle übrigen Songs:** Alle Melodien, Pop-, Rock-, Techno-, Filmmusik-, Klassik-, Meme-, Game-Musik-, Lagen- und Arpeggio-Übungen erhalten automatisch einen zum BPM-Tempo und Genre passenden Drumloop.
  - Startet sauber beim Losfliegen und stoppt automatisch bei **⏹ Beenden**, **Game Over** oder Moduswechsel; das Start-Popup zeigt vorab die aktive Begleitung (`#noteFlightBackingBadge`).

## [1.27.1] – 2026-12-06
### Verbessert
- **Touch- & Maus-Teststeuerung in „🎮 Noten-Flug“ (`noteFlightGame.js`, `style.css`, `index.html`, `app.js`, `uicontroller.js`):**
  - Die geflügelte Note lässt sich während des Spiels jederzeit direkt per **Touch-Ziehen oder gedrückter Maus** auf der Spielfläche auf die gewünschte Höhe steuern (exaktes `object-fit: contain`-Koordinatenmapping für Hoch- und Querformat).
  - Im Start-Popup steht zusätzlich **👆 Touch/Maus testen** bereit, um den Spielmodus auch ohne Mikrofon sofort ausprobieren zu können.

## [1.27.0] – 2026-12-06
### Neu
- **Spielmodus „🎮 Noten-Flug“ (`noteFlightGame.js`, `index.html`, `style.css`, `app.js`, `uicontroller.js`, `tutorials.js`):**
  - Neuer Vollbild-Lernspielmodus unter **🎯 Modus → 🎮 Noten-Flug** im Comic-Cutout-Stil: Die geflügelte Note wird über deine Live-Tonhöhe durch Tor-Lücken des gewählten Songs gesteuert (unten antike Säulen, oben Holzschaukeln).
  - **Sauberer Start & Fokus-Ansicht:** Start-Popup mit kurzem Tutorial, Songauswahl, Mikrofon-Start und „← Zurück zum vorherigen Modus“; im Spiel selbst bleibt außer der kompakten Canvas-HUD nur **⏹ Beenden** unten links (führt zurück zur Songauswahl).
  - **Dynamische `±40 Cent`-Lücke & 4-Treffer-System:** Startet in Lauf 1 mit `±40 Cent` Durchflug-Toleranz und verengt sich mit jedem abgeschlossenen Durchlauf (`±40c → ±32c → ±25c → ±18c → ±12c`).
  - **Publikums-Reaktion, Heilung & Schaden:** Erfolgreiche Tordurchflüge heilen um 1 Stufe und lassen das jeweilige Publikum applaudieren; Kollisionen sorgen für beleidigte Zuschauer, Crash-Effekt und **1. Pflaster → 2. Pflaster → Verband → Absturz & Game Over**.

## [1.26.1] – 2026-12-06
### Verbessert
- **Breite Browser-Kompatibilität (Chrome, Edge, Safari macOS/iOS, Firefox & Android):**
  - **`audioEngine.js` & `app.js`:** Wiederverwendung eines gemeinsamen Output-`AudioContext` für Referenztöne & Treffer-Piep (verhindert das 6-Context-Limit in Safari/Firefox), mehrstufiger `getUserMedia`-Fallback bei fehlenden oder rotierenden `deviceId`s (`OverconstrainedError` in Firefox/Safari/Bluetooth-Mics), kein doppelter Stream-Aufbau bei laufendem Mikrofon sowie verständliche Browser-/HTTPS-Fehlermeldungen.
  - **`audioRecorder.js` & `midiRecorder.js`:** Abwärtskompatibles `decodeAudioData`-Handling (ältere Safari-WebKit-Versionen), sicheres `close()` ohne doppelte Context-Fehler und kleinerer Base64-Chunk (`0x2000`) gegen WebKit-Callstack-Limits.
  - **`style.css`, `uicontroller.js` & `index.html`:** `.is-selected`-JS-Fallback neben `:has(input:checked)` (Firefox < 121 / älteres Safari), `touch-action`-Schutz für Zeichen-/Auswahlwerkzeuge im Editor, `-webkit-fill-available` & `-webkit-user-select` Präfixe, Firefox-Scrollbar-Support, SVG-Favicon sowie `mobile-web-app-capable` + `theme-color` Meta-Tags.

## [1.26.0] – 2026-12-06
### Verbessert
- **Windows-ähnliche Menüleiste & einheitliche Symbolleiste (`index.html`, `style.css`, `uicontroller.js`, `app.js`):**
  - Klassische obere Menüleiste mit kompakten Dropdown-Menüs für **📁 Datei** (`.mid`-Import, `.zip`-Abgaben, Update-Check, Changelog), **🎯 Modus** (`Intonation`, `Stimmgerät`, `Melodie`, `Aufnahme`, `Editor`, `Audio → MIDI`), **👁 Ansicht** (`iPad/PC` vs. `Handy`, `Display an`, `Roh-Audio-Diagnose`), **⏱ Metronom** (Start/Stopp, `Klick`/`Drums`, Tempo/Takt, `Tap`/`Fix`), **⚙️ Einstellungen** (Instrument, Mikrofon-Gain, erweiterte Audio- & Tonerkennung), **👤 User** und **❓ Hilfe** – einheitlich auf Desktop, iPad und Handy ohne separates Handy-Menü und ohne doppelte Bedienelemente.
  - Kompakte Symbolleiste direkt darunter für Mikrofonstart, Eingangspegel, Anhören, Übungsauswahl und aktiven Modus-Status.
- **Fortschrittsübersicht ins User-Menü verlegt (`index.html`, `uicontroller.js`):**
  - **📊 Fortschrittsübersicht** (und bei Lehrer-Profilen **👩‍🏫 Lehrer-Bereich**) sitzen jetzt logisch gebündelt direkt im **👤 User**-Menü statt in der musikalischen Modus-Auswahl.
- **Aktualisierte Tutorials & Kurzanleitung (`tutorials.js`, `index.html`):**
  - Alle Modus-Tutorials, Rollen-Workflows (Schüler, Lehrer, Songwriter), Handy-Hinweise, Beginner-Guide-Texte und die **❓ Hilfe** an die neue Menüleiste, Dropdowns und das **👤 User**-Menü angepasst.

## [1.25.0] – 2026-12-06
### Verbessert
- **Standardstart im Cello-Modus mit „C-Dur (2 Oktaven, 1. Lage)“ (`app.js`):**
  - Beim Start als Cello-Spieler öffnet die App jetzt direkt im Cello-Intonationsmodus (`position`) mit der vorausgewählten Übung **`C-Dur (2 Oktaven, 1. Lage)`** (`midi/tonleitern/c_dur.mid`) auf Griffbrett und im Song-Dropdown.
- **Einheitliche UI über alle Modi & Dropdowns statt Button-Flut (`index.html`, `style.css`, `uicontroller.js`, `app.js`):**
  - **Einheitliche Kopfleiste:** Die 8 Modus-Radio-Buttons und das doppelte Modus-Gitter im Menü wurden durch ein zentrales Modus-Dropdown (`#selectPlayMode`) neben der Übungsauswahl ersetzt – einzeilig, konsistent und ohne Duplikate auf PC, iPad und Handy.
  - **Bereinigte Menüs & Einstellungen:** Doppelte Instrument-, Ansicht-, Display-an-, Metronom-, Anhören- und Profil-Bedienelemente zwischen Top-Bar, `☰ Menü`, `⚙️ Einstellungen` und `📊 Fortschritt` entfernt (`#settingsModal` ist jetzt rein für Audio & Erkennung zuständig).
  - **Dropdown-Konsolidierung in allen Modus-Leisten:** Einheitliche `.mode-toolbar-card`-Steuerleisten über dem Arbeitsbereich mit kompakten `<select>`-Menüs für Verlauf (`#selectHistoryViewMode`, `#selectHistoryAction`), Melodie (`#selectMelodyView`, `#selectMelodyTrainer`), Aufnahme (`#selectRecordAction`), Editor (`#selectEditorTool`, `#selectEditorDuration`, `#selectEditorNoteAction`, `#selectEditorAction`, `#selectAddEditorTrack`), Fortschritt (`#selectProgressFilter`), Audio→MIDI (`#selectMidiTransposePreset`) und Lehrer (`#selectTeacherAction`).

## [1.24.1] – 2026-12-06
### Verbessert
- **Abgerundete Song-Längen bis zu vollständigen Abschlüssen / Da Capos (max. 4×):**
  - Alle 41 Beispiel-Songs (*Melodien*, *Pop*, *Rock*, *Techno*, *Filmmusik*, *Memes*, *Game-Musik*, *Klassik (Cello)*) auf das **2- bis 4-Fache** verlängert (ca. 20–56 s Spieldauer), sodass keines der Stücke mehr mitten im Thema abbricht.
  - Stücke enden jetzt jeweils musikalisch sauber nach dem B-/Mittelteil bzw. am **Da Capo** und auf dem Schlussgrundton – z. B. *Ode an die Freude* (`A1–A2–B–A2`), *Für Elise* (`A–B(F-Dur)–A`), *Menuett in G* (`Teil 1–Teil 2–Da Capo bis G`), *Morgen kommt der Weihnachtsmann* (`A–B–Da Capo`), *Korobeiniki* (`A–A–B–A`), *Also sprach Zarathustra* (inkl. 3. Aufschwung bis C-Dur-Kadenz) und *Bruder Jakob* (vollständig aufgelöster 3-stimmiger Kanon-Schluss).

## [1.24.0] – 2026-12-06
### Verbessert
- **Verbesserte Rhythmik, Pausen & Mehrstimmigkeit für Beispiel-Songs (`generate_midis.py`):**
  - Gleichförmige Viertel-Stücke (*Alle meine Entchen*, *Ode an die Freude*, *4-Akkord Pop-Hook*, *Blues Pentatonik in A*, *Dies Irae*, *Morgen kommt der Weihnachtsmann* u. a.) auf authentische Achtel-, punktierte Viertel-, Halbe- und Atem-/Auftakt-Pausen (`(None, beats)`) umgestellt.
  - Alle 41 Stücke in **Melodien**, **Pop**, **Rock**, **Techno**, **Filmmusik**, **Memes**, **Game-Musik** und **Klassik (Cello)** um passende Begleitstimmen (2–4 Spuren: Klavier, Bass, Violine, Gitarre, Chor, Orgel, Marimba – inkl. echtem 3-stimmigem Kanon bei *Bruder Jakob* & *Kanon in D*) als Standard-MIDI-Format-1 mit General-MIDI Program Changes (`0xC0`) erweitert.
- **Vollständige Mehrspur-Unterstützung in beiden Editor-Modi (`midihandler.js`, `midiRecorder.js`, `app.js`, `uicontroller.js`):**
  - `MidiHandler.parseArrayBuffer()` dekodiert Track-Namen (`0xFF 0x03`), GM-Instrumente (`0xC0`) sowie Spur-Pausen sauber getrennt nach Lead-Melodie (für Übe-/Melodie-Modi) und `parsed.tracks` (für den Editor).
  - `loadEditorManifestEntry()`, das Song-Dropdown (`#selectExercise` im Editor-Modus), `saveToAppLibrary()` und der MIDI-Export/Import laden, synchronisieren (inkl. Song-BPM & Spurenpaneel) und spielen alle Begleitstimmen sowohl im **Songwriter-Editor** als auch im **Lehrer-/Standard-Editor**.

## [1.23.1] – 2026-12-06
### Hinzugefügt
- **Pausen in allen Editoren einzeichnen (`⏸ Pause`):**
  - Neues Werkzeug **`⏸ Pause`** (`#btnToolRest` / `editorTool = 'rest'`) in der Editor-Leiste (für Songwriter, Lehrer & Schüler): Klick/Tap ins Notenblatt fügt eine Pause ein (`1T`), deren Länge sich über **`♩ Länge`** (`Achtel`, `Viertel`, `Punktierte`, `Halbe`, `Ganze`) umschalten, per Ziehen/Pfeiltasten verschieben, kopieren/einfügen und mit `🧽 Radierer` oder `🗑` löschen lässt.
  - Vollständige Darstellung echter Pausenzeichen (`drawRestGlyph`) im Editor, PNG-Export, Aufnahme-Notenblatt und Live-Verlauf sowie exaktes Timing bei Ein-/Mehrspur-Wiedergabe, Auto-Bereinigen (`cleanupNoteSequence`) und MIDI-Export/Re-Import (`midiRecorder.js`, `midihandler.js`).

## [1.23.0] – 2026-12-06
### Verbessert
- **Bereinigte Auto-Gain-Logik & einmalige Session-Erklärung:**
  - Doppelte Gain-Regler und -Hinweise aus **⚙️ Einstellungen** (`#selectGainPreset`, Gain-Faktoren bei `#selectMicMode`) und dem Auto-Gain-Popup (`#selectModalFixedGain`) entfernt.
  - Die Gain-Einstellung befindet sich jetzt zentral an einer Stelle im **`☰ Menü`** (`#selectMenuGainPreset` mit **Auto** und festen Stufen `1×`–`12×` sowie `🔄 Einmessen`).
  - Beim **ersten Start des Mikrofons pro Session** erscheint (im Auto-Modus) automatisch einmalig das Erklär- und Einmess-Popup (`#autoGainModal`); manuelles Abbrechen beendet laufende Messfenster sofort sauber (`abortGainSampleCapture`), und gesetzter fester Gain wird nicht überschrieben.
- **Farblich hervorgehobener Menü-Button:** Der Button **`☰ Menü`** (`#btnMobileMenu`) hebt sich jetzt deutlich durch einen violett-blauen Farbverlauf (`#6366f1` → `#4f46e5`) in der Kopfleiste ab.

## [1.22.1] – 2026-12-06
### Verbessert
- **Schnellere Tonerkennung & großzügiger Ton-Spielraum für Klavier und Gitarre:**
  - **Geschwindigkeit vor Cent-Feinmessung (`audioEngine.js`, `app.js`):** Erkennungs-Intervall für **🎹 Klavier** und **🎸 Gitarre** auf `18 ms` (~55 Hz) beschleunigt, YIN-Analysefenster im Melodie-Speed-Modus verkleinert (`winSize <= 1024`, `sampleStep = 3`), `historySize = 2` und `requiredHoldFrames = 2` (~36 ms Ansprechzeit).
  - **Sinnvolle Spielräume statt enger ±12-Cent-Grenze (`app.js`, `fretboardUI.js`, `uicontroller.js`):** Akzeptiert gespielte Töne auf der **🎸 Gitarre** bis **`±40 Cent`** (Warnbereich `±65c`) und am **🎹 Klavier** bis **`±45 Cent`** (Warnbereich `±70c`) direkt grün mit **„✓ Ton getroffen“**, inklusive fairerer Punktbewertung (während Cello präzise bei `±12 Cent` und Gitarren-Tuner beim Stimmen bei `±15 Cent` bleiben).

## [1.22.0] – 2026-12-05
### Verbessert
- **Instrumenten-optimierte Tonerkennung & weitere Performance-Fixes (`audioEngine.js`):**
  - Dynamische Bandpass-Filterung, `yinThreshold`, Subharmonik-Toleranz und Halteframes pro Instrument: **🎻 Cello** (`45–1350 Hz`, `5` Frames), **🎸 Gitarre** (`65–2200 Hz`, `3` Frames für gezupfte Impulse) und **🎹 Klavier** (`45–3200 Hz`, `3` Frames für schnelle Töne bis `E6` und darüber).
  - Vorab allozierter `yinDiffBuffer` ohne GC-Druck pro Frame sowie gedrosseltes `pitchCurve`-Rendering (`~15 Hz`) bei anhaltender Stille.
- **Aufgeräumte & vereinheitlichte UI für iPad/PC, Handy & alle Modi:**
  - Kompakte einzeilige Kopfleiste mit festem **`☰ Menü`** auch in der iPad-/Desktop-Ansicht (Instrument, Metronom-Details/Drums/BPM/Taktart, Auto-Gain, Einstellungen, Feedback & Hilfe gebündelt), automatische Ausblendung ungenutzter Song-/Metronom-Regler in Stimmgerät/Fortschritt/Lehrer und einheitliche Panel-Breite (`1080 px`) über alle Modi.
- **„💡 Nächster Schritt“-Leiste (`#beginnerGuideBar`):**
  - Pulsiert dezent im Stil des Mikrofon-Buttons (`guideIdlePulse`) und blendet sich nach **10 Sekunden** automatisch sanft aus (erscheint beim Moduswechsel erneut für 10 Sekunden).

## [1.21.2] – 2026-12-05
### Behoben
- **Reaktionsschnelle UI nach Mikrofonstart (Fix gegen Einfrieren):**
  - Entfernt überflüssiges Neuaufbauen der Editor-Spuren-Liste (`syncEditorTracksUI`) auf jedem Audio-Frame in `renderVisuals()` sowie doppeltes `getUserMedia()` beim ersten Mikrofonstart in `toggleAudio()`.
  - Synchronisiert geänderte Ruheschwellen sauber auf `rmsThreshold` (`setBaseRmsThreshold`), begrenzt die Tonhöhen-Analyse auf max. ~30 Hz (`detectIntervalMs`) mit halbiertem YIN-Rechenaufwand (`sampleStep = 2`) und überspringt redundante Canvas-/DOM-Updates bei anhaltender Stille.
  - Korrigiert den Sekundenzähler im Auto-Gain-Popup (`captureAudioSampleWindow`) und schließt `#autoGainModal` nach erfolgreicher Kalibrierung automatisch nach 1,3 Sekunden, damit die Bedienelemente danach sofort wieder frei klickbar sind.

## [1.21.1] – 2026-12-05
### Behoben
- **Aktuellen Modus beim Song-Laden beibehalten:** Beim Auswählen eines Stücks über das Song-Dropdown (`#selectExercise`), beim MIDI-Import oder über Tutorial-Beispiele bleibt der jeweils aktive Modus (**Stimmgerät**, **Intonation**, **Melodie**, **Aufnahme**, **Editor**, **Audio→MIDI**, **Fortschritt**, **Lehrer**) – sowohl in der Desktop-/iPad- als auch in der Handy-Ansicht – erhalten, statt automatisch in den Melodie-Modus zu springen.

## [1.21.0] – 2026-12-05
### Verbessert
- **Songwriter- & Editor-Leiste fest am unteren Bildschirmrand:**
  - Alle Wiedergabe-, Aufnahme- (`▶ Abspielen`, `🔊 Audio`, `⏺ Aufnahme`, `🎛 Spuren`, Instrument, Laden) sowie Lehrer-Editor-Werkzeuge (`👆 Bearbeiten`, `✏️ Stift`, `🧽 Radierer`, `⬚ Auswahl`, Tonhöhe/Position/Länge/Kopieren/Einfügen, `🧹`, `✕`, `💾 Speichern`, `⬇ .mid`, `🖼 PNG`) sitzen jetzt als schlanke, durchgängige Werkzeugleiste (`#editorBar`) direkt am unteren Bildschirmrand.
- **Versionshinweis im Editor ausgeblendet & Hintergrund-Benachrichtigung:**
  - Im Editor-Modus wird die untere Versions-Fußzeile (`#appFooter`) ausgeblendet, damit die Editor-Leiste direkt am unteren Rand sitzt; die Hintergrund-Versionsprüfung (`VersionChecker`) läuft weiter und blendet bei einer neuen App-Version automatisch ein schwebendes Update-Banner (`#updateToast`) mit direktem **„🔄 Update laden“**-Button ein.

## [1.20.0] – 2026-12-05
### Hinzugefügt
- **Klavier-Empfindlichkeit & automatischer Auto-Gain (`#autoGainModal`):**
  - Erhöhte Standard-Empfindlichkeit im **Klavier-Modus (`🎹 Klavier`)** (`5,5×`) für sofort bessere Tonerkennung aus normalem Übungsabstand.
  - Beim **ersten Aktivieren des Mikrofons** öffnet sich automatisch das Einmess-Popup **„🎯 Auto-Gain · Mikrofon einmessen“** (ohne weiteren Mikrofon-Button) und startet sofort: **4 s ein paar Töne spielen**, danach **2,5 s kurz ruhig bleiben**, um den optimalen Gain und die passende Ruheschwelle automatisch zu berechnen und zu speichern.
- **Manuelle Gain-Auswahl & Wiederholung in Menü und Einstellungen:**
  - Im **`☰ Menü`** (`#btnMenuAutoGain`, `#selectMenuGainPreset`) und unter **`⚙️ Einstellungen`** (`#btnOpenAutoGainSettings`, `#selectGainPreset`) lässt sich die Auto-Gain-Einmessung jederzeit wiederholen oder alternativ ein fester Gain-Wert (`1×` bis `12×`) wählen.

## [1.19.1] – 2026-12-05
### Hinzugefügt
- **Gitarren-MIDI-Instrument (`🎸 Gitarre`):** Neue gezupfte Gitarren-Synthese in [midiRecorder.js](file:///c:/CelloApp_antigrav/midiRecorder.js) und [midiOut.js](file:///c:/CelloApp_antigrav/midiOut.js) – verfügbar in Aufnahme, Melodie, Editor und Audio→MIDI.
- **Automatische MIDI-Instrumenten-Vorauswahl:** Beim Wählen des gespielten Instruments (`🎻 Cello`, `🎸 Gitarre`, `🎹 Klavier`) wird in Melodie, Aufnahme, Editor (Spur 1) und Audio→MIDI direkt das passende MIDI-Wiedergabeinstrument vorausgewählt.

## [1.19.0] – 2026-12-05
### Hinzugefügt
- **Display dauerhaft anlassen bei aktivem Mikrofon (Screen Wake Lock für iPad / iPhone / Handy):**
  - Fragt beim App-Start im Setup-Dialog ab, ob das Display während des Übens aktiv bleiben soll (**`🔆 Display anlassen [Empfohlen]`** vs. **`🔒 Normale Sperre`**).
  - Aktiviert `navigator.wakeLock.request('screen')` automatisch, sobald das Mikrofon läuft (inkl. Re-Aktivierung bei Rückkehr in den Tab), und gibt die Display-Sperre beim Stoppen des Mikrofons wieder frei.
  - Jederzeit umschaltbar unter **`⚙️ Einstellungen`** (`#btnToggleKeepAwake`) und im **`☰ Menü`** (`#btnMenuKeepAwake`).

## [1.18.5] – 2026-12-05
### Verbessert
- **Handy-Kopfzeile im Melodie- & Stimmgerät-Modus:** Das blau hinterlegte Modus-Badge neben dem Mikrofon-Button wurde entfernt und **`☰ Menü`** fest rechts gegenüber von **`🎤 Mikrofon starten`** positioniert, sodass er auch auf schmalen Handy-Displays (`390 px`) im Melodie-Modus jederzeit direkt erreichbar bleibt.

## [1.18.4] – 2026-12-05
### Verbessert
- **Mikrofon-Hinweis im Ruhezustand:** Solange das Mikrofon ausgeschaltet ist, pulsiert der Button **`🎤 Mikrofon starten`** alle 5 Sekunden dezent auf (`micIdlePulse`), um freundlich darauf hinzuweisen, das Mikrofon zum Üben zu aktivieren.

## [1.18.3] – 2026-12-05
### Verbessert
- **Gitarren-Blues-Pentatonik in A (5. Lage):** `Blues Pentatonik in A` nutzt jetzt die klassische Gitarren-Box (Bünde 5–8) und startet auf der tiefen **E-Saite im 5. Bund (`A2`)**, inklusive korrekter Bünde in Griffbrett, Tabulatur und Hinweiszeile (`Saite E, Bund 5`).

## [1.18.2] – 2026-12-05
### Hinzugefügt
- **Standard-Übung für Klavier:** Beethovens gemeinfreies Stück **„Für Elise (Beethoven · Public Domain)“** (`WoO 59`, rechts-Hand-Thema `E5–D#5–...`, 116 BPM) ergänzt und automatisch als Startstück gewählt, wenn **🎹 Klavier** gewählt ist.

## [1.18.1] – 2026-12-05
### Verbessert
- **Standard-Übung für Gitarre:** Wird **🎸 Gitarre** gewählt (beim Start oder im Menü/Einstellungen), startet die Übungsauswahl direkt mit **Blues Pentatonik in A** statt mit der *1. Lage (Cello)*.

## [1.18.0] – 2026-12-05
### Hinzugefügt
- **Instrumenten-Auswahl beim Start (`🎻 Cello (Empfohlen)`, `🎸 Gitarre`, `🎹 Klavier`):**
  - Wählt im Melodie-Modus direkt die passende Ansicht (`Cello + Noten`, `Gitarre + Tab` oder `Klavier + Noten`) vor.
  - **🎸 Gitarre:** Bekommt einen eigenen 6-Saiter-Tuner (Standardstimmung `E2 · A2 · D3 · G3 · H3 · E4`), während *Intonation* automatisch ausgeblendet wird.
  - **🎹 Klavier:** Blendet *Stimmgerät* und *Intonation* automatisch aus und startet Schüler direkt in *Melodie*.
- **Handy-Einstellungs-Menü (`☰ Menü`):**
  - Ersetzt im Handy-Modus den oberen Modus-Reiter und alle Neben-Buttons durch ein strukturiertes Menü (Modi, Instrument, Metronom/Üben, Display & Einstellungen).
  - Zeigt beim ersten Öffnen des Menüs ein eigenes Menü-Tutorial (`mobilemenu`) und verweist in den Handy-Tutorials auf **`☰ Menü`**.

## [1.17.0] – 2026-12-05
### Hinzugefügt
- **Geräte-Abfrage beim Start (`📱 Handy` vs. `💻 iPad / PC`):**
  - Beim ersten Start wird abgefragt, ob die App auf einem Handy oder iPad/PC genutzt wird (jederzeit umschaltbar oben über den Button oder in *Einstellungen*).
- **Reduzierte Handy-UI & Handy-Tutorials (`body.device-mobile`):**
  - In **🎚 Stimmgerät**, **🎯 Intonation** und **🎵 Melodie** wird die Oberfläche auf das Wesentliche reduziert (ohne Metronom, Verlaufskurve/Notenverlauf bzw. erweiterte Trainer-Regler) mit passenden Handy-Tutorials.
  - In allen übrigen Modi (**Aufnahme**, **Editor**, **Audio→MIDI**, **Fortschritt**, **Lehrer**) weist ein klarer, nicht blockierender Hinweis darauf hin, dass diese Ansichten für größere Displays gedacht sind – inklusive voller Nutzbarkeit auch auf dem Handy und 1-Klick-Wechsel zu iPad/PC.

## [1.16.0] – 2026-12-05
### Hinzugefügt
- **Audio → MIDI Studio-Erweiterung:**
  - **Halbtonweise Transposition (±2 Oktaven):** Schieberegler und Schnell-Buttons (`-12`, `-1`, `+1`, `+12`, `0`) von `-24` bis `+24` Halbtöne.
  - **Musikalisch quantisierter Arpeggiator (`🔁 Arpeggiator`):** Steuerbar nach **BPM**, **Notenwert** (`1/2`, `1/4`, `1/8`, `1/8T`, `1/16`, `1/32`), **Schrittanzahl** (1–16), **Schrittgröße** (`-4` bis `+7` Stufen) und **Tonart-Auswahl** (alle 12 Grundtöne + Dur, Moll, Harmonisch Moll, Pentatonik, Dorisch, Mixolydisch, Chromatisch) mit Live-Muster-Vorschau.
  - **ADSR-Sektion zur MIDI-Velocity-Steuerung (`📈 ADSR · MIDI-Velocity`):** Einstellbares *Attack*, *Decay*, *Sustain* und *Release* mit SVG-Hüllkurve, dynamischer Step-/Envelope-Velocity (inkl. externem CC#7 & internem Synth) sowie **`🎹 Test-Ton (C3)`** zum schnellen Vorhören.

## [1.15.0] – 2026-12-05
### Hinzugefügt
- **Direkter Rollen-Einstieg beim Öffnen & Profilwechsel:**
  - `🎓 Schüler` startet direkt im **🎚 Stimmgerät**.
  - `👩‍🏫 Lehrer` startet direkt auf der neuen, nur für Lehrer sichtbaren Seite **👩‍🏫 Lehrer**.
  - `🎸 Songwriter` startet direkt im **✏️ Editor** (mit geöffnetem Mehrspur-Arranger).
- **Neue Lehrer-Seite (`👩‍🏫 Lehrer`):**
  - Übersicht über alle angelegten Schüler inkl. direktem Link zu deren **📋 Lehrplan & Fortschritt**, sichtbarem Fortschrittsbalken bei vorhandenen/importierten Daten, **🎓 Tutorial zum Übungsaufbau**, **📤 Export**, Schnellstart in Editor/Aufnahme sowie **📥 Schüler-Abgabe (.zip) importieren**.
  - Importierte Schüler-Abgaben zeigen im Editor direkt den **Score pro Note (0–100P)** sowie den Button **🔊 Audio** zum Abspielen der passenden Schüler-Aufnahme (`.wav`).
- **4-Spur-Editor für Songwriter (`🎛 Spuren`):**
  - Erweiterter Mehrspur-Arranger für bis zu **4 Spuren** (z. B. `🎻 Cello`, `🎸 Bass`, `🎶 Gesang`, `🎹 Klavier`), paralleles Abspielen über integrierte Software-Instrumente und Export als Mehrspur-MIDI (Type-1 `.mid`).

## [1.14.1] – 2026-12-05
### Verbessert
- **ZIP-Dateiname bei Lehrer-Abgabe:** Enthält jetzt übersichtlich Schüler-Name, Datum (`YYYY-MM-DD`) und Songname (z. B. `CelloAbgabe_Mia_2026-12-05_Alle_meine_Entchen.zip`).

## [1.14.0] – 2026-12-05
### Hinzugefügt
- **Schüler-Abgabe an Lehrer senden (`📤 An Lehrer senden`):**
  - Erstellt ein ZIP-Paket (`submissionBundle.js`) mit Score + Einzelnoten inkl. Pitch-Bewertung (`score_bewertung.json`), MIDI (`noten.mid`), Audio-Aufnahme (`aufnahme.wav`) und Schüler-/App-Infos (`schueler_info.json`: Name, App-Version, Kammerton, Mikrofon-Profil, Gerät).
  - Nutzt auf iPad/iPhone/macOS automatisch das native Apple Teilen-Menü (`navigator.share`) und lädt die `.zip`-Datei am PC direkt herunter.
  - Zeigt vor dem Abschicken einen klaren Datenschutz-Hinweis an, dass der Lehrer auch Audio-Aufnahmen erhält.
- **Lehrer-Import & Review (`📥 Schüler-Abgabe importieren`):**
  - Auf `📊 Fortschritt` können Lehrer empfangene `.zip`-Abgaben sicher einlesen, die Schüler-Audioaufnahme direkt abspielen, Einzelnoten farbcodiert prüfen, in den Notenblatt-Editor übernehmen oder in den Schüler-Fortschritt speichern.
  - Weist beim Import deutlich darauf hin, dass Dateien ungeprüft sind und nur von vertrauenswürdigen Personen geöffnet werden sollten.
- **Tutorials & Hilfe-Anleitung** für Abgabe-Export, Import und die neuen Rollen-Workflows ergänzt.

## [1.13.0] – 2026-12-05
### Hinzugefügt
- **Rollen-Profile (`🎓 Schüler`, `👩‍🏫 Lehrer`, `🎸 Songwriter`):**
  - Beim Öffnen der App wählt der Nutzer zusätzlich zum Namen seine Rolle – alle Modus-Tutorials passen sich gezielt darauf an (Schüler-Lernpfad, Lehrer-Lektionserstellung oder Songwriter-DAW-Workflow).
- **Lehrer → Schüler-Lehrplan (To-Do-Liste):**
  - Über den neuen Speichern-Dialog in *Aufnahme* und *Editor* lassen sich Übungen direkt in den Lehrplan eines Schülers (inkl. Ziel-Punktzahl und Übe-Hinweis) eintragen.
  - Offene Aufgaben erscheinen als kompaktes **Lehrplan-Banner beim Start** sowie als interaktive **To-Do-Liste auf `📊 Fortschritt`** und haken sich automatisch ab, sobald die Ziel-Punktzahl erreicht wurde.
- **Drumkit-Metronom (12 Grooves):** Umschalter **`⏱ Klick` / `🥁 Drums`** direkt im Metronom mit je **3 Rock-, Pop-, Jazz- und Blues-Grooves**.
- **Neue Seite `🎛 Audio→MIDI`:** Wandelt erkannte Cello-Noten live in MIDI-Signale um und sendet sie wahlweise an interne Synths (Klavier, Cello, Orgel, Chor, Violine, Marimba) oder via Web MIDI an externe MIDI-Instrumente/DAWs.

## [1.12.0] – 2026-12-05
### Hinzugefügt
- **Editor-Werkzeugleiste (`✏️ Stift`, `🧽 Radierer`, `⬚ Auswahl`):**
  - **`✏️ Stift`:** Neue Noten direkt per Klick/Touch an der gewünschten Tonhöhe ins Notenblatt einzeichnen (gedrückt halten & hoch/runter ziehen feinjustiert den Halbton).
  - **`🧽 Radierer`:** Einfaches Löschen einzelner Noten per Klick/Tap oder Überfahren.
  - **`⬚ Auswahl` (Mehrfachauswahl):** Rahmen um mehrere Noten ziehen (oder Umschalt+Klick in *Bearbeiten*), um ganze Gruppen gemeinsam hoch-/runterzutransponieren, zu verschieben, Notenlängen zu ändern oder zu löschen.
  - **Kopieren & Einfügen (`📋 Kopieren`, `📌 Einfügen` / `Strg+C` & `Strg+V`):** Dupliziert ausgewählte Einzelnoten oder ganze Notengruppen direkt an der Auswahl oder am Ende des Stücks.

## [1.11.0] – 2026-12-05
### Hinzugefügt
- **Schaltbare Gehör-Challenge im Melodie-Modus (`👂 Nach Gehör`):**
  - Nach 2 abgeschlossenen Durchläufen blendet sich ab dem 3. Durchlauf das Griffbrett automatisch aus und zeigt die Anzeige **„Spiele nach Gehör“** (inkl. Buttons **⏭ Überspringen** zum sofortigen Wiedereinblenden des Griffbretts und **✕ Abschalten**).
  - Wartet pro Ton 1 Sekunde auf die eigene Suche und blendet anschließend den Zielton als langsam lauter werdenden Referenzton ein (`startGradualReferenceTone`), bis der Ton sauber getroffen wurde.
  - Nach dem 3. Durchlauf erscheint eine eigene **Gehör- & Flüssigkeits-Auswertung** (Anteil ohne Hörhilfe, Ø Suchzeit pro Ton, Flüssigkeits-Bewertung in %) sowie konkrete Übe-Empfehlungen, an welchen Tönen besonders gearbeitet werden sollte.

## [1.10.0] – 2026-12-05
### Hinzugefügt & Verbessert
- **Lokale Nutzer-Profile & Datenschutz-Hinweise:**
  - Beim ersten Öffnen fragt die App nach einem **Profilnamen** (ohne Anmeldung/Konto, rein lokal für Fortschritte & mehrere Schüler/Lehrer auf demselben Gerät) und weist klar darauf hin, dass ein aktives Mikrofon laufend live zuhört, **nichts dauerhaft speichert und keine Audiodaten weitergibt**.
  - Im Bereich **💬 Tester-Feedback** erscheint zusätzlich ein expliziter Hinweis, dass freiwillig eingesendete Feedback-Audios durch Drittdienste bzw. KI-Werkzeuge ausgewertet werden können.
- **Schwierigkeits-Sortierung:** Alle Stücke im Manifest sind automatisch nach **Tempo, Anzahl verschiedener Töne und gespielten Saiten** bewertet und in jeder Kategorie von **🟢 Einsteiger** über **🟡 Mittel** bis **🔴 Fortgeschritten** sortiert.
- **Anfänger-Leiste & bebilderte Erststart-Tutorials:** Jeder Modus erklärt oben in einem klaren Schritt-Hinweis die nächste Aktion und zeigt beim ersten Öffnen eine **bebilderte SVG-Anleitung mit 3 Schritten sowie 2–3 direkten Beispiel-Empfehlungen** zum Ausprobieren.
- **Modus `🎯 Intonation` (ehem. Lage) + `📈 Tonhöhe über Zeit`:** Umbenennung von *Lage* in *Intonation* inkl. scrollender Echtzeit-Tonhöhenkurve mit ±12c-Grünzone.
- **Song-Punktzahl (0–100 Pkt.) & Seite `📊 Fortschritt`:** Trackt Bestleistung, letzten Durchlauf und Versuche pro Lied im aktiven Profil, empfiehlt nächste Übungen und bietet Filter nach Schwierigkeit sowie Suche.

## [1.9.0] – 2026-12-05
### Hinzugefügt
- **Eigener Modus `🎚 Stimmgerät`:** Großes 4-Saiten-Panel (`C2`, `G2`, `D3`, `A3`) mit Live-Abweichungsbalken, Prozent-/Cent-Logik, grünem Haken bei stabil gestimmter Saite und Referenzton-Wiedergabe per Klick/Tap.
- **Melodie-Trainer & Lern-Verlauf:**
  - **Lern-Fortschritt pro Stück:** Speichert automatisch die letzten 5 Durchläufe in `localStorage` (`cello_melody_progress_v1`) und zeigt den Trend direkt in der Durchlauf-Feedback-Box.
  - **`🔊 Zielton`:** Spielt den aktuell erwarteten Zielton jederzeit als Referenz vor.
  - **`🔁 Loop A–B`:** Endlosschleife für beliebige Notenbereiche (von–bis) zum gezielten Üben schwerer Stellen.
  - **`📈 +5 BPM`:** Automatische Tempo-Steigerung um +5 BPM nach jedem abgeschlossenen Durchlauf.
  - **`🎯 Oktav-Match` (Gitarre & Klavier):** Echte ±1-Oktaven-Erkennung in der Audio-Engine (`CelloAudioEngine.setOctaveMatch`), die sich in der Gitarren- und Klavier-Ansicht automatisch aktiviert und umschaltbar bleibt.
- **Mikrofon- & iOS-Komfort:**
  - **`🎙 2s Stille messen`:** Misst 2 Sekunden Raumgeräusche und setzt den Stille-Schwellenwert automatisch über das 95.-Perzentil (`noiseFloorRms * 1.45`).
  - **`〰️ Vibrato-Glättung`:** Optionaler Anzeige-Filter in den Einstellungen für eine ruhigere Nadel- und `<>`-Darstellung beim Vibrato ohne Verzögerung der Tonerkennung.
  - **iOS/iPadOS Audio-Lifecycle-Guard:** Reaktiviert `AudioContext`s automatisch bei Berührung (`pointerdown`/`touchstart`) und beim Zurückkehren aus dem Hintergrund (`visibilitychange`).

## [1.8.3] – 2026-12-05
### Hinzugefügt
- **8 weitere gemeinfreie Filmmusik-Klassiker (`Filmmusik`):** *Mars, der Kriegsbringer (Holst)*, *Walkürenritt (Wagner)*, *Nimrod (Elgar)*, *7. Sinfonie Allegretto (Beethoven)*, *Clair de Lune (Debussy)*, *Gymnopédie Nr. 1 (Satie)*, *Lacrimosa (Mozart)* und *Cavalleria Rusticana · Intermezzo (Mascagni)*.

## [1.8.2] – 2026-12-05
### Hinzugefügt
- **Neue Tonleitern:** *D-Dur*, *F-Dur*, *A-Dur*, *C-Moll (harmonisch)*, *D-Moll (harmonisch)*, *G-Moll (natürlich)*, *A-Moll Blues-Tonleiter* sowie *Chromatisch (1. Lage · C2–D4)*.
- **Neue Arpeggios:** *D-Dur*, *F-Dur*, *C-Moll*, *D-Moll*, *A-Moll* (jeweils 2 Oktaven) sowie die Dominantseptakkorde *D7* und *G7*.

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
