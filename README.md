# Kreislauf

Interaktive Lernseite: π, Bogenmaß, Einheitskreis, Sinuskurve, Sinus- und Kosinussatz zum Ausprobieren statt Auswendiglernen

**Live:** https://jochenrieger.github.io/kreislauf/

![Startseite von Kreislauf](og.png)

## Levels

1. **π** – Rad einmal abrollen, Umfang mit dem Durchmesser vergleichen; π mit Zufallsregen schätzen (Monte-Carlo)
2. **Bogenmaß** – Radius als Maßband um den Kreis wickeln, Winkel ziehen und in Grad, rad und Vielfachen von π ablesen
3. **Sinus und Kosinus** – Punkt auf dem Einheitskreis drehen, cos und sin als Koordinaten sehen, Sinus- und Kosinuskurve live mitzeichnen
4. **3D-Spirale** – Kreisbewegung über die Zeit: von vorn ein Kreis, von der Seite die Sinuswelle, von unten die Kosinuswelle
5. **Sinussatz und Kosinussatz** – Dreieck mit ziehbaren Ecken, alle Werte live; Quiz „Welcher Satz hilft?“ (WSW, WWS, SsW, SWS, SSS)
6. **Winkel-Sniper** – 10 Runden: Winkel im Bogenmaß oder Hinweis zu cos und sin, Stelle am Kreis antippen

## Funktionen

- Aufgaben pro Level mit XP und Rängen
- Fortschritt bleibt im Browser gespeichert (localStorage), kein Konto, keine Datenübertragung
- Für Handy und Tablet gebaut; auf iPhone und iPad über „Teilen → Zum Home-Bildschirm“ als App-Symbol ablegen
- Berücksichtigt die Systemeinstellung „Bewegung reduzieren“

## Technik

- Eine HTML-Datei, kein Build-Schritt
- Canvas 2D für die Levels 1–3, 5 und 6
- Three.js 0.187 per Import Map von jsDelivr für Level 4
- Schriften: Bricolage Grotesque, Atkinson Hyperlegible (Google Fonts)
- Braucht Internet für Schriften und Three.js; ohne Internet laufen alle Levels außer der 3D-Spirale

## Lokal starten

```sh
python3 -m http.server 8000
```

Dann http://localhost:8000 öffnen. Direkt per Doppelklick geht auch, solange Internet da ist.
