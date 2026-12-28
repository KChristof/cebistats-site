// Lecture d'un fichier Excel (.xlsx) ou texte (.csv, .tsv, .txt), dans le navigateur et sans bibliothèque.
// Le fichier n'est ni envoyé ni enregistré : il est lu en mémoire, puis oublié.
import { Souci } from './lecture.js';

const MAX_LIGNES = 20000, MAX_COLONNES = 200;

/** Renvoie le contenu de la première feuille : un tableau de lignes de textes */
export async function lireFichier(f) {
  const nom = f.name.toLowerCase();
  if (/\.(xls|ods|numbers|sav|dta)$/.test(nom)) throw new Souci('Ce format n’est pas lu ici. Enregistrez le fichier au format .xlsx ou .csv, puis importez-le.');
  const buf = await f.arrayBuffer();
  const zip = new Uint8Array(buf, 0, Math.min(4, buf.byteLength));
  const m = zip[0] === 0x50 && zip[1] === 0x4b ? await lireXlsx(buf) : lireTexte(buf);
  return nettoyer(m);
}

/** Retire les lignes et les colonnes entièrement vides */
function nettoyer(m) {
  const lignes = m.map((l) => l.map((c) => (c ?? '').trim())).filter((l) => l.some((c) => c !== ''));
  if (!lignes.length) throw new Souci('Le fichier ne contient aucune donnée.');
  const k = Math.max(...lignes.map((l) => l.length)), garder = [];
  for (let j = 0; j < k; j++) if (lignes.some((l) => (l[j] ?? '') !== '')) garder.push(j);
  return lignes.map((l) => garder.map((j) => l[j] ?? ''));
}

// Fichiers texte : séparateur détecté (tabulation, point-virgule ou virgule), guillemets respectés.
function lireTexte(buf) {
  let t;
  try { t = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { t = new TextDecoder('windows-1252').decode(buf); }
  t = t.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n');
  const essai = t.split('\n').slice(0, 30).join('\n').replace(/"[^"]*"/g, '');
  const sep = essai.includes('\t') ? '\t' : essai.includes(';') ? ';' : essai.includes(',') ? ',' : null;
  const m = [];
  let l = [], c = '', guillemets = false;
  for (let i = 0; i < t.length; i++) {
    const x = t[i];
    if (guillemets) {
      if (x === '"' && t[i + 1] === '"') { c += '"'; i++; } else if (x === '"') guillemets = false; else c += x;
    } else if (x === '"' && c === '') guillemets = true;
    else if (x === sep) { l.push(c); c = ''; }
    else if (x === '\n') { l.push(c); m.push(l); l = []; c = ''; if (m.length > MAX_LIGNES) break; }
    else c += x;
  }
  if (c !== '' || l.length) { l.push(c); m.push(l); }
  return m;
}

// Fichiers .xlsx : une archive zip de fichiers XML. On lit la première feuille et ses textes partagés.
async function lireXlsx(buf) {
  const v = new DataView(buf), u8 = new Uint8Array(buf), dec = new TextDecoder();
  let fin = -1;
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 66000); i--) if (v.getUint32(i, true) === 0x06054b50) { fin = i; break; }
  if (fin < 0) throw new Souci('Ce fichier Excel est illisible. Enregistrez-le de nouveau au format .xlsx ou .csv.');
  const fichiers = new Map();
  for (let k = 0, p = v.getUint32(fin + 16, true), n = v.getUint16(fin + 10, true); k < n && v.getUint32(p, true) === 0x02014b50; k++) {
    const ln = v.getUint16(p + 28, true);
    fichiers.set(dec.decode(u8.subarray(p + 46, p + 46 + ln)), { methode: v.getUint16(p + 10, true), taille: v.getUint32(p + 20, true), debut: v.getUint32(p + 42, true) });
    p += 46 + ln + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  const extraire = async (chemin) => {
    const f = fichiers.get(chemin);
    if (!f) return null;
    const d = f.debut + 30 + v.getUint16(f.debut + 26, true) + v.getUint16(f.debut + 28, true), brut = u8.subarray(d, d + f.taille);
    if (f.methode === 0) return dec.decode(brut);
    if (f.methode !== 8 || typeof DecompressionStream === 'undefined') throw new Souci('Votre navigateur ne sait pas ouvrir ce fichier Excel. Enregistrez-le au format .csv, ou copiez-collez les colonnes.');
    return new Response(new Blob([brut]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  };
  const xml = (t) => new DOMParser().parseFromString(t, 'application/xml');
  const tous = (doc, nom) => [...doc.getElementsByTagNameNS('*', nom)];

  // Première feuille du classeur, dans l'ordre des onglets
  let chemin = null;
  const classeur = await extraire('xl/workbook.xml'), liens = await extraire('xl/_rels/workbook.xml.rels');
  if (classeur && liens) {
    const feuille = tous(xml(classeur), 'sheet')[0], id = feuille && [...feuille.attributes].find((a) => a.localName === 'id' && a.prefix)?.value;
    const cible = id && tous(xml(liens), 'Relationship').find((r) => r.getAttribute('Id') === id)?.getAttribute('Target');
    if (cible) chemin = cible.startsWith('/') ? cible.slice(1) : `xl/${cible.replace(/^\.\//, '')}`;
  }
  if (!chemin || !fichiers.has(chemin)) chemin = [...fichiers.keys()].filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort((a, b) => parseInt(a.match(/\d+/)[0], 10) - parseInt(b.match(/\d+/)[0], 10))[0];
  if (!chemin) throw new Souci('Aucune feuille trouvée dans ce fichier Excel.');

  const partages = await extraire('xl/sharedStrings.xml');
  const textes = partages ? tous(xml(partages), 'si').map((si) => tous(si, 't').filter((t) => t.parentNode.localName !== 'rPh').map((t) => t.textContent).join('')) : [];
  const m = [];
  let suivante = 0;
  for (const ligne of tous(xml(await extraire(chemin)), 'row')) {
    const i = (Number(ligne.getAttribute('r')) || suivante + 1) - 1;
    suivante = i + 1;
    if (i >= MAX_LIGNES) break;
    let colSuivante = 0;
    for (const c of [...ligne.children].filter((x) => x.localName === 'c')) {
      const ref = c.getAttribute('r'), lettres = ref ? ref.replace(/\d+$/, '') : '';
      const j = lettres ? [...lettres].reduce((s, x) => s * 26 + x.charCodeAt(0) - 64, 0) - 1 : colSuivante;
      colSuivante = j + 1;
      if (j >= MAX_COLONNES) continue;
      const type = c.getAttribute('t'), brut = [...c.children].find((x) => x.localName === 'v')?.textContent ?? '';
      let val;
      if (type === 's') val = textes[Number(brut)] ?? '';
      else if (type === 'inlineStr') val = tous(c, 't').map((t) => t.textContent).join('');
      else if (type === 'str' || type === 'b') val = brut;
      else if (type === 'e') val = '';
      else val = brut === '' ? '' : String(+Number(brut).toPrecision(15)).replace('.', ',');
      (m[i] ??= [])[j] = val;
    }
  }
  return Array.from(m, (l) => Array.from(l ?? [], (c) => c ?? ''));
}
