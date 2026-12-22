# Personennetz – Design

Stand: 21. Dezember 2026.

## Ziel

Du behältst den Überblick über Familie, Freunde, Bekannte und wichtige Personen, weil die Anwendung jede Person und ihre Verbindung zu dir oder deiner Frau verständlich zeigt und die Daten ohne Datenbank speichert.

## Fachliches Verhalten

Die Anwendung läuft in der ersten Version nur auf dem Mac und nur in Chrome. Die Oberfläche ist auf Deutsch. Es gibt keinen Server und keine Datenbank.

Beim ersten Start fragt die Anwendung nach zwei Namen. Eine Person bist du. Die andere Person ist deine Frau. Die Anwendung legt beide als Partner an. Du kannst die Namen später ändern. Du kannst diese zwei Startpersonen nicht löschen.

Du kannst weitere Personen anlegen, bis der Browser die Arbeitskopie nicht mehr halten kann. Für Namen, Beziehungen und kurze Notizen reicht das für mehrere tausend Personen. Eine Person braucht einen Namen. Optional sind Notiz, Geburtstag, Telefon, E-Mail, Geschlecht, verstorben und Sterbedatum. Ein Sterbedatum setzt verstorben. Ein Sterbedatum vor dem Geburtstag wird abgelehnt. Eine Partnerschaft außer der zwischen dir und deiner Frau lässt sich als geschieden markieren und wieder aufheben. Der geschiedene Partner bleibt verbunden und behält seine Bezeichnung. Die Linie wird gestrichelt. Ein aktueller Partner steht in der Spalte, der geschiedene daneben auf der äußeren Seite. Der Geburtstag ist ein vollständiges Datum oder bleibt leer. Das Geschlecht ist weiblich, männlich oder ohne Angabe. Fehlt das Geschlecht, nutzt die Anwendung neutrale Wörter wie Elternteil, Geschwisterteil oder Elternteil des Elternteils.

Du kannst eine Person bearbeiten und löschen. Die zwei Startpersonen kannst du bearbeiten, aber nicht löschen. Die Partnerbeziehung zwischen den zwei Startpersonen bleibt bestehen. Löschst du eine andere Person, entfernt die Anwendung auch alle Beziehungen dieser Person.

Eine Person ohne Beziehung bleibt in der Suche sichtbar. Die Anwendung zeigt dann, dass keine Verbindung zu dir oder deiner Frau besteht.

Du setzt nur direkte Beziehungen:

- Elternteil
- Kind
- Partner
- Geschwister
- Freund
- Bekannter

Setzt du eine Beziehung, legt die Anwendung die passende Gegenrichtung selbst an. Eine Person darf keine Beziehung zu sich selbst haben. Ein Kreis aus Eltern und Kindern ist verboten. Dieselbe Beziehung zwischen denselben zwei Personen entsteht nur einmal.

Zwei Personen mit mindestens einem gemeinsamen Elternteil gelten zusätzlich als Geschwister, auch wenn du die Geschwisterbeziehung nicht selbst gesetzt hast.

Sind die Geburtstage beider Geschwister bekannt und verschieden, nennt die Anwendung die ältere Person Großer Bruder oder Große Schwester und die jüngere Person Kleiner Bruder oder Kleine Schwester. Fehlt ein Geburtstag, ist der Geburtstag gleich oder fehlt das Geschlecht, bleibt die Bezeichnung Bruder, Schwester oder Geschwisterteil. Die Bezeichnung folgt der aktuellen Sicht.

Geschwister eines Elternteils heißen Älterer Onkel, Jüngerer Onkel, Ältere Tante oder Jüngere Tante, wenn beide Geburtstage bekannt und verschieden sind. Der Vergleich gilt gegenüber genau diesem Elternteil. Sonst bleibt Onkel, Tante oder Geschwisterteil eines Elternteils. Der Partner eines Onkels oder einer Tante bleibt ohne Alterszusatz.

