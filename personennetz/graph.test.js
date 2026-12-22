"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

require("./modell.js");
require("./graph.js");

const M = globalThis.PersonennetzModell;
const G = globalThis.PersonennetzGraph;

function finde(stand, name) {
  const treffer = stand.personen.find(function (p) {
    return p.name === name;
  });
  assert.ok(treffer, "Person fehlt: " + name);
  return treffer;
}

function familienstand() {
  let stand = M.einrichten("Alex", "Sam");
  stand = M.personAnlegen(stand, { name: "Vater", geschlecht: "maennlich" });
  stand = M.personAnlegen(stand, { name: "Mutter", geschlecht: "weiblich" });
  stand = M.personAnlegen(stand, { name: "Kind", geschlecht: "weiblich" });
  stand = M.personAnlegen(stand, { name: "Bruder", geschlecht: "maennlich" });
  stand = M.personAnlegen(stand, { name: "Freund", geschlecht: "maennlich" });
  stand = M.personAnlegen(stand, { name: "Allein" });
  const ich = finde(stand, "Alex");
  const vater = finde(stand, "Vater");
  const mutter = finde(stand, "Mutter");
  const kind = finde(stand, "Kind");
  const bruder = finde(stand, "Bruder");
  const freund = finde(stand, "Freund");
  stand = M.beziehungSetzen(stand, vater.id, ich.id, "elternteil");
  stand = M.beziehungSetzen(stand, mutter.id, ich.id, "elternteil");
  stand = M.beziehungSetzen(stand, vater.id, mutter.id, "partner");
  stand = M.beziehungSetzen(stand, ich.id, kind.id, "elternteil");
  stand = M.beziehungSetzen(stand, vater.id, bruder.id, "elternteil");
  stand = M.beziehungSetzen(stand, ich.id, freund.id, "freund");
  return stand;
}

function ueberlappt(a, b) {
  return !(
    a.x + G.KNOTEN_BREITE <= b.x ||
    b.x + G.KNOTEN_BREITE <= a.x ||
    a.y + a.hoehe <= b.y ||
    b.y + b.hoehe <= a.y
  );
}

