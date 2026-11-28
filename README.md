# Brewchain – Hobbybrau-App (PWA & Android APK)

Deine kostenlose, 100 % offline-fähige **Hobbybrau-App**, kompatibel mit Anlagen wie dem **Grainfather G30** und dem **Speidel Braumeister 10L**.

> **Hinweis / Marken-Disclaimer:** Brewchain ist ein unabhängiges, nicht-kommerzielles Hobbybrauer-Projekt. Es besteht keinerlei geschäftliche Verbindung zu oder Billigung durch Markeninhaber (wie Grainfather, Speidel, Brewfather o. ä.). Alle Markennamen dienen ausschließlich der Beschreibung der technischen Kompatibilität (§ 23 MarkenG).

## Funktionen
- **Rezept- & Braurechner:** Live-Berechnung von Stammwürze (°Plato / SG), Restextrakt, ABV, Bittere (IBU nach Tinseth inkl. Vorderwürze & Whirlpool), Farbe (EBC nach Morey), Kalorien & BJCP-Stil-Zielbereichen.
- **Grainfather G30 Ausrüstungsprofil:** Exakte G30-Wassermengen (`Hauptguss = Schüttung × 2,7 + 3,5 L Totraum`), Nachguss, Einmaischtemperatur, Pfannevoll-Volumen & automatische 30-L-Überlauf-/Schüttungswarnungen.
- **Rezept-Import & Export:** 1-Klick-Import für **Brewfather (.json)**, **MaischeMalzundMehr (MMuM.json)**, **BeerXML (.xml)** und **BrewDog DIY Dog / PunkAPI (.json)** + BeerXML-Export.
- **Brautag-Assistent:** Geführter Maisch-, Koch- & Whirlpool-Timer mit akustischen Hopfen-Signaltönen, G30-Checkliste, tatsächlicher Sudhausausbeute (BHE) & optionaler Web-Bluetooth-Koppelung.
- **Gärtracking & Karbonisierung:** Interaktive Gärkurven (°Plato & °C), automatische **Refraktometer-Alkoholfehler-Korrektur**, iSpindel/Tilt CSV-/JSON-Import sowie Zucker- & Keg-CO₂-Rechner.
- **Brauwasser-Aufbereitung:** Leitungswasserprofil, Zielprofile (Pils, Helles, IPA, NEIPA, Weißbier, Stout), Braugips, CaCl₂, Bittersalz, Milchsäure 80 %, Restalkalität (°dH), SO₄:Cl & geschätzter Maische-pH.
- **Zutatenlager:** Malz, Hopfen, Hefe & Salze inkl. Mindestbestand-Warnung und 1-Klick-Abbuchung am Brautag.
- **Optionaler KI-Braumeister (BYOK):** Kein Abo – wahlweise mit eigenem API-Key für **Google Gemini (Flash)**, **Claude**, **OpenAI** oder lokalem **Ollama**.

---

## Auf dem Smartphone installieren (2 Wege über GitHub)

### Weg 1 (Am einfachsten): PWA über GitHub Pages
1. Neues Repository auf GitHub anlegen und dieses Projekt pushen:
   ```bash
   git add .
   git commit -m "Initial Brewchain Grainfather G30 App"
   git branch -M main
   git remote add origin https://github.com/DEIN-NAME/brewchain.git
   git push -u origin main
   ```
2. Auf GitHub unter **Settings → Pages → Source** auf **GitHub Actions** umstellen.
3. Die fertige URL am Handy (Chrome auf Android / Safari auf iOS) öffnen und **„Zum Startbildschirm hinzufügen“** wählen.
   - Läuft im Vollbild wie eine native App, **funktioniert komplett offline** und aktualisiert sich automatisch bei jedem Push.

### Weg 2 (Echte Android `.apk` Datei): Automatisch per GitHub Actions
1. Nach dem Push auf `main` startet der Workflow **`.github/workflows/build-apk.yml`** automatisch (oder manuell unter **Actions → Build Android APK → Run workflow**).
2. Nach ca. 3–4 Minuten unter dem abgeschlossenen Workflow-Run das Artefakt **`Brewchain-Android-APK`** herunterladen, entpacken und `app-debug.apk` auf dem Android-Handy installieren („Installation aus unbekannten Quellen“ für den Browser/Dateimanager einmalig erlauben).

## Lokal starten
```bash
npm install
npm run dev
```