Im Stammbaum bleiben du und deine Frau in jeder Ansicht direkt nebeneinander, du links und deine Frau rechts. Deine Familie steht links, ihre Familie rechts. Links von deinen Eltern stehen zwei getrennte Blöcke: außen die Geschwister deiner Mutter, daneben die Geschwister deines Vaters. Hat nur ein Elternteil sichtbare Geschwister, steht es direkt neben ihnen. Rechts von deinen Eltern folgen nach einer Lücke die Schwiegereltern mit ihren Geschwistern. Großeltern stehen über dem größten zusammenhängenden Block ihrer eigenen Kinder. Die Ansicht Alle Familien zeigt alle. Die Ansichten Vater, Mutter, Schwiegervater und Schwiegermutter zeigen nur die Familie dieses Elternteils, die Ansicht Meine Familie die Familien beider eigenen Elternteile, die Ansicht Frau die Familien beider Schwiegereltern. Die übrigen Geschwister der Eltern, deren Kinder und deren Großeltern fallen dort weg; du, deine Frau, eure Geschwister und beide Elternpaare bleiben sichtbar. Geschwister sowie Onkel und Tanten stehen außen auf ihrer Seite, auch wenn Onkel oder Tante eigene Kinder haben. Diese Kinder stehen direkt unter ihren Eltern auf derselben Seite. Der Partner einer Person steht in derselben Spalte. Die Spalte wird so breit wie nötig, damit die übrigen Familien an ihrem Platz bleiben. Deine Eltern stehen über dir und deinen Geschwistern. Die Schwiegereltern stehen über deiner Frau. Innerhalb einer Seite ist die älteste Person weiter außen, wenn die Geburtstage bekannt und verschieden sind. Sonst gilt die Reihenfolge nach Namen. Schwager, Schwägerin und Cousins erhalten keinen Alterszusatz.

Eine Freund-Beziehung zu dir zeigt die Anwendung als Freund von dir. Eine Freund-Beziehung zu deiner Frau zeigt die Anwendung als Freund deiner Frau. Ein Freund eines Verwandten ist eine Person mit einer Freund-Beziehung zu diesem Verwandten. Eine eigene Beziehungsart dafür gibt es nicht.

Die Anwendung leitet Verwandtschaft aus den direkten Beziehungen ab. Sie zeigt die Bezeichnung aus deiner Sicht und aus der Sicht deiner Frau.

Als nah verwandt gelten:

- Partner
- Eltern, Kinder und Geschwister
- Großeltern und Enkel
- Schwiegereltern, Schwiegersohn und Schwiegertochter
- Schwager und Schwägerin
- Onkel, Tante, Nichte und Neffe
- Cousin und Cousine ersten Grades

Onkel und Tante sind Geschwister eines Elternteils. Der Partner eines Onkels oder einer Tante zählt ebenfalls als nah. Nichte und Neffe sind Kinder eines Geschwisters. Cousin und Cousine ersten Grades sind Kinder von Geschwistern eines Elternteils. Schwager und Schwägerin sind Geschwister des Partners und Partner eines Geschwisters.

Als fern verwandt gilt jede weitere Person, die über Eltern, Kinder, Partner oder Geschwister mit dir oder deiner Frau verbunden ist. Dazu gehören Urgroßeltern, Urenkel, Großonkel und Cousins höheren Grades.

Du kannst einer Person zusätzlich eine oder mehrere eigene Bezeichnungen geben:

- nahe verwandt
- fern verwandt
- Freund von mir
- Freund eines Verwandten
- wichtige Person
- Bekannter

Die eigene Bezeichnung ersetzt die abgeleitete Verwandtschaft nicht. Die Anwendung zeigt beides.

Die Hauptansicht stellt eine gewählte Person in die Mitte. Daneben stehen ihre direkten Beziehungen. Die Anwendung zeigt den kürzesten Weg von dieser Person zu dir oder zu deiner Frau. Sie nennt, bei wem der Weg endet. Sind beide Wege gleich lang, zeigt sie den Weg zu dir. Gibt es keinen Weg, sagt die Anwendung das.