describe("Personennetz Graph", function () {
  it("legt Eltern hoeher, Kinder tiefer und Partner auf dieselbe Generation", function () {
    const stand = familienstand();
    const layout = G.berechneLayout(stand, {});
    const ich = finde(stand, "Alex");
    const frau = finde(stand, "Sam");
    const vater = finde(stand, "Vater");
    const kind = finde(stand, "Kind");
    assert.equal(layout.knoten[ich.id].generation, 0);
    assert.equal(layout.knoten[frau.id].generation, 0);
    assert.equal(layout.knoten[vater.id].generation, -1);
    assert.equal(layout.knoten[kind.id].generation, 1);
    assert.ok(layout.knoten[vater.id].y < layout.knoten[ich.id].y);
    assert.ok(layout.knoten[kind.id].y > layout.knoten[ich.id].y);
    assert.equal(layout.knoten[ich.id].y, layout.knoten[frau.id].y);
  });

  it("legt Knoten ohne Ueberlappung und Unverbundene in eine eigene Reihe", function () {
    let stand = familienstand();
    stand = M.personAendern(stand, finde(stand, "Sam").id, {
      name: "Phạm Nguyễn Thu Trang",
      geschlecht: "weiblich",
    });
    const layout = G.berechneLayout(stand, {});
    const ids = Object.keys(layout.knoten);
    for (let i = 0; i < ids.length; i += 1) {
      for (let j = i + 1; j < ids.length; j += 1) {
        assert.equal(
          ueberlappt(layout.knoten[ids[i]], layout.knoten[ids[j]]),
          false,
          "Ueberlappung zwischen " + ids[i] + " und " + ids[j]
        );
      }
    }
    const allein = finde(stand, "Allein");
    const ich = finde(stand, "Alex");
    assert.equal(layout.knoten[allein.id].ohneVerbindung, true);
    assert.ok(layout.knoten[allein.id].y > layout.knoten[ich.id].y);
  });

  it("zeichnet nur Linien fuer Partner, Eltern/Kind und Bekannter jeweils einmal", function () {
    let stand = familienstand();
    stand = M.personAnlegen(stand, { name: "Bekannter", geschlecht: "maennlich" });
    const ich = finde(stand, "Alex");
    const bruder = finde(stand, "Bruder");
    const bekannter = finde(stand, "Bekannter");
    stand = M.beziehungSetzen(stand, ich.id, bruder.id, "geschwister");
    stand = M.beziehungSetzen(stand, ich.id, bekannter.id, "bekannter");
    const kanten = G.kantenAufbereiten(stand);
    const nachArt = function (art) {
      return kanten.filter(function (k) {
        return k.art === art;
      });
    };
    assert.equal(nachArt("partner").length, 2);
    assert.equal(nachArt("elternteil").length, 4);
    assert.equal(nachArt("bekannter").length, 1);
    assert.equal(nachArt("geschwister").length, 0);
    assert.equal(nachArt("freund").length, 0);
    const schluessel = {};
    kanten.forEach(function (k) {
      const key = [k.von, k.zu].sort().join(":") + ":" + k.art;
      assert.equal(schluessel[key], undefined);
      schluessel[key] = true;
    });
  });

  it("uebernimmt manuelle Positionen und setzt sie beim Neu-Anordnen zurueck", function () {
    const stand = familienstand();
    const ich = finde(stand, "Alex");
    const automatisch = G.berechneLayout(stand, {});
    const manuell = G.berechneLayout(stand, {
      [ich.id]: { x: 400, y: 250 },
    });
    assert.equal(manuell.knoten[ich.id].x, 400);
    assert.equal(manuell.knoten[ich.id].y, 250);
    const zurueck = G.berechneLayout(stand, {});
    assert.equal(zurueck.knoten[ich.id].x, automatisch.knoten[ich.id].x);
    assert.equal(zurueck.knoten[ich.id].y, automatisch.knoten[ich.id].y);
  });

  it("beschriftet Karten aus deiner Sicht oder der Sicht deiner Frau", function () {
    let stand = familienstand();
    stand = M.personAnlegen(stand, { name: "Schwiegermama", geschlecht: "weiblich" });
    const ich = finde(stand, "Alex");
    const frau = finde(stand, "Sam");
    const vater = finde(stand, "Vater");
    const mutter = finde(stand, "Mutter");
    const schwiegermama = finde(stand, "Schwiegermama");
    stand = M.beziehungSetzen(stand, schwiegermama.id, frau.id, "elternteil");
    assert.equal(G.rolleText(stand, vater.id), "Vater");
    assert.equal(G.rolleText(stand, frau.id), "Deine Frau");
    assert.equal(G.rolleText(stand, vater.id, frau.id), "Schwiegervater");
    assert.equal(G.rolleText(stand, mutter.id, frau.id), "Schwiegermutter");
    assert.equal(G.rolleText(stand, ich.id, frau.id), "Partner");
    assert.equal(G.rolleText(stand, frau.id, frau.id), "Deine Frau");
    assert.equal(G.rolleText(stand, vater.id, vater.id), "Ausgewählt");
    assert.equal(G.rolleText(stand, ich.id, vater.id), "Du");
    assert.equal(G.rolleText(stand, frau.id, vater.id), "Deine Frau");
    assert.equal(G.rolleText(stand, schwiegermama.id, vater.id), "Schwiegermutter");
    assert.equal(G.rolleText(stand, schwiegermama.id, schwiegermama.id), "Ausgewählt");
    assert.equal(G.rolleText(stand, vater.id, schwiegermama.id), "Schwiegervater");
    assert.equal(G.rolleText(stand, ich.id, schwiegermama.id), "Partner");
    assert.equal(G.rolleText(stand, mutter.id, schwiegermama.id), "Schwiegermutter");
    assert.equal(G.rolleText(stand, schwiegermama.id, frau.id), "Mutter");
    stand = M.personAnlegen(stand, { name: "FreundinFrau", geschlecht: "weiblich" });
    stand = M.personAnlegen(stand, { name: "FreundFrau", geschlecht: "maennlich" });
    const freundinFrau = finde(stand, "FreundinFrau");
    const freundFrau = finde(stand, "FreundFrau");
    stand = M.beziehungSetzen(stand, frau.id, freundinFrau.id, "freund");
    stand = M.beziehungSetzen(stand, frau.id, freundFrau.id, "freund");
    assert.equal(G.rolleText(stand, freundinFrau.id, frau.id), "Freundin");
    assert.equal(G.rolleText(stand, freundFrau.id, frau.id), "Freund");
  });

  it("bricht lange Namen auf zwei Zeilen um und kuerzt den Rest", function () {
    assert.deepEqual(G.nameZeilen("Alex"), ["Alex"]);
    const trang = G.nameZeilen("Phạm Nguyễn Thu Trang");
    assert.equal(trang.length, 2);
    assert.equal(trang.join(" "), "Phạm Nguyễn Thu Trang");
    const lang = G.nameZeilen("Ein sehr sehr langer Name mit vielen Woertern darin");
    assert.equal(lang.length, 2);
    assert.ok(lang[1].endsWith("…"), lang[1]);
    const ohneLeerzeichen = G.nameZeilen("Abcdefghijklmnopqrstuvwxyzabcdef");
    assert.equal(ohneLeerzeichen.length, 2);
    [trang, lang, ohneLeerzeichen].forEach(function (zeilen) {
      zeilen.forEach(function (zeile) {
        assert.ok(zeile.length * 8.2 <= G.KNOTEN_BREITE - 24, zeile);
      });
    });
  });

  it("macht Karten mit zweizeiligem Namen hoeher und haelt Abstand zur naechsten Generation", function () {
    let stand = familienstand();
    stand = M.personAendern(stand, finde(stand, "Sam").id, {
      name: "Phạm Nguyễn Thu Trang",
      geschlecht: "weiblich",
    });
    const layout = G.berechneLayout(stand, {});
    const ich = finde(stand, "Alex");
    const frau = finde(stand, "Phạm Nguyễn Thu Trang");
    const kind = finde(stand, "Kind");
    assert.equal(layout.knoten[ich.id].hoehe, G.KNOTEN_HOEHE);
    assert.ok(layout.knoten[frau.id].hoehe > G.KNOTEN_HOEHE);
    assert.equal(layout.knoten[ich.id].y, layout.knoten[frau.id].y);
    assert.ok(
      layout.knoten[kind.id].y >= layout.knoten[frau.id].y + layout.knoten[frau.id].hoehe
    );
  });

  it("ordnet manuelle indirekte Beziehungen nach Generation ohne eigene Linie", function () {
    let stand = familienstand();
    stand = M.personAnlegen(stand, { name: "Opa", geschlecht: "maennlich" });
    stand = M.personAnlegen(stand, { name: "Schwiegermama", geschlecht: "weiblich" });
    stand = M.personAnlegen(stand, { name: "Cousine", geschlecht: "weiblich" });
    const ich = finde(stand, "Alex");
    const frau = finde(stand, "Sam");
    const opa = finde(stand, "Opa");
    const schwiegermama = finde(stand, "Schwiegermama");
    const cousine = finde(stand, "Cousine");
    stand = M.beziehungSetzen(stand, opa.id, ich.id, "grosselternteil");
    stand = M.beziehungSetzen(stand, frau.id, schwiegermama.id, "schwiegerkind");
    stand = M.beziehungSetzen(stand, cousine.id, ich.id, "cousin");

    const layout = G.berechneLayout(stand, {});
    assert.equal(layout.knoten[opa.id].generation, -2);
    assert.equal(layout.knoten[schwiegermama.id].generation, -1);
    assert.equal(layout.knoten[cousine.id].generation, 0);

    const indirekt = G.kantenAufbereiten(stand).filter(function (k) {
      return M.INDIREKTE_ARTEN.indexOf(k.art) !== -1;
    });
    assert.equal(indirekt.length, 0);
  });

  function zweiFamilien() {
    let stand = M.einrichten("Alex", "Sam");
    stand = M.personAendern(stand, finde(stand, "Sam").id, {
      name: "Sam",
      geschlecht: "weiblich",
    });
    ["Vater", "Mutter", "Schwester", "Schwiegermama", "Schwiegervater"].forEach(
      function (name) {
        stand = M.personAnlegen(stand, { name: name });
      }
    );
    const ich = finde(stand, "Alex");
    const frau = finde(stand, "Sam");
    const vater = finde(stand, "Vater");
    const mutter = finde(stand, "Mutter");
    const schwester = finde(stand, "Schwester");
    const schwiegermama = finde(stand, "Schwiegermama");
    const schwiegervater = finde(stand, "Schwiegervater");
    stand = M.beziehungSetzen(stand, vater.id, ich.id, "elternteil");
    stand = M.beziehungSetzen(stand, mutter.id, ich.id, "elternteil");
    stand = M.beziehungSetzen(stand, vater.id, schwester.id, "elternteil");
    stand = M.beziehungSetzen(stand, mutter.id, schwester.id, "elternteil");
    stand = M.beziehungSetzen(stand, vater.id, mutter.id, "partner");
    stand = M.beziehungSetzen(stand, schwiegermama.id, frau.id, "elternteil");
    stand = M.beziehungSetzen(stand, schwiegervater.id, frau.id, "elternteil");
    stand = M.beziehungSetzen(stand, schwiegermama.id, schwiegervater.id, "partner");
    return stand;
  }

  it("stellt Geschwister nebeneinander und den Partner aussen", function () {
    const stand = zweiFamilien();
    const layout = G.berechneLayout(stand, {});
    const ich = layout.knoten[finde(stand, "Alex").id];
    const frau = layout.knoten[finde(stand, "Sam").id];
    const schwester = layout.knoten[finde(stand, "Schwester").id];
    const schritt = G.KNOTEN_BREITE + 40;
    assert.equal(ich.y, schwester.y);
    assert.equal(ich.y, frau.y);
    assert.equal(Math.abs(ich.x - schwester.x), schritt);
    assert.equal(ich.x - schwester.x, schritt);
    assert.equal(frau.x - ich.x, schritt);
    const ids = Object.keys(layout.knoten);
    for (let i = 0; i < ids.length; i += 1) {
      for (let j = i + 1; j < ids.length; j += 1) {
        assert.equal(ueberlappt(layout.knoten[ids[i]], layout.knoten[ids[j]]), false);
      }
    }
    const elternMitte =
      (layout.knoten[finde(stand, "Vater").id].x + layout.knoten[finde(stand, "Mutter").id].x) / 2;
    const schwiegerMitte =
      (layout.knoten[finde(stand, "Schwiegermama").id].x +
        layout.knoten[finde(stand, "Schwiegervater").id].x) /
      2;
    const kinderMitte = (ich.x + schwester.x) / 2;
    assert.ok(Math.abs(elternMitte - kinderMitte) < Math.abs(schwiegerMitte - kinderMitte));
  });

  it("fasst Eltern und Kinder zu Familiengruppen zusammen", function () {
    const stand = zweiFamilien();
    const gruppen = G.familienGruppen(stand, G.kantenAufbereiten(stand));
    assert.equal(gruppen.length, 2);
    gruppen.forEach(function (gruppe) {
      assert.equal(gruppe.eltern.length, 2);
      assert.equal(gruppe.gemeinsam, true);
    });
    const eigene = gruppen.find(function (gruppe) {
      return gruppe.kinder.indexOf(finde(stand, "Alex").id) !== -1;
    });
    assert.equal(eigene.kinder.length, 2);
    assert.ok(eigene.kinder.indexOf(finde(stand, "Schwester").id) !== -1);
  });

  it("setzt die Schwiegereltern rechts vom Elternblock, mit Abstand", function () {
    const stand = zweiFamilien();
    const layout = G.berechneLayout(stand, {});
    const frau = layout.knoten[finde(stand, "Sam").id];
    const mama = layout.knoten[finde(stand, "Schwiegermama").id];
    const papa = layout.knoten[finde(stand, "Schwiegervater").id];
    const vater = layout.knoten[finde(stand, "Vater").id];
    const mutter = layout.knoten[finde(stand, "Mutter").id];
    const elternRechts = Math.max(vater.x, mutter.x) + G.KNOTEN_BREITE;
    const schwiegerLinks = Math.min(mama.x, papa.x);
    const schwiegerMitte = (mama.x + papa.x) / 2;
    assert.ok(schwiegerLinks >= elternRechts + 40 - 1);
    assert.ok(schwiegerLinks <= elternRechts + 41);
    assert.ok(mama.x + G.KNOTEN_BREITE <= mutter.x || mutter.x + G.KNOTEN_BREITE <= mama.x);
    assert.ok(Math.abs(schwiegerMitte - frau.x) <= (G.KNOTEN_BREITE + 40) / 2);
    assert.ok(schwiegerMitte > (vater.x + mutter.x) / 2);
  });

  it("zeichnet keine Linien fuer manuelle Grosseltern- oder Onkel-Beziehungen", function () {
    let stand = zweiFamilien();
    stand = M.personAnlegen(stand, { name: "Oma" });
    stand = M.personAnlegen(stand, { name: "Onkel", geschlecht: "maennlich" });
    const oma = finde(stand, "Oma").id;
    const onkel = finde(stand, "Onkel").id;
    stand = M.beziehungSetzen(stand, stand.ichId, oma, "enkel");
    stand = M.beziehungSetzen(stand, onkel, stand.ichId, "onkel_tante");
    const indirekt = G.kantenAufbereiten(stand).filter(function (k) {
      return k.art === "grosselternteil" || k.art === "onkel_tante";
    });
    assert.equal(indirekt.length, 0);
  });

  it("zentriert Grosseltern auch ohne Partnerangabe ueber ihren eigenen Kindern", function () {
    let stand = zweiFamilien();
    for (const name of ["Oma", "Opa", "Onkel", "Tante"]) {
      stand = M.personAnlegen(stand, { name });
    }
    const id = (name) => finde(stand, name).id;
    stand = M.beziehungSetzen(stand, id("Onkel"), id("Tante"), "partner");
    for (const elternteil of ["Oma", "Opa"]) {
      for (const kind of ["Mutter", "Onkel"]) {
        stand = M.beziehungSetzen(stand, id(elternteil), id(kind), "elternteil");
      }
    }
    const layout = G.berechneLayout(stand, {});
    const karte = (name) => layout.knoten[id(name)];
    const mitte = (a, b) => (karte(a).x + karte(b).x) / 2;
    assert.equal(karte("Oma").generation, -2);
    assert.equal(karte("Opa").generation, -2);
    assert.equal(mitte("Oma", "Opa"), mitte("Mutter", "Onkel"));
    const kanten = G.kantenAufbereiten(stand);
    const gruppe = G.familienGruppen(stand, kanten, layout)
      .find((g) => g.eltern.includes(id("Oma")));
    assert.deepEqual(gruppe.kinder.slice().sort(), [id("Mutter"), id("Onkel")].sort());
    assert.ok(gruppe.gemeinsam);
    assert.ok(!kanten.some((k) => k.art === "partner" && [k.von, k.zu].includes(id("Oma"))));
  });

  it("trennt ueberlappende Familienbalken zwischen den Karten", function () {
    const stand = zweiFamilien();
    const positionen = {};
    ["Vater", "Schwiegermama", "Mutter", "Schwiegervater"].forEach((name, i) => {
      positionen[finde(stand, name).id] = { x: 50 + 200 * i, y: 60 };
    });
    const layout = G.berechneLayout(stand, positionen);
    const gruppen = G.familienGruppen(stand, G.kantenAufbereiten(stand), layout);
    assert.equal(gruppen.length, 2);
    assert.notEqual(gruppen[0].balkenY, gruppen[1].balkenY);
    for (const gruppe of gruppen) {
      for (const id of gruppe.eltern) {
        const k = layout.knoten[id];
        assert.equal(k.x, positionen[id].x);
        assert.equal(k.y, positionen[id].y);
        assert.ok(k.y + k.hoehe < gruppe.balkenY);
      }
      assert.ok(gruppe.kinder.every((id) => layout.knoten[id].y > gruppe.balkenY));
    }
  });

  it("beschriftet einen aelteren Bruder als Grossen Bruder", function () {
    let stand = familienstand();
    stand = M.personAendern(stand, finde(stand, "Alex").id, {
      name: "Alex",
      geschlecht: "maennlich",
      geburtstag: "1995-06-15",
    });
    stand = M.personAendern(stand, finde(stand, "Bruder").id, {
      name: "Bruder",
      geschlecht: "maennlich",
      geburtstag: "1990-01-02",
    });
    assert.equal(G.rolleText(stand, finde(stand, "Bruder").id), "Großer Bruder");
  });

  it("ordnet Geschwister mit Geburtstag vom aeltesten zum juengsten", function () {
    let stand = M.einrichten("Alex", "Sam");
    stand = M.personAendern(stand, finde(stand, "Alex").id, {
      name: "Alex",
      geschlecht: "maennlich",
      geburtstag: "1995-06-15",
    });
    stand = M.personAnlegen(stand, {
      name: "Zoe",
      geschlecht: "weiblich",
      geburtstag: "1990-01-02",
    });
    stand = M.personAnlegen(stand, {
      name: "Mia",
      geschlecht: "weiblich",
      geburtstag: "2000-03-04",
    });
    const ich = finde(stand, "Alex");
    const frau = finde(stand, "Sam");
    const zoe = finde(stand, "Zoe");
    const mia = finde(stand, "Mia");
    stand = M.beziehungSetzen(stand, ich.id, zoe.id, "geschwister");
    stand = M.beziehungSetzen(stand, ich.id, mia.id, "geschwister");
    const layout = G.berechneLayout(stand, {});
    const x = function (person) {
      return layout.knoten[person.id].x;
    };
    assert.ok(x(zoe) < x(mia));
    assert.ok(x(mia) < x(ich));
    assert.ok(x(ich) < x(frau));
    assert.equal(layout.knoten[zoe.id].y, layout.knoten[ich.id].y);
    assert.equal(layout.knoten[mia.id].y, layout.knoten[ich.id].y);
  });

  it("ordnet Geschwister ohne Geburtstag auf deiner Seite nach Namen", function () {
    let stand = M.einrichten("Alex", "Sam");
    stand = M.personAnlegen(stand, { name: "Zoe", geschlecht: "weiblich" });
    stand = M.personAnlegen(stand, { name: "Mia", geschlecht: "weiblich" });
    const ich = finde(stand, "Alex");
    const frau = finde(stand, "Sam");
    const zoe = finde(stand, "Zoe");
    const mia = finde(stand, "Mia");
    stand = M.beziehungSetzen(stand, ich.id, zoe.id, "geschwister");
    stand = M.beziehungSetzen(stand, ich.id, mia.id, "geschwister");
    const layout = G.berechneLayout(stand, {});
    const x = function (person) {
      return layout.knoten[person.id].x;
    };
    assert.ok(x(mia) < x(zoe));
    assert.ok(x(zoe) < x(ich));
    assert.ok(x(ich) < x(frau));
  });

  it("haelt das Paar zusammen und legt Onkel und Tanten nach aussen", function () {
    let stand = M.einrichten("Alex", "Sam");
    stand = M.personAendern(stand, finde(stand, "Alex").id, {
      name: "Alex",
      geschlecht: "maennlich",
      geburtstag: "1995-06-15",
    });
    stand = M.personAendern(stand, finde(stand, "Sam").id, {
      name: "Sam",
      geschlecht: "weiblich",
      geburtstag: "1996-07-08",
    });
    const anlegen = function (name, geschlecht, geburtstag) {
      stand = M.personAnlegen(stand, {
        name: name,
        geschlecht: geschlecht,
        geburtstag: geburtstag,
      });
    };
    anlegen("Schwester", "weiblich", "2000-01-01");
    anlegen("Schwager", "maennlich", "1993-01-01");
    anlegen("Vater", "maennlich", "1965-01-01");
    anlegen("Mutter", "weiblich", "1968-04-04");
    anlegen("OnkelAlt", "maennlich", "1960-02-02");
    anlegen("TanteJung", "weiblich", "1972-03-03");
    anlegen("Schwiegervater", "maennlich", "1964-01-01");
    anlegen("Schwiegermama", "weiblich", "1967-01-01");
    const ich = finde(stand, "Alex");
    const frau = finde(stand, "Sam");
    const id = function (name) {
      return finde(stand, name).id;
    };
    stand = M.beziehungSetzen(stand, id("Vater"), id("Mutter"), "partner");
    ["Alex", "Schwester"].forEach(function (kind) {
      stand = M.beziehungSetzen(stand, id("Vater"), id(kind), "elternteil");
      stand = M.beziehungSetzen(stand, id("Mutter"), id(kind), "elternteil");
    });
    stand = M.beziehungSetzen(stand, id("Vater"), id("OnkelAlt"), "geschwister");
    stand = M.beziehungSetzen(stand, id("Mutter"), id("TanteJung"), "geschwister");
    stand = M.beziehungSetzen(stand, id("Schwiegervater"), id("Schwiegermama"), "partner");
    ["Sam", "Schwager"].forEach(function (kind) {
      stand = M.beziehungSetzen(stand, id("Schwiegervater"), id(kind), "elternteil");
      stand = M.beziehungSetzen(stand, id("Schwiegermama"), id(kind), "elternteil");
    });
    const layout = G.berechneLayout(stand, {});
    const x = function (name) {
      return layout.knoten[id(name)].x;
    };
    assert.ok(x("Schwester") < x("Alex"));
    assert.ok(x("Alex") < x("Sam"));
    assert.ok(x("Sam") < x("Schwager"));
    assert.equal(layout.knoten[ich.id].y, layout.knoten[frau.id].y);
    assert.equal(layout.knoten[id("Schwester")].y, layout.knoten[ich.id].y);
    assert.equal(x("Sam") - x("Alex"), G.KNOTEN_BREITE + 40);
    assert.ok(x("TanteJung") < x("OnkelAlt"));
    assert.ok(x("OnkelAlt") < Math.min(x("Vater"), x("Mutter")));
    const elternMitte = (x("Vater") + x("Mutter")) / 2;
    const schwiegerMitte = (x("Schwiegervater") + x("Schwiegermama")) / 2;
    assert.ok(Math.abs(elternMitte - x("Alex")) < Math.abs(schwiegerMitte - x("Alex")));
    assert.ok(Math.abs(schwiegerMitte - x("Sam")) < Math.abs(schwiegerMitte - x("Alex")));
    assert.ok(schwiegerMitte > elternMitte);
    assert.equal(G.rolleText(stand, id("OnkelAlt")), "Älterer Onkel");
    assert.equal(G.rolleText(stand, id("TanteJung")), "Jüngere Tante");
    assert.equal(G.rolleText(stand, id("Schwester")), "Kleine Schwester");
  });

  it("legt einen Onkel mit eigenen Kindern nach aussen und die Cousinen auf dieselbe Seite", function () {
    let stand = M.einrichten("Alex", "Sam");
    stand = M.personAendern(stand, finde(stand, "Alex").id, {
      name: "Alex",
      geschlecht: "maennlich",
      geburtstag: "1995-06-15",
    });
    stand = M.personAendern(stand, finde(stand, "Sam").id, {
      name: "Sam",
      geschlecht: "weiblich",
      geburtstag: "1996-07-08",
    });
    const anlegen = function (name, geschlecht, geburtstag) {
      stand = M.personAnlegen(stand, {
        name: name,
        geschlecht: geschlecht,
        geburtstag: geburtstag,
      });
    };
    anlegen("Schwester", "weiblich", "2000-01-01");
    anlegen("Vater", "maennlich", "1965-01-01");
    anlegen("Mutter", "weiblich", "1968-04-04");
    anlegen("Onkel", "maennlich", "1961-01-01");
    anlegen("Tante", "weiblich", "1963-02-02");
    anlegen("Cousine", "weiblich", "1992-03-03");
    anlegen("Schwiegervater", "maennlich", "1964-01-01");
    anlegen("Schwiegermama", "weiblich", "1967-01-01");
    const id = function (name) {
      return finde(stand, name).id;
    };
    stand = M.beziehungSetzen(stand, id("Vater"), id("Mutter"), "partner");
    ["Alex", "Schwester"].forEach(function (kind) {
      stand = M.beziehungSetzen(stand, id("Vater"), id(kind), "elternteil");
      stand = M.beziehungSetzen(stand, id("Mutter"), id(kind), "elternteil");
    });
    stand = M.beziehungSetzen(stand, id("Mutter"), id("Onkel"), "geschwister");
    stand = M.beziehungSetzen(stand, id("Onkel"), id("Tante"), "partner");
    stand = M.beziehungSetzen(stand, id("Onkel"), id("Cousine"), "elternteil");
    stand = M.beziehungSetzen(stand, id("Tante"), id("Cousine"), "elternteil");
    stand = M.beziehungSetzen(stand, id("Schwiegervater"), id("Schwiegermama"), "partner");
    stand = M.beziehungSetzen(stand, id("Schwiegervater"), finde(stand, "Sam").id, "elternteil");
    stand = M.beziehungSetzen(stand, id("Schwiegermama"), finde(stand, "Sam").id, "elternteil");
    const layout = G.berechneLayout(stand, {});
    const x = function (name) {
      return layout.knoten[id(name)].x;
    };
    assert.ok(x("Tante") < x("Onkel"));
    assert.ok(x("Onkel") < Math.min(x("Vater"), x("Mutter")));
    assert.ok(x("Cousine") < x("Schwester"));
    assert.equal(x("Sam") - x("Alex"), G.KNOTEN_BREITE + 40);
    const elternMitte = (x("Vater") + x("Mutter")) / 2;
    const kinderMitte = (x("Alex") + x("Schwester")) / 2;
    const schwiegerMitte = (x("Schwiegervater") + x("Schwiegermama")) / 2;
    assert.ok(Math.abs(elternMitte - kinderMitte) <= G.KNOTEN_BREITE / 2);
    assert.ok(Math.abs(schwiegerMitte - x("Sam")) <= (G.KNOTEN_BREITE + 40) / 2);
    assert.ok(schwiegerMitte > elternMitte);
    assert.equal(layout.knoten[id("Cousine")].y, layout.knoten[id("Alex")].y);
  });

  it("stellt mehrere Cousinenpaare unter ihre Eltern und haelt Eltern ueber dem Paar", function () {
    let stand = M.einrichten("Alex", "Sam");
    stand = M.personAendern(stand, finde(stand, "Alex").id, {
      name: "Alex",
      geschlecht: "maennlich",
      geburtstag: "1995-06-15",
    });
    stand = M.personAendern(stand, finde(stand, "Sam").id, {
      name: "Sam",
      geschlecht: "weiblich",
      geburtstag: "1996-07-08",
    });
    const anlegen = function (name, geschlecht, geburtstag) {
      stand = M.personAnlegen(stand, {
        name: name,
        geschlecht: geschlecht,
        geburtstag: geburtstag,
      });
    };
    anlegen("Schwester", "weiblich", "2000-01-01");
    anlegen("Schwager", "maennlich", "1993-01-01");
    anlegen("Vater", "maennlich", "1965-01-01");
    anlegen("Mutter", "weiblich", "1968-04-04");
    anlegen("Onkel1", "maennlich", "1955-01-01");
    anlegen("Tante1", "weiblich", "1957-01-01");
    anlegen("Tante2", "weiblich", "1959-01-01");
    anlegen("Onkel2", "maennlich", "1958-01-01");
    anlegen("Tante3", "weiblich", "1962-01-01");
    anlegen("Onkel4", "maennlich", "1964-01-01");
    anlegen("Linh1", "weiblich", "1990-01-01");
    anlegen("Linh2", "weiblich", "1992-01-01");
    anlegen("Huong1", "weiblich", "1991-01-01");
    anlegen("Huong2", "weiblich", "1993-01-01");
    anlegen("Schwiegervater", "maennlich", "1964-01-01");
    anlegen("Schwiegermama", "weiblich", "1967-01-01");
    const id = function (name) {
      return finde(stand, name).id;
    };
    stand = M.beziehungSetzen(stand, id("Vater"), id("Mutter"), "partner");
    ["Alex", "Schwester"].forEach(function (kind) {
      stand = M.beziehungSetzen(stand, id("Vater"), id(kind), "elternteil");
      stand = M.beziehungSetzen(stand, id("Mutter"), id(kind), "elternteil");
    });
    ["Onkel1", "Tante2", "Tante3", "Onkel4"].forEach(function (name) {
      stand = M.beziehungSetzen(stand, id("Mutter"), id(name), "geschwister");
    });
    stand = M.beziehungSetzen(stand, id("Onkel1"), id("Tante1"), "partner");
    ["Linh1", "Linh2"].forEach(function (kind) {
      stand = M.beziehungSetzen(stand, id("Onkel1"), id(kind), "elternteil");
      stand = M.beziehungSetzen(stand, id("Tante1"), id(kind), "elternteil");
    });
    stand = M.beziehungSetzen(stand, id("Tante2"), id("Onkel2"), "partner");
    ["Huong1", "Huong2"].forEach(function (kind) {
      stand = M.beziehungSetzen(stand, id("Tante2"), id(kind), "elternteil");
      stand = M.beziehungSetzen(stand, id("Onkel2"), id(kind), "elternteil");
    });
    stand = M.beziehungSetzen(stand, id("Schwiegervater"), id("Schwiegermama"), "partner");
    ["Sam", "Schwager"].forEach(function (kind) {
      stand = M.beziehungSetzen(stand, id("Schwiegervater"), id(kind), "elternteil");
      stand = M.beziehungSetzen(stand, id("Schwiegermama"), id(kind), "elternteil");
    });
    const layout = G.berechneLayout(stand, {});
    const x = function (name) {
      return layout.knoten[id(name)].x;
    };
    const mitte = function (a, b) {
      return (x(a) + x(b)) / 2;
    };
    assert.equal(mitte("Linh1", "Linh2"), mitte("Onkel1", "Tante1"));
    assert.equal(mitte("Huong1", "Huong2"), mitte("Tante2", "Onkel2"));
    assert.equal(mitte("Vater", "Mutter"), mitte("Alex", "Schwester"));
    assert.equal(mitte("Schwiegervater", "Schwiegermama"), mitte("Sam", "Schwager"));
    assert.ok(x("Linh2") < x("Huong1"));
    assert.ok(x("Huong2") < x("Schwester"));
    assert.ok(x("Schwester") < x("Alex"));
    assert.equal(x("Sam") - x("Alex"), G.KNOTEN_BREITE + 40);
    assert.ok(x("Sam") < x("Schwager"));
  });

  it("haelt den Partner einer Cousine in ihrer Spalte und das Paar unter den Eltern", function () {
    let stand = M.einrichten("Alex", "Sam");
    const anlegen = function (name, geschlecht, geburtstag) {
      stand = M.personAnlegen(stand, {
        name: name,
        geschlecht: geschlecht,
        geburtstag: geburtstag,
      });
    };
    anlegen("Schwester", "weiblich", "2000-01-01");
    anlegen("Vater", "maennlich", "1965-01-01");
    anlegen("Mutter", "weiblich", "1968-04-04");
    anlegen("Onkel", "maennlich", "1961-01-01");
    anlegen("Tante", "weiblich", "1963-02-02");
    anlegen("CousineAlt", "weiblich", "1990-01-01");
    anlegen("Cousine", "weiblich", "1992-03-03");
    anlegen("Partner", "maennlich", "1988-05-05");
    const id = function (name) {
      return finde(stand, name).id;
    };
    stand = M.beziehungSetzen(stand, id("Vater"), id("Mutter"), "partner");
    ["Alex", "Schwester"].forEach(function (kind) {
      stand = M.beziehungSetzen(stand, id("Vater"), id(kind), "elternteil");
      stand = M.beziehungSetzen(stand, id("Mutter"), id(kind), "elternteil");
    });
    stand = M.beziehungSetzen(stand, id("Mutter"), id("Onkel"), "geschwister");
    stand = M.beziehungSetzen(stand, id("Onkel"), id("Tante"), "partner");
    ["CousineAlt", "Cousine"].forEach(function (kind) {
      stand = M.beziehungSetzen(stand, id("Onkel"), id(kind), "elternteil");
      stand = M.beziehungSetzen(stand, id("Tante"), id(kind), "elternteil");
    });
    stand = M.beziehungSetzen(stand, id("Cousine"), id("Partner"), "partner");
    const layout = G.berechneLayout(stand, {});
    const x = function (name) {
      return layout.knoten[id(name)].x;
    };
    const linkeMitte = function (namen) {
      const xs = namen.map(x);
      return (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2;
    };
    const schritt = x("Alex") - x("Schwester");
    assert.equal(linkeMitte(["CousineAlt", "Cousine", "Partner"]), linkeMitte(["Onkel", "Tante"]));
    assert.equal(linkeMitte(["Vater", "Mutter"]), linkeMitte(["Alex", "Schwester"]));
    assert.equal(x("Sam") - x("Alex"), schritt);
    assert.equal(Math.abs(x("Partner") - x("Cousine")), schritt);
    assert.ok(x("CousineAlt") < x("Schwester"));
    assert.equal(layout.knoten[id("Partner")].y, layout.knoten[id("Cousine")].y);
    const ids = Object.keys(layout.knoten);
    for (let i = 0; i < ids.length; i += 1) {
      for (let j = i + 1; j < ids.length; j += 1) {
        assert.equal(ueberlappt(layout.knoten[ids[i]], layout.knoten[ids[j]]), false);
      }
    }
  });

  it("trennt die Geschwister von Vater und Mutter in geschlossene Bloecke", function () {
    let stand = M.einrichten("Alex", "Sam");
    const anlegen = function (name, geschlecht, geburtstag) {
      stand = M.personAnlegen(stand, {
        name: name,
        geschlecht: geschlecht,
        geburtstag: geburtstag,
      });
    };
    anlegen("Vater", "maennlich", "1965-01-01");
    anlegen("Mutter", "weiblich", "1968-04-04");
    anlegen("V1", "maennlich", "1956-01-01");
    anlegen("V2", "weiblich", "1960-01-01");
    anlegen("V3", "maennlich", "1970-01-01");
    anlegen("M1", "weiblich", "1958-01-01");
    anlegen("M2", "maennlich", "1962-01-01");
    anlegen("M3", "weiblich", "1972-01-01");
    anlegen("CousineV", "weiblich", "1990-01-01");
    anlegen("CousineM", "weiblich", "1991-01-01");
    anlegen("OpaV", "maennlich", "1935-01-01");
    anlegen("OmaV", "weiblich", "1938-01-01");
    anlegen("OpaM", "maennlich", "1936-01-01");
    anlegen("OmaM", "weiblich", "1939-01-01");
    anlegen("Schwiegervater", "maennlich", "1964-01-01");
    anlegen("Schwiegermama", "weiblich", "1967-01-01");
    anlegen("SchwagerEltern", "maennlich", "1960-06-01");
    const id = function (name) {
      return finde(stand, name).id;
    };
    stand = M.beziehungSetzen(stand, id("Vater"), id("Mutter"), "partner");
    stand = M.beziehungSetzen(stand, id("Vater"), id("Alex"), "elternteil");
    stand = M.beziehungSetzen(stand, id("Mutter"), id("Alex"), "elternteil");
    ["V1", "V2", "V3"].forEach(function (name) {
      stand = M.beziehungSetzen(stand, id("Vater"), id(name), "geschwister");
      stand = M.beziehungSetzen(stand, id("OpaV"), id(name), "elternteil");
      stand = M.beziehungSetzen(stand, id("OmaV"), id(name), "elternteil");
    });
    ["Vater"].forEach(function (name) {
      stand = M.beziehungSetzen(stand, id("OpaV"), id(name), "elternteil");
      stand = M.beziehungSetzen(stand, id("OmaV"), id(name), "elternteil");
    });
    ["M1", "M2", "M3"].forEach(function (name) {
      stand = M.beziehungSetzen(stand, id("Mutter"), id(name), "geschwister");
      stand = M.beziehungSetzen(stand, id("OpaM"), id(name), "elternteil");
      stand = M.beziehungSetzen(stand, id("OmaM"), id(name), "elternteil");
    });
    stand = M.beziehungSetzen(stand, id("OpaM"), id("Mutter"), "elternteil");
    stand = M.beziehungSetzen(stand, id("OmaM"), id("Mutter"), "elternteil");
    stand = M.beziehungSetzen(stand, id("OpaV"), id("OmaV"), "partner");
    stand = M.beziehungSetzen(stand, id("OpaM"), id("OmaM"), "partner");
    stand = M.beziehungSetzen(stand, id("V2"), id("CousineV"), "elternteil");
    stand = M.beziehungSetzen(stand, id("M2"), id("CousineM"), "elternteil");
    stand = M.beziehungSetzen(stand, id("Schwiegervater"), id("Schwiegermama"), "partner");
    stand = M.beziehungSetzen(stand, id("Schwiegervater"), id("Sam"), "elternteil");
    stand = M.beziehungSetzen(stand, id("Schwiegermama"), id("Sam"), "elternteil");
    stand = M.beziehungSetzen(stand, id("Schwiegervater"), id("SchwagerEltern"), "geschwister");
    const layout = G.berechneLayout(stand, {});
    const x = function (name) {
      return layout.knoten[id(name)].x;
    };
    const linkeMitte = function (namen) {
      const xs = namen.map(x);
      return (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2;
    };
    const reihe = ["M1", "M2", "M3", "V1", "V2", "V3", "Vater", "Mutter"];
    for (let i = 1; i < reihe.length; i += 1) {
      assert.ok(x(reihe[i - 1]) < x(reihe[i]), reihe[i - 1] + " vor " + reihe[i]);
    }
    assert.equal(x("CousineV"), x("V2"));
    assert.equal(x("CousineM"), x("M2"));
    assert.ok(x("CousineV") < x("Alex"));
    ["alle", "vater", "mutter", "frau", "meine"].forEach(function (fokus) {
      const k = G.berechneLayout(stand, {}, fokus).knoten;
      assert.equal(k[id("Sam")].x - k[id("Alex")].x, G.KNOTEN_BREITE + 40, fokus);
    });
    const vaterMitte = linkeMitte(["OpaV", "OmaV"]);
    const mutterMitte = linkeMitte(["OpaM", "OmaM"]);
    assert.ok(vaterMitte > x("V1") && vaterMitte < x("Vater"));
    assert.ok(mutterMitte > x("M1") && mutterMitte < x("Mutter"));
    assert.ok(mutterMitte < vaterMitte);
    const blockRechts = x("Mutter") + G.KNOTEN_BREITE;
    const schwiegerLinks = Math.min(x("Schwiegervater"), x("Schwiegermama"));
    assert.ok(schwiegerLinks >= blockRechts + 40);
    assert.ok(schwiegerLinks <= blockRechts + 41);
    assert.ok(x("Schwiegermama") < x("SchwagerEltern") || x("Schwiegervater") < x("SchwagerEltern"));
    const knoten = Object.keys(layout.knoten);
    for (let i = 0; i < knoten.length; i += 1) {
      for (let j = i + 1; j < knoten.length; j += 1) {
        assert.equal(ueberlappt(layout.knoten[knoten[i]], layout.knoten[knoten[j]]), false);
      }
    }

    const vaterBlick = G.berechneLayout(stand, {}, "vater");
    assert.equal(vaterBlick.knoten[id("M1")], undefined);
    assert.equal(vaterBlick.knoten[id("CousineM")], undefined);
    assert.equal(vaterBlick.knoten[id("OpaM")], undefined);
    assert.equal(vaterBlick.knoten[id("SchwagerEltern")], undefined);
    assert.ok(vaterBlick.knoten[id("V1")]);
    assert.ok(vaterBlick.knoten[id("OpaV")]);
    assert.ok(vaterBlick.knoten[id("Mutter")]);
    assert.ok(vaterBlick.knoten[id("Sam")]);
    assert.ok(vaterBlick.knoten[id("Schwiegervater")]);
    const mutterBlick = G.berechneLayout(stand, {}, "mutter");
    assert.equal(mutterBlick.knoten[id("V1")], undefined);
    assert.equal(mutterBlick.knoten[id("OpaV")], undefined);
    assert.ok(mutterBlick.knoten[id("M1")]);
    assert.ok(mutterBlick.knoten[id("OpaM")]);
    assert.ok(mutterBlick.knoten[id("M3")].x < mutterBlick.knoten[id("Mutter")].x);
    assert.ok(mutterBlick.knoten[id("Mutter")].x < mutterBlick.knoten[id("Vater")].x);
    const frauBlick = G.berechneLayout(stand, {}, "frau");
    assert.equal(frauBlick.knoten[id("V1")], undefined);
    assert.equal(frauBlick.knoten[id("M1")], undefined);
    assert.equal(frauBlick.knoten[id("OpaV")], undefined);
    assert.equal(frauBlick.knoten[id("OpaM")], undefined);
    assert.ok(frauBlick.knoten[id("SchwagerEltern")]);
    assert.ok(frauBlick.knoten[id("Vater")]);
    assert.ok(frauBlick.knoten[id("Mutter")]);
    const frauRechts = Math.max(
      frauBlick.knoten[id("Vater")].x,
      frauBlick.knoten[id("Mutter")].x
    ) + G.KNOTEN_BREITE;
    const frauSchwieger = Math.min(
      frauBlick.knoten[id("Schwiegervater")].x,
      frauBlick.knoten[id("Schwiegermama")].x
    );
    assert.ok(frauSchwieger >= frauRechts + 40 - 1);
    assert.ok(frauSchwieger <= frauRechts + 41);
    assert.ok(
      frauBlick.knoten[id("SchwagerEltern")].x >
        Math.max(
          frauBlick.knoten[id("Schwiegervater")].x,
          frauBlick.knoten[id("Schwiegermama")].x
        )
    );
    const meineBlick = G.berechneLayout(stand, {}, "meine");
    ["V1", "CousineV", "OpaV", "M1", "CousineM", "OpaM"].forEach(function (name) {
      assert.ok(meineBlick.knoten[id(name)], name);
    });
    assert.equal(meineBlick.knoten[id("SchwagerEltern")], undefined);
    ["Vater", "Mutter", "Schwiegervater", "Schwiegermama", "Alex", "Sam"].forEach(
      function (name) {
        assert.ok(meineBlick.knoten[id(name)], name);
      }
    );
  });

  it("haelt Cousinen neben einer breiten Geschwisterreihe frei", function () {
    let stand = M.einrichten("Alex", "Sam");
    const id = function (name) {
      return finde(stand, name).id;
    };
    const kinder = { Vater: ["Alex", "A1", "A2", "A3", "A4"], SV: ["Sam", "S1", "S2", "S3", "S4"], Onkel: ["C1"], SOnkel: ["D1"] };
    Object.keys(kinder).forEach(function (elternteil) {
      stand = M.personAnlegen(stand, { name: elternteil, geschlecht: "maennlich" });
      kinder[elternteil].forEach(function (name) {
        if (name !== "Alex" && name !== "Sam") {
          stand = M.personAnlegen(stand, { name: name });
        }
        stand = M.beziehungSetzen(stand, id(elternteil), id(name), "elternteil");
      });
    });
    stand = M.beziehungSetzen(stand, id("Vater"), id("Onkel"), "geschwister");
    stand = M.beziehungSetzen(stand, id("SV"), id("SOnkel"), "geschwister");
    const k = G.berechneLayout(stand, {}).knoten;
    assert.equal(k[id("Sam")].x - k[id("Alex")].x, G.KNOTEN_BREITE + 40);
    assert.equal(k[id("C1")].x, k[id("Onkel")].x);
    assert.equal(k[id("D1")].x, k[id("SOnkel")].x);
    const ids = Object.keys(k);
    ids.forEach(function (a, i) {
      ids.slice(i + 1).forEach(function (b) {
        assert.equal(ueberlappt(k[a], k[b]), false);
      });
    });
  });

  it("zeichnet eine geschiedene Partnerschaft als eigene Linie und stellt den neuen Partner in die Spalte", function () {
    let stand = M.einrichten("Alex", "Sam");
    ["Vater", "Onkel", "Ex", "Neu"].forEach(function (name) {
      stand = M.personAnlegen(stand, { name: name });
    });
    const id = function (name) {
      return finde(stand, name).id;
    };
    stand = M.beziehungSetzen(stand, id("Vater"), id("Alex"), "elternteil");
    stand = M.beziehungSetzen(stand, id("Vater"), id("Onkel"), "geschwister");
    stand = M.beziehungSetzen(stand, id("Onkel"), id("Ex"), "partner");
    const vorher = G.berechneLayout(stand, {});
    stand = M.partnerschaftScheiden(stand, id("Onkel"), id("Ex"), true);
    const kanten = G.kantenAufbereiten(stand);
    assert.equal(kanten.filter(function (k) { return k.art === "geschieden"; }).length, 1);
    assert.equal(kanten.filter(function (k) {
      return k.art === "partner" && (k.von === id("Onkel") || k.zu === id("Onkel"));
    }).length, 0);
    const nachher = G.berechneLayout(stand, {});
    ["Onkel", "Ex", "Alex", "Sam"].forEach(function (name) {
      assert.equal(nachher.knoten[id(name)].x, vorher.knoten[id(name)].x, name);
    });

    stand = M.beziehungSetzen(stand, id("Onkel"), id("Neu"), "partner");
    const layout = G.berechneLayout(stand, {});
    const x = function (name) {
      return layout.knoten[id(name)].x;
    };
    const schritt = G.KNOTEN_BREITE + 40;
    assert.equal(Math.abs(x("Neu") - x("Onkel")), schritt);
    assert.equal(Math.abs(x("Ex") - x("Onkel")), 2 * schritt);
    assert.equal(layout.knoten[id("Ex")].y, layout.knoten[id("Onkel")].y);
    const ids = Object.keys(layout.knoten);
    ids.forEach(function (a, i) {
      ids.slice(i + 1).forEach(function (b) {
        assert.equal(ueberlappt(layout.knoten[a], layout.knoten[b]), false);
      });
    });
  });
});
