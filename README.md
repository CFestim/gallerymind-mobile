# GalleryMind Mobile Prototype

Dies ist die Handy-Variante des GalleryMind-Prototyps. Die Oberfläche ist mobile-first gebaut:

- Bottom Navigation wie bei einer echten Smartphone-App
- große Touch-Flächen
- lokaler Analyse-Screen
- horizontale Bildgruppen-Karten
- Vorschau als Bottom-Sheet
- Sammellöschung mit Bestätigung und Rückgängig-Funktion
- Tinder-artiger Swipe-Modus: links löschen, rechts behalten
- zufälliger Bilder-Stapel gegen monotones Einzellöschen
- Testlog-Export für Nutzertests oder Eyetracking

## Starten auf einem Computer

1. ZIP entpacken.
2. Ordner `gallerymind_mobile_prototype` öffnen.
3. `index.html` im Browser öffnen.

Empfohlen für Tests:

```bash
cd gallerymind_mobile_prototype
python -m http.server 8000
```

Dann öffnen:

```text
http://localhost:8000
```

## Auf einem Handy testen

### Variante 1: Mit USB oder Dateiübertragung
Den Ordner auf das Handy übertragen und `index.html` im mobilen Browser öffnen.

### Variante 2: Handy und Laptop im gleichen WLAN
Auf dem Laptop starten:

```bash
python -m http.server 8000
```

Dann die lokale IP-Adresse des Laptops herausfinden.
Beispiel:

```text
http://192.168.178.25:8000
```

Diese Adresse auf dem Handy im Browser öffnen. Laptop und Handy müssen im gleichen WLAN sein.

## Nutzertest-Aufgabe

"Starte die Analyse, prüfe die vorgeschlagenen Bildgruppen und nutze danach den Swipe-Modus: Wische nach links, um ein zufälliges Bild zu löschen, und nach rechts, um es zu behalten. Schütze wichtige Bilder und prüfe am Ende die Löschliste."

## Hinweis

Die KI-Bildanalyse ist im Prototyp simuliert, damit der User-Flow realistisch testbar bleibt, ohne echte private Fotos zu verwenden.


## Neuer Swipe-Modus

Der Tab `Swipe` simuliert einen schnellen Aufräum-Modus für zufällig ausgewählte Bilder aus der Galerie. Dieser Modus deckt das Problem ab, dass manuelles Löschen monoton und ermüdend ist.

Bedienung:

- Nach links swipen = Bild löschen
- Nach rechts swipen = Bild behalten
- Buttons unten bieten dieselbe Funktion für Nutzer, die nicht swipen möchten
- Nach jedem Löschen gibt es eine Rückgängig-Funktion
- Geschützte Favoriten werden nicht in den zufälligen Stapel gelegt