Die Suche findet Personen, deren Name den eingegebenen Text enthält. Ein Treffer öffnet die Person in der Hauptansicht.

Nach jeder Änderung speichert die Anwendung die Daten im Browser. Zusätzlich wählst du in Chrome einmal eine JSON-Datei. Danach schreibt Chrome nach jeder Änderung in diese Datei. Du kannst eine vorhandene JSON-Datei öffnen. Vor dem Ersetzen der aktuellen Daten fragt die Anwendung nach. Ist die JSON-Datei ungültig, bleiben die aktuellen Daten erhalten und die Anwendung zeigt einen Fehler. Schlägt das Schreiben in die Datei fehl, bleiben die Daten im Browser erhalten und die Anwendung zeigt einen Fehler. Du öffnest die Anwendung in Chrome direkt über die Datei `personennetz/index.html`.

Ohne Datenbank meint hier: keine eigene Datenbank und kein Datenbankserver. Der Browser darf die Arbeitskopie lokal halten. Die JSON-Datei ist die Datei, die du behalten und später wieder öffnen kannst.

Unverändert bleiben alle vorhandenen Dateien außerhalb des neuen Ordners `personennetz/` und außerhalb dieser Spezifikation. Die gemeinsame Nutzung mit deiner Frau, Firefox, Safari, Edge und das iPhone gehören nicht zur ersten Version.

## Architektur und Komponenten

Die Anwendung besteht aus festen Dateien mit HTML, CSS und JavaScript. Es gibt kein Framework und keinen Bauschritt.

Die Fachlogik liegt getrennt von der Oberfläche. Die Fachlogik kennt Personen, Beziehungen, abgeleitete Verwandtschaft, den kürzesten Weg und die Prüfung der JSON-Daten. Die Oberfläche zeigt Formulare, Suche, Hauptansicht und Meldungen. Der Speicher schreibt die Arbeitskopie in den Browser und in Chrome zusätzlich in die gewählte JSON-Datei.

Es gibt kein vorhandenes Muster für diese Anwendung im Repository. Die Trennung von Fachlogik, Oberfläche und Speicher reicht. Eine weitere Schicht ist nicht nötig.

## Betroffene Dateien

- `.cursor/specs/2026-12-21-personennetz-design.md`
- `personennetz/index.html`
- `personennetz/app.css`
- `personennetz/modell.js`
- `personennetz/speicher.js`
- `personennetz/app.js`
- `personennetz/modell.test.js`

## Datenfluss

1. Du öffnest `personennetz/index.html` in Chrome auf dem Mac.
2. Die Anwendung lädt die Arbeitskopie aus dem Browser. Fehlt sie, startet die Ersteinrichtung mit den zwei Startpersonen.
3. Du kannst eine JSON-Datei öffnen oder eine JSON-Datei für das spätere Schreiben wählen.
4. Du suchst eine Person oder legst eine Person an.
5. Die Fachlogik prüft die Eingabe und speichert Person oder Beziehung.
6. Die Fachlogik leitet Verwandtschaft ab und sucht den kürzesten Weg zu dir oder deiner Frau.
7. Die Oberfläche zeigt die Person in der Mitte, ihre direkten Beziehungen, den Weg und die Bezeichnungen.
8. Der Speicher schreibt die Arbeitskopie in den Browser. Ist eine JSON-Datei gewählt, schreibt Chrome denselben Stand in diese Datei.

## Tests

Zuerst entstehen die Tests für die Fachlogik. Danach entsteht der Produktionscode. Die Tests laufen ohne Oberfläche. Du startest sie mit Node.

Die Tests prüfen:

