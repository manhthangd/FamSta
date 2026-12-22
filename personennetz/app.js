(function () {
  "use strict";

  var M = window.PersonennetzModell;
  var S = window.PersonennetzSpeicher;
  var G = window.PersonennetzGraph;
  var GROSSELTERN_HINWEIS =
    "Für den Stammbaum trage das Großelternteil als Elternteil seiner Kinder ein.";
  var stand = null;
  var gewaehltId = null;

  function sichtPerson(personId) {
    return M.seiteVon(stand, personId) === "frau" ? stand.frauId : stand.ichId;
  }

  function rollenText(personId) {
    return G.rolleText(stand, personId, sichtPerson(personId));
  }
  var kopieUngueltig = false;
  var filter = "alle";
  var fokus = "alle";
  var graph = null;
  var graphBereit = false;
  var fernVerwandtOffen = false;
  var fernVerwandtFuer = null;

  function el(id) {
    return document.getElementById(id);
  }

  function zeigen(id, sichtbar) {
    el(id).hidden = !sichtbar;
  }

  function meldung(text, istFehler) {
    var knoten = el("meldung");
    knoten.hidden = !text;
    knoten.textContent = text || "";
    knoten.className = istFehler ? "meldung fehler" : "meldung";
  }

  function personName(id) {
    var person = M.personMitId(stand, id);
    return person ? person.name : "";
  }

  function speicherstandSetzen() {
    el("speicherstand").textContent =
      "Gespeichert im Browser. Lade die Daten herunter, damit sie auch als Datei erhalten bleiben.";
  }

  function graphSicherstellen() {
    if (graph) {
      return;
    }
    graph = G.erzeugen(el("graph-flaeche"), {
      onPersonWaehlen: function (id) {
        gewaehltId = id;
        zeichnen();
      },
      onKnotenVerschoben: function (id, x, y) {
        try {
          nachAenderung(M.layoutSetzen(stand, id, x, y), { still: true });
        } catch (e) {
          meldung(e.message, true);
        }
      },
    });
  }

  function nachAenderung(neuerStand, optionen) {
    var vorher = stand;
    var opt = optionen || {};
    stand = neuerStand;
    return S.speichern(stand).then(
      function (ergebnis) {
        speicherstandSetzen();
        zeichnen(opt);
        if (!ergebnis.ok) {
          meldung("Die Daten bleiben im Browser. " + ergebnis.fehler, true);
        }
        return ergebnis;
      },
      function (fehler) {
        stand = vorher;
        zeichnen();
        meldung(
          (fehler && fehler.message) ||
            "Die Daten konnten im Browser nicht gespeichert werden.",
          true
        );
        return { ok: false };
      }
    );
  }

  function eigeneBezeichnungenFuellen(gewaehlt) {
    var ziel = el("person-bezeichnungen");
    ziel.innerHTML = "";
    M.EIGENE_BEZEICHNUNGEN.forEach(function (text) {
      var label = document.createElement("label");
      var input = document.createElement("input");
      input.type = "checkbox";
      input.value = text;
      input.checked = (gewaehlt || []).indexOf(text) !== -1;
      label.appendChild(input);
      label.appendChild(document.createTextNode(text));
      ziel.appendChild(label);
    });
  }

  function formularOeffnen(person) {
    zeigen("person-formular", true);
    el("person-formular-titel").textContent = person
      ? "Person bearbeiten"
      : "Person anlegen";
    el("person-id").value = person ? person.id : "";
    el("person-name").value = person ? person.name : "";
    el("person-notiz").value = person ? person.notiz : "";
    el("person-geburtstag").value = person ? person.geburtstag : "";
    el("person-geschlecht").value = person ? person.geschlecht : "";
    el("person-verstorben").checked = Boolean(person && person.verstorben);
    el("person-sterbedatum").value = person ? person.sterbedatum : "";
    eigeneBezeichnungenFuellen(person ? person.bezeichnungen : []);
    el("person-name").focus();
  }

  function formularDaten() {
    var bezeichnungen = [];
    var felder = el("person-bezeichnungen").querySelectorAll("input");
    for (var i = 0; i < felder.length; i += 1) {
      if (felder[i].checked) {
        bezeichnungen.push(felder[i].value);
      }
    }
    return {
      name: el("person-name").value,
      notiz: el("person-notiz").value,
      geburtstag: el("person-geburtstag").value,
      geschlecht: el("person-geschlecht").value,
      verstorben: el("person-verstorben").checked,
      sterbedatum: el("person-verstorben").checked
        ? el("person-sterbedatum").value
        : "",
      bezeichnungen: bezeichnungen,
    };
  }

  function beziehungPersonenFuellen() {
    var select = el("beziehung-person");
    var bisher = select.value;
    select.innerHTML = "";
    var leer = document.createElement("option");
    leer.value = "";
    leer.textContent = "Bitte wählen";
    select.appendChild(leer);
    stand.personen
      .filter(function (person) {
        return person.id !== gewaehltId;
      })
      .sort(function (a, b) {
        return a.name.localeCompare(b.name, "de");
      })
      .forEach(function (person) {
        var option = document.createElement("option");
        option.value = person.id;
        option.textContent = person.name;
        select.appendChild(option);
      });
    if (bisher && M.personMitId(stand, bisher) && bisher !== gewaehltId) {
      select.value = bisher;
    } else {
      select.value = "";
    }
    vorschauAktualisieren();
  }

  function elternketteFehlt(von, zu, art) {
    if (art === "grosselternteil") {
      return !M.hatElternkette(stand, von, zu);
    }
    return art === "enkel" && !M.hatElternkette(stand, zu, von);
  }

  function vorschauAktualisieren() {
    var andereId = el("beziehung-person").value;
    var art = el("beziehung-art").value;
    var mitte = personName(gewaehltId);
    var andere = personName(andereId);
    if (!mitte || !andere) {
      el("beziehung-vorschau").textContent = "Wähle eine Person für die Beziehung.";
      return;
    }
    var option = el("beziehung-art").querySelector('option[value="' + art + '"]');
    var text = mitte + " " + option.textContent + " " + andere + ".";
    if (elternketteFehlt(gewaehltId, andereId, art)) {
      text += " " + GROSSELTERN_HINWEIS;
    }
    el("beziehung-vorschau").textContent = text;
  }

  function personZeile(person, eintrag, entfernenArt, hinweisText) {
    var li = document.createElement("li");
    var oeffnen = document.createElement("button");
    oeffnen.type = "button";
    oeffnen.textContent = personName(eintrag.personId);
    oeffnen.addEventListener("click", function () {
      personWaehlen(eintrag.personId, true);
    });
    li.appendChild(oeffnen);
    li.appendChild(document.createTextNode(" "));
    if (entfernenArt) {
      var entfernen = document.createElement("button");
      entfernen.type = "button";
      entfernen.className = "leicht entfernen";
      entfernen.textContent = "entfernen";
      entfernen.addEventListener("click", function () {
        try {
          nachAenderung(
            M.beziehungEntfernen(stand, person.id, eintrag.personId, entfernenArt)
          );
        } catch (e) {
          meldung(e.message, true);
        }
      });
      li.appendChild(entfernen);
      if (entfernenArt === "partner") {
        if (eintrag.geschieden) {
          var marke = document.createElement("span");
          marke.className = "leise";
          marke.textContent = "geschieden ";
          li.appendChild(marke);
        }
        var scheidung = document.createElement("button");
        scheidung.type = "button";
        scheidung.className = "leicht";
        scheidung.textContent = eintrag.geschieden
          ? "Scheidung aufheben"
          : "geschieden";
        scheidung.addEventListener("click", function () {
          try {
            nachAenderung(
              M.partnerschaftScheiden(
                stand,
                person.id,
                eintrag.personId,
                !eintrag.geschieden
              )
            );
          } catch (e) {
            meldung(e.message, true);
          }
        });
        li.appendChild(scheidung);
      }
    } else if (hinweisText) {
      var hinweis = document.createElement("span");
      hinweis.className = "leise";
      hinweis.textContent = hinweisText;
      li.appendChild(hinweis);
    }
    return li;
  }

  function gruppeZeichnen(ziel, titel, eintraege, zeileBauen) {
    var klappbar = titel === "fern verwandt";
    var gruppe = document.createElement(klappbar ? "details" : "div");
    gruppe.className = klappbar ? "gruppe gruppe-klappbar" : "gruppe";
    var h = document.createElement("h3");
    h.textContent = titel;
    if (klappbar) {
      var summary = document.createElement("summary");
      summary.appendChild(h);
      gruppe.appendChild(summary);
      gruppe.open = fernVerwandtOffen;
      gruppe.addEventListener("toggle", function () {
        fernVerwandtOffen = gruppe.open;
        fernVerwandtFuer = gewaehltId;
      });
    } else {
      gruppe.appendChild(h);
    }
    var ul = document.createElement("ul");
    eintraege.forEach(function (eintrag) {
      ul.appendChild(zeileBauen(eintrag));
    });
    gruppe.appendChild(ul);
    ziel.appendChild(gruppe);
  }

  function leerHinweis(ziel, text) {
    var keine = document.createElement("p");
    keine.className = "leise";
    keine.textContent = text;
    ziel.appendChild(keine);
  }

  function detailsZeichnen(person) {
    var ziel = el("person-details");
    if (fernVerwandtFuer !== person.id) {
      fernVerwandtOffen = false;
      fernVerwandtFuer = person.id;
    }
    ziel.innerHTML = "";
    var titel = document.createElement("h2");
    titel.textContent = person.name;
    ziel.appendChild(titel);

    var sicht = M.bezeichnungenFuer(stand, person.id);
    if (sicht.eigene.length) {
      var chips = document.createElement("div");
      chips.className = "chips";
      sicht.eigene.forEach(function (text) {
        var chip = document.createElement("span");
        chip.className = "chip";
        chip.textContent = text;
        chips.appendChild(chip);
      });
      ziel.appendChild(chips);
    }

    var daten = document.createElement("p");
    daten.className = "leise";
    var teile = [];
    if (person.geschlecht === "weiblich") {
      teile.push("weiblich");
    } else if (person.geschlecht === "maennlich") {
      teile.push("männlich");
    }
    if (person.geburtstag) {
      teile.push("Geburtstag " + person.geburtstag);
    }
    if (person.verstorben) {
      teile.push(
        person.sterbedatum ? "verstorben " + person.sterbedatum : "verstorben"
      );
    }
    daten.textContent = teile.join(" · ");
    ziel.appendChild(daten);

    if (person.notiz) {
      var notiz = document.createElement("p");
      notiz.textContent = person.notiz;
      ziel.appendChild(notiz);
    }

    var sichtId = sichtPerson(person.id);
    var hauptperson = person.id === stand.ichId || person.id === stand.frauId;
    if (!hauptperson) {
      var rolle = document.createElement("p");
      rolle.className = "rolle-zeile";
      rolle.textContent = rollenText(person.id);
      ziel.appendChild(rolle);
    }
    var luecken = stand.beziehungen.filter(function (b) {
      return b.von === person.id && elternketteFehlt(b.von, b.zu, b.art);
    });
    if (luecken.length) {
      var hinweis = document.createElement("p");
      hinweis.className = "hinweis";
      var namen = luecken.map(function (b) { return personName(b.zu); });
      hinweis.textContent = "Elternverbindung fehlt zu: " + namen.join(", ") + ". " +
        GROSSELTERN_HINWEIS;
      ziel.appendChild(hinweis);
    }
    function sichtLabel(personId) {
      if (personId === sichtId) {
        return sichtId === stand.ichId ? "Du" : "sie selbst";
      }
      return G.rolleText(stand, personId, sichtId);
    }
    function nachSichtGruppieren(eintraege) {
      var nachText = {};
      var reihenfolge = [];
      eintraege.forEach(function (eintrag) {
        var text = sichtLabel(eintrag.personId);
        eintrag.sichtText = text;
        if (!nachText[text]) {
          nachText[text] = [];
          reihenfolge.push(text);
        }
        nachText[text].push(eintrag);
      });
      return { nachText: nachText, reihenfolge: reihenfolge };
    }

    if (hauptperson) {
      var bezTitel = document.createElement("h3");
      bezTitel.textContent = "Direkte Beziehungen";
      ziel.appendChild(bezTitel);
      var direkt = M.direkteBeziehungen(stand, person.id);
      var direktGruppen = nachSichtGruppieren(direkt);
      direktGruppen.reihenfolge.forEach(function (text) {
        gruppeZeichnen(ziel, text, direktGruppen.nachText[text], function (eintrag) {
          var startPartner =
            eintrag.art === "partner" &&
            ((person.id === stand.ichId && eintrag.personId === stand.frauId) ||
              (person.id === stand.frauId && eintrag.personId === stand.ichId));
          var entfernbar = !eintrag.abgeleitet && !startPartner;
          return personZeile(
            person,
            eintrag,
            entfernbar ? eintrag.art : null,
            eintrag.abgeleitet ? "(gemeinsame Eltern)" : ""
          );
        });
      });
      if (!direkt.length) {
        leerHinweis(ziel, "Keine direkte Beziehung.");
      }

      var indTitel = document.createElement("h3");
      indTitel.textContent = "Indirekte Beziehungen";
      ziel.appendChild(indTitel);
      var indirekt = M.indirekteBeziehungen(stand, person.id);
      var indirektGruppen = nachSichtGruppieren(indirekt);
      indirektGruppen.reihenfolge.forEach(function (text) {
        gruppeZeichnen(ziel, text, indirektGruppen.nachText[text], function (eintrag) {
          return personZeile(
            person,
            eintrag,
            eintrag.abgeleitet ? null : eintrag.art,
            eintrag.abgeleitet ? "(automatisch)" : ""
          );
        });
      });
      if (!indirekt.length) {
        leerHinweis(ziel, "Keine indirekte Beziehung.");
      }
    } else {
      var partner = M.direkteBeziehungen(stand, person.id).filter(function (eintrag) {
        return eintrag.art === "partner";
      });
      if (partner.length) {
        gruppeZeichnen(ziel, "Partner", partner, function (eintrag) {
          return personZeile(person, eintrag, "partner", "");
        });
      }
    }

    var aktionen = document.createElement("div");
    aktionen.className = "person-aktionen";
    var bearbeiten = document.createElement("button");
    bearbeiten.type = "button";
    bearbeiten.textContent = "Bearbeiten";
    bearbeiten.addEventListener("click", function () {
      formularOeffnen(person);
    });
    aktionen.appendChild(bearbeiten);
    if (!M.istStartperson(stand, person.id)) {
      var loeschen = document.createElement("button");
      loeschen.type = "button";
      loeschen.className = "leicht";
      loeschen.textContent = "Löschen";
      loeschen.addEventListener("click", function () {
        if (!window.confirm("Diese Person und ihre Beziehungen löschen?")) {
          return;
        }
        try {
          var neu = M.personLoeschen(stand, person.id);
          gewaehltId = neu.ichId;
          nachAenderung(neu);
        } catch (e) {
          meldung(e.message, true);
        }
      });
      aktionen.appendChild(loeschen);
    }
    ziel.appendChild(aktionen);
  }

  function sucheZeichnen() {
    var text = el("suche").value;
    var liste = el("suchtreffer");
    liste.innerHTML = "";
    if (!text.trim()) {
      liste.hidden = true;
      return;
    }
    var treffer = M.suchen(stand, text);
    liste.hidden = false;
    if (!treffer.length) {
      var leer = document.createElement("li");
      leer.textContent = "Keine Person gefunden.";
      liste.appendChild(leer);
      return;
    }
    treffer.forEach(function (person) {
      var li = document.createElement("li");
      var button = document.createElement("button");
      button.type = "button";
      button.textContent = person.verstorben
        ? person.name + " · verstorben"
        : person.name;
      button.addEventListener("click", function () {
        el("suche").value = "";
        liste.hidden = true;
        personWaehlen(person.id, true);
      });
      li.appendChild(button);
      liste.appendChild(li);
    });
  }

  function personWaehlen(id, zentrieren) {
    gewaehltId = id;
    zeichnen();
    if (zentrieren && graph) {
      graph.zentrieren(id);
    }
  }

  function zeichnen(optionen) {
    var opt = optionen || {};
    if (!stand) {
      zeigen("wiederherstellung", kopieUngueltig);
      zeigen("einrichtung", !kopieUngueltig);
      zeigen("anwendung", false);
      return;
    }
    zeigen("wiederherstellung", false);
    zeigen("einrichtung", false);
    zeigen("anwendung", true);
    if (!opt.formularOffen) {
      zeigen("person-formular", false);
    }
    if (!gewaehltId || !M.personMitId(stand, gewaehltId)) {
      gewaehltId = stand.ichId;
    }
    graphSicherstellen();
    var person = M.personMitId(stand, gewaehltId);
    el("sicht-hinweis").textContent =
      "Sicht: " + personName(sichtPerson(person.id));
    detailsZeichnen(person);
    beziehungPersonenFuellen();
    sucheZeichnen();
    speicherstandSetzen();
    graph.zeichnen(stand, {
      filter: filter,
      fokus: fokus,
      gewaehltId: gewaehltId,
      allesZeigen: false,
    });
    if (!graphBereit) {
      window.requestAnimationFrame(function () {
        if (graph) {
          graph.allesZeigen();
        }
      });
    }
    graphBereit = true;
  }

  el("einrichtung-form").addEventListener("submit", function (ereignis) {
    ereignis.preventDefault();
    try {
      var neu = M.einrichten(el("name-ich").value, el("name-frau").value);
      gewaehltId = neu.ichId;
      graphBereit = false;
      nachAenderung(neu).then(function (ergebnis) {
        if (ergebnis && ergebnis.ok) {
          kopieUngueltig = false;
          meldung("Du und deine Frau seid als Partner angelegt.", false);
        }
      });
    } catch (e) {
      meldung(e.message, true);
    }
  });

  el("person-anlegen").addEventListener("click", function () {
    formularOeffnen(null);
  });

  el("person-abbrechen").addEventListener("click", function () {
    zeigen("person-formular", false);
  });

  el("person-verstorben").addEventListener("change", function () {
    if (!el("person-verstorben").checked) {
      el("person-sterbedatum").value = "";
    }
  });

  el("person-sterbedatum").addEventListener("change", function () {
    if (el("person-sterbedatum").value) {
      el("person-verstorben").checked = true;
    }
  });

  el("person-form").addEventListener("submit", function (ereignis) {
    ereignis.preventDefault();
    try {
      var id = el("person-id").value;
      var daten = formularDaten();
      var neu;
      if (id) {
        neu = M.personAendern(stand, id, daten);
        gewaehltId = id;
      } else {
        neu = M.personAnlegen(stand, daten);
        gewaehltId = neu.personen[neu.personen.length - 1].id;
      }
      zeigen("person-formular", false);
      nachAenderung(neu).then(function (ergebnis) {
        if (ergebnis && ergebnis.ok) {
          meldung("Die Person ist gespeichert.", false);
        }
      });
    } catch (e) {
      meldung(e.message, true);
    }
  });

  el("beziehung-form").addEventListener("submit", function (ereignis) {
    ereignis.preventDefault();
    try {
      var andereId = el("beziehung-person").value;
      var art = el("beziehung-art").value;
      if (!andereId) {
        throw new Error("Wähle eine Person für die Beziehung.");
      }
      nachAenderung(M.beziehungSetzen(stand, gewaehltId, andereId, art)).then(
        function (ergebnis) {
          if (ergebnis && ergebnis.ok) {
            meldung("Die Beziehung ist gesetzt.", false);
          }
        }
      );
    } catch (e) {
      meldung(e.message, true);
    }
  });

  el("beziehung-person").addEventListener("change", vorschauAktualisieren);
  el("beziehung-art").addEventListener("change", vorschauAktualisieren);
  el("suche").addEventListener("input", sucheZeichnen);

  el("filter").addEventListener("click", function (ereignis) {
    var knopf = ereignis.target.closest("button[data-filter]");
    if (!knopf) {
      return;
    }
    filter = knopf.getAttribute("data-filter");
    Array.prototype.forEach.call(el("filter").querySelectorAll("button"), function (b) {
      b.classList.toggle("aktiv", b === knopf);
    });
    zeichnen();
  });

  el("fokus").addEventListener("click", function (ereignis) {
    var knopf = ereignis.target.closest("button[data-fokus]");
    if (!knopf) {
      return;
    }
    fokus = knopf.getAttribute("data-fokus");
    Array.prototype.forEach.call(el("fokus").querySelectorAll("button"), function (b) {
      b.classList.toggle("aktiv", b === knopf);
    });
    zeichnen();
  });

  el("leiste-umschalten").addEventListener("click", function () {
    document.querySelector(".arbeitsflaeche").classList.toggle("leiste-zu");
  });

  el("zoom-plus").addEventListener("click", function () {
    if (graph) {
      graph.zoomUm(1.15);
    }
  });
  el("zoom-minus").addEventListener("click", function () {
    if (graph) {
      graph.zoomUm(0.87);
    }
  });
  el("alles-zeigen").addEventListener("click", function () {
    if (graph) {
      graph.allesZeigen();
    }
  });
  el("neu-anordnen").addEventListener("click", function () {
    graphBereit = false;
    nachAenderung(M.layoutZuruecksetzen(stand), { still: true });
  });

  el("json-herunterladen").addEventListener("click", function () {
    try {
      S.herunterladen(stand);
      meldung("Die Datei personennetz.json wurde heruntergeladen.", false);
    } catch (e) {
      meldung(e.message || "Der Download ist fehlgeschlagen.", true);
    }
  });

  function jsonOeffnen() {
    if (
      stand &&
      !window.confirm(
        "Die aktuellen Daten werden durch die gewählte Datei ersetzt. Fortfahren?"
      )
    ) {
      return;
    }
    if (
      !stand &&
      kopieUngueltig &&
      !window.confirm(
        "Die ungültige Arbeitskopie wird durch die gewählte Datei ersetzt. Fortfahren?"
      )
    ) {
      return;
    }
    S.dateiOeffnen()
      .then(function (ergebnis) {
        stand = ergebnis.stand;
        gewaehltId = stand.ichId;
        kopieUngueltig = false;
        graphBereit = false;
        return S.speichern(stand).then(function (speicher) {
          zeichnen();
          if (!speicher.ok) {
            meldung(
              "Die Datei ist geladen. Das Speichern im Browser ist fehlgeschlagen. " +
                speicher.fehler,
              true
            );
            return;
          }
          meldung("Die Datei " + ergebnis.name + " ist geladen.", false);
        });
      })
      .catch(function (e) {
        if (e && e.name === "AbortError") {
          return;
        }
        meldung(
          e.message ||
            "Die Datei ist ungültig. Die aktuellen Daten bleiben erhalten.",
          true
        );
      });
  }

  el("json-oeffnen").addEventListener("click", jsonOeffnen);
  el("rettung-json-oeffnen").addEventListener("click", jsonOeffnen);
  el("rettung-neu").addEventListener("click", function () {
    if (
      !window.confirm(
        "Die ungültige Arbeitskopie wird ersetzt. Neu einrichten?"
      )
    ) {
      return;
    }
    kopieUngueltig = false;
    zeichnen();
  });

  S.starten().then(function (start) {
    stand = start.stand;
    kopieUngueltig = Boolean(start.kopieUngueltig);
    if (stand) {
      gewaehltId = stand.ichId;
    }
    zeichnen();
    if (start.ladeFehler) {
      meldung(start.ladeFehler, true);
    }
  });
})();
