(function (global) {
  "use strict";

  var SCHLUESSEL = "personennetz.arbeitskopie";
  var DATEINAME = "personennetz.json";

  function modell() {
    return global.PersonennetzModell;
  }

  function arbeitskopieLesen() {
    var roh = global.localStorage.getItem(SCHLUESSEL);
    if (!roh) {
      return null;
    }
    return modell().ausJson(roh);
  }

  function arbeitskopieSchreiben(stand) {
    global.localStorage.setItem(SCHLUESSEL, modell().alsJson(stand));
  }

  function pickerTypen() {
    return [
      {
        description: "JSON-Datei",
        accept: { "application/json": [".json"] },
      },
    ];
  }

  function speichern(stand) {
    try {
      arbeitskopieSchreiben(stand);
      return Promise.resolve({ ok: true, browser: true });
    } catch (fehler) {
      return Promise.resolve({
        ok: false,
        browser: false,
        fehler:
          (fehler && fehler.message) ||
          "Das Speichern im Browser ist fehlgeschlagen.",
      });
    }
  }

  function herunterladen(stand) {
    var blob = new global.Blob([modell().alsJson(stand)], {
      type: "application/json",
    });
    var url = global.URL.createObjectURL(blob);
    var link = global.document.createElement("a");
    link.href = url;
    link.download = DATEINAME;
    link.hidden = true;
    global.document.body.appendChild(link);
    link.click();
    global.document.body.removeChild(link);
    global.setTimeout(function () {
      global.URL.revokeObjectURL(url);
    }, 1000);
    return DATEINAME;
  }

  function dateiOeffnen() {
    if (typeof global.showOpenFilePicker !== "function") {
      return Promise.reject(
        new Error("Chrome kann hier keine gespeicherte Datei laden.")
      );
    }
    return global
      .showOpenFilePicker({
        multiple: false,
        types: pickerTypen(),
      })
      .then(function (handles) {
        var handle = handles[0];
        return handle.queryPermission({ mode: "read" }).then(function (recht) {
          if (recht === "granted") {
            return true;
          }
          return handle.requestPermission({ mode: "read" }).then(function (neu) {
            return neu === "granted";
          });
        }).then(function (erlaubt) {
          if (!erlaubt) {
            throw new Error("Die Datei darf nicht gelesen werden.");
          }
          return handle.getFile().then(function (datei) {
            return datei.text().then(function (text) {
              return { stand: modell().ausJson(text), name: handle.name };
            });
          });
        });
      });
  }

  function starten() {
    var stand = null;
    var ladeFehler = "";
    var kopieUngueltig = false;
    try {
      stand = arbeitskopieLesen();
    } catch (e) {
      ladeFehler =
        "Die gespeicherte Arbeitskopie im Browser ist ungültig. Die bisherigen Daten bleiben erhalten, bis du eine gespeicherte Datei lädst oder die Neueinrichtung bestätigst.";
      stand = null;
      kopieUngueltig = true;
    }
    return Promise.resolve({
      stand: stand,
      ladeFehler: ladeFehler,
      kopieUngueltig: kopieUngueltig,
    });
  }

  global.PersonennetzSpeicher = {
    starten: starten,
    speichern: speichern,
    herunterladen: herunterladen,
    dateiOeffnen: dateiOeffnen,
    arbeitskopieLesen: arbeitskopieLesen,
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
