"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

require("./modell.js");
const M = globalThis.PersonennetzModell;

function standMitPaar() {
  return M.einrichten("Alex", "Sam");
}

function person(stand, name, extra) {
  return M.personAnlegen(stand, Object.assign({ name: name }, extra || {}));
}

function finde(stand, name) {
  const treffer = stand.personen.find(function (p) {
    return p.name === name;
  });
  assert.ok(treffer, "Person fehlt: " + name);
  return treffer;
}

function hatBeziehung(stand, vonId, zuId, art) {
  return stand.beziehungen.some(function (b) {
    return b.von === vonId && b.zu === zuId && b.art === art;
  });
}

describe("Personennetz Fachlogik", function () {
  it("legt dich und deine Frau bei der Ersteinrichtung als Partner an", function () {
    const stand = standMitPaar();
    const ich = finde(stand, "Alex");
    const frau = finde(stand, "Sam");
    assert.equal(stand.ichId, ich.id);
    assert.equal(stand.frauId, frau.id);
    assert.equal(stand.personen.length, 2);
    assert.equal(hatBeziehung(stand, ich.id, frau.id, "partner"), true);
    assert.equal(hatBeziehung(stand, frau.id, ich.id, "partner"), true);
  });

  it("nennt dich nur aus deiner Sicht du und deine Frau aus ihrer Sicht sie selbst", function () {
    const stand = standMitPaar();
    const ich = finde(stand, "Alex");
    const frau = finde(stand, "Sam");
    const sichtIch = M.bezeichnungenFuer(stand, ich.id);
    const sichtFrau = M.bezeichnungenFuer(stand, frau.id);
    assert.equal(sichtIch.ich.text, "du");
    assert.equal(sichtIch.frau.text, "Partner");
    assert.equal(sichtFrau.ich.text, "Partner");
    assert.equal(sichtFrau.frau.text, "sie selbst");
  });

  it("lehnt eine Person ohne Namen ab", function () {
    const stand = standMitPaar();
    assert.throws(function () {
      M.personAnlegen(stand, { name: "   " });
    });
    assert.equal(stand.personen.length, 2);
  });

  it("lehnt eine Beziehung zu sich selbst ab", function () {
    const stand = standMitPaar();
    const ich = finde(stand, "Alex");
    assert.throws(function () {
      M.beziehungSetzen(stand, ich.id, ich.id, "freund");
    });
  });

  it("lehnt einen Kreis aus Eltern und Kindern ab", function () {
    let stand = standMitPaar();
    stand = person(stand, "Kind");
    stand = person(stand, "Enkel");
    const ich = finde(stand, "Alex");
    const kind = finde(stand, "Kind");
    const enkel = finde(stand, "Enkel");
    stand = M.beziehungSetzen(stand, ich.id, kind.id, "elternteil");
    stand = M.beziehungSetzen(stand, kind.id, enkel.id, "elternteil");
    assert.throws(function () {
      M.beziehungSetzen(stand, enkel.id, ich.id, "elternteil");
    });
  });

  it("legt die Gegenrichtung einer Beziehung automatisch an", function () {
    let stand = standMitPaar();
    stand = person(stand, "Kim");
    const ich = finde(stand, "Alex");
    const kim = finde(stand, "Kim");
    stand = M.beziehungSetzen(stand, ich.id, kim.id, "elternteil");
    assert.equal(hatBeziehung(stand, ich.id, kim.id, "elternteil"), true);
    assert.equal(hatBeziehung(stand, kim.id, ich.id, "kind"), true);

    stand = M.beziehungSetzen(stand, ich.id, kim.id, "freund");
    assert.equal(hatBeziehung(stand, ich.id, kim.id, "freund"), true);
    assert.equal(hatBeziehung(stand, kim.id, ich.id, "freund"), true);
  });

  it("erzeugt eine Geschwisterbeziehung bei gemeinsamen Eltern", function () {
    let stand = standMitPaar();
    stand = person(stand, "Elternteil");
    stand = person(stand, "KindA");
    stand = person(stand, "KindB");
    const eltern = finde(stand, "Elternteil");
    const a = finde(stand, "KindA");
    const b = finde(stand, "KindB");
    stand = M.beziehungSetzen(stand, eltern.id, a.id, "elternteil");
    stand = M.beziehungSetzen(stand, eltern.id, b.id, "elternteil");
    const geschwisterA = M.geschwisterIds(stand, a.id);
    const geschwisterB = M.geschwisterIds(stand, b.id);
    assert.equal(geschwisterA.indexOf(b.id) !== -1, true);
    assert.equal(geschwisterB.indexOf(a.id) !== -1, true);
  });

  it("zeigt eine Freund-Beziehung zu dir als Freund von dir und zu deiner Frau als Freundin", function () {
    let stand = standMitPaar();
    stand = person(stand, "FreundIch", { geschlecht: "maennlich" });
    stand = person(stand, "FreundFrau", { geschlecht: "weiblich" });
    const ich = finde(stand, "Alex");
    const frau = finde(stand, "Sam");
    const freundIch = finde(stand, "FreundIch");
    const freundFrau = finde(stand, "FreundFrau");
    stand = M.beziehungSetzen(stand, ich.id, freundIch.id, "freund");
    stand = M.beziehungSetzen(stand, frau.id, freundFrau.id, "freund");

    const sichtIch = M.bezeichnungenFuer(stand, freundIch.id);
    const sichtFrau = M.bezeichnungenFuer(stand, freundFrau.id);
    assert.equal(sichtIch.ich.text, "Freund von dir");
    assert.equal(sichtFrau.frau.text, "Freundin");
  });

  it("laesst die zwei Startpersonen nicht loeschen und haelt ihre Partnerbeziehung", function () {
    let stand = standMitPaar();
    const ich = finde(stand, "Alex");
    const frau = finde(stand, "Sam");
    assert.throws(function () {
      M.personLoeschen(stand, ich.id);
    });
    assert.throws(function () {
      M.personLoeschen(stand, frau.id);
    });
    assert.throws(function () {
      M.beziehungEntfernen(stand, ich.id, frau.id, "partner");
    });
    stand = M.personAendern(stand, ich.id, { name: "Alexander" });
    assert.equal(finde(stand, "Alexander").id, ich.id);
    assert.equal(hatBeziehung(stand, ich.id, frau.id, "partner"), true);
  });

  it("erkennt Onkel, Nichte, Cousin ersten Grades, Schwiegereltern und Schwager als nah", function () {
    let stand = standMitPaar();
    stand = person(stand, "Vater", { geschlecht: "maennlich" });
    stand = person(stand, "Onkel", { geschlecht: "maennlich" });
    stand = person(stand, "TantePartner", { geschlecht: "weiblich" });
    stand = person(stand, "Bruder", { geschlecht: "maennlich" });
    stand = person(stand, "Nichte", { geschlecht: "weiblich" });
    stand = person(stand, "Cousin", { geschlecht: "maennlich" });
    stand = person(stand, "Schwiegervater", { geschlecht: "maennlich" });
    stand = person(stand, "Schwager", { geschlecht: "maennlich" });

    const ich = finde(stand, "Alex");
    const frau = finde(stand, "Sam");
    const vater = finde(stand, "Vater");
    const onkel = finde(stand, "Onkel");
    const tantePartner = finde(stand, "TantePartner");
    const bruder = finde(stand, "Bruder");
    const nichte = finde(stand, "Nichte");
    const cousin = finde(stand, "Cousin");
    const schwiegervater = finde(stand, "Schwiegervater");
    const schwager = finde(stand, "Schwager");

    stand = M.beziehungSetzen(stand, vater.id, ich.id, "elternteil");
    stand = M.beziehungSetzen(stand, vater.id, bruder.id, "elternteil");
    stand = M.beziehungSetzen(stand, vater.id, onkel.id, "geschwister");
    stand = M.beziehungSetzen(stand, onkel.id, tantePartner.id, "partner");
    stand = M.beziehungSetzen(stand, bruder.id, nichte.id, "elternteil");
    stand = M.beziehungSetzen(stand, onkel.id, cousin.id, "elternteil");
    stand = M.beziehungSetzen(stand, schwiegervater.id, frau.id, "elternteil");
    stand = M.beziehungSetzen(stand, frau.id, schwager.id, "geschwister");

    assert.equal(M.bezeichnungenFuer(stand, onkel.id).ich.stufe, "nah");
    assert.equal(M.bezeichnungenFuer(stand, tantePartner.id).ich.stufe, "nah");
    assert.equal(M.bezeichnungenFuer(stand, tantePartner.id).ich.text, "Tante");
    assert.equal(M.bezeichnungenFuer(stand, nichte.id).ich.stufe, "nah");
    assert.equal(M.bezeichnungenFuer(stand, cousin.id).ich.stufe, "nah");
    assert.equal(M.bezeichnungenFuer(stand, schwiegervater.id).ich.stufe, "nah");
    assert.equal(M.bezeichnungenFuer(stand, schwager.id).ich.stufe, "nah");
  });

  it("nennt die Partnerin einer Tante Tante und den Partner einer Tante Onkel", function () {
    let stand = standMitPaar();
    stand = person(stand, "Vater", { geschlecht: "maennlich" });
    stand = person(stand, "Tante", { geschlecht: "weiblich" });
    stand = person(stand, "Partnerin", { geschlecht: "weiblich" });
    stand = person(stand, "Partner", { geschlecht: "maennlich" });
    const ich = finde(stand, "Alex");
    const vater = finde(stand, "Vater");
    const tante = finde(stand, "Tante");
    const partnerin = finde(stand, "Partnerin");
    const partner = finde(stand, "Partner");
    stand = M.beziehungSetzen(stand, vater.id, ich.id, "elternteil");
    stand = M.beziehungSetzen(stand, vater.id, tante.id, "geschwister");
    stand = M.beziehungSetzen(stand, tante.id, partnerin.id, "partner");
    assert.equal(M.bezeichnungenFuer(stand, tante.id).ich.text, "Tante");
    assert.equal(M.bezeichnungenFuer(stand, partnerin.id).ich.text, "Tante");
    stand = M.beziehungEntfernen(stand, tante.id, partnerin.id, "partner");
    stand = M.beziehungSetzen(stand, tante.id, partner.id, "partner");
    assert.equal(M.bezeichnungenFuer(stand, partner.id).ich.text, "Onkel");
  });

  it("erkennt Urgrosseltern und Cousins hoeheren Grades als fern", function () {
    let stand = standMitPaar();
    stand = person(stand, "Vater");
    stand = person(stand, "Grossvater");
    stand = person(stand, "Urgrossvater");
    stand = person(stand, "Onkel");
    stand = person(stand, "Cousin");
    stand = person(stand, "CousinKind");

    const ich = finde(stand, "Alex");
    const vater = finde(stand, "Vater");
    const grossvater = finde(stand, "Grossvater");
    const urgrossvater = finde(stand, "Urgrossvater");
    const onkel = finde(stand, "Onkel");
    const cousin = finde(stand, "Cousin");
    const cousinKind = finde(stand, "CousinKind");

    stand = M.beziehungSetzen(stand, vater.id, ich.id, "elternteil");
    stand = M.beziehungSetzen(stand, grossvater.id, vater.id, "elternteil");
    stand = M.beziehungSetzen(stand, urgrossvater.id, grossvater.id, "elternteil");
    stand = M.beziehungSetzen(stand, grossvater.id, onkel.id, "elternteil");
    stand = M.beziehungSetzen(stand, onkel.id, cousin.id, "elternteil");
    stand = M.beziehungSetzen(stand, cousin.id, cousinKind.id, "elternteil");

    assert.equal(M.bezeichnungenFuer(stand, urgrossvater.id).ich.stufe, "fern");
    assert.equal(M.bezeichnungenFuer(stand, cousinKind.id).ich.stufe, "fern");
  });

  it("nennt Grossonkel und Cousins hoeheren Grades mit ferner Bezeichnung", function () {
    let stand = standMitPaar();
    stand = person(stand, "Vater");
    stand = person(stand, "Grossvater");
    stand = person(stand, "Grossonkel", { geschlecht: "maennlich" });
    stand = person(stand, "Onkel");
    stand = person(stand, "Cousin", { geschlecht: "maennlich" });
    stand = person(stand, "CousinKind", { geschlecht: "maennlich" });
    stand = person(stand, "ElternCousin", { geschlecht: "weiblich" });

    const ich = finde(stand, "Alex");
    const vater = finde(stand, "Vater");
    const grossvater = finde(stand, "Grossvater");
    const grossonkel = finde(stand, "Grossonkel");
    const onkel = finde(stand, "Onkel");
    const cousin = finde(stand, "Cousin");
    const cousinKind = finde(stand, "CousinKind");
    const elternCousin = finde(stand, "ElternCousin");

    stand = M.beziehungSetzen(stand, vater.id, ich.id, "elternteil");
    stand = M.beziehungSetzen(stand, grossvater.id, vater.id, "elternteil");
    stand = M.beziehungSetzen(stand, grossvater.id, grossonkel.id, "geschwister");
    stand = M.beziehungSetzen(stand, grossvater.id, onkel.id, "elternteil");
    stand = M.beziehungSetzen(stand, onkel.id, cousin.id, "elternteil");
    stand = M.beziehungSetzen(stand, cousin.id, cousinKind.id, "elternteil");
    stand = M.beziehungSetzen(stand, grossonkel.id, elternCousin.id, "elternteil");

    const sichtGrossonkel = M.bezeichnungenFuer(stand, grossonkel.id).ich;
    const sichtCousinKind = M.bezeichnungenFuer(stand, cousinKind.id).ich;
    const sichtElternCousin = M.bezeichnungenFuer(stand, elternCousin.id).ich;
    assert.equal(sichtGrossonkel.stufe, "fern");
    assert.equal(sichtGrossonkel.text, "Großonkel");
    assert.equal(sichtCousinKind.stufe, "fern");
    assert.equal(sichtCousinKind.text, "Cousin höheren Grades");
    assert.equal(sichtElternCousin.stufe, "fern");
    assert.equal(sichtElternCousin.text, "Cousine höheren Grades");
  });

  it("nutzt eine neutrale Bezeichnung wenn das Geschlecht fehlt", function () {
    let stand = standMitPaar();
    stand = person(stand, "ElternteilOhne");
    const ich = finde(stand, "Alex");
    const eltern = finde(stand, "ElternteilOhne");
    stand = M.beziehungSetzen(stand, eltern.id, ich.id, "elternteil");
    assert.equal(M.bezeichnungenFuer(stand, eltern.id).ich.text, "Elternteil");

    stand = person(stand, "GrosselternteilOhne");
    const gross = finde(stand, "GrosselternteilOhne");
    stand = M.beziehungSetzen(stand, gross.id, eltern.id, "elternteil");
    assert.equal(
      M.bezeichnungenFuer(stand, gross.id).ich.text,
      "Elternteil des Elternteils"
    );
  });

  it("nimmt den kuerzesten Weg zu dir oder deiner Frau und bei gleicher Laenge den Weg zu dir", function () {
    let stand = standMitPaar();
    stand = person(stand, "DeinFreund");
    stand = person(stand, "IhrFreund");
    stand = person(stand, "GleichWeit");
    const ich = finde(stand, "Alex");
    const frau = finde(stand, "Sam");
    const deinFreund = finde(stand, "DeinFreund");
    const ihrFreund = finde(stand, "IhrFreund");
    const gleich = finde(stand, "GleichWeit");

    stand = M.beziehungSetzen(stand, ich.id, deinFreund.id, "freund");
    stand = M.beziehungSetzen(stand, frau.id, ihrFreund.id, "freund");
    stand = M.beziehungSetzen(stand, ich.id, gleich.id, "bekannter");
    stand = M.beziehungSetzen(stand, frau.id, gleich.id, "bekannter");

    const wegIch = M.kuerzesterWeg(stand, deinFreund.id);
    const wegFrau = M.kuerzesterWeg(stand, ihrFreund.id);
    const wegGleich = M.kuerzesterWeg(stand, gleich.id);

    assert.equal(wegIch.zielId, ich.id);
    assert.equal(wegIch.zielRolle, "ich");
    assert.equal(wegFrau.zielId, frau.id);
    assert.equal(wegFrau.zielRolle, "frau");
    assert.equal(wegGleich.zielId, ich.id);
    assert.equal(wegGleich.zielRolle, "ich");
    assert.equal(wegGleich.personen[0].id, gleich.id);
    assert.equal(wegGleich.personen[wegGleich.personen.length - 1].id, ich.id);
  });

  it("liefert keinen Weg fuer eine Person ohne Verbindung", function () {
    let stand = standMitPaar();
    stand = person(stand, "Allein");
    const allein = finde(stand, "Allein");
    assert.equal(M.kuerzesterWeg(stand, allein.id), null);
    const treffer = M.suchen(stand, "Allein");
    assert.equal(treffer.length, 1);
    assert.equal(treffer[0].id, allein.id);
  });

  it("zeigt eine eigene Bezeichnung neben der abgeleiteten Verwandtschaft", function () {
    let stand = standMitPaar();
    stand = person(stand, "Mutter", {
      geschlecht: "weiblich",
      bezeichnungen: ["wichtige Person"],
    });
    const ich = finde(stand, "Alex");
    const mutter = finde(stand, "Mutter");
    stand = M.beziehungSetzen(stand, mutter.id, ich.id, "elternteil");
    const sicht = M.bezeichnungenFuer(stand, mutter.id);
    assert.equal(sicht.ich.text, "Mutter");
    assert.equal(sicht.ich.stufe, "nah");
    assert.deepEqual(sicht.eigene, ["wichtige Person"]);
  });

  it("schreibt und liest gueltige JSON-Daten", function () {
    let stand = standMitPaar();
    stand = person(stand, "Kim", {
      notiz: "Notiz",
      geburtstag: "1990-05-04",
      telefon: "123",
      email: "kim@example.test",
      geschlecht: "weiblich",
    });
    const json = M.alsJson(stand);
    const gelesen = M.ausJson(json);
    assert.equal(gelesen.personen.length, 3);
    assert.equal(finde(gelesen, "Kim").email, "kim@example.test");
    assert.equal(gelesen.ichId, stand.ichId);
    assert.equal(gelesen.frauId, stand.frauId);
  });

  it("laesst den vorhandenen Stand bei ungueltigen JSON-Daten unveraendert", function () {
    const stand = standMitPaar();
    const vorher = M.alsJson(stand);
    assert.throws(function () {
      M.ausJson("{ungueltig");
    });
    assert.throws(function () {
      M.ausJson(JSON.stringify({ version: 1, personen: [] }));
    });
    assert.equal(M.alsJson(stand), vorher);
  });

  it("legt dieselbe Beziehung nur einmal an", function () {
    let stand = standMitPaar();
    stand = person(stand, "Kim");
    const ich = finde(stand, "Alex");
    const kim = finde(stand, "Kim");
    stand = M.beziehungSetzen(stand, ich.id, kim.id, "freund");
    stand = M.beziehungSetzen(stand, ich.id, kim.id, "freund");
    const anzahl = stand.beziehungen.filter(function (b) {
      return b.von === ich.id && b.zu === kim.id && b.art === "freund";
    }).length;
    assert.equal(anzahl, 1);
  });

  it("entfernt beim Loeschen einer Person auch ihre Beziehungen", function () {
    let stand = standMitPaar();
    stand = person(stand, "Kim");
    const ich = finde(stand, "Alex");
    const kim = finde(stand, "Kim");
    stand = M.beziehungSetzen(stand, ich.id, kim.id, "freund");
    stand = M.personLoeschen(stand, kim.id);
    assert.equal(
      stand.personen.some(function (p) {
        return p.id === kim.id;
      }),
      false
    );
    assert.equal(
      stand.beziehungen.some(function (b) {
        return b.von === kim.id || b.zu === kim.id;
      }),
      false
    );
  });

  it("findet Namensteile unabhaengig von Gross- und Kleinschreibung", function () {
    let stand = standMitPaar();
    stand = person(stand, "Johanna");
    const treffer = M.suchen(stand, "hAn");
    assert.equal(treffer.length, 1);
    assert.equal(treffer[0].name, "Johanna");
  });

  it("zeigt den Freund eines Verwandten und den kuerzeren Weg zu deiner Frau", function () {
    let stand = standMitPaar();
    stand = person(stand, "FreundSam");
    stand = person(stand, "NaeherFrau");
    stand = person(stand, "Zwischen");
    const frau = finde(stand, "Sam");
    const ich = finde(stand, "Alex");
    const freundSam = finde(stand, "FreundSam");
    const naeher = finde(stand, "NaeherFrau");
    const zwischen = finde(stand, "Zwischen");
    stand = M.beziehungSetzen(stand, frau.id, freundSam.id, "freund");
    stand = M.beziehungSetzen(stand, frau.id, naeher.id, "freund");
    stand = M.beziehungSetzen(stand, ich.id, zwischen.id, "freund");
    stand = M.beziehungSetzen(stand, zwischen.id, naeher.id, "freund");

    assert.equal(
      M.bezeichnungenFuer(stand, freundSam.id).ich.text,
      "Freund eines Verwandten"
    );
    const weg = M.kuerzesterWeg(stand, naeher.id);
    assert.equal(weg.zielId, frau.id);
    assert.equal(weg.zielRolle, "frau");
  });

  it("zeigt einen Bekannten deiner Frau als verbunden und nicht als ohne Verbindung", function () {
    let stand = standMitPaar();
    stand = person(stand, "BekanntSam");
    const frau = finde(stand, "Sam");
    const bekannt = finde(stand, "BekanntSam");
    stand = M.beziehungSetzen(stand, frau.id, bekannt.id, "bekannter");
    assert.equal(M.bezeichnungenFuer(stand, bekannt.id).ich.text, "verbunden");
    assert.equal(M.bezeichnungenFuer(stand, bekannt.id).frau.text, "Bekannter");
    assert.equal(M.kuerzesterWeg(stand, bekannt.id).zielId, frau.id);
  });

  it("nimmt abgeleitete Geschwister in die direkten Beziehungen auf", function () {
    let stand = standMitPaar();
    stand = person(stand, "Elternteil");
    stand = person(stand, "KindA");
    stand = person(stand, "KindB");
    const eltern = finde(stand, "Elternteil");
    const a = finde(stand, "KindA");
    const b = finde(stand, "KindB");
    stand = M.beziehungSetzen(stand, eltern.id, a.id, "elternteil");
    stand = M.beziehungSetzen(stand, eltern.id, b.id, "elternteil");
    const direkt = M.direkteBeziehungen(stand, a.id);
    assert.equal(
      direkt.some(function (eintrag) {
        return eintrag.personId === b.id && eintrag.art === "geschwister";
      }),
      true
    );
  });

  it("lehnt einen ungueltigen Geburtstag und JSON ohne Gegenrichtung ab", function () {
    const stand = standMitPaar();
    assert.throws(function () {
      M.personAnlegen(stand, { name: "Kim", geburtstag: "1990-13-40" });
    });
    const kaputt = JSON.parse(M.alsJson(stand));
    kaputt.beziehungen = kaputt.beziehungen.filter(function (b) {
      return !(b.art === "partner" && b.von === stand.frauId);
    });
    assert.throws(function () {
      M.ausJson(JSON.stringify(kaputt));
    });
  });

  it("liest JSON mit und ohne optionale Layout-Positionen", function () {
    let stand = standMitPaar();
    stand = person(stand, "Kim");
    const kim = finde(stand, "Kim");
    const ohneLayout = M.ausJson(M.alsJson(stand));
    assert.deepEqual(ohneLayout.layout, {});

    stand = M.layoutSetzen(stand, kim.id, 120, -40);
    const mitLayout = M.ausJson(M.alsJson(stand));
    assert.equal(mitLayout.layout[kim.id].x, 120);
    assert.equal(mitLayout.layout[kim.id].y, -40);

    const alt = JSON.parse(M.alsJson(standMitPaar()));
    delete alt.layout;
    const gelesenAlt = M.ausJson(JSON.stringify(alt));
    assert.deepEqual(gelesenAlt.layout, {});

    stand = M.personLoeschen(stand, kim.id);
    assert.equal(stand.layout[kim.id], undefined);
    stand = M.layoutZuruecksetzen(M.layoutSetzen(stand, stand.ichId, 10, 20));
    assert.deepEqual(stand.layout, {});
  });

  it("zeigt deine Eltern aus Sicht deiner Frau als Schwiegereltern in den indirekten Beziehungen", function () {
    let stand = standMitPaar();
    stand = person(stand, "Mama", { geschlecht: "weiblich" });
    stand = person(stand, "Papa", { geschlecht: "maennlich" });
    const ich = finde(stand, "Alex");
    const frau = finde(stand, "Sam");
    const mama = finde(stand, "Mama");
    const papa = finde(stand, "Papa");
    stand = M.beziehungSetzen(stand, mama.id, ich.id, "elternteil");
    stand = M.beziehungSetzen(stand, papa.id, ich.id, "elternteil");

    const direkt = M.direkteBeziehungen(stand, frau.id);
    assert.deepEqual(
      direkt.map(function (e) {
        return e.personId;
      }),
      [ich.id]
    );

    const indirekt = M.indirekteBeziehungen(stand, frau.id);
    const eintragMama = indirekt.find(function (e) {
      return e.personId === mama.id;
    });
    const eintragPapa = indirekt.find(function (e) {
      return e.personId === papa.id;
    });
    assert.equal(eintragMama.text, "Schwiegermutter");
    assert.equal(eintragMama.abgeleitet, true);
    assert.equal(eintragPapa.text, "Schwiegervater");
    assert.equal(
      indirekt.some(function (e) {
        return e.personId === ich.id;
      }),
      false
    );
  });

  it("setzt indirekte Beziehungen manuell mit Gegenrichtung, entfernt sie und liest sie aus JSON", function () {
    let stand = standMitPaar();
    stand = person(stand, "Kim", { geschlecht: "weiblich" });
    const frau = finde(stand, "Sam");
    const kim = finde(stand, "Kim");
    stand = M.beziehungSetzen(stand, kim.id, frau.id, "schwiegerelternteil");
    assert.equal(hatBeziehung(stand, frau.id, kim.id, "schwiegerkind"), true);
    assert.equal(M.verwandtschaftVon(stand, frau.id, kim.id).text, "Schwiegermutter");
    assert.equal(M.verwandtschaftVon(stand, frau.id, kim.id).stufe, "nah");
    assert.equal(M.bezeichnungenFuer(stand, kim.id).frau.text, "Schwiegermutter");

    const indirekt = M.indirekteBeziehungen(stand, frau.id);
    assert.equal(indirekt.length, 1);
    assert.equal(indirekt[0].personId, kim.id);
    assert.equal(indirekt[0].art, "schwiegerkind");
    assert.equal(indirekt[0].abgeleitet, false);
    assert.equal(
      M.direkteBeziehungen(stand, frau.id).some(function (e) {
        return e.personId === kim.id;
      }),
      false
    );

    const gelesen = M.ausJson(M.alsJson(stand));
    assert.equal(hatBeziehung(gelesen, kim.id, frau.id, "schwiegerelternteil"), true);

    stand = M.beziehungEntfernen(stand, frau.id, kim.id, "schwiegerkind");
    assert.equal(hatBeziehung(stand, frau.id, kim.id, "schwiegerkind"), false);
    assert.equal(hatBeziehung(stand, kim.id, frau.id, "schwiegerelternteil"), false);
  });

  it("erkennt eine Grosselternkette nur ueber zwei direkte Elternbeziehungen", function () {
    let stand = standMitPaar();
    for (const name of ["Oma", "Opa", "Mutter", "Schwester", "Onkel", "Tante"]) {
      stand = person(stand, name);
    }
    const id = (name) => finde(stand, name).id;
    stand = M.beziehungSetzen(stand, stand.ichId, id("Oma"), "enkel");
    stand = M.beziehungSetzen(stand, id("Opa"), id("Oma"), "partner");
    stand = M.beziehungSetzen(stand, id("Mutter"), stand.ichId, "elternteil");
    stand = M.beziehungSetzen(stand, id("Schwester"), id("Mutter"), "kind");
    stand = M.beziehungSetzen(stand, id("Mutter"), id("Onkel"), "geschwister");
    stand = M.beziehungSetzen(stand, id("Onkel"), id("Tante"), "partner");
    stand = M.beziehungSetzen(stand, id("Oma"), id("Onkel"), "elternteil");
    assert.equal(M.hatElternkette(stand, id("Oma"), stand.ichId), false);

    stand = M.beziehungSetzen(stand, id("Mutter"), id("Oma"), "kind");
    const vorher = M.alsJson(stand);
    for (const enkel of [stand.ichId, id("Schwester")]) {
      assert.equal(M.hatElternkette(stand, id("Oma"), enkel), true);
      assert.equal(M.hatElternkette(stand, id("Opa"), enkel), false);
      assert.equal(M.hatElternkette(stand, enkel, id("Oma")), false);
    }
    assert.equal(hatBeziehung(stand, id("Oma"), id("Tante"), "elternteil"), false);
    assert.equal(hatBeziehung(stand, id("Oma"), id("Schwester"), "grosselternteil"), false);
    assert.equal(M.alsJson(stand), vorher);
    stand = M.beziehungEntfernen(stand, id("Oma"), id("Mutter"), "elternteil");
    assert.equal(M.hatElternkette(stand, id("Oma"), stand.ichId), false);
  });

  it("benennt jede manuelle indirekte Beziehungsart aus beiden Richtungen", function () {
    const faelle = [
      ["schwiegerelternteil", "Schwiegervater", "Schwiegertochter"],
      ["grosselternteil", "Großvater", "Enkelin"],
      ["onkel_tante", "Onkel", "Nichte"],
      ["schwager", "Schwager", "Schwägerin"],
      ["cousin", "Cousin ersten Grades", "Cousine ersten Grades"],
    ];
    faelle.forEach(function (fall) {
      let stand = standMitPaar();
      stand = person(stand, "Er", { geschlecht: "maennlich" });
      stand = person(stand, "Sie", { geschlecht: "weiblich" });
      const er = finde(stand, "Er");
      const sie = finde(stand, "Sie");
      stand = M.beziehungSetzen(stand, er.id, sie.id, fall[0]);
      assert.equal(
        hatBeziehung(stand, sie.id, er.id, M.GEGENRICHTUNG[fall[0]]),
        true,
        fall[0]
      );
      assert.equal(M.verwandtschaftVon(stand, sie.id, er.id).text, fall[1], fall[0]);
      assert.equal(M.verwandtschaftVon(stand, er.id, sie.id).text, fall[2], fall[0]);
    });
  });

  it("zeigt eine Person nur einmal, wenn sie manuell und abgeleitet indirekt verbunden ist", function () {
    let stand = standMitPaar();
    stand = person(stand, "Papa", { geschlecht: "maennlich" });
    const ich = finde(stand, "Alex");
    const frau = finde(stand, "Sam");
    const papa = finde(stand, "Papa");
    stand = M.beziehungSetzen(stand, papa.id, ich.id, "elternteil");
    stand = M.beziehungSetzen(stand, papa.id, frau.id, "schwiegerelternteil");
    const treffer = M.indirekteBeziehungen(stand, frau.id).filter(function (e) {
      return e.personId === papa.id;
    });
    assert.equal(treffer.length, 1);
    assert.equal(treffer[0].abgeleitet, false);
    assert.equal(treffer[0].text, "Schwiegervater");
  });

  it("nennt Angehoerige auf der Seite der angeheirateten Person mit einem Sammelbegriff", function () {
    let stand = standMitPaar();
    stand = M.personAendern(stand, finde(stand, "Sam").id, {
      name: "Sam",
      geschlecht: "weiblich",
    });
    stand = person(stand, "Schwester", { geschlecht: "weiblich" });
    stand = person(stand, "Vater", { geschlecht: "maennlich" });
    stand = person(stand, "Schwiegermama", { geschlecht: "weiblich" });
    stand = person(stand, "Schwagerbruder", { geschlecht: "maennlich" });
    const ich = finde(stand, "Alex");
    const frau = finde(stand, "Sam");
    const schwester = finde(stand, "Schwester");
    const vater = finde(stand, "Vater");
    const schwiegermama = finde(stand, "Schwiegermama");
    const schwagerbruder = finde(stand, "Schwagerbruder");
    stand = M.beziehungSetzen(stand, vater.id, ich.id, "elternteil");
    stand = M.beziehungSetzen(stand, vater.id, schwester.id, "elternteil");
    stand = M.beziehungSetzen(stand, schwiegermama.id, frau.id, "elternteil");
    stand = M.beziehungSetzen(stand, schwiegermama.id, schwagerbruder.id, "elternteil");

    const sichtSchwester = M.verwandtschaftVon(stand, schwester.id, schwiegermama.id);
    assert.equal(sichtSchwester.text, "Verwandte der Schwägerin");
    assert.equal(sichtSchwester.stufe, "fern");
    assert.equal(
      M.verwandtschaftVon(stand, schwester.id, schwagerbruder.id).text,
      "Verwandte der Schwägerin"
    );
    assert.equal(M.verwandtschaftVon(stand, schwester.id, frau.id).text, "Schwägerin");
    assert.equal(
      M.verwandtschaftVon(stand, vater.id, schwiegermama.id).text,
      "Verwandte der Schwiegertochter"
    );
    assert.equal(
      M.verwandtschaftVon(stand, ich.id, schwiegermama.id).text,
      "Schwiegermutter"
    );

    stand = M.personAendern(stand, frau.id, { name: "Sam", geschlecht: "" });
    assert.equal(
      M.verwandtschaftVon(stand, schwester.id, schwiegermama.id).text,
      "Verwandte des angeheirateten Geschwisterteils"
    );
  });

  it("ordnet Personen ueber ihre Verbindungen deiner Seite oder der Seite deiner Frau zu", function () {
    let stand = standMitPaar();
    ["Schwester", "Vater", "Kind", "Schwiegermama", "Schwager", "FreundFrau", "Allein"].forEach(
      function (name) {
        stand = person(stand, name);
      }
    );
    const ich = finde(stand, "Alex");
    const frau = finde(stand, "Sam");
    const id = function (name) {
      return finde(stand, name).id;
    };
    stand = M.beziehungSetzen(stand, id("Vater"), ich.id, "elternteil");
    stand = M.beziehungSetzen(stand, id("Vater"), id("Schwester"), "elternteil");
    stand = M.beziehungSetzen(stand, ich.id, id("Kind"), "elternteil");
    stand = M.beziehungSetzen(stand, frau.id, id("Kind"), "elternteil");
    stand = M.beziehungSetzen(stand, id("Schwiegermama"), frau.id, "elternteil");
    stand = M.beziehungSetzen(stand, id("Schwiegermama"), id("Schwager"), "elternteil");
    stand = M.beziehungSetzen(stand, frau.id, id("FreundFrau"), "freund");

    assert.equal(M.seiteVon(stand, ich.id), "ich");
    assert.equal(M.seiteVon(stand, frau.id), "frau");
    assert.equal(M.seiteVon(stand, id("Vater")), "ich");
    assert.equal(M.seiteVon(stand, id("Schwester")), "ich");
    assert.equal(M.seiteVon(stand, id("Kind")), "ich");
    assert.equal(M.seiteVon(stand, id("Schwiegermama")), "frau");
    assert.equal(M.seiteVon(stand, id("Schwager")), "frau");
    assert.equal(M.seiteVon(stand, id("FreundFrau")), "frau");
    assert.equal(M.seiteVon(stand, id("Allein")), "ich");
  });

  it("nennt Geschwister nach Geburtstag gross oder klein", function () {
    let stand = standMitPaar();
    stand = M.personAendern(stand, finde(stand, "Alex").id, {
      name: "Alex",
      geschlecht: "maennlich",
      geburtstag: "1995-06-15",
    });
    stand = person(stand, "GrosserBruder", {
      geschlecht: "maennlich",
      geburtstag: "1990-01-02",
    });
    stand = person(stand, "KleinerBruder", {
      geschlecht: "maennlich",
      geburtstag: "2000-03-04",
    });
    stand = person(stand, "GrosseSchwester", {
      geschlecht: "weiblich",
      geburtstag: "1992-08-09",
    });
    stand = person(stand, "KleineSchwester", {
      geschlecht: "weiblich",
      geburtstag: "2001-11-12",
    });
    const ich = finde(stand, "Alex");
    const grosserBruder = finde(stand, "GrosserBruder");
    const kleinerBruder = finde(stand, "KleinerBruder");
    const grosseSchwester = finde(stand, "GrosseSchwester");
    const kleineSchwester = finde(stand, "KleineSchwester");
    [
      grosserBruder,
      kleinerBruder,
      grosseSchwester,
      kleineSchwester,
    ].forEach(function (person) {
      stand = M.beziehungSetzen(stand, ich.id, person.id, "geschwister");
    });

    assert.equal(M.verwandtschaftVon(stand, ich.id, grosserBruder.id).text, "Großer Bruder");
    assert.equal(M.verwandtschaftVon(stand, ich.id, kleinerBruder.id).text, "Kleiner Bruder");
    assert.equal(M.verwandtschaftVon(stand, ich.id, grosseSchwester.id).text, "Große Schwester");
    assert.equal(M.verwandtschaftVon(stand, ich.id, kleineSchwester.id).text, "Kleine Schwester");
    assert.equal(M.verwandtschaftVon(stand, grosserBruder.id, ich.id).text, "Kleiner Bruder");
    assert.equal(M.verwandtschaftVon(stand, kleinerBruder.id, ich.id).text, "Großer Bruder");
    assert.equal(M.verwandtschaftVon(stand, grosseSchwester.id, ich.id).text, "Kleiner Bruder");
    assert.equal(M.verwandtschaftVon(stand, kleineSchwester.id, ich.id).text, "Großer Bruder");
  });

  it("laesst die Geschwisterbezeichnung ohne vergleichbaren Geburtstag unveraendert", function () {
    let stand = standMitPaar();
    stand = M.personAendern(stand, finde(stand, "Alex").id, {
      name: "Alex",
      geschlecht: "maennlich",
      geburtstag: "1995-06-15",
    });
    stand = person(stand, "OhneDatum", { geschlecht: "maennlich" });
    stand = person(stand, "GleicherTag", {
      geschlecht: "weiblich",
      geburtstag: "1995-06-15",
    });
    stand = person(stand, "OhneGeschlecht", { geburtstag: "1990-01-01" });
    const ich = finde(stand, "Alex");
    const ohneDatum = finde(stand, "OhneDatum");
    const gleicherTag = finde(stand, "GleicherTag");
    const ohneGeschlecht = finde(stand, "OhneGeschlecht");
    stand = M.beziehungSetzen(stand, ich.id, ohneDatum.id, "geschwister");
    stand = M.beziehungSetzen(stand, ich.id, gleicherTag.id, "geschwister");
    stand = M.beziehungSetzen(stand, ich.id, ohneGeschlecht.id, "geschwister");

    assert.equal(M.verwandtschaftVon(stand, ich.id, ohneDatum.id).text, "Bruder");
    assert.equal(M.verwandtschaftVon(stand, ich.id, gleicherTag.id).text, "Schwester");
    assert.equal(M.verwandtschaftVon(stand, ich.id, ohneGeschlecht.id).text, "Geschwisterteil");

    stand = M.personAendern(stand, ich.id, {
      name: "Alex",
      geschlecht: "maennlich",
      geburtstag: "",
    });
    stand = M.personAendern(stand, ohneDatum.id, {
      name: "OhneDatum",
      geschlecht: "maennlich",
      geburtstag: "1990-01-01",
    });
    assert.equal(M.verwandtschaftVon(stand, ich.id, ohneDatum.id).text, "Bruder");
  });

  it("leitet grosse und kleine Geschwister auch aus gemeinsamen Eltern ab", function () {
    let stand = standMitPaar();
    stand = M.personAendern(stand, finde(stand, "Alex").id, {
      name: "Alex",
      geschlecht: "weiblich",
      geburtstag: "1998-04-05",
    });
    stand = person(stand, "Vater", { geschlecht: "maennlich" });
    stand = person(stand, "Aeltere", {
      geschlecht: "weiblich",
      geburtstag: "1994-02-03",
    });
    const ich = finde(stand, "Alex");
    const vater = finde(stand, "Vater");
    const aeltere = finde(stand, "Aeltere");
    stand = M.beziehungSetzen(stand, vater.id, ich.id, "elternteil");
    stand = M.beziehungSetzen(stand, vater.id, aeltere.id, "elternteil");

    assert.equal(M.verwandtschaftVon(stand, ich.id, aeltere.id).text, "Große Schwester");
    assert.equal(M.verwandtschaftVon(stand, aeltere.id, ich.id).text, "Kleine Schwester");
  });

  it("nennt den Bruder deiner Frau aus ihrer Sicht nach Alter und aus deiner Sicht Schwager", function () {
    let stand = standMitPaar();
    stand = M.personAendern(stand, finde(stand, "Sam").id, {
      name: "Sam",
      geschlecht: "weiblich",
      geburtstag: "1996-07-08",
    });
    stand = person(stand, "Schwager", {
      geschlecht: "maennlich",
      geburtstag: "1993-09-10",
    });
    const ich = finde(stand, "Alex");
    const frau = finde(stand, "Sam");
    const schwager = finde(stand, "Schwager");
    stand = M.beziehungSetzen(stand, frau.id, schwager.id, "geschwister");

    assert.equal(M.verwandtschaftVon(stand, frau.id, schwager.id).text, "Großer Bruder");
    assert.equal(M.verwandtschaftVon(stand, ich.id, schwager.id).text, "Schwager");
    assert.equal(M.bezeichnungenFuer(stand, schwager.id).frau.text, "Großer Bruder");
    assert.equal(M.bezeichnungenFuer(stand, schwager.id).ich.text, "Schwager");
  });

  it("nennt Onkel und Tanten aelter oder juenger als das Elternteil", function () {
    let stand = standMitPaar();
    stand = M.personAendern(stand, finde(stand, "Sam").id, {
      name: "Sam",
      geschlecht: "weiblich",
      geburtstag: "1996-07-08",
    });
    stand = person(stand, "Vater", {
      geschlecht: "maennlich",
      geburtstag: "1965-01-01",
    });
    stand = person(stand, "Mutter", {
      geschlecht: "weiblich",
      geburtstag: "1968-04-04",
    });
    stand = person(stand, "OnkelAlt", {
      geschlecht: "maennlich",
      geburtstag: "1960-02-02",
    });
    stand = person(stand, "TanteJung", {
      geschlecht: "weiblich",
      geburtstag: "1972-03-03",
    });
    stand = person(stand, "Partnerin", { geschlecht: "weiblich" });
    stand = person(stand, "GleicherOnkel", {
      geschlecht: "maennlich",
      geburtstag: "1965-01-01",
    });
    stand = person(stand, "OhneDatum", { geschlecht: "maennlich" });
    stand = person(stand, "OhneGeschlecht", { geburtstag: "1962-01-01" });
    stand = person(stand, "FrauVater", {
      geschlecht: "maennlich",
      geburtstag: "1964-05-05",
    });
    stand = person(stand, "FrauOnkel", {
      geschlecht: "maennlich",
      geburtstag: "1961-06-06",
    });
    const ich = finde(stand, "Alex");
    const frau = finde(stand, "Sam");
    const id = function (name) {
      return finde(stand, name).id;
    };
    stand = M.beziehungSetzen(stand, id("Vater"), ich.id, "elternteil");
    stand = M.beziehungSetzen(stand, id("Mutter"), ich.id, "elternteil");
    stand = M.beziehungSetzen(stand, id("Vater"), id("OnkelAlt"), "geschwister");
    stand = M.beziehungSetzen(stand, id("Mutter"), id("TanteJung"), "geschwister");
    stand = M.beziehungSetzen(stand, id("TanteJung"), id("Partnerin"), "partner");
    stand = M.beziehungSetzen(stand, id("Vater"), id("GleicherOnkel"), "geschwister");
    stand = M.beziehungSetzen(stand, id("Vater"), id("OhneDatum"), "geschwister");
    stand = M.beziehungSetzen(stand, id("Vater"), id("OhneGeschlecht"), "geschwister");
    stand = M.beziehungSetzen(stand, id("FrauVater"), frau.id, "elternteil");
    stand = M.beziehungSetzen(stand, id("FrauVater"), id("FrauOnkel"), "geschwister");

    assert.equal(M.verwandtschaftVon(stand, ich.id, id("OnkelAlt")).text, "Älterer Onkel");
    assert.equal(M.verwandtschaftVon(stand, ich.id, id("TanteJung")).text, "Jüngere Tante");
    assert.equal(M.verwandtschaftVon(stand, ich.id, id("Partnerin")).text, "Tante");
    assert.equal(M.verwandtschaftVon(stand, ich.id, id("GleicherOnkel")).text, "Onkel");
    assert.equal(M.verwandtschaftVon(stand, ich.id, id("OhneDatum")).text, "Onkel");
    assert.equal(
      M.verwandtschaftVon(stand, ich.id, id("OhneGeschlecht")).text,
      "Geschwisterteil eines Elternteils"
    );
    assert.equal(M.verwandtschaftVon(stand, frau.id, id("FrauOnkel")).text, "Älterer Onkel");
    assert.equal(M.verwandtschaftVon(stand, ich.id, id("FrauOnkel")).text, "fern verwandt");
  });

  it("setzt verstorben mit dem Sterbedatum und leert das Datum beim Zuruecknehmen", function () {
    let stand = person(standMitPaar(), "Opa", { geburtstag: "1940-01-01" });
    const opa = finde(stand, "Opa").id;
    stand = M.personAendern(stand, opa, { sterbedatum: "2020-03-04" });
    assert.equal(finde(stand, "Opa").verstorben, true);
    assert.equal(finde(stand, "Opa").sterbedatum, "2020-03-04");
    stand = M.personAendern(stand, opa, { name: "Opa Neu" });
    assert.equal(finde(stand, "Opa Neu").sterbedatum, "2020-03-04");
    assert.throws(function () {
      M.personAendern(stand, opa, { sterbedatum: "1939-12-31" });
    });
    stand = M.personAendern(stand, opa, { verstorben: false });
    assert.equal(finde(stand, "Opa Neu").verstorben, false);
    assert.equal(finde(stand, "Opa Neu").sterbedatum, "");
    stand = M.personAendern(stand, opa, { verstorben: true });
    assert.equal(finde(stand, "Opa Neu").verstorben, true);
  });

  it("liest alte JSON-Daten ohne die neuen Felder und gleicht eine einseitige Scheidung an", function () {
    let stand = standMitPaar();
    stand = person(stand, "Kim");
    stand = person(stand, "Lee");
    stand = M.beziehungSetzen(stand, finde(stand, "Kim").id, finde(stand, "Lee").id, "partner");
    const roh = JSON.parse(M.alsJson(stand));
    roh.personen.forEach(function (p) {
      delete p.verstorben;
      delete p.sterbedatum;
    });
    roh.beziehungen.forEach(function (b) {
      delete b.geschieden;
    });
    const alt = M.ausJson(JSON.stringify(roh));
    assert.equal(finde(alt, "Kim").verstorben, false);
    assert.equal(finde(alt, "Kim").sterbedatum, "");
    roh.beziehungen.find(function (b) {
      return b.von === finde(stand, "Kim").id;
    }).geschieden = true;
    const halb = M.ausJson(JSON.stringify(roh));
    halb.beziehungen
      .filter(function (b) {
        return b.art === "partner" && b.von !== halb.ichId && b.zu !== halb.ichId;
      })
      .forEach(function (b) {
        assert.equal(b.geschieden, true);
      });
    roh.personen[0].verstorben = "ja";
    assert.throws(function () {
      M.ausJson(JSON.stringify(roh));
    });
  });

  it("scheidet eine Partnerschaft auf beiden Seiten und hebt die Scheidung wieder auf", function () {
    let stand = standMitPaar();
    stand = person(stand, "Kim");
    stand = person(stand, "Lee");
    const kim = finde(stand, "Kim").id;
    const lee = finde(stand, "Lee").id;
    assert.throws(function () {
      M.partnerschaftScheiden(stand, kim, lee, true);
    });
    stand = M.beziehungSetzen(stand, kim, lee, "partner");
    stand = M.partnerschaftScheiden(stand, kim, lee, true);
    const geschieden = function (s) {
      return s.beziehungen
        .filter(function (b) {
          return b.art === "partner" && (b.von === kim || b.zu === kim);
        })
        .map(function (b) {
          return b.geschieden === true;
        });
    };
    assert.deepEqual(geschieden(stand), [true, true]);
    const eintrag = M.direkteBeziehungen(stand, kim).find(function (e) {
      return e.art === "partner";
    });
    assert.equal(eintrag.geschieden, true);
    stand = M.beziehungSetzen(stand, lee, kim, "partner");
    assert.deepEqual(geschieden(stand), [true, true]);
    stand = M.partnerschaftScheiden(stand, lee, kim, false);
    assert.deepEqual(geschieden(stand), [false, false]);
    assert.throws(function () {
      M.partnerschaftScheiden(stand, stand.ichId, stand.frauId, true);
    });
  });
});