- Die Ersteinrichtung legt dich und deine Frau als Partner an.
- Eine Person ohne Namen wird abgelehnt.
- Eine Beziehung zu sich selbst wird abgelehnt.
- Ein Kreis aus Eltern und Kindern wird abgelehnt.
- Die Gegenrichtung einer Beziehung entsteht automatisch.
- Gemeinsame Eltern erzeugen eine Geschwisterbeziehung.
- Eine Freund-Beziehung zu dir erscheint als Freund von dir. Eine Freund-Beziehung zu deiner Frau erscheint als Freund deiner Frau.
- Die zwei Startpersonen lassen sich nicht löschen. Ihre Partnerbeziehung bleibt bestehen.
- Onkel, Nichte, Cousin ersten Grades, Schwiegereltern und Schwager werden als nah erkannt.
- Urgroßeltern und Cousins höheren Grades werden als fern erkannt.
- Fehlt das Geschlecht, erscheint eine neutrale Bezeichnung.
- Der kürzeste Weg endet bei dir oder bei deiner Frau. Bei gleicher Länge endet er bei dir.
- Eine Person ohne Verbindung liefert keinen Weg.
- Eine eigene Bezeichnung bleibt neben der abgeleiteten Verwandtschaft sichtbar.
- Gültige JSON-Daten lassen sich schreiben und wieder lesen.
- Ungültige JSON-Daten ändern den vorhandenen Stand nicht.

Es gibt keine Tests für die Oberfläche.

## Akzeptanzkriterien

1. Die Anwendung öffnet sich in Chrome auf dem Mac über `personennetz/index.html`.
2. Nach der Ersteinrichtung siehst du dich und deine Frau als Partner.
3. Du kannst eine Person mit Name, Notiz, Geburtstag, Telefon, E-Mail, optionalem Geschlecht, verstorben und Sterbedatum anlegen und bearbeiten. Du kannst eine Partnerschaft außer der zwischen dir und deiner Frau als geschieden markieren. Du kannst jede Person außer den zwei Startpersonen löschen.
4. Du kannst die direkten Beziehungen Elternteil, Kind, Partner, Geschwister, Freund und Bekannter setzen.
5. Die Hauptansicht zeigt eine Person in der Mitte, ihre direkten Beziehungen und den kürzesten Weg zu dir oder deiner Frau.
6. Die Anwendung zeigt abgeleitete nahe und ferne Verwandtschaft und zusätzlich deine eigenen Bezeichnungen.
7. Die Suche findet eine Person über den Namen und öffnet sie in der Hauptansicht.
8. Nach jeder Änderung bleiben die Daten im Browser erhalten.
9. Nach der Wahl einer JSON-Datei schreibt Chrome nach jeder Änderung in diese Datei.
10. Eine geöffnete gültige JSON-Datei stellt den gespeicherten Stand wieder her.
11. Eine ungültige JSON-Datei lässt den aktuellen Stand unverändert und zeigt einen Fehler.
12. Alle Tests der Fachlogik sind grün.
13. Die vorhandenen Dateien des Repositories außerhalb von `personennetz/` bleiben unverändert.

## Quellen

Das Repository hat kein Playbook und keine Datei `.cursor/lessons.md`. Es gibt keinen vorhandenen Code für diese Anwendung.

Entscheidend sind die Antworten in diesem Gespräch:

- Neuer Ordner `personennetz/` in diesem Repository.
- Hauptansicht mit einer Person in der Mitte.
- Zwei Startpersonen: du und deine Frau.
- Abgeleitete Verwandtschaft und eigene Bezeichnungen.
- Direkte Beziehungen für Familie, Freund und Bekannter.
- Nah verwandt schließt Onkel, Tante, Nichte, Neffe und Cousin ersten Grades ein.
- Kürzester Weg zu dir oder deiner Frau.
- Speichern im Browser und in Chrome zusätzlich in die gewählte JSON-Datei.
- Erste Version nur auf dem Mac und nur in Chrome.
- Personenangaben: Name, Notiz, Geburtstag, Telefon, E-Mail und optionales Geschlecht.
- Erste Version: anlegen, verbinden, suchen, Weg zeigen, speichern und laden.

Zum Dateizugriff in Chrome gilt die File System Access API. Firefox und Safari unterstützen das Schreiben in eine gewählte Datei nicht. Deshalb bleibt die erste Version bei Chrome.
