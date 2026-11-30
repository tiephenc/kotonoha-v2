// KOTONOHA 2 · documents personnels typés (notes du carnet, textes de lecture, productions de l'atelier, compositions de la salle
// lofi, séances du calendrier…). Couche application au-dessus du journal (DC-6) : chaque enregistrement est une révision
// `doc.rev` dont le texte vit dans un objet salé hors journal ; il est donc sauvegardé, exporté et synchronisé comme le reste.
//
// Règles (directive « aucun écrasement silencieux, aucune perte ») :
// - une révision a un seul parent ; deux appareils qui modifient le même document hors ligne produisent deux « têtes » : le document
//   est alors EN CONFLIT, les deux versions restent lisibles, aucune n'est choisie à la place de l'apprenant ;
// - résoudre un conflit écrit une nouvelle révision qui nomme, dans son contenu, les versions qu'elle remplace (`remplace`) ;
//   ces versions restent dans l'historique ;
// - supprimer met à la corbeille (réversible) ; l'effacement définitif relève de l'écran dédié (#/effacement).

const FORMAT = 'kotonoha2-doc';
export const TYPE = /^[a-z][a-z0-9-]{1,31}$/;
/** Taille maximale du contenu d'un document (caractères JSON) : un texte de lecture long reste possible. */
export const TAILLE_MAX = 200_000;

const lireContenu = (texte) => {
  try {
    const c = JSON.parse(texte);
    if (!c || c.f !== FORMAT || c.v !== 1 || !TYPE.test(c.type) || typeof c.data !== 'object' || c.data === null) return null;
    return { type: c.type, data: c.data, remplace: Array.isArray(c.remplace) ? c.remplace.filter((x) => typeof x === 'string') : [] };
  } catch { return null; }
};

/**
 * Documents personnels du journal.
 * @param {any} journal journal ouvert (app/journal.js)
 */
export function documents(journal) {
  /** Tous les documents typés, avec leur état. */
  async function tous() {
    const objets = new Map((await journal.objects()).map((o) => [o.id, o]));
    const acc = journal.derived.acc.docs, out = new Map();
    for (const [id, d] of Object.entries(journal.view.docs)) {
      const revs = acc[id]?.revs ?? {};
      const versions = [];
      let manquantes = 0;
      for (const obj of d.heads) {
        const o = objets.get(obj), c = o ? lireContenu(o.content) : null;
        if (!c) { manquantes++; continue; }
        versions.push({ obj, t: revs[obj]?.t ?? 0, ...c });
      }
      if (!versions.length) { if (d.heads.length) out.set(id, { id, type: null, illisible: true, manquantes, corbeille: d.trashed }); continue; }
      const remplacees = new Set(versions.flatMap((v) => v.remplace));
      const vivantes = versions.filter((v) => !remplacees.has(v.obj)).sort((a, b) => b.t - a.t || (a.obj < b.obj ? -1 : 1));
      const [p, ...autres] = vivantes.length ? vivantes : versions;
      const dates = Object.values(revs).map((r) => r.t);
      out.set(id, {
        id, type: p.type, data: p.data, obj: p.obj, t: p.t, cree: Math.min(...dates), revisions: d.revs,
        conflits: autres.map((v) => ({ obj: v.obj, t: v.t, data: v.data })), manquantes, corbeille: d.trashed, trash: d.trash,
      });
    }
    return out;
  }

  async function ecrire(docId, type, data, parent, remplace = []) {
    if (!TYPE.test(type)) throw new RangeError(`type de document invalide : ${type}`);
    const texte = JSON.stringify({ f: FORMAT, v: 1, type, data, ...(remplace.length ? { remplace } : {}) });
    if (texte.length > TAILLE_MAX) { const e = new Error('document trop long'); e.code = 'trop-long'; throw e; }
    if (!journal.canStartActivity()) { const e = new Error('des actions précédentes ne sont pas encore enregistrées'); e.code = 'blocked'; throw e; }
    const r = await journal.revise(docId, texte, parent);
    return { id: docId, saved: r.saved !== false, obj: r.obj?.id };
  }

  return {
    tous,
    /** Documents d'un type, du plus récent au plus ancien (hors corbeille par défaut). */
    async lister(type, { corbeille = false } = {}) {
      return [...(await tous()).values()].filter((d) => d.type === type && d.corbeille === corbeille).sort((a, b) => b.t - a.t);
    },
    async lire(id) { return (await tous()).get(id) ?? null; },
    /** Crée un document. */
    async creer(type, data) { return ecrire(journal.newDocId(), type, data, null); },
    /**
     * Modifie un document à partir de la version affichée (`depuis`, identifiant d'objet). Si une autre version est apparue entre-temps
     * (autre appareil), la modification est enregistrée à côté et le document passe en conflit : rien n'est écrasé.
     */
    async modifier(id, data, { depuis } = {}) {
      const d = (await tous()).get(id);
      if (!d || !d.type) throw new Error('document introuvable');
      return ecrire(id, d.type, data, depuis ?? d.obj);
    },
    /** Résout un conflit : la nouvelle version remplace TOUTES les versions vivantes (elles restent dans l'historique). */
    async resoudre(id, data) {
      const d = (await tous()).get(id);
      if (!d || !d.type) throw new Error('document introuvable');
      return ecrire(id, d.type, data, d.obj, [d.obj, ...d.conflits.map((c) => c.obj)]);
    },
    corbeille: (id) => journal.trash(id),
    async restaurer(id) {
      const d = journal.view.docs[id];
      if (!d?.trash?.length) return null;
      return journal.untrash(id, d.trash);
    },
  };
}
