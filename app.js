// Gemeinsamer Code für alle Seiten. Welche Netzentgelte eine Seite zeigt, steht in
// <body data-netz="swn"> (eine Netzgesellschaft) oder data-netz="swn,nergie" (mit Umschalter).
(() => {
  "use strict";
  const TZ = "Europe/Berlin";

  // ---------- Netzentgelte je Netzbetreiber ----------
  // Arbeitspreise netto ct/kWh. m3: Zeitfenster für § 14a Modul 3 in Stunden (Dezimal, Ende exklusiv), sonst Standard.
  // quarters: Quartale, in denen HT/NT gelten (sonst ganztägig Standard). gp: Grundpreis Netz €/a netto.
  // Fehlt ein Jahr, gilt das letzte bekannte Jahr und die Seite zeigt eine ⚠-Warnung.
  // gv: Grundversorgungstarif des örtlichen Grundversorgers (Linie im Diagramm), ap = Arbeitspreis brutto ct/kWh,
  // gp = Grundpreis brutto €/a (nicht in der Linie enthalten).
  const NETZ_PROFILES = {
    swn: {
      name: "Stadtwerke Neustadt a. d. Aisch", short: "Stadtwerke Neustadt", page: "index.html",
      years: {
        2026: { st: 12.92, ht: 16.46, nt: 5.17, gp: 0, src: "Preisblatt 2026" },
        2027: { st: 12.01, ht: 15.31, nt: 4.81, gp: 0, src: "vorläufiges Preisblatt 2027" },
      },
      m3: { ht: [[9, 13], [16, 19]], nt: [[0, 6], [23, 24]], quarters: [1, 2, 3, 4], text: "Hochtarif 09–13 & 16–19 Uhr, Niedrigtarif 23–06 Uhr, sonst Standard" },
      kaNote: "Preisblatt 4 (Sondervertrag 0,11; Schwachlast 0,61)",
      gpText: "Grundpreis dort 0 €/Jahr",
      srcLinks: [],
      gv: {
        name: "Grundversorgung Stadtwerke Neustadt a. d. Aisch", short: "Grundversorgung NeuStadtWerke",
        years: {
          2026: { ap: 39.97, gp: 120, src: "Eintarif, gültig ab 01.01.2026" },
          2027: { ap: 39.97, gp: 120, src: "Eintarif, Preisblatt ab 01.01.2027, unverändert" },
        },
        missingNote: "Grundversorgungspreise für dieses Jahr noch nicht gefunden, bis dahin gilt der letzte bekannte Preis",
        link: { label: "Stadtwerke Neustadt a. d. Aisch, Preisblatt Grundversorgung Strom", url: "https://www.neustadtwerke.de/data/Mediacenter-Datenarchiv/Dateien_Service/Tarife_Strom/STROM_GrundV_ET_PRB.pdf" },
      },
    },
    nergie: {
      name: "N-ERGIE Netz GmbH", short: "N-ERGIE Netz", page: "n-ergie.html",
      years: {
        2026: { st: 5.96, ht: 11.77, nt: 2.38, gp: 95, src: "Preisblatt 2026, Stand 16.12.2025 (Preisblätter 2 und 6a)" },
      },
      missingNote: "Preisblatt 2027 der N-ERGIE Netz noch nicht gefunden, bis dahin gelten hier die Werte von 2026",
      m3: { ht: [[18, 21]], nt: [[0, 6], [12, 14.25], [23, 24]], quarters: [1, 2, 3, 4], text: "Hochtarif 18–21 Uhr, Niedrigtarif 23–06 & 12:00–14:15 Uhr, sonst Standard" },
      kaNote: "N-ERGIE Netz Preisblatt 7, Gemeinde bis 25.000 Einw. (Sondervertrag 0,11; Schwachlast 0,61)",
      gpText: "dazu Grundbetrag 95 €/Jahr netto (113,05 € brutto), der im kWh-Preis nicht enthalten ist",
      srcLinks: [{ label: "N-ERGIE Netz, Preisblätter Netzentgelte Strom 2026", url: "https://www.n-ergie-netz.de/public/remotemedien/media/nng/produkte_und_dienstleistungen_2/netzentgelte_1/netzentgelte_strom/ne_strom_2026_end/N_Preisblatt_Gesamt_2026_end.pdf" }],
      gv: {
        name: "Grundversorgung N-ERGIE (STROM STANDARD)", short: "Grundversorgung N-ERGIE",
        years: {
          2026: { ap: 32.81, gp: 182.13, src: "STROM STANDARD ab ca. 1.400 kWh/Jahr, bis 31.12.2026; bis 1.400 kWh/Jahr 35,16 ct/kWh und 148,93 €/Jahr" },
          2027: { ap: 37.57, gp: 194.03, src: "STROM STANDARD ab ca. 1.400 kWh/Jahr, ab 01.01.2027; bis 1.400 kWh/Jahr 39,92 ct/kWh und 160,83 €/Jahr" },
        },
        missingNote: "Grundversorgungspreise für dieses Jahr noch nicht gefunden, bis dahin gilt der letzte bekannte Preis",
        link: { label: "N-ERGIE, Preistabelle Strom (Grundversorgung STROM STANDARD)", url: "https://www.n-ergie.de/public/remotemedien/media/n_ergie_uploads/Preistabelle_Strom.pdf" },
      },
    },
  };
  const PROFILE_KEYS = (document.body.dataset.netz || "swn").split(",").map(s => s.trim()).filter(k => NETZ_PROFILES[k]);
  if (!PROFILE_KEYS.length) PROFILE_KEYS.push("swn");
  let profileKey = PROFILE_KEYS[0];
  try { const p = localStorage.getItem("dapNetzProfil"); if (PROFILE_KEYS.length > 1 && PROFILE_KEYS.includes(p)) profileKey = p; } catch (e) {}
  const profile = () => NETZ_PROFILES[profileKey];

  // <body data-view="historie">: Seite mit den letzten 30 Tagen statt heute/morgen
  const HIST = document.body.dataset.view === "historie", HIST_DAYS = 30;
  const HIST_HTML = `
  <section class="kpis" id="kpis"></section>

  <div class="card" id="histCard">
    <h2>Tagespreise der letzten ${HIST_DAYS} Tage</h2>
    <div class="meta" id="histMeta"></div>
    <div class="chart" id="chartHist"></div>
    <div class="legend">
      <span><i class="sw" style="background:color-mix(in srgb, var(--accent) 22%, transparent)"></i>Spanne Minimum bis Maximum</span>
      <span><i class="sw" style="background:var(--accent);height:3px"></i>Tagesdurchschnitt</span>
      <span id="gvLegend" hidden><i class="sw gvsw"></i><span id="gvLegendText"></span></span>
      <button id="gvToggle" class="gvbtn" aria-pressed="true">Grundversorgung einblenden</button>
    </div>
    <div class="gvnote" id="gvNote" hidden></div>
  </div>

  <div class="card" id="dayCard">
    <div style="display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap">
      <h2 id="dayTitle">Tagesverlauf</h2>
      <div class="seg" role="group" aria-label="Tag wechseln">
        <button id="dayPrev" title="Vorheriger Tag (Pfeiltaste links)">◀ Vortag</button>
        <button id="dayNext" title="Nächster Tag (Pfeiltaste rechts)">Folgetag ▶</button>
      </div>
    </div>
    <div class="meta" id="dayMeta"></div>
    <div class="chart" id="chartDay"></div>
  </div>

  <div class="card" id="daysCard">
    <h2>Alle Tage</h2>
    <div class="meta">Klick auf eine Zeile zeigt den Tagesverlauf oben</div>
    <div id="daysTable" style="max-height:520px;overflow:auto"></div>
  </div>
`;
  const MAIN_HTML = `
  <section class="kpis" id="kpis"></section>

  <div class="card" id="combined">
    <h2>Verlauf heute &amp; morgen</h2>
    <div class="meta" id="combinedMeta"></div>
    <div class="chart" id="chartAll"></div>
    <div class="legend">
      <span><i class="sw" style="background:var(--low)"></i>günstiges Drittel</span>
      <span><i class="sw" style="background:var(--mid)"></i>mittleres Drittel</span>
      <span><i class="sw" style="background:var(--high)"></i>teures Drittel</span>
      <span><i class="sw" style="background:var(--neg)"></i>negativ</span>
      <span><i class="sw" style="background:var(--now);width:2px"></i>jetzt</span>
      <span id="gvLegend" hidden><i class="sw gvsw"></i><span id="gvLegendText"></span></span>
      <button id="gvToggle" class="gvbtn" aria-pressed="true">Grundversorgung einblenden</button>
    </div>
    <div class="gvnote" id="gvNote" hidden></div>
  </div>

  <div class="grid2">
    <div class="card" id="cheapCard">
      <h2>Günstigste Zeitfenster</h2>
      <div class="meta">Zusammenhängende Blöcke ab jetzt, Durchschnittspreis</div>
      <div id="cheap"></div>
    </div>
    <div class="card" id="hourCard">
      <h2>Viertelstundenwerte</h2>
      <div class="meta" id="hourMeta">15-Minuten-Werte</div>
      <div class="seg" id="daySeg" style="margin-bottom:8px">
        <button data-day="0" class="on">Heute</button>
        <button data-day="1">Morgen</button>
      </div>
      <div id="hourTable" style="max-height:420px;overflow:auto"></div>
    </div>
  </div>
`;
  document.getElementById("app").innerHTML = `
  <header>
    <div>
      <h1>Day-Ahead-Strompreise</h1>
      <div class="sub" id="subtitle">Heute und morgen · EPEX Spot Day-Ahead-Auktion</div>
      <nav class="pages" aria-label="Seiten">
        <a href="index.html">Stadtwerke Neustadt</a>
        <a href="n-ergie.html">N-ERGIE Netz</a>
        <a href="vergleich.html">Umschalter</a>
        <a href="historie.html">Historie 30 Tage</a>
      </nav>
    </div>
    <div class="controls">
      <div class="seg" id="profSeg" role="group" aria-label="Netzbetreiber" hidden>
        ${PROFILE_KEYS.map(k => `<button data-prof="${k}">${NETZ_PROFILES[k].short}</button>`).join("")}
      </div>
      <div class="seg" id="modeSeg" role="group" aria-label="Preisart">
        <button data-mode="spot">Börse</button>
        <button data-mode="end" class="on">Endpreis 91413</button>
      </div>
      <div class="seg" id="netzSegTop" role="group" aria-label="Netzentgelt-Modell" title="Netzentgelt: Standard oder § 14a Modul 3 (zeitvariabel)">
        <button data-netz="std" class="on">Standard</button>
        <button data-netz="m3">§ 14a Modul 3</button>
      </div>
      <div class="seg" id="unitSeg" role="group" aria-label="Einheit">
        <button data-unit="ct" class="on">ct/kWh</button>
        <button data-unit="mwh">€/MWh</button>
      </div>
      <button id="refresh" title="Jetzt neu laden">↻ Aktualisieren</button>
    </div>
  </header>

  <div class="status"><span class="dot" id="dot"></span><span id="statusText">Lade Daten …</span></div>
  <div class="alert" id="wfAlert" role="alert" hidden></div>

${HIST ? HIST_HTML : MAIN_HTML}

  <div class="card" id="partsCard">
    <h2>Preisbestandteile Endpreis (PLZ 91413, Haushalt)</h2>
    <div class="meta" id="partsMeta"></div>
    <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:8px">
      <span class="sub">Netzentgelt:</span>
      <div class="seg" id="netzSeg" role="group" aria-label="Netzentgelt-Modell">
        <button data-netz="std" class="on">Standard</button>
        <button data-netz="m3">§ 14a Modul 3 (zeitvariabel)</button>
      </div>
    </div>
    <div id="parts"></div>
    <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">
      <button id="partsReset">Auf Standardwerte zurücksetzen</button>
    </div>
  </div>

  <footer>
    Gebotszone Deutschland/Luxemburg (DE-LU). Datenquelle: <a href="https://www.smard.de" target="_blank" rel="noopener">Bundesnetzagentur | SMARD.de</a>, Lizenz CC BY 4.0;
    Ausweichquelle: <a href="https://www.energy-charts.info" target="_blank" rel="noopener">Energy-Charts (Fraunhofer ISE)</a>, Lizenz CC BY 4.0.
    Im Modus „Börse“ reine Börsenpreise, im Modus „Endpreis“ inkl. Netzentgelt, Abgaben, Umlagen, Stromsteuer und MwSt (ohne Grundpreis und ohne Aufschlag des Stromlieferanten, sofern nicht eingetragen). Zeiten in Europe/Berlin.
    ${HIST ? `Die Historie zeigt die letzten ${HIST_DAYS} Tage bis heute (morgen, sobald veröffentlicht) und wird stündlich neu geladen. Endpreise werden für jeden Tag mit den Netzentgelten, Abgaben und dem Grundversorgungspreis des jeweiligen Jahres berechnet; selbst eingetragene Werte gelten für den ganzen Zeitraum. Tagesdurchschnitt = einfacher Mittelwert aller Viertelstunden (nicht verbrauchsgewichtet).` : "Die Seite holt alle 15 Minuten neue Daten. Solange die Preise für morgen fehlen (Auktionsergebnis ca. 12:45–13:00 Uhr), fragt sie alle 5 Minuten nach."}
    <span id="netzSrc"></span>
  </footer>`;
  {
    const here = location.pathname.split("/").pop() || "index.html";
    for (const a of document.querySelectorAll("nav.pages a")) if (a.getAttribute("href") === here) a.setAttribute("aria-current", "page");
  }

  const state = { unit: "ct", mode: "end", netz: "std", gv: true, day: 0, sel: null, raw: [], points: [], source: "", fetchedAt: null, error: null, step: 900 };
  // Abgaben, Steuern und Umlagen pro Jahr, netto ct/kWh (Haushalt, < 1 GWh/a). u = unsicher (Begründung)
  const PART_LABELS = [
    { k: "ka", label: "Konzessionsabgabe (Tarifkunde, Gemeinde bis 25.000 Einw.)" },
    { k: "stromsteuer", label: "Stromsteuer" },
    { k: "nev19", label: "Aufschlag für besondere Netznutzung (§ 19 StromNEV)" },
    { k: "offshore", label: "Offshore-Netzumlage" },
    { k: "kwkg", label: "KWKG-Umlage" },
  ];
  const ABGABEN = {
    2026: {
      ka: { v: 1.32, note: "Preisblatt 4 (Sondervertrag 0,11; Schwachlast 0,61)" },
      stromsteuer: { v: 2.05, note: "Regelsatz" },
      nev19: { v: 1.559, note: "Kategorie A′, ÜNB-Veröffentlichung 2026" },
      offshore: { v: 0.941, note: "ÜNB-Veröffentlichung 2026" },
      kwkg: { v: 0.446, note: "ÜNB-Veröffentlichung 2026" },
    },
    2027: {
      ka: { v: 1.32, note: "Höchstbetrag KAV, unverändert", u: "Preisblatt 2027 des Netzbetreibers noch nicht geprüft" },
      stromsteuer: { v: 0.1, note: "gesenkt auf EU-Mindestsatz (1 €/MWh), nur 2027", u: "Bundestag 27.11.2026 beschlossen, Bundesrat steht noch aus" },
      nev19: { v: 2.027, note: "Kategorie A′, ÜNB-Veröffentlichung 26.10.2026", u: "unter Vorbehalt des Bundeszuschusses zu den Übertragungsnetzentgelten" },
      offshore: { v: 1.143, note: "ÜNB-Veröffentlichung 26.10.2026" },
      kwkg: { v: 0.451, note: "ÜNB-Veröffentlichung 26.10.2026" },
    },
  };
  const abgYear = (y) => ABGABEN[y] || ABGABEN[Math.max(...Object.keys(ABGABEN).map(Number).filter(k => k <= y))] || ABGABEN[2026];
  const LIEFERANT_DEFAULT = 0;
  const VAT_DEFAULT = 19;
  // ovr: vom Nutzer geänderte Werte (gelten für alle Jahre); sonst Jahreswert aus ABGABEN
  let ovr = {}, lieferant = LIEFERANT_DEFAULT, vat = VAT_DEFAULT;
  try {
    const s = JSON.parse(localStorage.getItem("dapPrefs") || "{}");
    if (s.unit) state.unit = s.unit; if (s.mode) state.mode = s.mode; if (s.netz) state.netz = s.netz; if (typeof s.gv === "boolean") state.gv = s.gv;
    if (s.ovr) { for (const x of PART_LABELS) if (typeof s.ovr[x.k] === "number") ovr[x.k] = s.ovr[x.k]; }
    else if (s.parts) for (const x of PART_LABELS) { // altes Format: nur echte Abweichungen von 2026 übernehmen
      const v = s.parts[x.k]; if (typeof v === "number" && Math.abs(v - ABGABEN[2026][x.k].v) > 1e-9) ovr[x.k] = v;
    }
    if (typeof s.lieferant === "number") lieferant = s.lieferant; else if (s.parts && typeof s.parts.lieferant === "number") lieferant = s.parts.lieferant;
    if (typeof s.vat === "number") vat = s.vat;
  } catch (e) {}
  const partVal = (k, y) => typeof ovr[k] === "number" ? ovr[k] : abgYear(y)[k].v;
  // Netzentgelt des gewählten Netzbetreibers für ein Jahr; fehlt es, letztes bekanntes Jahr mit Hinweis
  function netzYearNum(y) {
    const P = profile().years;
    if (P[y]) return { ...P[y], year: y };
    const ks = Object.keys(P).map(Number).sort((a, b) => a - b);
    const k = ks.filter(x => x <= y).pop() ?? ks[0];
    return { ...P[k], year: k, missing: y > k ? (profile().missingNote || `Preisblatt ${y} fehlt, Werte von ${k}`) : null };
  }
  const netzYear = (date) => netzYearNum(+date.slice(0, 4));
  // Grundversorgungstarif für ein Jahr; fehlt es, letztes bekanntes Jahr mit Hinweis
  function gvYearNum(y) {
    const G = profile().gv; if (!G) return null;
    if (G.years[y]) return { ...G.years[y], year: y };
    const ks = Object.keys(G.years).map(Number).sort((a, b) => a - b);
    const k = ks.filter(x => x <= y).pop() ?? ks[0];
    return { ...G.years[k], year: k, missing: y > k ? G.missingNote : null };
  }
  const gvShown = () => state.gv && state.mode === "end" && !!profile().gv;
  const gvOf = (t) => gvYearNum(yearOf(t)).ap * 10; // €/MWh brutto
  // Modul 3: Tarifstufe aus den Zeitfenstern des Netzbetreibers
  function netzStufe(h, m, month) {
    const z = profile().m3, x = h + m / 60;
    if (!z.quarters.includes(Math.floor((month - 1) / 3) + 1)) return "st";
    const inW = (ws) => ws.some(([a, b]) => x >= a && x < b);
    return inW(z.ht) ? "ht" : inW(z.nt) ? "nt" : "st";
  }
  function netzCt(t) { const b = berlin(t), y = netzYear(b.date); return state.netz === "m3" ? y[netzStufe(b.h, b.m, +b.date.slice(5, 7))] : y.st; }
  const yearOf = (t) => +berlin(t).date.slice(0, 4);
  const addCt = (t) => { const y = yearOf(t); return PART_LABELS.reduce((a, x) => a + (+partVal(x.k, y) || 0), 0) + (+lieferant || 0); };
  const priceOf = (spot, t) => state.mode === "end" ? (spot / 10 + netzCt(t) + addCt(t)) * (1 + vat / 100) * 10 : spot; // €/MWh
  function applyMode() { state.points = state.raw.map(x => ({ ...x, p: priceOf(x.spot, x.t) })); }

  const $ = (id) => document.getElementById(id);
  const fmtParts = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  function berlin(ts) { // ts in ms
    const p = {}; for (const x of fmtParts.formatToParts(new Date(ts))) p[x.type] = x.value;
    return { date: `${p.year}-${p.month}-${p.day}`, h: +p.hour, m: +p.minute };
  }
  const hm = (ts) => { const b = berlin(ts); return String(b.h).padStart(2, "0") + ":" + String(b.m).padStart(2, "0"); };
  const dayLabel = new Intl.DateTimeFormat("de-DE", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" });
  const clock = new Intl.DateTimeFormat("de-DE", { timeZone: TZ, hour: "2-digit", minute: "2-digit", second: "2-digit" });
  function addDays(dateStr, n) { const d = new Date(dateStr + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }

  const conv = (eurMwh) => state.unit === "ct" ? eurMwh / 10 : eurMwh;
  const unitLabel = () => state.unit === "ct" ? "ct/kWh" : "€/MWh";
  const nf = () => new Intl.NumberFormat("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmt = (eurMwh) => eurMwh == null || isNaN(eurMwh) ? "–" : nf().format(conv(eurMwh));

  // ---------- Daten laden ----------
  // Nur Gebotszone Deutschland/Luxemburg (DE-LU).
  async function fetchEnergyCharts(d0, d3) {
    const url = `https://api.energy-charts.info/price?bzn=DE-LU&start=${d0}&end=${d3}`;
    const r = await fetch(url, { cache: "no-store" });
    if (!r.ok) throw new Error("Energy-Charts HTTP " + r.status);
    const j = await r.json();
    const ts = j.unix_seconds || [], pr = j.price || [];
    const pts = [];
    for (let i = 0; i < ts.length; i++) if (pr[i] != null && !isNaN(pr[i])) pts.push({ t: ts[i] * 1000, p: +pr[i] });
    if (!pts.length) throw new Error("Energy-Charts: keine Werte");
    return { pts, source: "Energy-Charts" };
  }
  // SMARD (Bundesnetzagentur): Filter 4169 = Großhandelspreis DE/LU, Wochendateien ab Montag 0 Uhr.
  async function fetchSmard(startMs, endMs) {
    const base = "https://www.smard.de/app/chart_data/4169/DE-LU";
    const ir = await fetch(`${base}/index_quarterhour.json`, { cache: "no-store" });
    if (!ir.ok) throw new Error("SMARD HTTP " + ir.status);
    const weeks = ((await ir.json()).timestamps || []).filter(w => w < endMs && w + 8 * 864e5 > startMs);
    const files = await Promise.all(weeks.map(async w => {
      const r = await fetch(`${base}/4169_DE-LU_quarterhour_${w}.json`, { cache: "no-store" });
      if (!r.ok) throw new Error("SMARD HTTP " + r.status);
      return r.json();
    }));
    const pts = [];
    for (const f of files) for (const [t, p] of f.series || []) if (p != null && t >= startMs && t < endMs) pts.push({ t, p: +p });
    if (!pts.length) throw new Error("SMARD: keine Werte");
    return { pts, source: "SMARD" };
  }

  function todayStr() { return berlin(Date.now()).date; }

  async function load() {
    setStatus("Lade Daten …", "warn", false);
    if (HIST) return loadHist();
    const today = todayStr(), tomorrow = addDays(today, 1);
    const d0 = addDays(today, -1), d3 = addDays(today, 3); // großzügig, dann nach Berliner Datum filtern
    const ms0 = Date.parse(d0 + "T00:00:00Z"), ms3 = Date.parse(d3 + "T00:00:00Z");
    const direct = [() => fetchSmard(ms0, ms3), () => fetchEnergyCharts(d0, d3)];
    let res = null, errs = [];
    try {
      const r = await fetch("prices.json?t=" + Date.now(), { cache: "no-store" });
      if (!r.ok) throw new Error("prices.json HTTP " + r.status);
      const j = await r.json(), pts = [];
      for (let i = 0; i < (j.unix_seconds || []).length; i++) if (j.price[i] != null) pts.push({ t: j.unix_seconds[i] * 1000, p: +j.price[i] });
      if (!pts.some(x => berlin(x.t).date === today)) throw new Error("prices.json enthält keine Werte für heute");
      res = { pts, source: j.source || "Energy-Charts", dataAt: j.fetched ? Date.parse(j.fetched) : null };
    } catch (e) { errs.push(e.message); }
    // prices.json hat heute, aber (noch) nicht morgen: ab 13 Uhr direkt nachladen,
    // weil der Workflow oft erst Stunden nach der Auktion läuft.
    const nowB = berlin(Date.now());
    if (res && nowB.h >= 13 && !res.pts.some(x => berlin(x.t).date === tomorrow)) {
      for (const get of direct) {
        try {
          const live = await get();
          if (live.pts.some(x => berlin(x.t).date === tomorrow)) { res = live; break; }
        } catch (e) { /* prices.json bleibt gültig */ }
      }
    }
    for (const get of direct) {
      if (res) break;
      try { res = await get(); res.stale = "prices.json veraltet oder nicht erreichbar"; }
      catch (e) { errs.push(e.message); }
    }
    if (!res) { state.error = errs.join(" · "); setStatus("Laden fehlgeschlagen: " + state.error, "err", false); render(); scheduleNext(); return; }

    setRaw(res.pts, d => d === today || d === tomorrow);
    state.dataAt = res.dataAt || null; state.source = res.source; state.stale = res.stale || null; state.fetchedAt = Date.now(); state.error = null;
    render(); scheduleNext();
  }

  function setRaw(pts, keepDay) {
    pts.sort((a, b) => a.t - b.t);
    // Auflösung bestimmen (15 min oder 60 min)
    const diffs = []; for (let i = 1; i < pts.length; i++) diffs.push(pts[i].t - pts[i - 1].t);
    diffs.sort((a, b) => a - b);
    const step = diffs.length ? diffs[Math.floor(diffs.length / 2)] : 3600000;
    state.step = step;
    state.raw = pts
      .map(x => ({ t: x.t, e: x.t + step, p: x.p, d: berlin(x.t).date }))
      .filter(x => keepDay(x.d))
      .map(x => ({ ...x, spot: x.p }));
    applyMode();
  }
  // Historie: direkt bei SMARD (Wochendateien), Rückfall Energy-Charts; prices.json enthält nur drei Tage
  async function loadHist() {
    const today = todayStr(), first = addDays(today, 1 - HIST_DAYS), tomorrow = addDays(today, 1);
    const d0 = addDays(first, -1), d3 = addDays(today, 3);
    const ms0 = Date.parse(d0 + "T00:00:00Z"), ms3 = Date.parse(d3 + "T00:00:00Z");
    let res = null; const errs = [];
    for (const get of [() => fetchSmard(ms0, ms3), () => fetchEnergyCharts(d0, d3)]) {
      try { res = await get(); break; } catch (e) { errs.push(e.message); }
    }
    if (!res) { state.error = errs.join(" · "); setStatus("Laden fehlgeschlagen: " + state.error, "err", false); render(); scheduleNext(); return; }
    setRaw(res.pts, d => d >= first && d <= tomorrow);
    state.dataAt = null; state.source = res.source; state.stale = null; state.fetchedAt = Date.now(); state.error = null;
    render(); scheduleNext();
  }

  let timer = null;
  function scheduleNext() {
    clearTimeout(timer);
    const hasTomorrow = state.points.some(x => x.d === addDays(todayStr(), 1));
    const b = berlin(Date.now());
    const waitingForTomorrow = !hasTomorrow && (b.h > 12 || (b.h === 12 && b.m >= 30));
    const ms = state.error ? 2 * 60e3 : waitingForTomorrow ? (HIST ? 15 : 5) * 60e3 : (HIST ? 60 : 15) * 60e3;
    timer = setTimeout(load, ms);
    state.nextAt = Date.now() + ms;
  }

  // ---------- Kennzahlen ----------
  function stats(pts) {
    if (!pts.length) return null;
    let min = pts[0], max = pts[0], sum = 0;
    for (const x of pts) { if (x.p < min.p) min = x; if (x.p > max.p) max = x; sum += x.p; }
    return { min, max, avg: sum / pts.length, n: pts.length };
  }
  function cheapestBlock(pts, durMs) {
    const k = Math.max(1, Math.round(durMs / state.step));
    if (pts.length < k) return null;
    let best = null;
    for (let i = 0; i + k <= pts.length; i++) {
      if (pts[i + k - 1].t - pts[i].t !== (k - 1) * state.step) continue; // nur lückenlos
      let s = 0; for (let j = i; j < i + k; j++) s += pts[j].p;
      const avg = s / k;
      if (!best || avg < best.avg) best = { start: pts[i].t, end: pts[i + k - 1].e, avg };
    }
    return best;
  }

  // ---------- Darstellung ----------
  function setStatus(text, cls, live) {
    $("statusText").textContent = text;
    $("dot").className = "dot" + (cls ? " " + cls : "") + (live ? " live" : "");
  }
  function statusLine() {
    if (state.error || !state.fetchedAt) return;
    const t = new Date(state.fetchedAt).toLocaleTimeString("de-DE", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });
    const mins = Math.max(0, Math.round((state.nextAt - Date.now()) / 60000));
    const res = state.step <= 15 * 60e3 ? "15-Minuten-Auflösung" : "Stundenauflösung";
    setStatus(`Live · ${clock.format(new Date())} · Quelle ${state.source} (${res})${state.dataAt ? ` · Datenstand ${new Date(state.dataAt).toLocaleTimeString("de-DE", { timeZone: TZ, hour: "2-digit", minute: "2-digit" })} Uhr` : ""} · geladen ${t} Uhr · nächste Abfrage in ${mins} min${state.stale ? ` · Hinweis: ${state.stale}, Werte direkt abgerufen` : ""}`, state.stale ? "warn" : "", true);
  }

  function kpi(label, val, note, hero) {
    const d = document.createElement("div"); d.className = "kpi" + (hero ? " hero" : "");
    const l = document.createElement("div"); l.className = "l"; l.textContent = label;
    const v = document.createElement("div"); v.className = "v"; v.textContent = val;
    const u = document.createElement("small"); u.textContent = val === "–" ? "" : unitLabel(); v.appendChild(u);
    const n = document.createElement("div"); n.className = "n"; n.textContent = note || " ";
    d.append(l, v, n); return d;
  }

  function render() {
    if (HIST) return renderHist();
    const today = todayStr(), tomorrow = addDays(today, 1);
    const pT = state.points.filter(x => x.d === today), pM = state.points.filter(x => x.d === tomorrow);
    const now = Date.now();
    const cur = state.points.find(x => x.t <= now && now < x.e);
    const sT = stats(pT), sM = stats(pM);
    $("subtitle").textContent = `${dayLabel.format(new Date())} und ${dayLabel.format(new Date(Date.parse(tomorrow + "T12:00:00Z")))} · Gebotszone Deutschland/Luxemburg · ${state.mode === "end" ? `Endpreis brutto PLZ 91413, Netzentgelt ${profile().short}${state.netz === "m3" ? " § 14a Modul 3" : " (ohne Messstellenbetrieb)"}` : "reiner Börsenpreis netto"}`;

    const k = $("kpis"); k.replaceChildren();
    k.append(kpi("Aktueller Preis", cur ? fmt(cur.p) : "–", cur ? `${hm(cur.t)}–${hm(cur.e)} Uhr${state.mode === "end" ? ` · Börse ${fmt(cur.spot)}` : ""}` : "kein Wert für jetzt", true));
    k.append(kpi("Ø heute", sT ? fmt(sT.avg) : "–", sT ? `Min ${fmt(sT.min.p)} (${hm(sT.min.t)}) · Max ${fmt(sT.max.p)} (${hm(sT.max.t)})` : ""));
    k.append(kpi("Ø morgen", sM ? fmt(sM.avg) : "–", sM ? `Min ${fmt(sM.min.p)} (${hm(sM.min.t)}) · Max ${fmt(sM.max.p)} (${hm(sM.max.t)})` : "noch nicht veröffentlicht (ca. 13 Uhr)"));
    let delta = "–", dn = "";
    if (sT && sM) { const d = sM.avg - sT.avg; delta = (d > 0 ? "+" : "") + fmt(d); dn = `${d >= 0 ? "+" : ""}${new Intl.NumberFormat("de-DE", { maximumFractionDigits: 1 }).format(d / Math.abs(sT.avg || 1) * 100)} % ggü. heute`; }
    k.append(kpi("Morgen vs. heute (Ø)", delta, dn));

    $("combinedMeta").textContent = state.error && !state.points.length ? "" :
      `${state.points.length} Werte · ${unitLabel()} · Spanne ${fmt(Math.min(...state.points.map(x => x.p)))} bis ${fmt(Math.max(...state.points.map(x => x.p)))}`;
    renderGv(today, tomorrow);
    drawChart($("chartAll"), state.points, today);
    renderCheap(now);
    renderHours(state.day === 0 ? pT : pM, state.day === 0 ? "heute" : "morgen");
    statusLine();
  }

  // ---------- Historie (historie.html) ----------
  const shortDay = new Intl.DateTimeFormat("de-DE", { timeZone: "UTC", weekday: "short", day: "2-digit", month: "2-digit" });
  const dateMs = (d) => Date.parse(d + "T12:00:00Z");
  function histDays() {
    const by = new Map();
    for (const x of state.points) { if (!by.has(x.d)) by.set(x.d, []); by.get(x.d).push(x); }
    return [...by.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([d, pts]) => {
      const s = stats(pts);
      return { d, pts, ...s, spot: pts.reduce((a, x) => a + x.spot, 0) / pts.length, gv: gvShown() ? gvOf(pts[0].t) : null };
    });
  }
  function renderHist() {
    const today = todayStr(), tomorrow = addDays(today, 1), first = addDays(today, 1 - HIST_DAYS);
    const dayName = (d) => d === today ? "Heute" : d === tomorrow ? "Morgen" : shortDay.format(new Date(dateMs(d)));
    const fmtDate = (d) => new Intl.DateTimeFormat("de-DE", { timeZone: "UTC", day: "numeric", month: "long" }).format(new Date(dateMs(d)));
    $("subtitle").textContent = `${fmtDate(first)} bis ${fmtDate(today)} · Gebotszone Deutschland/Luxemburg · ${state.mode === "end" ? `Endpreis brutto PLZ 91413, Netzentgelt ${profile().short}${state.netz === "m3" ? " § 14a Modul 3" : " (ohne Messstellenbetrieb)"}` : "reiner Börsenpreis netto"}`;
    const days = histDays(), past = days.filter(x => x.d <= today);
    if (!state.sel || !days.some(x => x.d === state.sel)) state.sel = days.some(x => x.d === today) ? today : (days[days.length - 1] || {}).d || null;

    const k = $("kpis"); k.replaceChildren();
    if (past.length) {
      const all = past.flatMap(x => x.pts), avg = all.reduce((a, x) => a + x.p, 0) / all.length;
      const lo = past.reduce((a, x) => x.avg < a.avg ? x : a), hi = past.reduce((a, x) => x.avg > a.avg ? x : a);
      const minQ = all.reduce((a, x) => x.p < a.p ? x : a);
      let note = `${past.length} Tage`;
      if (state.mode === "end") note += ` · Börse Ø ${fmt(all.reduce((a, x) => a + x.spot, 0) / all.length)}`;
      if (gvShown()) { const under = past.filter(x => x.avg < x.gv).length; note += ` · ${under} von ${past.length} Tagen unter Grundversorgung`; }
      k.append(kpi(`Ø letzte ${past.length} Tage`, fmt(avg), note, true));
      k.append(kpi("Günstigster Tag (Ø)", fmt(lo.avg), `${dayName(lo.d)} · Min ${fmt(lo.min.p)} um ${hm(lo.min.t)}`));
      k.append(kpi("Teuerster Tag (Ø)", fmt(hi.avg), `${dayName(hi.d)} · Max ${fmt(hi.max.p)} um ${hm(hi.max.t)}`));
      k.append(kpi("Tiefster Einzelwert", fmt(minQ.p), `${dayName(minQ.d)} ${hm(minQ.t)}–${hm(minQ.e)} Uhr`));
    } else k.append(kpi("Ø letzte 30 Tage", "–", state.error ? "Laden fehlgeschlagen" : "Lade Daten …", true));

    $("histMeta").textContent = days.length ? `${state.points.length} Werte · ${unitLabel()} · ${days.length} Tage${days.some(x => x.d === tomorrow) ? " inkl. morgen" : ""} · Tag antippen für den Tagesverlauf` : "";
    if (days.length) renderGv(days[0].d, days[days.length - 1].d); else renderGv(first, today);
    drawHistChart($("chartHist"), days, today, dayName);
    const sel = days.find(x => x.d === state.sel);
    $("dayTitle").textContent = sel ? `Tagesverlauf ${dayName(sel.d) === "Heute" || dayName(sel.d) === "Morgen" ? dayName(sel.d).toLowerCase() + ", " : ""}${new Intl.DateTimeFormat("de-DE", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" }).format(new Date(dateMs(sel.d)))}` : "Tagesverlauf";
    $("dayMeta").textContent = sel ? `${sel.n} Werte · Ø ${fmt(sel.avg)} · Min ${fmt(sel.min.p)} (${hm(sel.min.t)}) · Max ${fmt(sel.max.p)} (${hm(sel.max.t)}) ${unitLabel()}${sel.gv != null ? ` · Ø ${sel.avg - sel.gv > 0 ? "+" : ""}${fmt(sel.avg - sel.gv)} ggü. Grundversorgung` : ""}` : "";
    drawChart($("chartDay"), sel ? sel.pts : [], today, dayName);
    const si = days.findIndex(x => x.d === state.sel);
    $("dayPrev").disabled = si <= 0; $("dayNext").disabled = si < 0 || si >= days.length - 1;
    renderDays(days, dayName);
    statusLine();
  }
  function selectDay(d) { state.sel = d; renderHist(); }
  function stepDay(n) {
    const days = [...new Set(state.points.map(x => x.d))].sort(), i = days.indexOf(state.sel) + n;
    if (i >= 0 && i < days.length) selectDay(days[i]);
  }
  if (HIST) {
    $("dayPrev").addEventListener("click", () => stepDay(-1));
    $("dayNext").addEventListener("click", () => stepDay(1));
    document.addEventListener("keydown", e => {
      if (e.target.closest("input, textarea, select") || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "ArrowLeft") stepDay(-1); else if (e.key === "ArrowRight") stepDay(1);
    });
  }

  function drawHistChart(el, days, today, dayName) {
    el.replaceChildren();
    if (!days.length) { const e = document.createElement("div"); e.className = "empty"; e.textContent = state.error ? "Keine Daten – " + state.error : "Lade Daten …"; el.append(e); return; }
    const W = Math.max(320, el.clientWidth), H = W < 520 ? 240 : 320;
    const m = { t: 10, r: 8, b: 26, l: 44 }, iw = W - m.l - m.r, ih = H - m.t - m.b;
    const n = days.length, sw = iw / n, X = (i) => m.l + (i + 0.5) * sw;
    const vals = days.flatMap(x => [conv(x.min.p), conv(x.max.p), ...(x.gv != null ? [conv(x.gv)] : [])]);
    let lo = Math.min(0, ...vals), hi = Math.max(0, ...vals);
    const pad = (hi - lo) * 0.06 || 1; hi += pad; if (lo < 0) lo -= pad;
    const Y = (v) => m.t + (hi - v) / (hi - lo) * ih;
    const NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("height", H);
    svg.setAttribute("role", "img"); svg.setAttribute("aria-label", `Tagesdurchschnitt, Minimum und Maximum der letzten ${n} Tage`);
    const mk = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const a in attrs) e.setAttribute(a, attrs[a]); (parent || svg).appendChild(e); return e; };
    // Wochenenden leicht hinterlegen, ausgewählten Tag markieren
    days.forEach((x, i) => {
      const wd = new Date(dateMs(x.d)).getUTCDay();
      if (wd === 0 || wd === 6) mk("rect", { x: m.l + i * sw, y: m.t, width: sw, height: ih, fill: "var(--line)", opacity: 0.45 });
      if (x.d === state.sel) mk("rect", { x: m.l + i * sw, y: m.t, width: sw, height: ih, fill: "var(--accent)", opacity: 0.1 });
    });
    const g = mk("g", { class: "grid axis" });
    for (const v of niceTicks(lo, hi, 5)) {
      mk("line", { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v) }, g);
      const tx = mk("text", { x: m.l - 6, y: Y(v) + 4, "text-anchor": "end" }, g); tx.textContent = nf().format(v).replace(/,00$/, "");
    }
    if (lo < 0) mk("line", { x1: m.l, x2: W - m.r, y1: Y(0), y2: Y(0), class: "zero" });
    // Spanne Min–Max
    const bw = Math.max(3, Math.min(18, sw * 0.55));
    for (let i = 0; i < n; i++) {
      const a = Y(conv(days[i].max.p)), b = Y(conv(days[i].min.p));
      mk("rect", { x: X(i) - bw / 2, y: a, width: bw, height: Math.max(1, b - a), rx: Math.min(3, bw / 3), fill: "var(--accent)", opacity: days[i].d > today ? 0.12 : 0.22 });
    }
    // Grundversorgung als Stufenlinie
    if (days[0].gv != null) {
      const g2 = mk("g", { class: "gvline" });
      let d = "";
      days.forEach((x, i) => { const y = Y(conv(x.gv)); d += `${i ? "L" : "M"}${m.l + i * sw},${y}L${m.l + (i + 1) * sw},${y}`; });
      mk("path", { d, fill: "none", stroke: "var(--gv)", "stroke-width": 2, "stroke-dasharray": "6 4" }, g2);
      const lt = mk("text", { x: m.l + 4, y: Y(conv(days[0].gv)) - 4 }, g2); lt.textContent = `Grundversorgung ${nf().format(conv(days[0].gv))}`;
    }
    // Tagesdurchschnitt
    mk("path", { d: days.map((x, i) => `${i ? "L" : "M"}${X(i)},${Y(conv(x.avg))}`).join(""), fill: "none", stroke: "var(--accent)", "stroke-width": 2, "stroke-linejoin": "round" });
    days.forEach((x, i) => mk("circle", { cx: X(i), cy: Y(conv(x.avg)), r: x.d === state.sel ? 4.5 : 2.8, fill: x.d > today ? "var(--card)" : "var(--accent)", stroke: "var(--accent)", "stroke-width": 1.5 }));
    // x-Achse: Datum, je nach Breite jeder 2./3./7. Tag, Montage bevorzugt
    const ax = mk("g", { class: "axis" }), every = sw >= 34 ? 1 : sw >= 22 ? 2 : sw >= 12 ? 3 : 7;
    days.forEach((x, i) => {
      const wd = new Date(dateMs(x.d)).getUTCDay();
      if (every === 7 ? wd !== 1 : (n - 1 - i) % every) return;
      const tx = mk("text", { x: X(i), y: H - 8, "text-anchor": "middle" }, ax);
      tx.textContent = x.d === today ? "heute" : `${+x.d.slice(8)}.${+x.d.slice(5, 7)}.`;
    });
    el.appendChild(svg);
    const tip = document.createElement("div"); tip.className = "tip"; el.appendChild(tip);
    const idxAt = (clientX) => { const r = svg.getBoundingClientRect(); const i = Math.floor(((clientX - r.left) * (W / r.width) - m.l) / sw); return i >= 0 && i < n ? i : -1; };
    function move(clientX) {
      const i = idxAt(clientX); if (i < 0) { tip.style.opacity = 0; return; }
      const x = days[i], r = svg.getBoundingClientRect();
      tip.textContent = `${dayName(x.d)}: Ø ${fmt(x.avg)} · Min ${fmt(x.min.p)} · Max ${fmt(x.max.p)} ${unitLabel()}${x.gv != null ? ` · Ø ${x.avg - x.gv > 0 ? "+" : ""}${fmt(x.avg - x.gv)} ggü. GV` : ""}`;
      tip.style.left = Math.min(r.width - 150, Math.max(150, X(i) * (r.width / W))) + "px";
      tip.style.top = (Y(conv(x.max.p)) * (r.height / H)) + "px"; tip.style.opacity = 1;
    }
    svg.style.cursor = "pointer";
    svg.addEventListener("pointermove", e => move(e.clientX));
    svg.addEventListener("pointerleave", () => { tip.style.opacity = 0; });
    svg.addEventListener("click", e => { const i = idxAt(e.clientX); if (i >= 0) selectDay(days[i].d); });
  }

  function renderDays(days, dayName) {
    const box = $("daysTable"), keep = box.scrollTop; box.replaceChildren();
    if (!days.length) return;
    const gv = days[0].gv != null, end = state.mode === "end";
    const t = document.createElement("table");
    t.innerHTML = `<thead><tr><th>Tag</th><th class="r">Ø</th><th class="r">Min</th><th class="r">Max</th>${end ? '<th class="r">Ø Börse</th>' : ""}${gv ? '<th class="r">Ø ggü. GV</th>' : ""}</tr></thead>`;
    const tb = document.createElement("tbody");
    const sorted = days.map(x => x.avg).sort((a, b) => a - b);
    const q1 = sorted[Math.floor(sorted.length / 3)], q2 = sorted[Math.floor(sorted.length * 2 / 3)];
    for (const x of [...days].reverse()) {
      const tr = document.createElement("tr"); tr.style.cursor = "pointer";
      if (x.d === state.sel) { tr.style.fontWeight = "650"; tr.style.background = "color-mix(in srgb, var(--accent) 12%, transparent)"; }
      const td = (txt, r) => { const c = document.createElement("td"); if (r) c.className = "r"; c.textContent = txt; tr.append(c); return c; };
      const c1 = td(""); const sw = document.createElement("i"); sw.className = "sw"; sw.style.background = colorFor(x.avg, q1, q2); sw.style.marginRight = "8px";
      c1.append(sw, document.createTextNode(dayName(x.d) === "Heute" || dayName(x.d) === "Morgen" ? `${dayName(x.d)} (${shortDay.format(new Date(dateMs(x.d)))})` : dayName(x.d)));
      td(fmt(x.avg), 1); td(`${fmt(x.min.p)} (${hm(x.min.t)})`, 1); td(`${fmt(x.max.p)} (${hm(x.max.t)})`, 1);
      if (end) td(fmt(x.spot), 1);
      if (gv) { const d = x.avg - x.gv, c = td((d > 0 ? "+" : "") + fmt(d), 1); c.style.color = d < 0 ? "var(--low)" : "var(--high)"; }
      tr.addEventListener("click", () => { selectDay(x.d); $("dayCard").scrollIntoView({ behavior: "smooth", block: "nearest" }); });
      tb.append(tr);
    }
    t.append(tb); box.append(t); box.scrollTop = keep;
  }

  function renderGv(today, tomorrow) {
    const G = profile().gv, btn = $("gvToggle");
    btn.hidden = !G; if (!G) { $("gvLegend").hidden = true; $("gvNote").hidden = true; return; }
    btn.classList.toggle("on", state.gv); btn.setAttribute("aria-pressed", state.gv);
    btn.textContent = state.gv ? "Grundversorgung ausblenden" : "Grundversorgung einblenden";
    btn.disabled = state.mode !== "end";
    btn.title = state.mode !== "end" ? "Nur im Modus „Endpreis“ vergleichbar (Grundversorgung ist ein Bruttopreis)" : `${G.name} als Linie ein- oder ausblenden`;
    const show = gvShown();
    $("gvLegend").hidden = !show; $("gvNote").hidden = !show;
    if (!show) return;
    const ys = [...new Set([today, tomorrow].map(d => +d.slice(0, 4)))].map(gvYearNum);
    const nf2 = new Intl.NumberFormat("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    $("gvLegendText").textContent = `${G.short} ${ys.map(y => `${fmt(y.ap * 10)}`).join(" → ")} ${unitLabel()}`;
    const note = $("gvNote"); note.replaceChildren();
    note.append(document.createTextNode(`${G.name}: Arbeitspreis brutto ${ys.map(y => `${nf2.format(y.ap)} ct/kWh, Grundpreis ${nf2.format(y.gp)} €/Jahr (${y.src})`).join("; ab Jahreswechsel ")}. Grundpreise sind weder in der Linie noch in den Endpreisen enthalten.`));
    const yLast = +tomorrow.slice(0, 4), nx = G.years[yLast + 1];
    if (nx) note.append(document.createTextNode(` Ab 01.01.${yLast + 1}: ${nf2.format(nx.ap)} ct/kWh, Grundpreis ${nf2.format(nx.gp)} €/Jahr (${nx.src}).`));
    else if (Object.keys(G.years).length && !ys.some(y => y.missing) && +today.slice(5, 7) >= 11) {
      const w = document.createElement("div"); w.style.color = "#b45309"; w.textContent = `⚠ Preise ab 01.01.${yLast + 1} noch nicht eingetragen`; note.append(w);
    }
    note.append(document.createTextNode(" Quelle: "));
    { const a = document.createElement("a"); a.href = G.link.url; a.target = "_blank"; a.rel = "noopener"; a.textContent = G.link.label; note.append(a, document.createTextNode(".")); }
    const miss = ys.filter(y => y.missing);
    if (miss.length) { const w = document.createElement("div"); w.style.color = "#b45309"; w.textContent = "⚠ " + miss.map(y => y.missing).join(" · "); note.append(w); }
  }

  function colorFor(p, q1, q2) {
    if (p < 0) return "var(--neg)";
    return p <= q1 ? "var(--low)" : p <= q2 ? "var(--mid)" : "var(--high)";
  }

  function drawChart(el, pts, today, dayName) {
    dayName = dayName || (d => d === today ? "Heute" : "Morgen");
    el.replaceChildren();
    if (!pts.length) { const e = document.createElement("div"); e.className = "empty"; e.textContent = state.error ? "Keine Daten – " + state.error : "Keine Daten"; el.append(e); return; }
    const W = Math.max(320, el.clientWidth), H = W < 520 ? 220 : 300;
    const m = { t: 10, r: 8, b: 26, l: 44 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const sorted = pts.map(x => x.p).sort((a, b) => a - b);
    const q1 = sorted[Math.floor(sorted.length / 3)], q2 = sorted[Math.floor(sorted.length * 2 / 3)];
    const t0 = Date.parse(today + "T00:00:00Z"); // nur als Referenz; x-Achse aus Daten
    const xs = pts[0].t, xe = Math.max(pts[pts.length - 1].e, xs + 24 * 3600e3);
    const vals = pts.map(x => conv(x.p));
    // Grundversorgung: ein Abschnitt je Kalendertag (Preis kann zum Jahreswechsel springen)
    const gvSegs = [];
    if (gvShown()) for (const d of [...new Set(pts.map(x => x.d))]) {
      const dp = pts.filter(x => x.d === d);
      gvSegs.push({ a: dp[0].t, b: dp[dp.length - 1].e, v: conv(gvOf(dp[0].t)) });
    }
    for (const s of gvSegs) vals.push(s.v);
    let lo = Math.min(0, ...vals), hi = Math.max(0, ...vals);
    const pad = (hi - lo) * 0.08 || 1; hi += pad; if (lo < 0) lo -= pad;
    const X = (t) => m.l + (t - xs) / (xe - xs) * iw;
    const Y = (v) => m.t + (hi - v) / (hi - lo) * ih;
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("height", H);
    svg.setAttribute("role", "img"); svg.setAttribute("aria-label", "Day-Ahead-Preise " + [...new Set(pts.map(x => x.d))].map(dayName).join(" und "));
    const mk = (tag, attrs, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); (parent || svg).appendChild(n); return n; };

    // y-Gitter
    const ticks = niceTicks(lo, hi, 5);
    const g = mk("g", { class: "grid axis" });
    for (const v of ticks) {
      mk("line", { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v) }, g);
      const tx = mk("text", { x: m.l - 6, y: Y(v) + 4, "text-anchor": "end" }, g); tx.textContent = nf().format(v).replace(/,00$/, "");
    }
    if (lo < 0) mk("line", { x1: m.l, x2: W - m.r, y1: Y(0), y2: Y(0), class: "zero" });

    // Balken
    const bw = Math.max(1, (X(xs + state.step) - X(xs)) - (state.step < 3600e3 ? 0.4 : 1.5));
    const bars = mk("g", {});
    for (const x of pts) {
      const v = conv(x.p), y0 = Y(0), y1 = Y(v);
      mk("rect", { x: X(x.t), y: Math.min(y0, y1), width: bw, height: Math.max(0.5, Math.abs(y1 - y0)), fill: colorFor(x.p, q1, q2), rx: bw > 4 ? 1.5 : 0 }, bars);
    }

    // x-Achse: alle 3 bzw. 6 Stunden + Tagestrenner
    const ax = mk("g", { class: "axis" });
    const every = iw < 600 ? 6 : 3;
    for (let t = xs; t <= xe; t += 3600e3) {
      const b = berlin(t);
      if (b.m !== 0) continue;
      if (b.h === 0 && t > xs && t < xe) {
        mk("line", { x1: X(t), x2: X(t), y1: m.t, y2: m.t + ih, stroke: "var(--muted)", "stroke-width": 1 }, ax);
        const lab = mk("text", { x: X(t) + 4, y: m.t + 11 }, ax); lab.textContent = dayName(b.date).toLowerCase() + " →";
      }
      if (b.h % every === 0 && t < xe) { const tx = mk("text", { x: X(t), y: H - 8, "text-anchor": "middle" }, ax); tx.textContent = String(b.h).padStart(2, "0") + ":00"; }
    }
    // Grundversorgungs-Linie
    for (let i = 0; i < gvSegs.length; i++) {
      const s = gvSegs[i], g2 = mk("g", { class: "gvline" });
      mk("line", { x1: X(s.a), x2: X(s.b), y1: Y(s.v), y2: Y(s.v) }, g2);
      if (i && Math.abs(gvSegs[i - 1].v - s.v) > 1e-9) mk("line", { x1: X(s.a), x2: X(s.a), y1: Y(gvSegs[i - 1].v), y2: Y(s.v) }, g2);
      if (i === 0 || Math.abs(gvSegs[i - 1].v - s.v) > 1e-9) {
        const lt = mk("text", { x: X(s.a) + 4, y: Y(s.v) - 4 }, g2); lt.textContent = `Grundversorgung ${nf().format(s.v)}`;
      }
    }
    // Jetzt-Linie
    const now = Date.now();
    if (now >= xs && now <= xe) { mk("line", { x1: X(now), x2: X(now), y1: m.t - 4, y2: m.t + ih, stroke: "var(--now)", "stroke-width": 2 }); }

    el.appendChild(svg);
    // Tooltip
    const tip = document.createElement("div"); tip.className = "tip"; el.appendChild(tip);
    const hl = mk("rect", { y: m.t, height: ih, width: bw, fill: "var(--ink)", opacity: 0, "pointer-events": "none" });
    function move(clientX) {
      const r = svg.getBoundingClientRect(); const sx = (clientX - r.left) * (W / r.width);
      const t = xs + (sx - m.l) / iw * (xe - xs);
      const p = pts.find(x => x.t <= t && t < x.e); if (!p) { hide(); return; }
      hl.setAttribute("x", X(p.t)); hl.setAttribute("opacity", 0.08);
      let gvTxt = "";
      if (gvShown()) { const d = p.p - gvOf(p.t); gvTxt = ` · ${d > 0 ? "+" : ""}${fmt(d)} ggü. Grundversorgung`; }
      tip.textContent = `${dayName(p.d)} ${hm(p.t)}–${hm(p.e)}: ${fmt(p.p)} ${unitLabel()}${gvTxt}`;
      const px = (X(p.t) + bw / 2) * (r.width / W);
      tip.style.left = Math.min(r.width - 90, Math.max(90, px)) + "px";
      tip.style.top = (Y(Math.max(0, conv(p.p))) * (r.height / H)) + "px"; tip.style.opacity = 1;
    }
    function hide() { tip.style.opacity = 0; hl.setAttribute("opacity", 0); }
    svg.addEventListener("pointermove", e => move(e.clientX));
    svg.addEventListener("pointerdown", e => move(e.clientX));
    svg.addEventListener("pointerleave", hide);
  }

  function niceTicks(lo, hi, n) {
    const span = hi - lo, raw = span / n, mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map(s => s * mag).find(s => span / s <= n) || 10 * mag;
    const out = []; for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(+v.toFixed(6)); return out;
  }

  function renderCheap(now) {
    const el = $("cheap"); el.replaceChildren();
    const future = state.points.filter(x => x.e > now);
    if (!future.length) { el.innerHTML = '<div class="empty">Keine Daten</div>'; return; }
    const t = document.createElement("table");
    t.innerHTML = '<thead><tr><th>Dauer</th><th>Zeitraum</th><th class="r">Ø Preis</th></tr></thead>';
    const tb = document.createElement("tbody");
    for (const [lab, h] of [["1 Stunde", 1], ["2 Stunden", 2], ["3 Stunden", 3], ["4 Stunden", 4]]) {
      const b = cheapestBlock(future, h * 3600e3); if (!b) continue;
      const tr = document.createElement("tr");
      const d = berlin(b.start).date === todayStr() ? "heute" : "morgen";
      const c1 = document.createElement("td"); c1.textContent = lab;
      const c2 = document.createElement("td"); c2.textContent = `${d} ${hm(b.start)}–${hm(b.end)}`;
      const c3 = document.createElement("td"); c3.className = "r"; c3.textContent = `${fmt(b.avg)} ${unitLabel()}`;
      tr.append(c1, c2, c3); tb.append(tr);
    }
    t.append(tb); el.append(t);
  }

  let scrollPending = true;
  function renderHours(pts, label) {
    const box = $("hourTable"), keep = box.scrollTop; box.replaceChildren();
    if (!pts.length) { const e = document.createElement("div"); e.className = "empty"; e.textContent = label === "morgen" ? "Preise für morgen sind noch nicht veröffentlicht." : "Keine Daten"; box.append(e); return; }
    const sorted = pts.map(x => x.p).sort((a, b) => a - b);
    const q1 = sorted[Math.floor(sorted.length / 3)], q2 = sorted[Math.floor(sorted.length * 2 / 3)];
    const avg = pts.reduce((s, x) => s + x.p, 0) / pts.length;
    const quarter = state.step < 3600e3;
    $("hourMeta").textContent = quarter ? `${pts.length} Viertelstundenwerte · Abweichung vom Tagesmittel` : "Stundenpreise (Quelle liefert keine 15-Minuten-Werte)";
    const now = Date.now();
    const t = document.createElement("table");
    t.innerHTML = `<thead><tr><th>Zeitraum</th><th class="r">${unitLabel()}</th><th class="r">ggü. Ø</th></tr></thead>`;
    const tb = document.createElement("tbody");
    let curRow = null;
    for (const x of pts) {
      const tr = document.createElement("tr");
      const isNow = x.t <= now && now < x.e;
      if (isNow) { tr.style.fontWeight = "650"; tr.style.background = "color-mix(in srgb, var(--accent) 12%, transparent)"; curRow = tr; }
      else if (x.e <= now) tr.style.opacity = "0.55";
      const c1 = document.createElement("td");
      const sw = document.createElement("i"); sw.className = "sw"; sw.style.background = colorFor(x.p, q1, q2); sw.style.marginRight = "8px";
      c1.append(sw, document.createTextNode(`${hm(x.t)}–${hm(x.e)}${isNow ? "  · jetzt" : ""}`));
      const c2 = document.createElement("td"); c2.className = "r"; c2.textContent = fmt(x.p);
      const d = x.p - avg;
      const c3 = document.createElement("td"); c3.className = "r"; c3.textContent = (d > 0 ? "+" : "") + fmt(d);
      c3.style.color = d < 0 ? "var(--low)" : d > 0 ? "var(--high)" : "";
      tr.append(c1, c2, c3); tb.append(tr);
    }
    t.append(tb); box.append(t);
    if (scrollPending) { scrollPending = false; box.scrollTop = curRow ? Math.max(0, curRow.offsetTop - 80) : 0; }
    else box.scrollTop = keep;
  }

  // ---------- Bedienung ----------
  function savePrefs() { try { localStorage.setItem("dapPrefs", JSON.stringify({ unit: state.unit, mode: state.mode, netz: state.netz, gv: state.gv, vat, ovr, lieferant })); } catch (e) {} }
  function renderParts() {
    const el = $("parts"); el.replaceChildren();
    const t = document.createElement("table");
    const yNow = yearOf(Date.now()), yNext = yNow + 1, hasNext = !!ABGABEN[yNext];
    const nf3 = new Intl.NumberFormat("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 3 });
    t.innerHTML = `<thead><tr><th>Bestandteil</th><th class="r">ct/kWh netto ${yNow}</th></tr></thead>`;
    const tb = document.createElement("tbody");
    const row = (label, note, val, onIn, step, warn) => {
      const tr = document.createElement("tr");
      const c1 = document.createElement("td"); c1.textContent = label;
      if (note) { const n = document.createElement("div"); n.className = "sub"; n.style.fontSize = "11px"; n.textContent = note; c1.append(n); }
      if (warn) { const w = document.createElement("div"); w.style.cssText = "font-size:11px;color:#b45309"; w.textContent = "⚠ unsicher: " + warn; c1.append(w); }
      const c2 = document.createElement("td"); c2.className = "r";
      const inp = document.createElement("input"); inp.type = "number"; inp.step = step || "0.001"; inp.value = val; inp.inputMode = "decimal";
      inp.style.cssText = "width:90px;text-align:right;font:inherit;padding:4px 6px;border:1px solid var(--line);border-radius:6px;background:var(--card);color:var(--ink)";
      inp.addEventListener("input", () => { const v = parseFloat(inp.value.replace(",", ".")); if (!isNaN(v)) { onIn(v); savePrefs(); applyMode(); render(); updSum(); } });
      c2.append(inp); tr.append(c1, c2); tb.append(tr);
    };
    {
      const P = profile(), y = netzYearNum(yNow), ny = netzYearNum(yNext), nf2 = new Intl.NumberFormat("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      const fmtNetz = (z) => state.netz === "m3" ? `${nf2.format(z.nt)} / ${nf2.format(z.st)} / ${nf2.format(z.ht)}` : nf2.format(z.st);
      const tr = document.createElement("tr");
      const c1 = document.createElement("td"); c1.textContent = `Netzentgelt Arbeitspreis (${P.name})`;
      const n = document.createElement("div"); n.className = "sub"; n.style.fontSize = "11px";
      n.textContent = (state.netz === "m3"
        ? `${y.src}, § 14a Modul 3 (NT / ST / HT): ${P.m3.text}. Nur mit steuerbarer Verbrauchseinrichtung und intelligentem Messsystem.`
        : `${y.src}, Standardlastprofil Niederspannung`)
        + (ny.missing ? "" : ` · ab 01.01.${yNext}: ${fmtNetz(ny)} (${ny.src})`);
      c1.append(n);
      const warn = [y.missing && `${yNow}: ${y.missing}`, ny.missing && `${yNext}: ${ny.missing}`].filter(Boolean).join(" · ");
      if (warn) { const w = document.createElement("div"); w.style.cssText = "font-size:11px;color:#b45309"; w.textContent = "⚠ unsicher: " + warn; c1.append(w); }
      const c2 = document.createElement("td"); c2.className = "r";
      c2.textContent = fmtNetz(y);
      tr.append(c1, c2); tb.append(tr);
      if (y.gp) {
        const tg = document.createElement("tr");
        const g1 = document.createElement("td"); g1.textContent = "Netz-Grundpreis (nicht im kWh-Preis enthalten)";
        const gn = document.createElement("div"); gn.className = "sub"; gn.style.fontSize = "11px";
        gn.textContent = `${y.src}; bei 2.500 kWh/Jahr entspricht das ${nf2.format(y.gp / 2500 * 100)} ct/kWh, bei 4.000 kWh ${nf2.format(y.gp / 4000 * 100)} ct/kWh (netto)`;
        g1.append(gn);
        const g2 = document.createElement("td"); g2.className = "r"; g2.textContent = `${nf2.format(y.gp)} €/a`;
        tg.append(g1, g2); tb.append(tg);
      }
    }
    for (const x of PART_LABELS) {
      const cur = abgYear(yNow)[x.k], nx = hasNext ? ABGABEN[yNext][x.k] : null;
      let note = `${yNow}: ${x.k === "ka" ? profile().kaNote : cur.note}`;
      if (typeof ovr[x.k] === "number") note += ` · eigener Wert (Standard ${nf3.format(cur.v)})`;
      if (nx) note += ` · ab 01.01.${yNext}: ${nf3.format(nx.v)} (${nx.note})`;
      const warn = [cur.u && `${yNow}: ${cur.u}`, nx && nx.u && `${yNext}: ${nx.u}`].filter(Boolean).join(" · ");
      row(x.label, note, partVal(x.k, yNow), v => { if (Math.abs(v - cur.v) < 1e-9) delete ovr[x.k]; else ovr[x.k] = v; }, null, warn);
    }
    row("Aufschlag Stromlieferant (optional)", "laut deinem Tarif", lieferant, v => { lieferant = v; });
    row("Mehrwertsteuer (%)", "auf alle Bestandteile inkl. Börsenpreis", vat, v => { vat = v; }, "1");
    const trS = document.createElement("tr"); trS.style.fontWeight = "650";
    const s1 = document.createElement("td"), s2 = document.createElement("td"); s2.className = "r"; trS.append(s1, s2); tb.append(trS);
    function updSum() { s1.textContent = state.netz === "m3" ? "Aufschlag gesamt brutto jetzt (ohne Börsenpreis)" : "Aufschlag gesamt brutto (ohne Börsenpreis)"; s2.textContent = new Intl.NumberFormat("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format((netzCt(Date.now()) + addCt(Date.now())) * (1 + vat / 100)) + " ct/kWh"; }
    updSum(); t.append(tb); el.append(t);
  }
  function renderProfileTexts() {
    const P = profile();
    $("partsMeta").textContent = `Werte netto in ct/kWh. Endpreis = (Börsenpreis + Summe) × (1 + MwSt). Netzentgelt laut Preisblatt der ${P.name} (${P.gpText}); die übrigen Werte sind editierbar. Nicht enthalten: Messstellenbetrieb (z. B. 25 €/Jahr brutto für Basiszähler) und Grundpreis des Lieferanten.`;
    const src = $("netzSrc"); src.replaceChildren();
    if (P.srcLinks.length) {
      src.append(document.createTextNode("Netzentgelte: "));
      P.srcLinks.forEach((l, i) => { const a = document.createElement("a"); a.href = l.url; a.target = "_blank"; a.rel = "noopener"; a.textContent = l.label; if (i) src.append(document.createTextNode(", ")); src.append(a); });
      src.append(document.createTextNode("."));
    }
    document.title = HIST ? "Day-Ahead-Strompreise – Historie der letzten 30 Tage" : PROFILE_KEYS.length > 1 ? "Day-Ahead-Strompreise – Netzentgelte im Vergleich" : `Day-Ahead-Strompreise – ${P.short}`;
  }
  renderProfileTexts();
  if (PROFILE_KEYS.length > 1) {
    $("profSeg").hidden = false;
    for (const b of $("profSeg").querySelectorAll("button")) {
      b.classList.toggle("on", b.dataset.prof === profileKey);
      b.addEventListener("click", () => {
        profileKey = b.dataset.prof; try { localStorage.setItem("dapNetzProfil", profileKey); } catch (e) {}
        for (const x of $("profSeg").children) x.classList.toggle("on", x === b);
        renderProfileTexts(); renderParts(); applyMode(); render();
      });
    }
  }
  $("gvToggle").addEventListener("click", () => { state.gv = !state.gv; savePrefs(); render(); });
  $("partsReset").addEventListener("click",() => { ovr = {}; lieferant = LIEFERANT_DEFAULT; vat = VAT_DEFAULT; savePrefs(); renderParts(); applyMode(); render(); });
  for (const b of $("modeSeg").querySelectorAll("button")) {
    b.classList.toggle("on", b.dataset.mode === state.mode);
    b.addEventListener("click", () => { state.mode = b.dataset.mode; savePrefs(); for (const x of $("modeSeg").children) x.classList.toggle("on", x === b); syncNetzSegs(); applyMode(); render(); });
  }
  // Netzentgelt-Modell: Umschalter oben im Kopf und unten bei den Preisbestandteilen, beide synchron
  const NETZ_SEGS = ["netzSegTop", "netzSeg"];
  function syncNetzSegs() {
    for (const id of NETZ_SEGS) for (const x of $(id).children) x.classList.toggle("on", x.dataset.netz === state.netz);
    const top = $("netzSegTop"), off = state.mode !== "end";
    top.classList.toggle("off", off);
    for (const x of top.children) { x.disabled = off; x.title = off ? "Nur im Modus „Endpreis“ relevant" : ""; }
  }
  for (const id of NETZ_SEGS) for (const b of $(id).querySelectorAll("button")) {
    b.addEventListener("click", () => { if (state.netz === b.dataset.netz) return; state.netz = b.dataset.netz; savePrefs(); syncNetzSegs(); renderParts(); applyMode(); render(); });
  }
  syncNetzSegs();
  renderParts();
  for (const b of $("unitSeg").querySelectorAll("button")) {
    b.classList.toggle("on", b.dataset.unit === state.unit);
    b.addEventListener("click", () => { state.unit = b.dataset.unit; savePrefs(); for (const x of $("unitSeg").children) x.classList.toggle("on", x === b); render(); });
  }
  if (!HIST) for (const b of $("daySeg").querySelectorAll("button")) b.addEventListener("click", () => { state.day = +b.dataset.day; scrollPending = true; for (const x of $("daySeg").children) x.classList.toggle("on", x === b); render(); });
  // ---------- Überwachung des Aktualisierungs-Workflows ----------
  const REPO = "NSW785/StromPreis", WF_FAILS = 3, WF_MAX_AGE_H = 36; // Workflow läuft planmäßig nur einmal am Tag (Fenster 11–16 UTC), GitHub startet ihn oft Stunden später oder lässt einen Tag aus
  async function checkWorkflow() {
    const box = $("wfAlert");
    try {
      const r = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/prices.yml/runs?status=completed&per_page=10`, { cache: "no-store" });
      if (!r.ok) return; // z. B. Rate-Limit: dann lieber still
      const runs = (await r.json()).workflow_runs || [];
      let fails = 0; for (const x of runs) { if (x.conclusion === "success") break; if (x.conclusion === "failure" || x.conclusion === "timed_out") fails++; }
      const last = runs[0] ? Date.parse(runs[0].updated_at) : null, ageH = last ? (Date.now() - last) / 3600e3 : null;
      const msgs = [];
      if (fails >= WF_FAILS) msgs.push(`Die automatische Preisaktualisierung ist ${fails}-mal hintereinander gescheitert.`);
      if (ageH != null && ageH > WF_MAX_AGE_H) msgs.push(`Die automatische Preisaktualisierung lief seit ${Math.round(ageH)} Stunden nicht mehr.`);
      if (!msgs.length) { box.hidden = true; return; }
      box.replaceChildren(document.createTextNode(msgs.join(" ") + " Die Seite versucht, die Preise direkt abzurufen. "));
      const a = document.createElement("a"); a.href = `https://github.com/${REPO}/actions/workflows/prices.yml`; a.target = "_blank"; a.rel = "noopener"; a.textContent = "Workflow-Läufe ansehen";
      box.append(a); box.hidden = false;
    } catch (e) { /* GitHub nicht erreichbar: keine Aussage möglich */ }
  }
  checkWorkflow(); setInterval(checkWorkflow, 30 * 60e3);

  $("refresh").addEventListener("click", load);
  let lastDay = todayStr(), rt;
  window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(render, 120); });
  // Jede Minute: Jetzt-Marker & aktuellen Preis weiterschieben; bei Datumswechsel neu laden
  setInterval(() => {
    if (todayStr() !== lastDay) { lastDay = todayStr(); renderParts(); load(); return; }
    if (state.points.length && !HIST) render(); else statusLine();
  }, 30e3);
  setInterval(statusLine, 1000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && state.fetchedAt && Date.now() - state.fetchedAt > 15 * 60e3) load(); });
  load();
})();
