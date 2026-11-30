// KOTONOHA 2.0 · infra/import/lecture-anki — lecture seule de la base extraite (sql.js), résumé vérifiable.
// Script classique (Worker ou Node), après zip-flux.js. Expose `self.KAnki`.
// Aucune écriture : la base vit dans le système de fichiers en mémoire de sql.js le temps de la lecture, puis est fermée.
(function (g) {
  'use strict';
  const ImportError = g.KZip && g.KZip.ImportError;
  const hex = (b) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');

  /**
   * Ouvre la base (copie dans MEMFS par sql.js), lit le schéma, les notes, les cartes et les GUID, puis la ferme.
   * @param {any} SQL module sql.js initialisé @param {Uint8Array} octets base SQLite décompressée
   * @returns {Promise<{ver: number, notes: number, cartes: number, guidsDistincts: number, empreinteGuids: string}>}
   */
  async function resumer(SQL, octets) {
    let db = null;
    try {
      db = new SQL.Database(octets);
      const q = (s) => { const r = db.exec(s); return r.length ? r[0].values : []; };
      const ver = q('SELECT ver FROM col')[0][0];
      const notes = q('SELECT count(*) FROM notes')[0][0], cartes = q('SELECT count(*) FROM cards')[0][0];
      const guids = q('SELECT guid FROM notes ORDER BY guid').map((v) => String(v[0]));
      const distincts = new Set(guids).size;
      const empreinte = hex(await g.crypto.subtle.digest('SHA-256', new TextEncoder().encode(guids.join('\n'))));
      return { ver, notes, cartes, guidsDistincts: distincts, empreinteGuids: empreinte };
    } catch (x) {
      if (ImportError && x instanceof ImportError) throw x;
      throw new ImportError('base-invalide', `base illisible : ${(x && x.message) || x}`);
    } finally {
      if (db) db.close();
    }
  }
  // ——— Lecture complète (import réel) : notes, cartes, historique, modèles et paquets, valeurs BRUTES ———
  // Aucun identifiant n'est créé ni recalculé : `nid`, GUID, `cards.id`, `did`, `mid` et identifiants de révision sont rendus tels quels.

  /** Protobuf minimal : champs de type chaîne (longueur délimitée) d'un message, par numéro. Ne lève jamais d'exception. */
  function protoChaines(octets) {
    const out = {}; if (!octets || !octets.length) return out;
    const b = octets instanceof Uint8Array ? octets : new Uint8Array(octets);
    let i = 0;
    const varint = () => { let r = 0, m = 1; for (let k = 0; k < 10 && i < b.length; k++) { const x = b[i++]; r += (x & 0x7f) * m; if (!(x & 0x80)) return r; m *= 128; } throw new Error('varint'); };
    try {
      while (i < b.length) {
        const tag = varint(), num = Math.floor(tag / 8), wt = tag % 8;
        if (wt === 0) varint(); else if (wt === 1) i += 8; else if (wt === 5) i += 4;
        else if (wt === 2) { const n = varint(); if (i + n > b.length) break; if (!(num in out)) out[num] = new TextDecoder().decode(b.subarray(i, i + n)); i += n; } else break;
      }
    } catch { /* message tronqué : on garde ce qui a été lu */ }
    return out;
  }

  /**
   * Protobuf minimal, tous types de fil : `Map<numéro, {wt, v}[]>` (toutes les occurrences, dans l'ordre). `wt` 0 : entier (varint, Number) ;
   * `wt` 2 : octets (message imbriqué, chaîne ou tableau « packed ») ; `wt` 1 et 5 : 8 ou 4 octets bruts. Ne lève jamais d'exception :
   * un message tronqué rend ce qui a été lu. La présence d'un champ (`optional`) se lit à son existence dans la table.
   */
  function protoChamps(octets) {
    const out = new Map(); if (!octets || !octets.length) return out;
    const b = octets instanceof Uint8Array ? octets : new Uint8Array(octets);
    let i = 0;
    const varint = () => { let r = 0, m = 1; for (let k = 0; k < 10 && i < b.length; k++) { const x = b[i++]; r += (x & 0x7f) * m; if (!(x & 0x80)) return r; m *= 128; } throw new Error('varint'); };
    const pose = (num, wt, v) => { if (!out.has(num)) out.set(num, []); out.get(num).push({ wt, v }); };
    try {
      while (i < b.length) {
        const tag = varint(), num = Math.floor(tag / 8), wt = tag % 8;
        if (wt === 0) pose(num, 0, varint());
        else if (wt === 1) { if (i + 8 > b.length) break; pose(num, 1, b.subarray(i, i + 8)); i += 8; }
        else if (wt === 5) { if (i + 4 > b.length) break; pose(num, 5, b.subarray(i, i + 4)); i += 4; }
        else if (wt === 2) { const n = varint(); if (i + n > b.length) break; pose(num, 2, b.subarray(i, i + n)); i += n; }
        else break;
      }
    } catch { /* message tronqué : on garde ce qui a été lu */ }
    return out;
  }
  const f32 = (o) => { const x = new DataView(o.buffer, o.byteOffset, 4).getFloat32(0, true); if (!Number.isFinite(x)) return null; for (let p = 1; p <= 9; p++) { const y = Number(x.toPrecision(p)); if (Math.fround(y) === x) return y; } return x; };
  const dernierChamp = (c, n, wt) => { const l = (c.get(n) || []).filter((e) => e.wt === wt); return l.length ? l[l.length - 1].v : undefined; };
  /** Entier non signé (varint) d'un champ, `undefined` si absent. */
  const pEntier = (c, n) => dernierChamp(c, n, 0);
  /** Flottant 32 bits d'un champ, `undefined` si absent. */
  const pFlottant = (c, n) => { const v = dernierChamp(c, n, 5); return v === undefined ? undefined : f32(v); };
  /** `repeated float` : forme « packed » (une chaîne d'octets) ou répétée champ par champ. */
  const pFlottants = (c, n) => { const r = []; for (const e of c.get(n) || []) { if (e.wt === 5) r.push(f32(e.v)); else if (e.wt === 2) for (let k = 0; k + 4 <= e.v.length; k += 4) r.push(f32(e.v.subarray(k, k + 4))); } return r.filter((x) => x !== null); };
  const pMessage = (c, n) => { const v = dernierChamp(c, n, 2); return v === undefined ? undefined : protoChamps(v); };
  const hexa = (o) => Array.from(o, (x) => x.toString(16).padStart(2, '0')).join('');
  const num = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : null);
  const liste = (x) => (Array.isArray(x) ? x.filter((y) => typeof y === 'number' && Number.isFinite(y)) : []);

  /**
   * État mémoire que Anki (FSRS) range dans `cards.data` (JSON) : `s` stabilité (jours), `d` difficulté, `dr` rétention visée au moment du calcul,
   * `lrt` dernière révision (secondes Unix), `decay` (FSRS-6), `pos` position d'origine d'une nouvelle carte, `cd` données personnalisées.
   * Rend `null` si rien d'exploitable ; la valeur brute (`cards.data`) reste, elle, toujours conservée telle quelle.
   */
  function decoderDonneesCarte(data) {
    let o; try { o = JSON.parse(typeof data === 'string' ? data : ''); } catch { return null; }
    if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
    const m = {}; const mettre = (k, v) => { if (v !== null && v !== undefined) m[k] = v; };
    mettre('stabilite', num(o.s)); mettre('difficulte', num(o.d)); mettre('retentionVisee', num(o.dr));
    mettre('derniereRevision', num(o.lrt)); mettre('declin', num(o.decay)); mettre('position', num(o.pos));
    if (typeof o.cd === 'string' && o.cd) m.donneesPersonnalisees = o.cd;
    return Object.keys(m).length ? m : null;
  }

  /** Paramètres FSRS retenus : FSRS-6 (21 valeurs) avant FSRS-5 (19) avant FSRS-4 (17), le premier non vide. */
  function choisirFsrs(p4, p5, p6) {
    if (p6.length) return { version: 6, valeurs: p6 };
    if (p5.length) return { version: 5, valeurs: p5 };
    if (p4.length) return { version: 4, valeurs: p4 };
    return null;
  }

  /**
   * Préréglage d'options (deck_config, `DeckConfig.Config`) décodé d'après `proto/anki/deck_config.proto` (Anki 25.09.2).
   * Zéro absent du fil = valeur 0 (proto3) ; un message vide (collection sans options) donne `null` partout.
   * @param {number} id @param {string} nom @param {Uint8Array|null} blob
   */
  function lirePresetProto(id, nom, blob) {
    const base = { id, nom, brut: blob && blob.length ? hexa(blob) : null };
    if (!blob || !blob.length) return { ...base, nouvellesParJour: null, revisionsParJour: null, etapesApprentissage: null, etapesReapprentissage: null, intervalleGraduation: null, intervalleFacile: null, faciliteInitiale: null, bonusFacile: null, intervalleDifficile: null, nouvelIntervalleApresOubli: null, modificateurIntervalle: null, intervalleMax: null, intervalleMinimal: null, retentionVisee: null, retentionHistorique: null, fsrs: null, fsrsParams: { 4: [], 5: [], 6: [] } };
    const c = protoChamps(blob);
    const z = (v) => (v === undefined ? 0 : v);
    const p4 = pFlottants(c, 3), p5 = pFlottants(c, 5), p6 = pFlottants(c, 6);
    const dr = z(pFlottant(c, 37)), hr = z(pFlottant(c, 40));
    return {
      ...base,
      nouvellesParJour: z(pEntier(c, 9)), revisionsParJour: z(pEntier(c, 10)),
      etapesApprentissage: pFlottants(c, 1), etapesReapprentissage: pFlottants(c, 2),
      intervalleGraduation: z(pEntier(c, 18)), intervalleFacile: z(pEntier(c, 19)),
      faciliteInitiale: z(pFlottant(c, 11)), bonusFacile: z(pFlottant(c, 12)), intervalleDifficile: z(pFlottant(c, 13)),
      nouvelIntervalleApresOubli: z(pFlottant(c, 14)), modificateurIntervalle: z(pFlottant(c, 15)),
      intervalleMax: z(pEntier(c, 16)), intervalleMinimal: z(pEntier(c, 17)),
      retentionVisee: dr > 0 ? dr : null, retentionHistorique: hr > 0 ? hr : null,
      fsrs: choisirFsrs(p4, p5, p6), fsrsParams: { 4: p4, 5: p5, 6: p6 },
    };
  }

  /** Préréglage d'options du schéma 11 (JSON `col.dconf`). Les clés FSRS n'y existent que dans les exports récents. */
  function lirePresetJson(o) {
    const nv = o.new || {}, rv = o.rev || {}, lp = o.lapse || {};
    const ints = liste(nv.ints);
    const p4 = liste(o.fsrsWeights ?? o.fsrsParams4), p5 = liste(o.fsrsParams5), p6 = liste(o.fsrsParams6);
    const dr = num(o.desiredRetention), hr = num(o.historicalRetention);
    const fi = num(nv.initialFactor);
    return {
      id: Number(o.id), nom: String(o.name ?? ''), brut: null,
      nouvellesParJour: num(nv.perDay), revisionsParJour: num(rv.perDay),
      etapesApprentissage: Array.isArray(nv.delays) ? liste(nv.delays) : null, etapesReapprentissage: Array.isArray(lp.delays) ? liste(lp.delays) : null,
      intervalleGraduation: ints.length > 0 ? ints[0] : null, intervalleFacile: ints.length > 1 ? ints[1] : null,
      faciliteInitiale: fi === null ? null : fi / 1000, bonusFacile: num(rv.ease4), intervalleDifficile: num(rv.hardFactor),
      nouvelIntervalleApresOubli: num(lp.mult), modificateurIntervalle: num(rv.ivlFct),
      intervalleMax: num(rv.maxIvl), intervalleMinimal: num(lp.minInt),
      retentionVisee: dr !== null && dr > 0 ? dr : null, retentionHistorique: hr !== null && hr > 0 ? hr : null,
      fsrs: choisirFsrs(p4, p5, p6), fsrsParams: { 4: p4, 5: p5, 6: p6 },
    };
  }

  /**
   * Options de planification que Anki a enregistrées : préréglages, rattachement paquet → préréglage, heure de début du jour, FSRS actif.
   * Lecture seule ; toute information absente de la collection vaut `null` (inconnue), jamais une valeur inventée.
   * @returns {{source: 'deck_config'|'dconf'|null, jourDebutHeure: number|null, fsrsActif: boolean|null, presets: any[], paquets: any[]}}
   */
  function lireOptions({ q, tables, col }) {
    const json = (t) => { try { return JSON.parse(t); } catch { return null; } };
    const colConf = col.conf ? json(col.conf) : null;
    const vals = {};
    if (tables.has('config')) {
      const cn = q('PRAGMA table_info(config)').map((r) => String(r[1]));
      const k = cn.find((n) => n.toLowerCase() === 'key'), v = cn.find((n) => n.toLowerCase() === 'val');
      if (k && v) for (const [kk, vv] of q(`SELECT "${k}", "${v}" FROM config WHERE "${k}" IN ('rollover','fsrs')`)) {
        try { vals[String(kk)] = JSON.parse(typeof vv === 'string' ? vv : new TextDecoder().decode(vv)); } catch { /* valeur illisible : inconnue */ }
      }
    }
    const lireHeure = (x) => (Number.isInteger(x) && x >= 0 && x <= 23 ? x : null);
    let jourDebutHeure = lireHeure(vals.rollover), fsrsActif = typeof vals.fsrs === 'boolean' ? vals.fsrs : null;
    if (colConf && typeof colConf === 'object') {
      if (jourDebutHeure === null) jourDebutHeure = lireHeure(colConf.rollover);
      if (fsrsActif === null && typeof colConf.fsrs === 'boolean') fsrsActif = colConf.fsrs;
    }
    let source = null, presets = [], paquets = [];
    if (tables.has('deck_config')) {
      source = 'deck_config';
      presets = q('SELECT id, name, config FROM deck_config ORDER BY id').map(([id, nom, cfg]) => lirePresetProto(id, String(nom ?? ''), cfg));
    } else if (col.dconf) {
      const o = json(col.dconf);
      if (o && typeof o === 'object') { presets = Object.values(o).filter((x) => x && typeof x === 'object').map(lirePresetJson).sort((a, b) => a.id - b.id); if (presets.length) source = 'dconf'; }
    }
    if (tables.has('decks')) {
      const cn = new Set(q('PRAGMA table_info(decks)').map((r) => String(r[1])));
      if (cn.has('kind')) {
        paquets = q('SELECT id, kind FROM decks ORDER BY id').map(([id, kind]) => {
          const k = protoChamps(kind), n = pMessage(k, 1);
          if (!n) return { id, presetId: null, filtre: k.has(2), limiteNouvelles: null, limiteRevisions: null, retentionPaquet: null };
          const dr = n.has(10) ? pFlottant(n, 10) : undefined;
          return { id, presetId: pEntier(n, 1) ?? 0, filtre: false, limiteNouvelles: n.has(7) ? pEntier(n, 7) : null, limiteRevisions: n.has(6) ? pEntier(n, 6) : null, retentionPaquet: dr !== undefined && dr > 0 ? dr : null };
        });
      }
    } else if (col.decks) {
      const o = json(col.decks);
      if (o && typeof o === 'object') paquets = Object.values(o).filter((x) => x && typeof x === 'object').map((d) => ({ id: Number(d.id), presetId: d.dyn ? null : num(d.conf), filtre: !!d.dyn, limiteNouvelles: num(d.newLimit), limiteRevisions: num(d.reviewLimit), retentionPaquet: null })).sort((a, b) => a.id - b.id);
    }
    return { source, jourDebutHeure, fsrsActif, presets, paquets };
  }

  /**
   * @param {any} SQL module sql.js initialisé @param {Uint8Array} octets base SQLite décompressée
   * @returns {{schema: number, crt: number|null, modeles: any[], paquets: any[], notes: any[], cartes: any[], revisions: any[], options: ReturnType<typeof lireOptions>}}
   *   Les cartes portent `data` (brut) et, si Anki y a enregistré un état mémoire exploitable, `memoire` (décodé).
   */
  function extraire(SQL, octets) {
    let db = null;
    try {
      db = new SQL.Database(octets);
      const q = (s) => { const r = db.exec(s); return r.length ? r[0].values : []; };
      const tables = new Set(q("SELECT name FROM sqlite_master WHERE type='table'").map((r) => r[0]));
      for (const t of ['col', 'notes', 'cards']) if (!tables.has(t)) throw new ImportError('base-invalide', `table ${t} absente : ce n’est pas une collection Anki`);
      const colonnes = (t) => new Set(q(`PRAGMA table_info(${t})`).map((r) => r[1]));
      // Seules les colonnes présentes sont lues ; une colonne absente vaut null (paquets anciens ou minimaux).
      const lire = (t, noms) => { const c = colonnes(t), pris = noms.filter((n) => c.has(n)); if (!pris.length) return []; return q(`SELECT ${pris.join(',')} FROM ${t} ORDER BY ${pris[0]}`).map((v) => { const o = {}; noms.forEach((n) => { o[n] = null; }); pris.forEach((n, k) => { o[n] = v[k]; }); return o; }); };
      const col = lire('col', ['ver', 'crt', 'mod', 'conf', 'models', 'decks', 'dconf'])[0] || {};
      const schema = Number(col.ver) || 0;
      // Modèles de notes : tables `notetypes`, `fields`, `templates` (schéma récent), sinon JSON de `col.models` (schéma 11).
      let modeles = [], paquets = [];
      if (tables.has('notetypes')) {
        const champs = tables.has('fields') ? q('SELECT ntid, ord, name FROM fields ORDER BY ntid, ord') : [];
        const gab = tables.has('templates') ? q('SELECT ntid, ord, name, config FROM templates ORDER BY ntid, ord') : [];
        modeles = q('SELECT id, name FROM notetypes ORDER BY id').map(([id, nom]) => ({
          id, nom: String(nom),
          champs: champs.filter((c) => c[0] === id).map((c) => String(c[2])),
          gabarits: gab.filter((t) => t[0] === id).map((t) => { const p = protoChaines(t[3]); return { ord: t[1], nom: String(t[2]), recto: p[1] ?? '', verso: p[2] ?? '' }; }),
        }));
      } else if (col.models) {
        try {
          modeles = Object.values(JSON.parse(col.models)).map((m) => ({ id: Number(m.id), nom: String(m.name ?? ''), champs: [...(m.flds || [])].sort((a, b) => a.ord - b.ord).map((f) => String(f.name)), gabarits: (m.tmpls || []).map((t) => ({ ord: t.ord, nom: String(t.name ?? ''), recto: String(t.qfmt ?? ''), verso: String(t.afmt ?? '') })) })).sort((a, b) => a.id - b.id);
        } catch { modeles = []; }
      }
      if (tables.has('decks')) paquets = q('SELECT id, name FROM decks ORDER BY id').map(([id, nom]) => ({ id, nom: String(nom).split('\x1f').join('::') }));
      else if (col.decks) { try { paquets = Object.values(JSON.parse(col.decks)).map((d) => ({ id: Number(d.id), nom: String(d.name ?? '') })).sort((a, b) => a.id - b.id); } catch { paquets = []; } }
      const notes = lire('notes', ['id', 'guid', 'mid', 'mod', 'tags', 'flds']).map((n) => ({ id: n.id, guid: String(n.guid), mid: n.mid, mod: n.mod, tags: String(n.tags ?? '').trim(), champs: String(n.flds ?? '').split('\x1f') }));
      const cartes = lire('cards', ['id', 'nid', 'did', 'ord', 'mod', 'type', 'queue', 'due', 'ivl', 'factor', 'reps', 'lapses', 'left', 'odue', 'odid', 'flags', 'data']).map((c) => { const m = decoderDonneesCarte(c.data); if (m) c.memoire = m; return c; });
      const revisions = tables.has('revlog') ? lire('revlog', ['id', 'cid', 'ease', 'ivl', 'lastIvl', 'factor', 'time', 'type']) : [];
      const options = lireOptions({ q, tables, col });
      return { schema, crt: col.crt == null ? null : Number(col.crt), modeles, paquets, notes, cartes, revisions, options };
    } catch (x) {
      if (ImportError && x instanceof ImportError) throw x;
      throw new ImportError('base-invalide', `base illisible : ${(x && x.message) || x}`);
    } finally {
      if (db) db.close();
    }
  }

  g.KAnki = Object.freeze({ resumer, extraire, protoChaines, protoChamps, decoderDonneesCarte });
})(typeof self !== 'undefined' ? self : globalThis);
