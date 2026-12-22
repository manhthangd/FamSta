(function (global) {
  "use strict";

  var DIREKTE_ARTEN = [
    "elternteil",
    "kind",
    "partner",
    "geschwister",
    "freund",
    "bekannter",
  ];
  var INDIREKTE_ARTEN = [
    "schwiegerelternteil",
    "schwiegerkind",
    "schwager",
    "grosselternteil",
    "enkel",
    "onkel_tante",
    "nichte_neffe",
    "cousin",
  ];
  var ARTEN = DIREKTE_ARTEN.concat(INDIREKTE_ARTEN);
  var GEGENRICHTUNG = {
    elternteil: "kind",
    kind: "elternteil",
    partner: "partner",
    geschwister: "geschwister",
    freund: "freund",
    bekannter: "bekannter",
    schwiegerelternteil: "schwiegerkind",
    schwiegerkind: "schwiegerelternteil",
    schwager: "schwager",
    grosselternteil: "enkel",
    enkel: "grosselternteil",
    onkel_tante: "nichte_neffe",
    nichte_neffe: "onkel_tante",
    cousin: "cousin",
  };
  // Bezeichnung der anderen Person, wenn die Kante von ego mit dieser Art ausgeht.
  var INDIREKTE_BEZEICHNUNG = {
    schwiegerkind: ["Schwiegermutter", "Schwiegervater", "Elternteil des Partners"],
    schwiegerelternteil: ["Schwiegertochter", "Schwiegersohn", "Partner des Kindes"],
    schwager: ["Schwägerin", "Schwager", "Geschwisterteil des Partners"],
    enkel: ["Großmutter", "Großvater", "Elternteil des Elternteils"],
    grosselternteil: ["Enkelin", "Enkel", "Enkelkind"],
    nichte_neffe: ["Tante", "Onkel", "Geschwisterteil eines Elternteils"],
    onkel_tante: ["Nichte", "Neffe", "Kind des Geschwisterteils"],
    cousin: ["Cousine ersten Grades", "Cousin ersten Grades", "Cousin ersten Grades"],
  };
  var GESCHLECHTER = ["", "weiblich", "maennlich"];
  var EIGENE_BEZEICHNUNGEN = [
    "nahe verwandt",
    "fern verwandt",
    "Freund von mir",
    "Freund eines Verwandten",
    "wichtige Person",
    "Bekannter",
  ];
  function fehler(text) {
    throw new Error(text);
  }

  function kopie(stand) {
    return JSON.parse(JSON.stringify(stand));
  }

  function neueId() {
    if (global.crypto && typeof global.crypto.randomUUID === "function") {
      return global.crypto.randomUUID();
    }
    return "p-" + Date.now() + "-" + Math.random().toString(16).slice(2);
  }

  function textOderLeer(wert) {
    return wert == null ? "" : String(wert);
  }

  function nameNormieren(name) {
    return textOderLeer(name).trim();
  }

  function istGueltigesDatum(wert) {
    if (wert === "") {
      return true;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(wert)) {
      return false;
    }
    var teile = wert.split("-");
    var jahr = Number(teile[0]);
    var monat = Number(teile[1]);
    var tag = Number(teile[2]);
    var datum = new Date(Date.UTC(jahr, monat - 1, tag));
    return (
      datum.getUTCFullYear() === jahr &&
      datum.getUTCMonth() === monat - 1 &&
      datum.getUTCDate() === tag
    );
  }

  function personNormieren(roh, vorhandeneId) {
    var name = nameNormieren(roh && roh.name);
    if (!name) {
      fehler("Eine Person braucht einen Namen.");
    }
    var geschlecht = textOderLeer(roh && roh.geschlecht);
    if (GESCHLECHTER.indexOf(geschlecht) === -1) {
      fehler("Das Geschlecht ist ungültig.");
    }
    var geburtstag = textOderLeer(roh && roh.geburtstag);
    if (!istGueltigesDatum(geburtstag)) {
      fehler("Der Geburtstag muss ein vollständiges Datum sein.");
    }
    var verstorben = roh && roh.verstorben != null ? roh.verstorben : false;
    if (verstorben !== true && verstorben !== false) {
      fehler("Die Angabe verstorben ist ungültig.");
    }
    var sterbedatum = textOderLeer(roh && roh.sterbedatum);
    if (!istGueltigesDatum(sterbedatum)) {
      fehler("Das Sterbedatum muss ein vollständiges Datum sein.");
    }
    if (sterbedatum) {
      verstorben = true;
    }
    if (sterbedatum && geburtstag && sterbedatum < geburtstag) {
      fehler("Das Sterbedatum darf nicht vor dem Geburtstag liegen.");
    }
    var bezeichnungen = [];
    var gesehen = {};
    var liste = (roh && roh.bezeichnungen) || [];
    if (!Array.isArray(liste)) {
      fehler("Die eigenen Bezeichnungen sind ungültig.");
    }
    for (var i = 0; i < liste.length; i += 1) {
      var eintrag = String(liste[i]);
      if (EIGENE_BEZEICHNUNGEN.indexOf(eintrag) === -1) {
        fehler("Eine eigene Bezeichnung ist ungültig.");
      }
      if (!gesehen[eintrag]) {
        gesehen[eintrag] = true;
        bezeichnungen.push(eintrag);
      }
    }
    return {
      id: vorhandeneId || (roh && roh.id) || neueId(),
      name: name,
      notiz: textOderLeer(roh && roh.notiz),
      geburtstag: geburtstag,
      telefon: textOderLeer(roh && roh.telefon),
      email: textOderLeer(roh && roh.email),
      geschlecht: geschlecht,
      verstorben: verstorben,
      sterbedatum: sterbedatum,
      bezeichnungen: bezeichnungen,
    };
  }

  function personMitId(stand, id) {
    for (var i = 0; i < stand.personen.length; i += 1) {
      if (stand.personen[i].id === id) {
        return stand.personen[i];
      }
    }
    return null;
  }

  function brauchtPerson(stand, id) {
    var person = personMitId(stand, id);
    if (!person) {
      fehler("Die Person wurde nicht gefunden.");
    }
    return person;
  }

  function istStartperson(stand, id) {
    return id === stand.ichId || id === stand.frauId;
  }

  function hatKante(stand, von, zu, art) {
    for (var i = 0; i < stand.beziehungen.length; i += 1) {
      var b = stand.beziehungen[i];
      if (b.von === von && b.zu === zu && b.art === art) {
        return true;
      }
    }
    return false;
  }

  function kanteHinzufuegen(stand, von, zu, art, geschieden) {
    if (!hatKante(stand, von, zu, art)) {
      var kante = { von: von, zu: zu, art: art };
      if (art === "partner") {
        kante.geschieden = geschieden === true;
      }
      stand.beziehungen.push(kante);
    }
  }

  function partnerschaftGeschieden(stand, a, b) {
    return stand.beziehungen.some(function (beziehung) {
      return (
        beziehung.art === "partner" &&
        beziehung.von === a &&
        beziehung.zu === b &&
        beziehung.geschieden === true
      );
    });
  }

  function nachbarn(stand, personId, art) {
    var ids = [];
    for (var i = 0; i < stand.beziehungen.length; i += 1) {
      var b = stand.beziehungen[i];
      if (b.von === personId && b.art === art && ids.indexOf(b.zu) === -1) {
        ids.push(b.zu);
      }
    }
    return ids;
  }

  function elternIds(stand, personId) {
    return nachbarn(stand, personId, "kind");
  }

  function kinderIds(stand, personId) {
    return nachbarn(stand, personId, "elternteil");
  }

  function hatElternkette(stand, grosselternId, enkelId) {
    return elternIds(stand, enkelId).some(function (elternId) {
      return elternIds(stand, elternId).indexOf(grosselternId) !== -1;
    });
  }

  function partnerIds(stand, personId) {
    return nachbarn(stand, personId, "partner");
  }

  function gesetzteGeschwisterIds(stand, personId) {
    return nachbarn(stand, personId, "geschwister");
  }

  function geschwisterIds(stand, personId) {
    var ids = gesetzteGeschwisterIds(stand, personId).slice();
    var eltern = elternIds(stand, personId);
    for (var i = 0; i < eltern.length; i += 1) {
      var kinder = kinderIds(stand, eltern[i]);
      for (var j = 0; j < kinder.length; j += 1) {
        if (kinder[j] !== personId && ids.indexOf(kinder[j]) === -1) {
          ids.push(kinder[j]);
        }
      }
    }
    return ids;
  }

  function istVorfahr(stand, vorfahrId, personId) {
    var gesehen = {};
    var liste = elternIds(stand, personId).slice();
    while (liste.length) {
      var aktuell = liste.pop();
      if (aktuell === vorfahrId) {
        return true;
      }
      if (gesehen[aktuell]) {
        continue;
      }
      gesehen[aktuell] = true;
      var weitere = elternIds(stand, aktuell);
      for (var i = 0; i < weitere.length; i += 1) {
        liste.push(weitere[i]);
      }
    }
    return false;
  }

  function wort(geschlecht, weiblich, maennlich, neutral) {
    if (geschlecht === "weiblich") {
      return weiblich;
    }
    if (geschlecht === "maennlich") {
      return maennlich;
    }
    return neutral;
  }

  function geschwisterWort(stand, egoId, personId) {
    var person = brauchtPerson(stand, personId);
    var ego = brauchtPerson(stand, egoId);
    var g = person.geschlecht;
    if (
      ego.geburtstag &&
      person.geburtstag &&
      ego.geburtstag !== person.geburtstag
    ) {
      var aelter = person.geburtstag < ego.geburtstag;
      return wort(
        g,
        aelter ? "Große Schwester" : "Kleine Schwester",
        aelter ? "Großer Bruder" : "Kleiner Bruder",
        "Geschwisterteil"
      );
    }
    return wort(g, "Schwester", "Bruder", "Geschwisterteil");
  }

  function onkelTanteWort(stand, elternId, personId) {
    var person = brauchtPerson(stand, personId);
    var eltern = brauchtPerson(stand, elternId);
    var g = person.geschlecht;
    if (
      eltern.geburtstag &&
      person.geburtstag &&
      eltern.geburtstag !== person.geburtstag
    ) {
      var aelter = person.geburtstag < eltern.geburtstag;
      return wort(
        g,
        aelter ? "Ältere Tante" : "Jüngere Tante",
        aelter ? "Älterer Onkel" : "Jüngerer Onkel",
        "Geschwisterteil eines Elternteils"
      );
    }
    return wort(g, "Tante", "Onkel", "Geschwisterteil eines Elternteils");
  }

  function familieNachbarn(stand, personId) {
    var ids = [];
    function dazu(liste) {
      for (var i = 0; i < liste.length; i += 1) {
        if (ids.indexOf(liste[i]) === -1) {
          ids.push(liste[i]);
        }
      }
    }
    dazu(elternIds(stand, personId));
    dazu(kinderIds(stand, personId));
    dazu(partnerIds(stand, personId));
    dazu(geschwisterIds(stand, personId));
    for (var a = 0; a < INDIREKTE_ARTEN.length; a += 1) {
      dazu(nachbarn(stand, personId, INDIREKTE_ARTEN[a]));
    }
    return ids;
  }

  function indirekteBezeichnung(art, geschlecht) {
    var woerter = INDIREKTE_BEZEICHNUNG[art];
    return wort(geschlecht, woerter[0], woerter[1], woerter[2]);
  }

  function istFamilienverbunden(stand, startId, zielId) {
    if (startId === zielId) {
      return true;
    }
    var gesehen = {};
    var liste = [startId];
    gesehen[startId] = true;
    while (liste.length) {
      var aktuell = liste.shift();
      var nachbarnListe = familieNachbarn(stand, aktuell);
      for (var i = 0; i < nachbarnListe.length; i += 1) {
        var next = nachbarnListe[i];
        if (next === zielId) {
          return true;
        }
        if (!gesehen[next]) {
          gesehen[next] = true;
          liste.push(next);
        }
      }
    }
    return false;
  }

  function ferneBezeichnung(stand, egoId, person) {
    var g = person.geschlecht;
    var eltern = elternIds(stand, egoId);
    var i;
    var j;
    for (i = 0; i < eltern.length; i += 1) {
      var grosseltern = elternIds(stand, eltern[i]);
      for (j = 0; j < grosseltern.length; j += 1) {
        if (elternIds(stand, grosseltern[j]).indexOf(person.id) !== -1) {
          return wort(g, "Urgroßmutter", "Urgroßvater", "Urgroßelternteil");
        }
      }
    }
    var kinder = kinderIds(stand, egoId);
    for (i = 0; i < kinder.length; i += 1) {
      var enkel = kinderIds(stand, kinder[i]);
      for (j = 0; j < enkel.length; j += 1) {
        if (kinderIds(stand, enkel[j]).indexOf(person.id) !== -1) {
          return wort(g, "Urenkelin", "Urenkel", "Urenkelkind");
        }
      }
    }
    for (i = 0; i < eltern.length; i += 1) {
      var grosseltern = elternIds(stand, eltern[i]);
      for (j = 0; j < grosseltern.length; j += 1) {
        if (geschwisterIds(stand, grosseltern[j]).indexOf(person.id) !== -1) {
          return wort(
            g,
            "Großtante",
            "Großonkel",
            "Geschwisterteil eines Großelternteils"
          );
        }
      }
    }
    for (i = 0; i < eltern.length; i += 1) {
      var elternGeschwister = geschwisterIds(stand, eltern[i]);
      for (j = 0; j < elternGeschwister.length; j += 1) {
        var cousine = kinderIds(stand, elternGeschwister[j]);
        for (var k = 0; k < cousine.length; k += 1) {
          if (kinderIds(stand, cousine[k]).indexOf(person.id) !== -1) {
            return wort(
              g,
              "Cousine höheren Grades",
              "Cousin höheren Grades",
              "Cousin höheren Grades"
            );
          }
        }
      }
    }
    for (i = 0; i < eltern.length; i += 1) {
      var elternEltern = elternIds(stand, eltern[i]);
      for (j = 0; j < elternEltern.length; j += 1) {
        var grossGeschwister = geschwisterIds(stand, elternEltern[j]);
        for (var m = 0; m < grossGeschwister.length; m += 1) {
          if (kinderIds(stand, grossGeschwister[m]).indexOf(person.id) !== -1) {
            return wort(
              g,
              "Cousine höheren Grades",
              "Cousin höheren Grades",
              "Cousin höheren Grades"
            );
          }
        }
      }
    }
    return "fern verwandt";
  }

  function blutsseite(stand, startId) {
    var gesehen = {};
    var liste = [startId];
    var i;
    gesehen[startId] = true;
    while (liste.length) {
      var aktuell = liste.shift();
      var nachbarnListe = elternIds(stand, aktuell).concat(
        kinderIds(stand, aktuell),
        geschwisterIds(stand, aktuell)
      );
      for (i = 0; i < nachbarnListe.length; i += 1) {
        if (!gesehen[nachbarnListe[i]]) {
          gesehen[nachbarnListe[i]] = true;
          liste.push(nachbarnListe[i]);
        }
      }
    }
    return gesehen;
  }

  function angeheirateteBezeichnung(stand, egoId, personId) {
    var gruppen = [
      {
        personen: geschwisterIds(stand, egoId),
        weiblich: "Verwandte der Schwägerin",
        maennlich: "Verwandte des Schwagers",
        neutral: "Verwandte des angeheirateten Geschwisterteils",
      },
      {
        personen: kinderIds(stand, egoId),
        weiblich: "Verwandte der Schwiegertochter",
        maennlich: "Verwandte des Schwiegersohns",
        neutral: "Verwandte des angeheirateten Kindes",
      },
    ];
    for (var g = 0; g < gruppen.length; g += 1) {
      var gruppe = gruppen[g];
      for (var i = 0; i < gruppe.personen.length; i += 1) {
        var partner = partnerIds(stand, gruppe.personen[i]);
        for (var j = 0; j < partner.length; j += 1) {
          if (partner[j] === egoId || partner[j] === personId) {
            continue;
          }
          if (blutsseite(stand, partner[j])[personId]) {
            var geschlecht = brauchtPerson(stand, partner[j]).geschlecht;
            return wort(geschlecht, gruppe.weiblich, gruppe.maennlich, gruppe.neutral);
          }
        }
      }
    }
    return "";
  }

  function verwandtschaftVon(stand, egoId, personId) {
    var person = brauchtPerson(stand, personId);
    var g = person.geschlecht;
    if (personId === egoId) {
      var selbst = "selbst";
      if (egoId === stand.ichId) {
        selbst = "du";
      } else if (egoId === stand.frauId) {
        selbst = "sie selbst";
      }
      return { text: selbst, stufe: null };
    }
    if (partnerIds(stand, egoId).indexOf(personId) !== -1) {
      return {
        text: wort(g, "Partnerin", "Partner", "Partner"),
        stufe: "nah",
      };
    }
    if (elternIds(stand, egoId).indexOf(personId) !== -1) {
      return { text: wort(g, "Mutter", "Vater", "Elternteil"), stufe: "nah" };
    }
    if (kinderIds(stand, egoId).indexOf(personId) !== -1) {
      return { text: wort(g, "Tochter", "Sohn", "Kind"), stufe: "nah" };
    }
    if (geschwisterIds(stand, egoId).indexOf(personId) !== -1) {
      return {
        text: geschwisterWort(stand, egoId, personId),
        stufe: "nah",
      };
    }
    var i;
    var j;
    for (i = 0; i < INDIREKTE_ARTEN.length; i += 1) {
      if (nachbarn(stand, egoId, INDIREKTE_ARTEN[i]).indexOf(personId) !== -1) {
        return { text: indirekteBezeichnung(INDIREKTE_ARTEN[i], g), stufe: "nah" };
      }
    }

    if (hatElternkette(stand, personId, egoId)) {
      return {
        text: wort(g, "Großmutter", "Großvater", "Elternteil des Elternteils"),
        stufe: "nah",
      };
    }
    if (hatElternkette(stand, egoId, personId)) {
      return {
        text: wort(g, "Enkelin", "Enkel", "Enkelkind"),
        stufe: "nah",
      };
    }

    var eltern = elternIds(stand, egoId);
    var kinder = kinderIds(stand, egoId);
    var partner = partnerIds(stand, egoId);
    for (i = 0; i < partner.length; i += 1) {
      if (elternIds(stand, partner[i]).indexOf(personId) !== -1) {
        return {
          text: wort(g, "Schwiegermutter", "Schwiegervater", "Elternteil des Partners"),
          stufe: "nah",
        };
      }
      if (geschwisterIds(stand, partner[i]).indexOf(personId) !== -1) {
        return {
          text: wort(g, "Schwägerin", "Schwager", "Geschwisterteil des Partners"),
          stufe: "nah",
        };
      }
    }
    for (i = 0; i < kinder.length; i += 1) {
      if (partnerIds(stand, kinder[i]).indexOf(personId) !== -1) {
        return {
          text: wort(g, "Schwiegertochter", "Schwiegersohn", "Partner des Kindes"),
          stufe: "nah",
        };
      }
    }
    var geschwister = geschwisterIds(stand, egoId);
    for (i = 0; i < geschwister.length; i += 1) {
      if (partnerIds(stand, geschwister[i]).indexOf(personId) !== -1) {
        return {
          text: wort(
            g,
            "Schwägerin",
            "Schwager",
            "Partner des Geschwisterteils"
          ),
          stufe: "nah",
        };
      }
      if (kinderIds(stand, geschwister[i]).indexOf(personId) !== -1) {
        return {
          text: wort(g, "Nichte", "Neffe", "Kind des Geschwisterteils"),
          stufe: "nah",
        };
      }
    }
    for (i = 0; i < eltern.length; i += 1) {
      var elternGeschwister = geschwisterIds(stand, eltern[i]);
      for (j = 0; j < elternGeschwister.length; j += 1) {
        if (elternGeschwister[j] === personId) {
          return {
            text: onkelTanteWort(stand, eltern[i], personId),
            stufe: "nah",
          };
        }
        if (partnerIds(stand, elternGeschwister[j]).indexOf(personId) !== -1) {
          return {
            text: wort(g, "Tante", "Onkel", "Geschwisterteil eines Elternteils"),
            stufe: "nah",
          };
        }
        if (kinderIds(stand, elternGeschwister[j]).indexOf(personId) !== -1) {
          return {
            text: wort(g, "Cousine ersten Grades", "Cousin ersten Grades", "Cousin ersten Grades"),
            stufe: "nah",
          };
        }
      }
    }

    var angeheiratet = angeheirateteBezeichnung(stand, egoId, personId);
    if (angeheiratet) {
      return { text: angeheiratet, stufe: "fern" };
    }

    if (istFamilienverbunden(stand, egoId, personId)) {
      return { text: ferneBezeichnung(stand, egoId, person), stufe: "fern" };
    }

    if (nachbarn(stand, egoId, "freund").indexOf(personId) !== -1) {
      if (egoId === stand.ichId) {
        return { text: "Freund von dir", stufe: null };
      }
      return { text: wort(g, "Freundin", "Freund", "Freund"), stufe: null };
    }

    for (i = 0; i < stand.personen.length; i += 1) {
      var andere = stand.personen[i];
      if (andere.id === egoId || andere.id === personId) {
        continue;
      }
      if (
        istFamilienverbunden(stand, egoId, andere.id) &&
        nachbarn(stand, andere.id, "freund").indexOf(personId) !== -1
      ) {
        return { text: "Freund eines Verwandten", stufe: null };
      }
    }

    if (nachbarn(stand, egoId, "bekannter").indexOf(personId) !== -1) {
      return {
        text: wort(g, "Bekannte", "Bekannter", "Bekannter"),
        stufe: null,
      };
    }

    if (wegZu(stand, egoId, personId)) {
      return { text: "verbunden", stufe: null };
    }

    return { text: "keine Verbindung", stufe: null };
  }

  function alleNachbarn(stand, personId) {
    var kanten = [];
    var gesehen = {};
    for (var i = 0; i < stand.beziehungen.length; i += 1) {
      var b = stand.beziehungen[i];
      if (b.von === personId && !gesehen[b.zu + ":" + b.art]) {
        gesehen[b.zu + ":" + b.art] = true;
        kanten.push({ id: b.zu, art: b.art });
      }
    }
    var geschwister = geschwisterIds(stand, personId);
    for (var j = 0; j < geschwister.length; j += 1) {
      if (!gesehen[geschwister[j] + ":geschwister"]) {
        gesehen[geschwister[j] + ":geschwister"] = true;
        kanten.push({ id: geschwister[j], art: "geschwister" });
      }
    }
    return kanten;
  }

  function wegZu(stand, startId, zielId) {
    if (startId === zielId) {
      var start = brauchtPerson(stand, startId);
      return {
        personen: [{ id: start.id, name: start.name }],
        schritte: [],
      };
    }
    var vorher = {};
    var artZu = {};
    var gesehen = {};
    var liste = [startId];
    gesehen[startId] = true;
    var gefunden = false;
    while (liste.length) {
      var aktuell = liste.shift();
      var kanten = alleNachbarn(stand, aktuell);
      for (var i = 0; i < kanten.length; i += 1) {
        var next = kanten[i].id;
        if (gesehen[next]) {
          continue;
        }
        gesehen[next] = true;
        vorher[next] = aktuell;
        artZu[next] = kanten[i].art;
        if (next === zielId) {
          gefunden = true;
          break;
        }
        liste.push(next);
      }
      if (gefunden) {
        break;
      }
    }
    if (!gefunden) {
      return null;
    }
    var ids = [zielId];
    var lauf = zielId;
    while (lauf !== startId) {
      lauf = vorher[lauf];
      ids.push(lauf);
    }
    ids.reverse();
    var personen = [];
    var schritte = [];
    for (var p = 0; p < ids.length; p += 1) {
      var person = brauchtPerson(stand, ids[p]);
      personen.push({ id: person.id, name: person.name });
      if (p > 0) {
        schritte.push({
          vonId: ids[p - 1],
          zuId: ids[p],
          art: artZu[ids[p]],
        });
      }
    }
    return { personen: personen, schritte: schritte };
  }

  function standPruefen(roh) {
    if (!roh || typeof roh !== "object") {
      fehler("Die JSON-Daten sind ungültig.");
    }
    if (roh.version !== 1) {
      fehler("Die JSON-Daten sind ungültig.");
    }
    if (!Array.isArray(roh.personen) || !Array.isArray(roh.beziehungen)) {
      fehler("Die JSON-Daten sind ungültig.");
    }
    if (!roh.ichId || !roh.frauId || roh.ichId === roh.frauId) {
      fehler("Die JSON-Daten sind ungültig.");
    }
    var stand = {
      version: 1,
      ichId: String(roh.ichId),
      frauId: String(roh.frauId),
      personen: [],
      beziehungen: [],
    };
    var ids = {};
    for (var i = 0; i < roh.personen.length; i += 1) {
      var person = personNormieren(roh.personen[i], roh.personen[i] && roh.personen[i].id);
      if (!person.id || ids[person.id]) {
        fehler("Die JSON-Daten sind ungültig.");
      }
      ids[person.id] = true;
      stand.personen.push(person);
    }
    if (!ids[stand.ichId] || !ids[stand.frauId]) {
      fehler("Die JSON-Daten sind ungültig.");
    }
    for (var j = 0; j < roh.beziehungen.length; j += 1) {
      var b = roh.beziehungen[j] || {};
      var von = String(b.von || "");
      var zu = String(b.zu || "");
      var art = String(b.art || "");
      if (!ids[von] || !ids[zu] || ARTEN.indexOf(art) === -1 || von === zu) {
        fehler("Die JSON-Daten sind ungültig.");
      }
      if (
        b.geschieden != null &&
        b.geschieden !== true &&
        b.geschieden !== false
      ) {
        fehler("Die JSON-Daten sind ungültig.");
      }
      kanteHinzufuegen(stand, von, zu, art, art === "partner" && b.geschieden === true);
    }
    stand.beziehungen.forEach(function (kante) {
      if (
        kante.art === "partner" &&
        partnerschaftGeschieden(stand, kante.zu, kante.von)
      ) {
        kante.geschieden = true;
      }
    });
    for (var k = 0; k < stand.beziehungen.length; k += 1) {
      var kante = stand.beziehungen[k];
      if (!hatKante(stand, kante.zu, kante.von, GEGENRICHTUNG[kante.art])) {
        fehler("Die JSON-Daten sind ungültig.");
      }
    }
    if (!hatKante(stand, stand.ichId, stand.frauId, "partner")) {
      fehler("Die JSON-Daten sind ungültig.");
    }
    for (var p = 0; p < stand.personen.length; p += 1) {
      var aktuell = stand.personen[p];
      if (istVorfahr(stand, aktuell.id, aktuell.id)) {
        fehler("Die JSON-Daten sind ungültig.");
      }
    }
    stand.layout = layoutNormieren(roh.layout, ids);
    return stand;
  }

  function layoutNormieren(roh, ids) {
    var layout = {};
    if (roh == null) {
      return layout;
    }
    if (typeof roh !== "object" || Array.isArray(roh)) {
      fehler("Die JSON-Daten sind ungültig.");
    }
    var schluessel = Object.keys(roh);
    for (var i = 0; i < schluessel.length; i += 1) {
      var id = schluessel[i];
      var punkt = roh[id];
      if (!ids[id]) {
        continue;
      }
      if (
        !punkt ||
        typeof punkt !== "object" ||
        typeof punkt.x !== "number" ||
        typeof punkt.y !== "number" ||
        !isFinite(punkt.x) ||
        !isFinite(punkt.y)
      ) {
        fehler("Die JSON-Daten sind ungültig.");
      }
      layout[id] = { x: punkt.x, y: punkt.y };
    }
    return layout;
  }

  function einrichten(nameIch, nameFrau) {
    var ich = personNormieren({ name: nameIch });
    var frau = personNormieren({ name: nameFrau });
    var stand = {
      version: 1,
      ichId: ich.id,
      frauId: frau.id,
      personen: [ich, frau],
      beziehungen: [],
      layout: {},
    };
    kanteHinzufuegen(stand, ich.id, frau.id, "partner");
    kanteHinzufuegen(stand, frau.id, ich.id, "partner");
    return stand;
  }

  function personAnlegen(stand, daten) {
    var neu = kopie(stand);
    neu.personen.push(personNormieren(daten || {}));
    return neu;
  }

  function personAendern(stand, id, daten) {
    var neu = kopie(stand);
    var index = -1;
    for (var i = 0; i < neu.personen.length; i += 1) {
      if (neu.personen[i].id === id) {
        index = i;
        break;
      }
    }
    if (index === -1) {
      fehler("Die Person wurde nicht gefunden.");
    }
    var bisher = neu.personen[index];
    neu.personen[index] = personNormieren(
      {
        name: daten && daten.name != null ? daten.name : bisher.name,
        notiz: daten && daten.notiz != null ? daten.notiz : bisher.notiz,
        geburtstag:
          daten && daten.geburtstag != null ? daten.geburtstag : bisher.geburtstag,
        telefon: daten && daten.telefon != null ? daten.telefon : bisher.telefon,
        email: daten && daten.email != null ? daten.email : bisher.email,
        geschlecht:
          daten && daten.geschlecht != null ? daten.geschlecht : bisher.geschlecht,
        bezeichnungen:
          daten && daten.bezeichnungen != null
            ? daten.bezeichnungen
            : bisher.bezeichnungen,
        verstorben:
          daten && daten.verstorben != null ? daten.verstorben : bisher.verstorben,
        sterbedatum:
          daten && daten.verstorben === false
            ? ""
            : daten && daten.sterbedatum != null
              ? daten.sterbedatum
              : bisher.sterbedatum,
      },
      id
    );
    return neu;
  }

  function personLoeschen(stand, id) {
    brauchtPerson(stand, id);
    if (istStartperson(stand, id)) {
      fehler("Die zwei Startpersonen lassen sich nicht löschen.");
    }
    var neu = kopie(stand);
    neu.personen = neu.personen.filter(function (person) {
      return person.id !== id;
    });
    neu.beziehungen = neu.beziehungen.filter(function (b) {
      return b.von !== id && b.zu !== id;
    });
    if (neu.layout) {
      delete neu.layout[id];
    }
    return neu;
  }

  function layoutSetzen(stand, personId, x, y) {
    brauchtPerson(stand, personId);
    if (typeof x !== "number" || typeof y !== "number" || !isFinite(x) || !isFinite(y)) {
      fehler("Die Position ist ungültig.");
    }
    var neu = kopie(stand);
    if (!neu.layout) {
      neu.layout = {};
    }
    neu.layout[personId] = { x: x, y: y };
    return neu;
  }

  function layoutZuruecksetzen(stand) {
    var neu = kopie(stand);
    neu.layout = {};
    return neu;
  }

  function beziehungSetzen(stand, vonId, zuId, art) {
    brauchtPerson(stand, vonId);
    brauchtPerson(stand, zuId);
    if (ARTEN.indexOf(art) === -1) {
      fehler("Die Beziehungsart ist ungültig.");
    }
    if (vonId === zuId) {
      fehler("Eine Person darf keine Beziehung zu sich selbst haben.");
    }
    var elternId = null;
    var kindId = null;
    if (art === "elternteil") {
      elternId = vonId;
      kindId = zuId;
    } else if (art === "kind") {
      elternId = zuId;
      kindId = vonId;
    }
    if (elternId && (elternId === kindId || istVorfahr(stand, kindId, elternId))) {
      fehler("Ein Kreis aus Eltern und Kindern ist verboten.");
    }
    var neu = kopie(stand);
    kanteHinzufuegen(neu, vonId, zuId, art);
    kanteHinzufuegen(neu, zuId, vonId, GEGENRICHTUNG[art]);
    return neu;
  }

  function beziehungEntfernen(stand, vonId, zuId, art) {
    brauchtPerson(stand, vonId);
    brauchtPerson(stand, zuId);
    if (ARTEN.indexOf(art) === -1) {
      fehler("Die Beziehungsart ist ungültig.");
    }
    var startPartner =
      art === "partner" &&
      ((vonId === stand.ichId && zuId === stand.frauId) ||
        (vonId === stand.frauId && zuId === stand.ichId));
    if (startPartner) {
      fehler("Die Partnerbeziehung der zwei Startpersonen bleibt bestehen.");
    }
    var neu = kopie(stand);
    var gegen = GEGENRICHTUNG[art];
    neu.beziehungen = neu.beziehungen.filter(function (b) {
      var hin = b.von === vonId && b.zu === zuId && b.art === art;
      var rueck = b.von === zuId && b.zu === vonId && b.art === gegen;
      return !hin && !rueck;
    });
    return neu;
  }

  function partnerschaftScheiden(stand, aId, bId, geschieden) {
    brauchtPerson(stand, aId);
    brauchtPerson(stand, bId);
    if (!hatKante(stand, aId, bId, "partner")) {
      fehler("Zwischen diesen Personen besteht keine Partnerschaft.");
    }
    if (
      (aId === stand.ichId && bId === stand.frauId) ||
      (aId === stand.frauId && bId === stand.ichId)
    ) {
      fehler("Die Partnerbeziehung der zwei Startpersonen bleibt bestehen.");
    }
    var neu = kopie(stand);
    neu.beziehungen.forEach(function (b) {
      if (
        b.art === "partner" &&
        ((b.von === aId && b.zu === bId) || (b.von === bId && b.zu === aId))
      ) {
        b.geschieden = geschieden === true;
      }
    });
    return neu;
  }

  function bezeichnungenFuer(stand, personId) {
    brauchtPerson(stand, personId);
    var person = personMitId(stand, personId);
    return {
      ich: verwandtschaftVon(stand, stand.ichId, personId),
      frau: verwandtschaftVon(stand, stand.frauId, personId),
      eigene: person.bezeichnungen.slice(),
    };
  }

  function kuerzesterWeg(stand, personId) {
    brauchtPerson(stand, personId);
    var wegIch = wegZu(stand, personId, stand.ichId);
    var wegFrau = wegZu(stand, personId, stand.frauId);
    var gewaehlt = null;
    var rolle = null;
    var zielId = null;
    if (wegIch && wegFrau) {
      if (wegIch.schritte.length <= wegFrau.schritte.length) {
        gewaehlt = wegIch;
        rolle = "ich";
        zielId = stand.ichId;
      } else {
        gewaehlt = wegFrau;
        rolle = "frau";
        zielId = stand.frauId;
      }
    } else if (wegIch) {
      gewaehlt = wegIch;
      rolle = "ich";
      zielId = stand.ichId;
    } else if (wegFrau) {
      gewaehlt = wegFrau;
      rolle = "frau";
      zielId = stand.frauId;
    }
    if (!gewaehlt) {
      return null;
    }
    return {
      zielId: zielId,
      zielName: brauchtPerson(stand, zielId).name,
      zielRolle: rolle,
      personen: gewaehlt.personen,
      schritte: gewaehlt.schritte,
    };
  }

  function suchen(stand, text) {
    var nadel = textOderLeer(text).trim().toLowerCase();
    return stand.personen.filter(function (person) {
      if (!nadel) {
        return true;
      }
      return person.name.toLowerCase().indexOf(nadel) !== -1;
    });
  }

  function direkteBeziehungen(stand, personId) {
    brauchtPerson(stand, personId);
    var liste = [];
    var gesehen = {};
    for (var i = 0; i < stand.beziehungen.length; i += 1) {
      var b = stand.beziehungen[i];
      if (b.von !== personId || DIREKTE_ARTEN.indexOf(b.art) === -1) {
        continue;
      }
      var schluessel = b.zu + ":" + b.art;
      if (gesehen[schluessel]) {
        continue;
      }
      gesehen[schluessel] = true;
      liste.push({
        personId: b.zu,
        art: b.art,
        abgeleitet: false,
        geschieden: b.art === "partner" && b.geschieden === true,
      });
    }
    var geschwister = geschwisterIds(stand, personId);
    for (var j = 0; j < geschwister.length; j += 1) {
      var key = geschwister[j] + ":geschwister";
      if (!gesehen[key]) {
        gesehen[key] = true;
        liste.push({
          personId: geschwister[j],
          art: "geschwister",
          abgeleitet: true,
        });
      }
    }
    return liste;
  }

  function abstand(stand, startId, zielId) {
    var weg = wegZu(stand, startId, zielId);
    return weg ? weg.schritte.length : Infinity;
  }

  function seiteVon(stand, personId) {
    brauchtPerson(stand, personId);
    if (personId === stand.frauId) {
      return "frau";
    }
    if (personId === stand.ichId) {
      return "ich";
    }
    return abstand(stand, stand.frauId, personId) < abstand(stand, stand.ichId, personId)
      ? "frau"
      : "ich";
  }

  function indirekteBeziehungen(stand, personId) {
    brauchtPerson(stand, personId);
    var liste = [];
    var vergeben = {};
    vergeben[personId] = true;
    direkteBeziehungen(stand, personId).forEach(function (eintrag) {
      vergeben[eintrag.personId] = true;
    });
    for (var i = 0; i < stand.beziehungen.length; i += 1) {
      var b = stand.beziehungen[i];
      if (b.von !== personId || INDIREKTE_ARTEN.indexOf(b.art) === -1) {
        continue;
      }
      if (vergeben[b.zu]) {
        continue;
      }
      vergeben[b.zu] = true;
      liste.push({
        personId: b.zu,
        art: b.art,
        text: indirekteBezeichnung(b.art, brauchtPerson(stand, b.zu).geschlecht),
        stufe: "nah",
        abgeleitet: false,
      });
    }
    for (var p = 0; p < stand.personen.length; p += 1) {
      var andere = stand.personen[p];
      if (vergeben[andere.id]) {
        continue;
      }
      var sicht = verwandtschaftVon(stand, personId, andere.id);
      if (!sicht.stufe && sicht.text !== "Freund eines Verwandten") {
        continue;
      }
      vergeben[andere.id] = true;
      liste.push({
        personId: andere.id,
        art: null,
        text: sicht.text,
        stufe: sicht.stufe,
        abgeleitet: true,
      });
    }
    return liste;
  }

  function alsJson(stand) {
    return JSON.stringify(standPruefen(stand), null, 2);
  }

  function ausJson(text) {
    var roh;
    try {
      roh = JSON.parse(text);
    } catch (e) {
      fehler("Die JSON-Daten sind ungültig.");
    }
    return standPruefen(roh);
  }

  global.PersonennetzModell = {
    ARTEN: ARTEN.slice(),
    DIREKTE_ARTEN: DIREKTE_ARTEN.slice(),
    INDIREKTE_ARTEN: INDIREKTE_ARTEN.slice(),
    EIGENE_BEZEICHNUNGEN: EIGENE_BEZEICHNUNGEN.slice(),
    GEGENRICHTUNG: GEGENRICHTUNG,
    einrichten: einrichten,
    personAnlegen: personAnlegen,
    personAendern: personAendern,
    personLoeschen: personLoeschen,
    beziehungSetzen: beziehungSetzen,
    beziehungEntfernen: beziehungEntfernen,
    partnerschaftScheiden: partnerschaftScheiden,
    partnerschaftGeschieden: partnerschaftGeschieden,
    hatElternkette: hatElternkette,
    geschwisterIds: geschwisterIds,
    direkteBeziehungen: direkteBeziehungen,
    indirekteBeziehungen: indirekteBeziehungen,
    seiteVon: seiteVon,
    verwandtschaftVon: function (stand, egoId, personId) {
      brauchtPerson(stand, egoId);
      return verwandtschaftVon(stand, egoId, personId);
    },
    bezeichnungenFuer: bezeichnungenFuer,
    kuerzesterWeg: kuerzesterWeg,
    suchen: suchen,
    alsJson: alsJson,
    ausJson: ausJson,
    personMitId: personMitId,
    istStartperson: istStartperson,
    layoutSetzen: layoutSetzen,
    layoutZuruecksetzen: layoutZuruecksetzen,
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
