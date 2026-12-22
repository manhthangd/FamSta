(function (global) {
  "use strict";

  var KNOTEN_BREITE = 156;
  var KNOTEN_HOEHE = 68;
  var KNOTEN_HOEHE_ZWEIZEILIG = 84;
  var ZEICHEN_BREITE_NAME = 8.2;
  var NAME_RAND = 12;
  var ABSTAND_X = 40;
  var ABSTAND_Y = 96;
  var RAND = 48;
  var SVG_NS = "http://www.w3.org/2000/svg";
  var GENERATION_VERSATZ = {
    schwiegerelternteil: 1,
    schwiegerkind: -1,
    grosselternteil: 2,
    enkel: -2,
    onkel_tante: 1,
    nichte_neffe: -1,
    schwager: 0,
    cousin: 0,
  };

  function modell() {
    return global.PersonennetzModell;
  }

  function personMitId(stand, id) {
    return modell().personMitId(stand, id);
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

  function familieNachbarn(stand, personId) {
    var M = modell();
    var ids = [];
    function dazu(liste) {
      for (var i = 0; i < liste.length; i += 1) {
        if (ids.indexOf(liste[i]) === -1) {
          ids.push(liste[i]);
        }
      }
    }
    dazu(nachbarn(stand, personId, "kind"));
    dazu(nachbarn(stand, personId, "elternteil"));
    dazu(nachbarn(stand, personId, "partner"));
    dazu(M.geschwisterIds(stand, personId));
    M.INDIREKTE_ARTEN.forEach(function (art) {
      dazu(nachbarn(stand, personId, art));
    });
    return ids;
  }

  function hatGemeinsameEltern(stand, a, b) {
    var elternA = nachbarn(stand, a, "kind");
    var elternB = nachbarn(stand, b, "kind");
    for (var i = 0; i < elternA.length; i += 1) {
      if (elternB.indexOf(elternA[i]) !== -1) {
        return true;
      }
    }
    return false;
  }

  function generationenBerechnen(stand) {
    var gen = {};
    var liste = [stand.ichId, stand.frauId];
    gen[stand.ichId] = 0;
    gen[stand.frauId] = 0;
    while (liste.length) {
      var aktuell = liste.shift();
      var g = gen[aktuell];
      var eltern = nachbarn(stand, aktuell, "kind");
      var kinder = nachbarn(stand, aktuell, "elternteil");
      var gleich = nachbarn(stand, aktuell, "partner").concat(
        modell().geschwisterIds(stand, aktuell)
      );
      var i;
      for (i = 0; i < eltern.length; i += 1) {
        if (gen[eltern[i]] == null) {
          gen[eltern[i]] = g - 1;
          liste.push(eltern[i]);
        }
      }
      for (i = 0; i < kinder.length; i += 1) {
        if (gen[kinder[i]] == null) {
          gen[kinder[i]] = g + 1;
          liste.push(kinder[i]);
        }
      }
      for (i = 0; i < gleich.length; i += 1) {
        if (gen[gleich[i]] == null) {
          gen[gleich[i]] = g;
          liste.push(gleich[i]);
        }
      }
      Object.keys(GENERATION_VERSATZ).forEach(function (art) {
        var ziele = nachbarn(stand, aktuell, art);
        for (var z = 0; z < ziele.length; z += 1) {
          if (gen[ziele[z]] == null) {
            gen[ziele[z]] = g + GENERATION_VERSATZ[art];
            liste.push(ziele[z]);
          }
        }
      });
    }
    var geaendert = true;
    while (geaendert) {
      geaendert = false;
      for (var p = 0; p < stand.personen.length; p += 1) {
        var id = stand.personen[p].id;
        if (gen[id] != null) {
          continue;
        }
        var freunde = nachbarn(stand, id, "freund").concat(
          nachbarn(stand, id, "bekannter")
        );
        for (var f = 0; f < freunde.length; f += 1) {
          if (gen[freunde[f]] != null) {
            gen[id] = gen[freunde[f]];
            geaendert = true;
            break;
          }
        }
      }
    }
    return gen;
  }

  function knotenGruppe(stand, personId) {
    if (personId === stand.ichId || personId === stand.frauId) {
      return "start";
    }
    var sicht = modell().bezeichnungenFuer(stand, personId);
    if (sicht.ich.stufe === "nah" || sicht.frau.stufe === "nah") {
      return "nah";
    }
    if (sicht.ich.stufe === "fern" || sicht.frau.stufe === "fern") {
      return "fern";
    }
    if (
      sicht.ich.text === "Freund von dir" ||
      sicht.frau.text === "Freundin" ||
      sicht.frau.text === "Freund" ||
      sicht.ich.text === "Freund eines Verwandten" ||
      sicht.frau.text === "Freund eines Verwandten" ||
      sicht.ich.text === "Bekannter" ||
      sicht.frau.text === "Bekannter" ||
      sicht.ich.text === "Bekannte" ||
      sicht.frau.text === "Bekannte" ||
      sicht.ich.text === "verbunden" ||
      sicht.frau.text === "verbunden"
    ) {
      return "freund";
    }
    return "ohne";
  }

  function sichtVon(stand, bezugId) {
    var bezug = bezugId || stand.ichId;
    return modell().seiteVon(stand, bezug) === "frau" ? stand.frauId : stand.ichId;
  }

  function rolleText(stand, personId, bezugId) {
    var gewaehlt = bezugId || stand.ichId;
    if (personId === gewaehlt) {
      if (personId === stand.ichId) {
        return "Du";
      }
      if (personId === stand.frauId) {
        return "Deine Frau";
      }
      return "Ausgewählt";
    }
    var sicht = sichtVon(stand, gewaehlt);
    if (sicht === stand.ichId) {
      if (personId === stand.ichId) {
        return "Du";
      }
      if (personId === stand.frauId) {
        return "Deine Frau";
      }
      var beide = modell().bezeichnungenFuer(stand, personId);
      if (beide.ich.text && beide.ich.text !== "keine Verbindung") {
        return beide.ich.text;
      }
      if (beide.frau.text && beide.frau.text !== "keine Verbindung") {
        return beide.frau.text;
      }
      return "keine Verbindung";
    }
    if (personId === stand.ichId) {
      return "Partner";
    }
    return modell().verwandtschaftVon(stand, sicht, personId).text;
  }

  function familienNachbarnDirekt(stand, personId) {
    var ids = [];
    function dazu(liste) {
      for (var i = 0; i < liste.length; i += 1) {
        if (ids.indexOf(liste[i]) === -1) {
          ids.push(liste[i]);
        }
      }
    }
    dazu(nachbarn(stand, personId, "kind"));
    dazu(nachbarn(stand, personId, "elternteil"));
    dazu(nachbarn(stand, personId, "partner"));
    dazu(modell().geschwisterIds(stand, personId));
    return ids;
  }

  function kantenAufbereiten(stand) {
    var kanten = [];
    var gesehen = {};
    for (var i = 0; i < stand.beziehungen.length; i += 1) {
      var b = stand.beziehungen[i];
      var art = b.art;
      var von = b.von;
      var zu = b.zu;
      if (art !== "partner" && art !== "elternteil" && art !== "bekannter") {
        continue;
      }
      if (
        art === "partner" &&
        (b.geschieden === true || modell().partnerschaftGeschieden(stand, zu, von))
      ) {
        art = "geschieden";
      }
      var a = von < zu ? von : zu;
      var c = von < zu ? zu : von;
      var key = a + ":" + c + ":" + (art === "elternteil" ? "eltern" : art);
      if (gesehen[key]) {
        continue;
      }
      gesehen[key] = true;
      if (art === "elternteil") {
        kanten.push({ von: von, zu: zu, art: art });
      } else {
        kanten.push({ von: a, zu: c, art: art });
      }
    }
    return kanten;
  }

  function familienGruppen(stand, kanten, layout) {
    var elternVon = {};
    kanten.forEach(function (kante) {
      if (kante.art !== "elternteil") {
        return;
      }
      if (!elternVon[kante.zu]) {
        elternVon[kante.zu] = [];
      }
      elternVon[kante.zu].push(kante.von);
    });
    var gruppen = [];
    var nachSchluessel = {};
    Object.keys(elternVon).forEach(function (kind) {
      var eltern = elternVon[kind].slice().sort();
      var schluessel = eltern.join("|");
      if (!nachSchluessel[schluessel]) {
        nachSchluessel[schluessel] = {
          eltern: eltern,
          kinder: [],
          gemeinsam: false,
        };
        gruppen.push(nachSchluessel[schluessel]);
      }
      nachSchluessel[schluessel].kinder.push(kind);
    });
    var gezeichnet = [];
    gruppen.forEach(function (gruppe) {
      if (!layout) {
        gruppe.gemeinsam = true;
        return;
      }
      var platz = platzFuerBalken(gruppe, layout);
      gruppe.gemeinsam = Boolean(platz);
      if (!platz) {
        return;
      }
      gruppe.links = platz.links;
      gruppe.rechts = platz.rechts;
      gruppe.balkenY = freieBalkenHoehe(platz, gezeichnet);
      gezeichnet.push(gruppe);
    });
    return gruppen;
  }

  function platzFuerBalken(gruppe, layout) {
    var unten = -Infinity;
    var oben = Infinity;
    var links = Infinity;
    var rechts = -Infinity;
    var ids = gruppe.eltern.concat(gruppe.kinder);
    var generation;
    for (var i = 0; i < ids.length; i += 1) {
      var k = layout.knoten[ids[i]];
      if (!k || k.generation == null) {
        return null;
      }
      if (i === 0) {
        generation = k.generation;
      }
      var elternteil = i < gruppe.eltern.length;
      if (k.generation !== generation + (elternteil ? 0 : 1)) {
        return null;
      }
      var x = k.x + KNOTEN_BREITE / 2;
      links = Math.min(links, x);
      rechts = Math.max(rechts, x);
      if (elternteil) {
        unten = Math.max(unten, k.y + k.hoehe);
      } else {
        oben = Math.min(oben, k.y);
      }
    }
    return oben > unten ? { links: links, rechts: rechts, von: unten, bis: oben } : null;
  }

  function freieBalkenHoehe(platz, gezeichnet) {
    // Bei horizontaler Überlappung die größte freie Lücke zwischen den Karten nutzen.
    var grenzen = [platz.von, platz.bis];
    gezeichnet.forEach(function (balken) {
      if (balken.links <= platz.rechts && balken.rechts >= platz.links &&
          balken.balkenY > platz.von && balken.balkenY < platz.bis) {
        grenzen.push(balken.balkenY);
      }
    });
    grenzen.sort(function (a, b) { return a - b; });
    var groesste = 0;
    var mitte;
    for (var i = 1; i < grenzen.length; i += 1) {
      var luecke = grenzen[i] - grenzen[i - 1];
      if (luecke > groesste) {
        groesste = luecke;
        mitte = grenzen[i - 1] + luecke / 2;
      }
    }
    return mitte;
  }

  function schwerpunkt(ids, positionen) {
    var summe = 0;
    var anzahl = 0;
    for (var i = 0; i < ids.length; i += 1) {
      if (positionen[ids[i]]) {
        summe += positionen[ids[i]].x;
        anzahl += 1;
      }
    }
    return anzahl ? summe / anzahl : 0;
  }

  function namePasst(text) {
    return text.length * ZEICHEN_BREITE_NAME <= KNOTEN_BREITE - 2 * NAME_RAND;
  }

  function nameZeilen(name) {
    var text = String(name || "").trim();
    if (namePasst(text)) {
      return [text];
    }
    var zeilen = [];
    var aktuell = "";
    text.split(/\s+/).forEach(function (wort) {
      while (!namePasst(wort)) {
        var schnitt = wort.length - 1;
        while (schnitt > 1 && !namePasst(wort.slice(0, schnitt))) {
          schnitt -= 1;
        }
        if (aktuell) {
          zeilen.push(aktuell);
          aktuell = "";
        }
        zeilen.push(wort.slice(0, schnitt));
        wort = wort.slice(schnitt);
      }
      var probe = aktuell ? aktuell + " " + wort : wort;
      if (namePasst(probe)) {
        aktuell = probe;
      } else {
        zeilen.push(aktuell);
        aktuell = wort;
      }
    });
    if (aktuell) {
      zeilen.push(aktuell);
    }
    if (zeilen.length <= 2) {
      return zeilen;
    }
    var zweite = zeilen.slice(1).join(" ");
    while (zweite.length > 1 && !namePasst(zweite + "…")) {
      zweite = zweite.slice(0, -1).replace(/\s+$/, "");
    }
    return [zeilen[0], zweite + "…"];
  }

  function knotenHoehe(person) {
    return nameZeilen(person && person.name).length > 1
      ? KNOTEN_HOEHE_ZWEIZEILIG
      : KNOTEN_HOEHE;
  }

  function fokusWeg(stand, fokus) {
    var weg = {};
    if (!fokus || fokus === "alle") {
      return weg;
    }
    function merken(id) {
      if (id) {
        weg[id] = true;
      }
    }
    function nachfahren(startIds) {
      var liste = startIds.slice();
      var gesehen = {};
      while (liste.length) {
        var id = liste.shift();
        if (!id || gesehen[id]) {
          continue;
        }
        gesehen[id] = true;
        merken(id);
        nachbarn(stand, id, "partner").forEach(function (partner) {
          liste.push(partner);
        });
        nachbarn(stand, id, "elternteil").forEach(function (kind) {
          liste.push(kind);
        });
      }
    }
    function seiteWeg(elternteil) {
      if (!elternteil) {
        return;
      }
      nachfahren(modell().geschwisterIds(stand, elternteil));
      var auf = nachbarn(stand, elternteil, "kind").slice();
      while (auf.length) {
        var vorfahr = auf.shift();
        if (!vorfahr || weg[vorfahr]) {
          continue;
        }
        merken(vorfahr);
        nachbarn(stand, vorfahr, "partner").forEach(merken);
        nachbarn(stand, vorfahr, "kind").forEach(function (weiter) {
          auf.push(weiter);
        });
      }
    }
    function elternRollen(ids) {
      function erste(geschlecht) {
        return ids.filter(function (id) {
          return personMitId(stand, id).geschlecht === geschlecht;
        })[0];
      }
      var vater = erste("maennlich");
      var mutter = erste("weiblich");
      // Ohne eindeutiges Geschlecht füllen die übrigen Eltern die freie Rolle.
      ids.forEach(function (id) {
        if (id === vater || id === mutter) {
          return;
        }
        if (!vater) {
          vater = id;
        } else if (!mutter) {
          mutter = id;
        }
      });
      return { vater: vater, mutter: mutter };
    }
    var eltern = nachbarn(stand, stand.ichId, "kind");
    var schwieger = nachbarn(stand, stand.frauId, "kind");
    var eigene = elternRollen(eltern);
    var ihre = elternRollen(schwieger);
    var ausgeblendet = {
      vater: [eigene.mutter, ihre.vater, ihre.mutter],
      mutter: [eigene.vater, ihre.vater, ihre.mutter],
      frau: [eigene.vater, eigene.mutter],
      meine: [ihre.vater, ihre.mutter],
      schwiegervater: [eigene.vater, eigene.mutter, ihre.mutter],
      schwiegermutter: [eigene.vater, eigene.mutter, ihre.vater],
    };
    (ausgeblendet[fokus] || []).forEach(seiteWeg);
    function behalten(id) {
      delete weg[id];
      nachbarn(stand, id, "partner").forEach(function (partner) {
        delete weg[partner];
      });
    }
    behalten(stand.ichId);
    behalten(stand.frauId);
    modell().geschwisterIds(stand, stand.ichId).forEach(behalten);
    modell().geschwisterIds(stand, stand.frauId).forEach(behalten);
    eltern.forEach(behalten);
    schwieger.forEach(behalten);
    return weg;
  }

  function berechneLayout(stand, manuellePositionen, fokus) {
    var manuell = manuellePositionen || {};
    var gen = generationenBerechnen(stand);
    var weg = fokusWeg(stand, fokus);
    var nachGen = {};
    var ohne = [];
    var i;
    for (i = 0; i < stand.personen.length; i += 1) {
      var person = stand.personen[i];
      if (weg[person.id]) {
        continue;
      }
      if (gen[person.id] == null) {
        ohne.push(person.id);
      } else {
        var g = gen[person.id];
        if (!nachGen[g]) {
          nachGen[g] = [];
        }
        nachGen[g].push(person.id);
      }
    }
    var genWerte = Object.keys(nachGen)
      .map(Number)
      .sort(function (a, b) {
        return a - b;
      });
    var minGen = genWerte.length ? genWerte[0] : 0;
    var knoten = {};
    var positionen = {};

    var zeilenHoehe = {};
    genWerte.forEach(function (generation) {
      zeilenHoehe[generation] = nachGen[generation].reduce(function (max, id) {
        return Math.max(max, knotenHoehe(personMitId(stand, id)));
      }, KNOTEN_HOEHE);
    });

    function yFuer(generation) {
      var y = RAND;
      for (var g = minGen; g < generation; g += 1) {
        y += (zeilenHoehe[g] != null ? zeilenHoehe[g] : KNOTEN_HOEHE) + ABSTAND_Y;
      }
      return y;
    }

    function nachName(a, b) {
      return personMitId(stand, a).name.localeCompare(personMitId(stand, b).name, "de");
    }

    function nachAlterDannName(a, b) {
      var personA = personMitId(stand, a);
      var personB = personMitId(stand, b);
      if (
        personA.geburtstag &&
        personB.geburtstag &&
        personA.geburtstag !== personB.geburtstag
      ) {
        return personA.geburtstag < personB.geburtstag ? -1 : 1;
      }
      return nachName(a, b);
    }

    function partnerIn(id, ids) {
      var partner = nachbarn(stand, id, "partner").filter(function (p) {
        return ids.indexOf(p) !== -1;
      });
      // Der aktuelle Partner steht vor dem geschiedenen.
      return partner
        .filter(function (p) {
          return !modell().partnerschaftGeschieden(stand, id, p);
        })
        .concat(
          partner.filter(function (p) {
            return modell().partnerschaftGeschieden(stand, id, p);
          })
        );
    }

    // Geschiedene Partner stehen außen, der aktuelle Partner direkt neben der Person.
    function partnerNachAussen(kern, partner, kernLinks) {
      var aktuell = partner.filter(function (p) {
        return !modell().partnerschaftGeschieden(stand, kern, p);
      });
      var geschieden = partner.filter(function (p) {
        return modell().partnerschaftGeschieden(stand, kern, p);
      });
      return kernLinks
        ? [kern].concat(aktuell, geschieden)
        : geschieden.concat(aktuell, [kern]);
    }

    function ordnungNachbarn(id) {
      return familienNachbarnDirekt(stand, id).concat(
        nachbarn(stand, id, "freund"),
        nachbarn(stand, id, "bekannter")
      );
    }

    function einheitenBilden(ids) {
      var einheiten = [];
      var einheitVon = {};
      ids.forEach(function (id) {
        if (einheitVon[id] != null) {
          return;
        }
        var paar = [id];
        var partner = partnerIn(id, ids).filter(function (p) {
          return einheitVon[p] == null;
        });
        partner.forEach(function (p) {
          paar.push(p);
        });
        paar.forEach(function (mitglied) {
          einheitVon[mitglied] = einheiten.length;
        });
        einheiten.push(paar);
      });
      return einheiten;
    }

    function hatElternOderKinder(id) {
      return (
        nachbarn(stand, id, "kind").length > 0 ||
        nachbarn(stand, id, "elternteil").length > 0
      );
    }

    function geschwisterZumFolgen(id, ids) {
      var geschwister = modell()
        .geschwisterIds(stand, id)
        .filter(function (geschwisterId) {
          return ids.indexOf(geschwisterId) !== -1;
        });
      if (!geschwister.length) {
        return [];
      }
      if (id === stand.ichId || id === stand.frauId || hatElternOderKinder(id)) {
        return geschwister;
      }
      var verbindetKern = geschwister.some(function (geschwisterId) {
        return (
          geschwisterId === stand.ichId ||
          geschwisterId === stand.frauId ||
          hatElternOderKinder(geschwisterId)
        );
      });
      return verbindetKern ? geschwister : [];
    }

    function bloeckeBilden(ids, einheiten) {
      var bloecke = [];
      var blockVon = {};
      function einheitVonPerson(personId) {
        for (var ei = 0; ei < einheiten.length; ei += 1) {
          if (einheiten[ei].indexOf(personId) !== -1) {
            return ei;
          }
        }
        return null;
      }
      einheiten.forEach(function (einheit, index) {
        if (blockVon[index] != null) {
          return;
        }
        var block = [index];
        blockVon[index] = bloecke.length;
        for (var i = 0; i < block.length; i += 1) {
          einheiten[block[i]].forEach(function (mitglied) {
            geschwisterZumFolgen(mitglied, ids).forEach(function (geschwister) {
              var andere = einheitVonPerson(geschwister);
              if (andere != null && blockVon[andere] == null) {
                blockVon[andere] = bloecke.length;
                block.push(andere);
              }
            });
          });
        }
        bloecke.push(block);
      });
      return bloecke;
    }

    function eintraegeAusBlock(block, einheiten) {
      return block.map(function (index) {
        var einheit = einheiten[index];
        var geschwister = einheit.filter(function (id) {
          return block.some(function (anderer) {
            return einheiten[anderer].some(function (a) {
              return (
                a !== id &&
                modell().geschwisterIds(stand, id).indexOf(a) !== -1
              );
            });
          });
        });
        var kern = geschwister.length ? geschwister[0] : einheit[0];
        return {
          einheit: einheit,
          kern: kern,
          partner: einheit.filter(function (id) {
            return id !== kern;
          }),
        };
      });
    }

    function nachAlterEintrag(a, b) {
      return nachAlterDannName(a.kern, b.kern);
    }

    function reiheUmPaar(eintraege) {
      var links = [];
      var rechts = [];
      eintraege.forEach(function (eintrag) {
        if (
          eintrag.einheit.indexOf(stand.ichId) !== -1 ||
          eintrag.einheit.indexOf(stand.frauId) !== -1
        ) {
          return;
        }
        var zuIch =
          modell().geschwisterIds(stand, stand.ichId).indexOf(eintrag.kern) !== -1;
        var zuFrau =
          modell().geschwisterIds(stand, stand.frauId).indexOf(eintrag.kern) !== -1;
        if (zuFrau && !zuIch) {
          rechts.push(eintrag);
        } else {
          links.push(eintrag);
        }
      });
      links.sort(nachAlterEintrag);
      rechts.sort(nachAlterEintrag);
      var reihe = [];
      links.forEach(function (eintrag) {
        reihe = reihe.concat(partnerNachAussen(eintrag.kern, eintrag.partner, false));
      });
      if (
        eintraege.some(function (eintrag) {
          return eintrag.einheit.indexOf(stand.ichId) !== -1;
        })
      ) {
        reihe.push(stand.ichId);
      }
      if (
        eintraege.some(function (eintrag) {
          return eintrag.einheit.indexOf(stand.frauId) !== -1;
        })
      ) {
        reihe.push(stand.frauId);
      }
      rechts.forEach(function (eintrag) {
        reihe = reihe.concat(partnerNachAussen(eintrag.kern, eintrag.partner, true));
      });
      return reihe;
    }

    function paarOrdnen(einheit) {
      var aktuell = einheit.filter(function (id) {
        return !einheit.some(function (andere) {
          return andere !== id && modell().partnerschaftGeschieden(stand, id, andere);
        });
      });
      var geordnet = aktuell.slice().sort(function (a, b) {
        var ma = personMitId(stand, a).geschlecht === "maennlich" ? 0 : 1;
        var mb = personMitId(stand, b).geschlecht === "maennlich" ? 0 : 1;
        if (ma !== mb) {
          return ma - mb;
        }
        return einheit.indexOf(a) - einheit.indexOf(b);
      });
      var geschieden = einheit.filter(function (id) {
        return aktuell.indexOf(id) === -1;
      });
      if (!geschieden.length || geordnet.length !== 2) {
        return geordnet.concat(geschieden);
      }
      var links = geschieden.filter(function (id) {
        return modell().partnerschaftGeschieden(stand, geordnet[0], id);
      });
      var rechts = geschieden.filter(function (id) {
        return links.indexOf(id) === -1;
      });
      return links.concat(geordnet, rechts);
    }

    function reiheUmEltern(eintraege, kernPersonen) {
      var kern = [];
      var aussen = [];
      var seite = "ich";
      eintraege.forEach(function (eintrag) {
        if (
          eintrag.einheit.some(function (id) {
            return kernPersonen.indexOf(id) !== -1;
          })
        ) {
          kern.push(eintrag);
        } else {
          aussen.push(eintrag);
        }
      });
      kernPersonen.forEach(function (id) {
        if (modell().seiteVon(stand, id) === "frau") {
          seite = "frau";
        }
      });
      var kernReihe = [];
      kern.forEach(function (eintrag) {
        kernReihe = kernReihe.concat(paarOrdnen(eintrag.einheit));
      });
      function bezugId(eintrag) {
        for (var i = 0; i < kernReihe.length; i += 1) {
          var elternId = kernReihe[i];
          var treffer = eintrag.einheit.some(function (mitglied) {
            return modell().geschwisterIds(stand, elternId).indexOf(mitglied) !== -1;
          });
          if (treffer) {
            return elternId;
          }
        }
        return kernReihe[0];
      }
      if (!aussen.length) {
        return kernReihe;
      }
      function geschwisterVon(elternId) {
        return aussen
          .filter(function (eintrag) {
            return bezugId(eintrag) === elternId;
          })
          .sort(nachAlterEintrag);
      }
      // Hat nur ein Elternteil Geschwister, steht es direkt neben ihnen.
      if (
        kernReihe.length === 2 &&
        !geschwisterVon(kernReihe[0]).length &&
        geschwisterVon(kernReihe[1]).length
      ) {
        kernReihe.reverse();
      }
      // Der Block des zweiten Elternteils steht weiter außen als der des ersten.
      var aussenReihe = [];
      kernReihe
        .slice()
        .reverse()
        .forEach(function (elternId) {
          geschwisterVon(elternId).forEach(function (eintrag) {
            aussenReihe = aussenReihe.concat(
              partnerNachAussen(eintrag.kern, eintrag.partner, false)
            );
          });
        });
      if (seite === "frau") {
        var rechteReihe = [];
        kernReihe.forEach(function (elternId) {
          geschwisterVon(elternId).forEach(function (eintrag) {
            rechteReihe = rechteReihe.concat(
              partnerNachAussen(eintrag.kern, eintrag.partner, true)
            );
          });
        });
        return kernReihe.slice().reverse().concat(rechteReihe);
      }
      return aussenReihe.concat(kernReihe);
    }

    function reiheNachAlter(eintraege) {
      eintraege.sort(nachAlterEintrag);
      var reihe = [];
      eintraege.forEach(function (eintrag, i) {
        reihe = reihe.concat(
          partnerNachAussen(eintrag.kern, eintrag.partner, i !== 0)
        );
      });
      return reihe;
    }

    function fuehrtZumPaar(id) {
      var gesehen = {};
      var liste = nachbarn(stand, id, "elternteil").map(function (kind) {
        return { id: kind, tiefe: 1 };
      });
      while (liste.length) {
        var aktuell = liste.shift();
        if (aktuell.id === stand.ichId || aktuell.id === stand.frauId) {
          return true;
        }
        if (gesehen[aktuell.id] || aktuell.tiefe > 4) {
          continue;
        }
        gesehen[aktuell.id] = true;
        nachbarn(stand, aktuell.id, "elternteil").forEach(function (kind) {
          liste.push({ id: kind, tiefe: aktuell.tiefe + 1 });
        });
      }
      return false;
    }

    function blockOrdnen(block, einheiten) {
      var eintraege = eintraegeAusBlock(block, einheiten);
      var paar = eintraege.some(function (eintrag) {
        return (
          eintrag.einheit.indexOf(stand.ichId) !== -1 ||
          eintrag.einheit.indexOf(stand.frauId) !== -1
        );
      });
      if (paar) {
        return reiheUmPaar(eintraege);
      }
      var mitKind = [];
      eintraege.forEach(function (eintrag) {
        eintrag.einheit.forEach(function (id) {
          if (nachbarn(stand, id, "elternteil").length && mitKind.indexOf(id) === -1) {
            mitKind.push(id);
          }
        });
      });
      var hauptlinie = mitKind.filter(fuehrtZumPaar);
      var kernPersonen = hauptlinie.length
        ? hauptlinie
        : mitKind.filter(function (id) {
            return !mitKind.some(function (andere) {
              return (
                andere !== id &&
                modell().geschwisterIds(stand, id).indexOf(andere) !== -1
              );
            });
          });
      if (kernPersonen.length) {
        return reiheUmEltern(eintraege, kernPersonen);
      }
      return reiheNachAlter(eintraege);
    }

    function gruppeBreite(gruppe) {
      return gruppe.length * (KNOTEN_BREITE + ABSTAND_X) - ABSTAND_X;
    }

    function nachbarnMitLage(gruppe) {
      var ids = [];
      gruppe.forEach(function (id) {
        ordnungNachbarn(id).forEach(function (nachbar) {
          if (positionen[nachbar] && ids.indexOf(nachbar) === -1) {
            ids.push(nachbar);
          }
        });
      });
      return ids;
    }

    function gruppeSetzen(gruppe, x, y, generation) {
      gruppe.forEach(function (id) {
        var punkt = manuell[id];
        knoten[id] = {
          x: punkt && isFinite(punkt.x) ? punkt.x : Math.round(x),
          y: punkt && isFinite(punkt.y) ? punkt.y : y,
          generation: generation,
          ohneVerbindung: false,
          gruppe: knotenGruppe(stand, id),
          hoehe: knotenHoehe(personMitId(stand, id)),
        };
        positionen[id] = knoten[id];
        x += KNOTEN_BREITE + ABSTAND_X;
      });
    }

    function gruppeWegVomPartner(gruppe) {
      return gruppe;
    }

    function gruppenVon(generation) {
      var ids = nachGen[generation];
      var einheiten = einheitenBilden(ids);
      var gruppen = [];
      var nachKindern = new Map();
      bloeckeBilden(ids, einheiten).forEach(function (block) {
        var gruppe = blockOrdnen(block, einheiten);
        // Gemeinsame Kinder bestimmen nur die Lage, nicht den Partnerstatus.
        if (generation < 0 && gruppe.length === 1) {
          var kinder = nachbarn(stand, gruppe[0], "elternteil");
          if (kinder.length) {
            var key = JSON.stringify(kinder.sort());
            if (nachKindern.has(key)) {
              nachKindern.get(key).push(gruppe[0]);
              return;
            }
            nachKindern.set(key, gruppe);
          }
        }
        gruppen.push(gruppe);
      });
      return generation === 0 ? gruppen : gruppen.map(gruppeWegVomPartner);
    }

    function startFuer(gruppe, mitte) {
      return mitte - (gruppeBreite(gruppe) - KNOTEN_BREITE) / 2;
    }

    // Größte Gruppe von Kindern, zwischen denen keine fremde Familie steht.
    function hauptgruppe(kinder) {
      if (kinder.length < 2) {
        return kinder;
      }
      var generation = positionen[kinder[0]].generation;
      var gruppen = [];
      var offen = null;
      Object.keys(positionen)
        .filter(function (id) {
          return positionen[id].generation === generation;
        })
        .sort(function (a, b) {
          return positionen[a].x - positionen[b].x;
        })
        .forEach(function (id) {
          if (kinder.indexOf(id) !== -1) {
            if (!offen) {
              offen = [];
              gruppen.push(offen);
            }
            offen.push(id);
          } else if (
            !nachbarn(stand, id, "partner").some(function (partner) {
              return kinder.indexOf(partner) !== -1;
            })
          ) {
            offen = null;
          }
        });
      // Bei Gleichstand zählt der Geschwisterblock, nicht das einzelne Elternteil.
      gruppen.sort(function (a, b) {
        return b.length - a.length || a.some(fuehrtZumPaar) - b.some(fuehrtZumPaar);
      });
      return gruppen[0];
    }

    function startUeberKinder(gruppe) {
      var eltern = [];
      var kinder = [];
      var hauptlinie = gruppe.filter(fuehrtZumPaar);
      var bezug = hauptlinie.length ? hauptlinie : gruppe;
      gruppe.forEach(function (id, index) {
        if (bezug.indexOf(id) === -1) {
          return;
        }
        var eigene = nachbarn(stand, id, "elternteil").filter(function (kind) {
          return positionen[kind];
        });
        if (!eigene.length) {
          return;
        }
        eltern.push(index);
        eigene.forEach(function (kind) {
          if (kinder.indexOf(kind) === -1) {
            kinder.push(kind);
          }
        });
      });
      if (!eltern.length || !kinder.length) {
        return null;
      }
      var xs = hauptgruppe(kinder).map(function (id) { return positionen[id].x; });
      var kindMitte = (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2;
      var elternMitte =
        eltern.reduce(function (summe, index) {
          return summe + index;
        }, 0) / eltern.length;
      return kindMitte - elternMitte * (KNOTEN_BREITE + ABSTAND_X);
    }

    function startUnterEltern(gruppe) {
      var elternGruppen = {};
      var schluessel = [];
      gruppe.forEach(function (id, index) {
        var eigene = nachbarn(stand, id, "kind").filter(function (elternteil) {
          return positionen[elternteil];
        });
        if (!eigene.length) {
          return;
        }
        var key = eigene.slice().sort().join(",");
        if (!elternGruppen[key]) {
          elternGruppen[key] = { eltern: eigene, kinder: [] };
          schluessel.push(key);
        }
        elternGruppen[key].kinder.push(index);
      });
      if (!schluessel.length) {
        return null;
      }
      var starts = schluessel.map(function (key) {
        var eintrag = elternGruppen[key];
        var xs = eintrag.eltern.map(function (id) {
          return positionen[id].x;
        });
        var elternMitte =
          (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2;
        var kindMitte =
          (Math.min.apply(null, eintrag.kinder) +
            Math.max.apply(null, eintrag.kinder)) /
          2;
        return elternMitte - kindMitte * (KNOTEN_BREITE + ABSTAND_X);
      });
      return (
        starts.reduce(function (summe, wert) {
          return summe + wert;
        }, 0) / starts.length
      );
    }

    function reiheSetzen(eintraege, y, generation) {
      var fest = [];
      Object.keys(positionen).forEach(function (id) {
        var punkt = positionen[id];
        if (punkt && punkt.generation === generation) {
          fest.push({ start: punkt.x, ende: punkt.x + KNOTEN_BREITE });
        }
      });
      eintraege.sort(function (a, b) {
        if (a.start !== b.start) {
          return a.start - b.start;
        }
        return nachName(a.gruppe[0], b.gruppe[0]);
      });
      for (var i = 0; i < eintraege.length; i += 1) {
        var breite = gruppeBreite(eintraege[i].gruppe);
        var wache = 0;
        var frei = false;
        while (!frei && wache < 40) {
          frei = true;
          wache += 1;
          var start = eintraege[i].start;
          var ende = start + breite;
          var ziel = start;
          function merke(hindernisStart, hindernisEnde) {
            if (ende + ABSTAND_X <= hindernisStart || start >= hindernisEnde + ABSTAND_X) {
              return;
            }
            var neu = hindernisEnde + ABSTAND_X;
            if (neu > ziel) {
              ziel = neu;
            }
          }
          fest.forEach(function (hindernis) {
            merke(hindernis.start, hindernis.ende);
          });
          for (var j = 0; j < i; j += 1) {
            merke(
              eintraege[j].start,
              eintraege[j].start + gruppeBreite(eintraege[j].gruppe)
            );
          }
          if (ziel !== start) {
            eintraege[i].start = ziel;
            frei = false;
          }
        }
      }
      if (eintraege.length && eintraege[0].start < RAND) {
        var schub = RAND - eintraege[0].start;
        eintraege.forEach(function (eintrag) {
          eintrag.start += schub;
        });
      }
      eintraege.forEach(function (eintrag) {
        gruppeSetzen(eintrag.gruppe, eintrag.start, y, generation);
      });
    }

    function generationSetzen(generation) {
      var gruppen = gruppenVon(generation).filter(function (gruppe) {
        return gruppe.every(function (id) {
          return !positionen[id];
        });
      });
      var y = yFuer(generation);
      var eintraege = [];
      var rest = [];
      gruppen.forEach(function (gruppe) {
        var lage = nachbarnMitLage(gruppe);
        var ueberKinder = startUeberKinder(gruppe);
        var unterEltern = ueberKinder == null ? startUnterEltern(gruppe) : null;
        if (ueberKinder != null) {
          eintraege.push({
            gruppe: gruppe,
            start: ueberKinder,
          });
        } else if (unterEltern != null) {
          eintraege.push({
            gruppe: gruppe,
            start: unterEltern,
          });
        } else if (lage.length) {
          eintraege.push({
            gruppe: gruppe,
            start: startFuer(gruppe, schwerpunkt(lage, positionen)),
          });
        } else {
          rest.push(gruppe);
        }
      });
      if (eintraege.length) {
        var minStart = Math.min.apply(
          null,
          eintraege.map(function (eintrag) {
            return eintrag.start;
          })
        );
        if (minStart < RAND) {
          var schub = RAND - minStart;
          Object.keys(positionen).forEach(function (id) {
            if (!manuell[id] || !isFinite(manuell[id].x)) {
              positionen[id].x += schub;
            }
          });
          eintraege.forEach(function (eintrag) {
            eintrag.start += schub;
          });
        }
        reiheSetzen(eintraege, y, generation);
      }
      var fortschritt = true;
      while (rest.length && fortschritt) {
        fortschritt = false;
        var spaeter = [];
        var weitere = [];
        rest.forEach(function (gruppe) {
          var lage = nachbarnMitLage(gruppe);
          if (!lage.length) {
            spaeter.push(gruppe);
            return;
          }
          weitere.push({
            gruppe: gruppe,
            start: startFuer(gruppe, schwerpunkt(lage, positionen)),
          });
          fortschritt = true;
        });
        if (weitere.length) {
          weitere.forEach(function (eintrag) {
            var lage = nachbarnMitLage(eintrag.gruppe);
            var anker = lage.length ? positionen[lage[0]] : null;
            if (anker) {
              var breite = gruppeBreite(eintrag.gruppe);
              var rechts = anker.x + KNOTEN_BREITE + ABSTAND_X;
              var links = anker.x - breite - ABSTAND_X;
              var kollision = function (startX) {
                for (var ei = 0; ei < eintraege.length; ei += 1) {
                  var gesetzt = eintraege[ei];
                  var gEnde = gesetzt.start + gruppeBreite(gesetzt.gruppe);
                  if (
                    !(
                      startX + breite + ABSTAND_X <= gesetzt.start ||
                      startX >= gEnde + ABSTAND_X
                    )
                  ) {
                    return gesetzt;
                  }
                }
                return null;
              };
              var treffer = kollision(rechts);
              while (treffer) {
                rechts = treffer.start + gruppeBreite(treffer.gruppe) + ABSTAND_X;
                treffer = kollision(rechts);
              }
              treffer = kollision(links);
              while (treffer) {
                links = treffer.start - breite - ABSTAND_X;
                treffer = kollision(links);
              }
              eintrag.start =
                links >= RAND && anker.x - links < rechts - anker.x
                  ? links
                  : rechts;
            }
            gruppeSetzen(eintrag.gruppe, eintrag.start, y, generation);
            eintraege.push(eintrag);
          });
        }
        rest = spaeter;
      }
      if (rest.length) {
        var breite =
          rest.reduce(function (summe, gruppe) {
            return summe + gruppe.length;
          }, 0) *
            (KNOTEN_BREITE + ABSTAND_X) -
          ABSTAND_X;
        var x = eintraege.length
          ? Math.max.apply(
              null,
              eintraege.map(function (eintrag) {
                return eintrag.start + gruppeBreite(eintrag.gruppe) + ABSTAND_X;
              })
            )
          : RAND + Math.max(0, (720 - breite) / 2);
        rest.sort(function (a, b) {
          return nachName(a[0], b[0]);
        });
        rest.forEach(function (gruppe) {
          gruppeSetzen(gruppe, x, y, generation);
          x += gruppeBreite(gruppe) + ABSTAND_X;
        });
      }
    }

    function istKern(id) {
      if (id === stand.ichId || id === stand.frauId) {
        return true;
      }
      var geschwisterIch = modell().geschwisterIds(stand, stand.ichId);
      var geschwisterFrau = modell().geschwisterIds(stand, stand.frauId);
      if (geschwisterIch.indexOf(id) !== -1 || geschwisterFrau.indexOf(id) !== -1) {
        return true;
      }
      return nachbarn(stand, id, "partner").some(function (partner) {
        return (
          partner === stand.ichId ||
          partner === stand.frauId ||
          geschwisterIch.indexOf(partner) !== -1 ||
          geschwisterFrau.indexOf(partner) !== -1
        );
      });
    }

    function minX(ids) {
      return Math.min.apply(
        null,
        ids.map(function (id) {
          return positionen[id].x;
        })
      );
    }

    function maxRechts(ids) {
      return Math.max.apply(
        null,
        ids.map(function (id) {
          return positionen[id].x + KNOTEN_BREITE;
        })
      );
    }

    function einheitenInReihe(reihe) {
      var einheiten = [];
      var benutzt = {};
      reihe.forEach(function (id) {
        if (benutzt[id]) {
          return;
        }
        var paar = [];
        var offen = [id];
        benutzt[id] = true;
        while (offen.length) {
          var aktuell = offen.shift();
          paar.push(aktuell);
          partnerIn(aktuell, reihe).forEach(function (partner) {
            if (!benutzt[partner]) {
              benutzt[partner] = true;
              offen.push(partner);
            }
          });
        }
        paar.sort(function (a, b) {
          return reihe.indexOf(a) - reihe.indexOf(b);
        });
        einheiten.push(paar);
      });
      return einheiten;
    }

    function blutKinder(einheit) {
      var ziel = gen[einheit[0]] + 1;
      var ids = nachGen[ziel] || [];
      return ids.filter(function (id) {
        var eltern = nachbarn(stand, id, "kind");
        return (
          eltern.length > 0 &&
          eltern.every(function (elternteil) {
            return einheit.indexOf(elternteil) !== -1;
          })
        );
      });
    }

    function gleicheKinder(reihe) {
      var erste = null;
      for (var i = 0; i < reihe.length; i += 1) {
        var schluessel = blutKinder([reihe[i]]).slice().sort().join(",");
        if (!schluessel) {
          return false;
        }
        if (erste == null) {
          erste = schluessel;
        } else if (erste !== schluessel) {
          return false;
        }
      }
      return erste != null;
    }

    function inhalt(einheit) {
      var blut = {};
      blutKinder(einheit).forEach(function (id) {
        blut[id] = true;
      });
      var liste = [];
      var kindGen = gen[einheit[0]] + 1;
      if (!nachGen[kindGen]) {
        return liste;
      }
      gruppenVon(kindGen).forEach(function (gruppe) {
        gruppe.forEach(function (id) {
          if (positionen[id] || istKern(id)) {
            return;
          }
          if (blut[id]) {
            liste.push(id);
            return;
          }
          var partnerDazu = nachbarn(stand, id, "partner").some(function (partner) {
            return blut[partner];
          });
          if (partnerDazu) {
            liste.push(id);
          }
        });
      });
      return liste;
    }

    function zentriereAuf(einheit, kinder, y, generation) {
      var xs = hauptgruppe(kinder).map(function (id) {
        return positionen[id].x;
      });
      var kindMitte = (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2;
      var start =
        kindMitte - ((einheit.length - 1) * (KNOTEN_BREITE + ABSTAND_X)) / 2;
      gruppeSetzen(einheit, start, y, generation);
    }

    function schiebe(ids, delta) {
      ids.forEach(function (id) {
        if (!positionen[id] || (manuell[id] && isFinite(manuell[id].x))) {
          return;
        }
        positionen[id].x += delta;
      });
    }

    function legeSlot(einheit, slotStart, slot, y, generation) {
      var kinder = inhalt(einheit);
      var einheitStart = slotStart + (slot - gruppeBreite(einheit)) / 2;
      gruppeSetzen(einheit, einheitStart, y, generation);
      if (kinder.length) {
        var kinderStart = slotStart + (slot - gruppeBreite(kinder)) / 2;
        gruppeSetzen(kinder, kinderStart, yFuer(generation + 1), generation + 1);
      }
    }

    function kernRand(generation, rechts) {
      var kern = (nachGen[generation] || []).filter(function (id) {
        return positionen[id] && istKern(id);
      });
      if (!kern.length) {
        return rechts ? -Infinity : Infinity;
      }
      return rechts ? maxRechts(kern) : minX(kern);
    }

    function legeReihe(reihe, y, generation, abX) {
      if (gleicheKinder(reihe)) {
        var gemeinsam = blutKinder([reihe[0]]).filter(function (id) {
          return positionen[id];
        });
        if (gemeinsam.length) {
          zentriereAuf(reihe, gemeinsam, y, generation);
          return;
        }
      }
      var einheiten = einheitenInReihe(reihe);
      var anker = -1;
      einheiten.forEach(function (einheit, index) {
        var kernKinder = blutKinder(einheit).filter(function (id) {
          return positionen[id] && istKern(id);
        });
        if (kernKinder.length) {
          anker = index;
        }
      });
      if (anker >= 0) {
        zentriereAuf(
          einheiten[anker],
          blutKinder(einheiten[anker]).filter(function (id) {
            return positionen[id] && istKern(id);
          }),
          y,
          generation
        );
        var ankerStart = minX(einheiten[anker]);
        if (abX != null && ankerStart < abX) {
          schiebe(einheiten[anker], abX - ankerStart);
        }
        // Kinder dürfen nicht in die Reihe von dir, deiner Frau und euren Geschwistern ragen.
        var links = minX(einheiten[anker]);
        for (var i = anker - 1; i >= 0; i -= 1) {
          var kinderLinks = inhalt(einheiten[i]);
          if (kinderLinks.length) {
            links = Math.min(links, kernRand(generation + 1, false));
          }
          var slotLinks = Math.max(
            gruppeBreite(einheiten[i]),
            kinderLinks.length ? gruppeBreite(kinderLinks) : 0
          );
          var startLinks = links - ABSTAND_X - slotLinks;
          legeSlot(einheiten[i], startLinks, slotLinks, y, generation);
          links = startLinks;
        }
        var rechts = maxRechts(einheiten[anker]);
        for (var j = anker + 1; j < einheiten.length; j += 1) {
          var kinderRechts = inhalt(einheiten[j]);
          if (kinderRechts.length) {
            rechts = Math.max(rechts, kernRand(generation + 1, true));
          }
          var slotRechts = Math.max(
            gruppeBreite(einheiten[j]),
            kinderRechts.length ? gruppeBreite(kinderRechts) : 0
          );
          legeSlot(einheiten[j], rechts + ABSTAND_X, slotRechts, y, generation);
          rechts = rechts + ABSTAND_X + slotRechts;
        }
        return;
      }
      var gesetzt = false;
      einheiten.forEach(function (einheit) {
        var platziert = blutKinder(einheit).filter(function (id) {
          return positionen[id];
        });
        if (!platziert.length) {
          return;
        }
        gesetzt = true;
        zentriereAuf(einheit, platziert, y, generation);
      });
      if (!gesetzt) {
        return;
      }
      var reihen = einheiten.filter(function (einheit) {
        return positionen[einheit[0]];
      });
      reihen.sort(function (a, b) {
        return minX(a) - minX(b);
      });
      for (var k = 1; k < reihen.length; k += 1) {
        var ende = maxRechts(reihen[k - 1]) + ABSTAND_X;
        var anfang = minX(reihen[k]);
        if (anfang < ende) {
          schiebe(reihen[k], ende - anfang);
        }
      }
    }

    function gruppenAbstand(generation, fest) {
      var gesetzt = fest || [];
      var reihen = gruppenVon(generation)
        .map(function (reihe) {
          return reihe.filter(function (id) {
            return positionen[id];
          });
        })
        .filter(function (reihe) {
          return (
            reihe.length &&
            !gesetzt.some(function (feste) {
              return feste.indexOf(reihe[0]) !== -1;
            })
          );
        });
      reihen.sort(function (a, b) {
        return minX(a) - minX(b);
      });
      reihen.forEach(function (reihe) {
        for (var versuch = 0; versuch <= gesetzt.length; versuch += 1) {
          var hindernis = gesetzt.filter(function (andere) {
            return (
              minX(reihe) < maxRechts(andere) + ABSTAND_X &&
              minX(andere) < maxRechts(reihe) + ABSTAND_X
            );
          })[0];
          if (!hindernis) {
            break;
          }
          schiebe(reihe, maxRechts(hindernis) + ABSTAND_X - minX(reihe));
        }
        gesetzt.push(reihe);
      });
    }

    function familienSpaltenSetzen() {
      gruppenVon(0).forEach(function (gruppe) {
        if (gruppe.some(istKern)) {
          gruppeSetzen(gruppe, 800, yFuer(0), 0);
        }
      });
      genWerte
        .filter(function (g) {
          return g < 0;
        })
        .sort(function (a, b) {
          return b - a;
        })
        .forEach(function (generation) {
          var y = yFuer(generation);
          var reihen = gruppenVon(generation);
          var fest = [];
          // Erst deine Eltern, dann mit Abstand die Schwiegereltern, danach alle übrigen.
          [stand.ichId, stand.frauId].forEach(function (id) {
            var eltern = nachbarn(stand, id, "kind");
            reihen.forEach(function (reihe) {
              if (
                fest.indexOf(reihe) !== -1 ||
                !reihe.some(function (mitglied) {
                  return eltern.indexOf(mitglied) !== -1;
                })
              ) {
                return;
              }
              var abX = fest.length
                ? Math.max.apply(null, fest.map(maxRechts)) + ABSTAND_X
                : null;
              legeReihe(reihe, y, generation, abX);
              if (reihe.every(function (mitglied) { return positionen[mitglied]; })) {
                fest.push(reihe);
              }
            });
          });
          reihen.forEach(function (reihe) {
            if (fest.indexOf(reihe) === -1) {
              legeReihe(reihe, y, generation);
            }
          });
          gruppenAbstand(generation, fest);
        });
    }

    familienSpaltenSetzen();
    genWerte
      .slice()
      .sort(function (a, b) {
        return a - b;
      })
      .forEach(generationSetzen);

    var minX = RAND;
    Object.keys(knoten).forEach(function (id) {
      if (knoten[id].x < minX) {
        minX = knoten[id].x;
      }
    });
    if (minX < RAND) {
      var randSchub = RAND - minX;
      Object.keys(knoten).forEach(function (id) {
        if (!manuell[id] || !isFinite(manuell[id].x)) {
          knoten[id].x += randSchub;
        }
      });
    }

    var maxY = RAND;
    Object.keys(knoten).forEach(function (id) {
      if (knoten[id].y + knoten[id].hoehe > maxY) {
        maxY = knoten[id].y + knoten[id].hoehe;
      }
    });
    ohne.sort(function (a, b) {
      return personMitId(stand, a).name.localeCompare(personMitId(stand, b).name, "de");
    });
    var ohneY = maxY + ABSTAND_Y + 24;
    ohne.forEach(function (id, index) {
      var punkt = manuell[id];
      knoten[id] = {
        x: punkt && isFinite(punkt.x) ? punkt.x : RAND + index * (KNOTEN_BREITE + ABSTAND_X),
        y: punkt && isFinite(punkt.y) ? punkt.y : ohneY,
        generation: null,
        ohneVerbindung: true,
        gruppe: "ohne",
        hoehe: knotenHoehe(personMitId(stand, id)),
      };
    });

    var maxX = RAND;
    var maxHoehe = RAND;
    Object.keys(knoten).forEach(function (id) {
      if (knoten[id].x + KNOTEN_BREITE > maxX) {
        maxX = knoten[id].x + KNOTEN_BREITE;
      }
      if (knoten[id].y + knoten[id].hoehe > maxHoehe) {
        maxHoehe = knoten[id].y + knoten[id].hoehe;
      }
    });
    return {
      knoten: knoten,
      breite: maxX + RAND,
      hoehe: maxHoehe + RAND,
      ohneY: ohne.length ? ohneY : null,
    };
  }

  function svgEl(name, attrs) {
    var el = global.document.createElementNS(SVG_NS, name);
    Object.keys(attrs || {}).forEach(function (key) {
      el.setAttribute(key, attrs[key]);
    });
    return el;
  }

  function erzeugen(container, callbacks) {
    var cb = callbacks || {};
    var svg = svgEl("svg", { class: "graph-svg" });
    var welt = svgEl("g", { class: "graph-welt" });
    var kantenGruppe = svgEl("g", { class: "graph-kanten" });
    var knotenGruppeEl = svgEl("g", { class: "graph-knoten" });
    welt.appendChild(kantenGruppe);
    welt.appendChild(knotenGruppeEl);
    svg.appendChild(welt);
    container.appendChild(svg);

    var zustand = {
      stand: null,
      layout: null,
      filter: "alle",
      gewaehltId: null,
      skala: 1,
      panX: 0,
      panY: 0,
    };
    var ziehen = null;

    function sichtbar(personId) {
      if (!zustand.stand) {
        return false;
      }
      if (zustand.filter === "alle") {
        return true;
      }
      var gruppe = knotenGruppe(zustand.stand, personId);
      if (zustand.filter === "familie") {
        return gruppe === "start" || gruppe === "nah" || gruppe === "fern";
      }
      if (zustand.filter === "freunde") {
        return gruppe === "start" || gruppe === "freund";
      }
      return true;
    }

    function transformSetzen() {
      welt.setAttribute(
        "transform",
        "translate(" + zustand.panX + " " + zustand.panY + ") scale(" + zustand.skala + ")"
      );
    }

    function kantePfad(von, zu, art, versatz) {
      var x1 = von.x + KNOTEN_BREITE / 2;
      var y1 = von.y + von.hoehe / 2;
      var x2 = zu.x + KNOTEN_BREITE / 2;
      var y2 = zu.y + zu.hoehe / 2;
      var ox = 0;
      var oy = 0;
      if (versatz) {
        var dx = x2 - x1;
        var dy = y2 - y1;
        var laenge = Math.sqrt(dx * dx + dy * dy) || 1;
        ox = (-dy / laenge) * versatz;
        oy = (dx / laenge) * versatz;
      }
      if (art === "elternteil") {
        var startY = von.y + von.hoehe;
        var endeY = zu.y;
        var mitteY = (startY + endeY) / 2;
        return (
          "M " +
          (x1 + ox) +
          " " +
          startY +
          " C " +
          (x1 + ox) +
          " " +
          mitteY +
          " " +
          (x2 + ox) +
          " " +
          mitteY +
          " " +
          (x2 + ox) +
          " " +
          endeY
        );
      }
      return (
        "M " + (x1 + ox) + " " + (y1 + oy) + " L " + (x2 + ox) + " " + (y2 + oy)
      );
    }

    function kanteZeichnen(von, zu, art) {
      var klasse = "kante kante-" + art;
      if (art === "partner") {
        kantenGruppe.appendChild(
          svgEl("path", {
            d: kantePfad(von, zu, art, 3),
            class: klasse,
            fill: "none",
          })
        );
        kantenGruppe.appendChild(
          svgEl("path", {
            d: kantePfad(von, zu, art, -3),
            class: klasse,
            fill: "none",
          })
        );
        return;
      }
      if (art === "geschieden") {
        kantenGruppe.appendChild(
          svgEl("path", {
            d: kantePfad(von, zu, "partner"),
            class: klasse,
            fill: "none",
          })
        );
        return;
      }
      kantenGruppe.appendChild(
        svgEl("path", {
          d: kantePfad(von, zu, art),
          class: klasse,
          fill: "none",
        })
      );
    }

    function familieZeichnen(gruppe) {
      var balken = gruppe.balkenY;
      var d = "";
      gruppe.eltern.concat(gruppe.kinder).forEach(function (id, index) {
        var k = zustand.layout.knoten[id];
        var x = k.x + KNOTEN_BREITE / 2;
        var y = index < gruppe.eltern.length ? k.y + k.hoehe : k.y;
        d += "M " + x + " " + y + " L " + x + " " + balken + " ";
      });
      d +=
        "M " + gruppe.links + " " + balken +
        " L " + gruppe.rechts + " " + balken;
      kantenGruppe.appendChild(
        svgEl("path", {
          d: d,
          class: "kante kante-elternteil kante-familie",
          fill: "none",
        })
      );
    }

    function zeichnenIntern() {
      while (kantenGruppe.firstChild) {
        kantenGruppe.removeChild(kantenGruppe.firstChild);
      }
      while (knotenGruppeEl.firstChild) {
        knotenGruppeEl.removeChild(knotenGruppeEl.firstChild);
      }
      if (!zustand.stand || !zustand.layout) {
        return;
      }
      var kanten = kantenAufbereiten(zustand.stand).filter(function (kante) {
        return (
          sichtbar(kante.von) &&
          sichtbar(kante.zu) &&
          zustand.layout.knoten[kante.von] &&
          zustand.layout.knoten[kante.zu]
        );
      });
      var familien = familienGruppen(zustand.stand, kanten, zustand.layout);
      var inFamilie = {};
      familien.forEach(function (gruppe) {
        if (!gruppe.gemeinsam) {
          return;
        }
        gruppe.kinder.forEach(function (kind) {
          gruppe.eltern.forEach(function (elternteil) {
            inFamilie[elternteil + ">" + kind] = true;
          });
        });
        familieZeichnen(gruppe);
      });
      kanten.forEach(function (kante) {
        if (kante.art === "elternteil" && inFamilie[kante.von + ">" + kante.zu]) {
          return;
        }
        kanteZeichnen(
          zustand.layout.knoten[kante.von],
          zustand.layout.knoten[kante.zu],
          kante.art
        );
      });
      if (
        zustand.filter === "alle" &&
        zustand.layout.ohneY != null &&
        zustand.stand.personen.some(function (person) {
          var knoten = zustand.layout.knoten[person.id];
          return knoten && knoten.ohneVerbindung;
        })
      ) {
        var ohneTitel = svgEl("text", {
          x: RAND,
          y: zustand.layout.ohneY - 12,
          class: "ohne-titel",
        });
        ohneTitel.textContent = "Ohne Verbindung";
        kantenGruppe.appendChild(ohneTitel);
      }

      zustand.stand.personen.forEach(function (person) {
        if (!sichtbar(person.id)) {
          return;
        }
        var punkt = zustand.layout.knoten[person.id];
        if (!punkt) {
          return;
        }
        var gruppe = svgEl("g", {
          class:
            "knoten knoten-" +
            punkt.gruppe +
            (person.verstorben ? " knoten-verstorben" : "") +
            (zustand.gewaehltId === person.id ? " knoten-gewaehlt" : ""),
          transform: "translate(" + punkt.x + " " + punkt.y + ")",
          "data-id": person.id,
        });
        gruppe.appendChild(
          svgEl("rect", {
            width: KNOTEN_BREITE,
            height: punkt.hoehe,
            rx: 10,
            ry: 10,
          })
        );
        var zeilen = nameZeilen(person.name);
        var nameX = person.verstorben ? NAME_RAND + 12 : NAME_RAND;
        var name = svgEl("text", {
          x: nameX,
          y: 28,
          class: "knoten-name",
        });
        zeilen.forEach(function (zeile, index) {
          var tspan = svgEl("tspan", {
            x: nameX,
            dy: index === 0 ? 0 : 16,
          });
          tspan.textContent = zeile;
          name.appendChild(tspan);
        });
        gruppe.appendChild(name);
        if (person.verstorben) {
          var kreuz = svgEl("text", {
            x: 4,
            y: 28,
            class: "knoten-kreuz",
          });
          kreuz.textContent = "†";
          gruppe.appendChild(kreuz);
        }
        if (zeilen.length > 1) {
          var titel = svgEl("title", {});
          titel.textContent = person.name;
          gruppe.appendChild(titel);
        }
        var rolle = svgEl("text", {
          x: nameX,
          y: zeilen.length > 1 ? 64 : 48,
          class: "knoten-rolle",
        });
        rolle.textContent = rolleText(zustand.stand, person.id, zustand.gewaehltId);
        gruppe.appendChild(rolle);
        if (person.bezeichnungen && person.bezeichnungen.length) {
          gruppe.appendChild(
            svgEl("circle", {
              cx: KNOTEN_BREITE - 14,
              cy: 14,
              r: 5,
              class: "knoten-badge",
            })
          );
        }
        knotenGruppeEl.appendChild(gruppe);
      });
      transformSetzen();
    }

    function punktAusEreignis(ereignis) {
      var rect = svg.getBoundingClientRect();
      return {
        x: (ereignis.clientX - rect.left - zustand.panX) / zustand.skala,
        y: (ereignis.clientY - rect.top - zustand.panY) / zustand.skala,
      };
    }

    svg.addEventListener("wheel", function (ereignis) {
      ereignis.preventDefault();
      var rect = svg.getBoundingClientRect();
      var mx = ereignis.clientX - rect.left;
      var my = ereignis.clientY - rect.top;
      var faktor = ereignis.deltaY < 0 ? 1.08 : 0.92;
      var neu = Math.min(2.4, Math.max(0.35, zustand.skala * faktor));
      zustand.panX = mx - ((mx - zustand.panX) * neu) / zustand.skala;
      zustand.panY = my - ((my - zustand.panY) * neu) / zustand.skala;
      zustand.skala = neu;
      transformSetzen();
    }, { passive: false });

    svg.addEventListener("pointerdown", function (ereignis) {
      var ziel = ereignis.target.closest("[data-id]");
      if (ziel) {
        var id = ziel.getAttribute("data-id");
        var punkt = zustand.layout.knoten[id];
        var lokal = punktAusEreignis(ereignis);
        ziehen = {
          art: "knoten",
          id: id,
          dx: lokal.x - punkt.x,
          dy: lokal.y - punkt.y,
          bewegt: false,
        };
        try {
          svg.setPointerCapture(ereignis.pointerId);
        } catch (e) {
          /* ignore */
        }
        return;
      }
      ziehen = {
        art: "pan",
        x: ereignis.clientX,
        y: ereignis.clientY,
        panX: zustand.panX,
        panY: zustand.panY,
      };
      try {
        svg.setPointerCapture(ereignis.pointerId);
      } catch (e) {
        /* ignore */
      }
    });

    svg.addEventListener("pointermove", function (ereignis) {
      if (!ziehen) {
        return;
      }
      if (ziehen.art === "pan") {
        zustand.panX = ziehen.panX + (ereignis.clientX - ziehen.x);
        zustand.panY = ziehen.panY + (ereignis.clientY - ziehen.y);
        transformSetzen();
        return;
      }
      var lokal = punktAusEreignis(ereignis);
      var knoten = zustand.layout.knoten[ziehen.id];
      knoten.x = lokal.x - ziehen.dx;
      knoten.y = lokal.y - ziehen.dy;
      ziehen.bewegt = true;
      zeichnenIntern();
    });

    svg.addEventListener("pointerup", function (ereignis) {
      if (!ziehen) {
        return;
      }
      if (ziehen.art === "knoten") {
        if (ziehen.bewegt && cb.onKnotenVerschoben) {
          var knoten = zustand.layout.knoten[ziehen.id];
          cb.onKnotenVerschoben(ziehen.id, knoten.x, knoten.y);
        } else if (cb.onPersonWaehlen) {
          cb.onPersonWaehlen(ziehen.id);
        }
      }
      ziehen = null;
      try {
        svg.releasePointerCapture(ereignis.pointerId);
      } catch (e) {
        /* ignore */
      }
    });

    function allesZeigen() {
      if (!zustand.layout) {
        return;
      }
      var rect = svg.getBoundingClientRect();
      var skalaX = (rect.width - 32) / Math.max(zustand.layout.breite, 1);
      var skalaY = (rect.height - 32) / Math.max(zustand.layout.hoehe, 1);
      zustand.skala = Math.min(1.2, Math.max(0.35, Math.min(skalaX, skalaY)));
      zustand.panX = (rect.width - zustand.layout.breite * zustand.skala) / 2;
      zustand.panY = (rect.height - zustand.layout.hoehe * zustand.skala) / 2;
      transformSetzen();
    }

    function zentrieren(personId) {
      if (!zustand.layout || !zustand.layout.knoten[personId]) {
        return;
      }
      var rect = svg.getBoundingClientRect();
      var knoten = zustand.layout.knoten[personId];
      zustand.panX =
        rect.width / 2 - (knoten.x + KNOTEN_BREITE / 2) * zustand.skala;
      zustand.panY =
        rect.height / 2 - (knoten.y + knoten.hoehe / 2) * zustand.skala;
      transformSetzen();
    }

    function zoomUm(faktor) {
      var rect = svg.getBoundingClientRect();
      var mx = rect.width / 2;
      var my = rect.height / 2;
      var neu = Math.min(2.4, Math.max(0.35, zustand.skala * faktor));
      zustand.panX = mx - ((mx - zustand.panX) * neu) / zustand.skala;
      zustand.panY = my - ((my - zustand.panY) * neu) / zustand.skala;
      zustand.skala = neu;
      transformSetzen();
    }

    return {
      zeichnen: function (stand, optionen) {
        var opt = optionen || {};
        zustand.stand = stand;
        zustand.filter = opt.filter || "alle";
        zustand.gewaehltId = opt.gewaehltId || null;
        zustand.layout = berechneLayout(stand, stand.layout || {}, opt.fokus || "alle");
        zeichnenIntern();
        if (opt.allesZeigen) {
          allesZeigen();
        }
      },
      zentrieren: zentrieren,
      allesZeigen: allesZeigen,
      zoomUm: zoomUm,
      layout: function () {
        return zustand.layout;
      },
    };
  }

  global.PersonennetzGraph = {
    KNOTEN_BREITE: KNOTEN_BREITE,
    KNOTEN_HOEHE: KNOTEN_HOEHE,
    nameZeilen: nameZeilen,
    berechneLayout: berechneLayout,
    kantenAufbereiten: kantenAufbereiten,
    familienGruppen: familienGruppen,
    knotenGruppe: knotenGruppe,
    rolleText: rolleText,
    sichtVon: sichtVon,
    erzeugen: erzeugen,
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
