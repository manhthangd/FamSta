# Personennetz

Personennetz ist ein Stammbaum für dich und deine Frau. Du siehst Familie, Freunde und Bekannte und ihre Verbindung zu euch. Die Anwendung läuft auf dem Mac in Chrome. Es gibt keinen Server.

## Starten

1. Öffne `personennetz/index.html` in Chrome.
2. Beim ersten Start trägst du deinen Namen und den Namen deiner Frau ein.
3. Die Anwendung legt euch beide als Partner an.

Die zwei Startpersonen kannst du später umbenennen. Löschen kannst du sie nicht.

## Personen anlegen und bearbeiten

1. Klicke auf **Person anlegen**.
2. Trage mindestens den Namen ein.
3. Optional: Geschlecht, Geburtstag, Notiz und eigene Bezeichnungen.
4. Speichere die Person.

Über **Bearbeiten** in der Seitenleiste änderst du eine Person. Mit **Löschen** entfernst du sie samt ihren Beziehungen.

Eine Person ohne Verbindung bleibt in der Suche sichtbar.

### Verstorben

Im Formular setzt du das Häkchen **verstorben**. Ein Sterbedatum setzt das Häkchen von selbst. Nimmst du das Häkchen weg, wird das Sterbedatum geleert.

Auf der Karte steht dann ein Kreuz vor dem Namen. In der Suche steht **verstorben** hinter dem Namen.

## Beziehungen setzen

1. Wähle die Person im Stammbaum oder über die Suche.
2. Rechts unter **Beziehung setzen** wählst du die andere Person und die Art.
3. Klicke auf **Beziehung setzen**.

Die Gegenrichtung legt die Anwendung selbst an. Du setzt zum Beispiel:

- Elternteil oder Kind
- Partner
- Geschwister
- Freund oder Bekannter

Großeltern, Onkel, Cousins und ähnliche Verwandtschaft leitet die Anwendung daraus ab. Für den Stammbaum trägst du ein Großelternteil als Elternteil seiner Kinder ein.

Onkel, Tante, Cousin und weitere Bezeichnungen setzt du nur, wenn die direkte Elternkette fehlt. Die Anwendung weist dann darauf hin.

## Geschiedene Partner

Neben einem selbst gesetzten Partner steht **geschieden**. Danach ist die Linie gestrichelt. Mit **Scheidung aufheben** wird die Partnerschaft wieder aktuell.

Der geschiedene Partner bleibt mit der Familie verbunden und behält seine Bezeichnung. Die Partnerschaft zwischen dir und deiner Frau lässt sich nicht scheiden.

Hat eine Person einen aktuellen und einen geschiedenen Partner, steht der aktuelle Partner in der Spalte und der geschiedene daneben.

## Stammbaum bedienen

- Klicke auf eine Karte, um die Person zu wählen.
- Ziehe eine Karte, um sie zu verschieben.
- Ziehe den Hintergrund, um den Ausschnitt zu bewegen.
- Mit dem Mausrad oder **+** und **−** zoomst du.
- **Alles zeigen** holt den ganzen Stammbaum ins Bild.
- **Neu anordnen** setzt die automatische Anordnung wieder.

Du und deine Frau stehen immer nebeneinander, du links. Deine Familie steht links, ihre Familie rechts.

### Suche und Filter

Die Suche findet Namensteile. Ein Treffer öffnet die Person.

Oben filterst du die Anzeige:

- **Alle**, **Nur Familie**, **Freunde & Bekannte**
- **Alle Familien** zeigt den ganzen Stammbaum
- **Deine Familie**: Meine Familie, Vater, Mutter
- **Familie deiner Frau**: Frau, Schwiegervater, Schwiegermutter

In den engeren Familienansichten bleiben du, deine Frau, eure Geschwister und beide Elternpaare sichtbar.

### Seitenleiste

Rechts siehst du die gewählte Person, ihre Beziehungen und das Formular für neue Beziehungen. Die Liste **fern verwandt** ist zuerst zugeklappt. Mit **Seitenleiste** blendest du die Leiste aus und ein.

Die Farben der Karten stehen in der Legende: nah verwandt, fern verwandt, Freund oder Bekannter, ohne Verbindung.

## Speichern

Nach jeder Änderung speichert Chrome die Daten im Browser. Das reicht für die tägliche Arbeit auf diesem Rechner.

Für eine eigene Sicherung:

1. Klicke auf **Herunterladen**. Chrome speichert `personennetz.json`.
2. Mit **Gespeicherte Datei laden** öffnest du eine solche Datei wieder.

Vor dem Laden fragt die Anwendung nach, weil die aktuellen Daten ersetzt werden. Eine ungültige Datei ändert den vorhandenen Stand nicht.

Leerst du die Browserdaten, bleibt nur die heruntergeladene JSON-Datei.

## Tests

Die Fachlogik prüfst du mit Node:

```bash
node --test personennetz/modell.test.js personennetz/graph.test.js
```
