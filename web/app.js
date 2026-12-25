'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const TOUS = [1, 2, 3, 4, 5, 6, 7], deux = n => String(n).padStart(2, '0'), maj = s => s.charAt(0).toUpperCase() + s.slice(1);
const iso = d => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
const dow = d => (d.getDay() + 6) % 7 + 1, plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const hm = at => { const d = new Date(at); return deux(d.getHours()) + ':' + deux(d.getMinutes()); };
const enMin = t => +t.slice(0, 2) * 60 + +t.slice(3), enHm = m => deux(Math.floor(m / 60)) + ':' + deux(m % 60);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const jm = d => `${d.getDate() === 1 ? '1er' : d.getDate()} ${MOIS[d.getMonth()]}`;

const IC = {
  lettre: '<path d="M3 6h18v12H3zM3 7l9 6.500L21 7"/>', appel: '<path d="M6 3.500h3l1.700 4.500-2.200 1.700a12 12 0 0 0 5.800 5.800l1.700-2.200 4.500 1.700v3a2 2 0 0 1-2.200 2A17 17 0 0 1 4 5.700a2 2 0 0 1 2-2.200z"/>',
  jour: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>', gens: '<circle cx="9" cy="8.500" r="3.500"/><path d="M2.500 19c.6-3.600 3.200-5.500 6.500-5.500s5.900 1.900 6.500 5.500M16 5.300a3.500 3.500 0 0 1 0 6.400M18 14c2 .7 3.200 2.500 3.500 5"/>',
  bulle: '<path d="M4 5h16v11H11l-4.500 3.500V16H4z"/>', reglages: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  retour: '<path d="M15 5l-7 7 7 7"/>', plus: '<path d="M12 5v14M5 12h14"/>', ok: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', suite: '<path d="M9 5l7 7-7 7"/>', autre: '<path d="M4 12a8 8 0 0 1 14-5.300L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.300L4 15M4 20v-5h5"/>',
  crayon: '<path d="M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19z"/>',
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const MOTIF = {
  amour: 'M12 21C5 15.500 2 12 2 8.300A5.300 5.300 0 0 1 12 6a5.300 5.300 0 0 1 10 2.300C22 12 19 15.500 12 21z', parents: 'M12 2L1 12h3v9h6v-6h4v6h6v-9h3z',
  fratrie: 'M8 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM16 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM1 21c0-5 3-8 7-8 1.600 0 3 .5 4 1.300 1-.8 2.400-1.300 4-1.300 4 0 7 3 7 8z', proches: 'M12 1l3 7.500 8 .5-6 5 2 8-7-4.500L5 22l2-8-6-5 8-.5z',
};
const milieu = n => esc(n.replace(/^M(on|a) /, 'm$1 '));
const grp = p => (RELS[p.rel] || RELS.ami).g;
const timbre = (p, petit) => `<span class="timbre c-${grp(p)} ${petit ? 'p' : ''}" aria-hidden="true"><i></i><b><svg viewBox="0 0 24 24"><path d="${MOTIF[grp(p)]}"/></svg>${esc((p.name || RELS[p.rel].n).trim().charAt(0).toUpperCase())}</b></span>`;
const cachet = t => `<svg class="cachet" viewBox="0 0 118 58" fill="none" stroke="currentColor" stroke-width="1.400" aria-hidden="true"><circle cx="29" cy="29" r="27"/><circle cx="29" cy="29" r="20"/><text x="29" y="33.500" text-anchor="middle" fill="currentColor" stroke="none" font-family="Titre" font-size="13">${t}</text>${[13, 23, 33, 43].map(y => `<path d="M${y > 15 && y < 40 ? 56 : 52} ${y}q8-6 15 0t15 0 15 0 15 0"/>`).join('')}</svg>`;

/* ---------- État ---------- */
let S, pile = [{ n: 'accueil' }], R = null, tMot;
const neuf = () => ({ v: 1, people: [], log: [], snoozes: [], done: {}, later: {}, pays: '243', theme: 'auto', created: Date.now(),
  msgs: Object.fromEntries(Object.entries(MESSAGES).map(([g, l]) => [g, l.map(([t, m]) => ({ t, m }))])) });
const lire = () => { try { S = JSON.parse(Native.load()); } catch (e) { S = null; } if (!S || !S.people) S = neuf(); };
const garder = () => { if (!Native.save(JSON.stringify(S))) mot('Enregistrement impossible : la mémoire du téléphone est peut-être pleine.'); };
const qui = id => S.people.find(p => p.id === id);
const mot = t => { const m = $('#mot'); m.textContent = t; m.classList.add('on'); clearTimeout(tMot); tMot = setTimeout(() => m.classList.remove('on'), 2800); };
const ici = () => pile[pile.length - 1];

function theme() {
  const n = S.theme === 'nuit' || (S.theme === 'auto' && Native.dark());
  document.documentElement.className = n ? 'nuit' : '';
  const c = n ? '#0F1530' : '#E9EDF6';
  Native.bars(c, !n, $('#nav').innerHTML ? (n ? '#1A2246' : '#FFFFFF') : c);
}

/* ---------- Heures proposées ---------- */
/* Jour qui a le moins de rappels, pour répartir la famille sur la semaine. */
function joursLibres(n, base) {
  const c = TOUS.map(j => [S.people.reduce((s, p) => s + p.rules.filter(r => r.days.includes(j) && r.days.length < 7).length, 0), base.indexOf(j) < 0 ? 9 : base.indexOf(j), j]);
  return c.sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, n).map(x => x[2]).sort();
}
const regle = (kind, days, m, o) => Object.assign({ id: uid(), kind, days, mode: 'auto', time: m[1], from: m[1], to: m[2], on: true, insist: true, alarm: false }, o);
function rythme(rel) {
  const g = RELS[rel].g;
  if (g === 'amour') return [regle('choix', TOUS.slice(), MOMENTS[0])];
  if (g === 'parents') return [regle('appeler', joursLibres(2, rel === 'maman' ? [7, 3] : [6, 2]), MOMENTS[2])];
  return [regle('appeler', joursLibres(1, [6, 5, 4, 7]), MOMENTS[3])];
}
/* Heure habituelle : médiane des contacts notés, à partir de trois. */
function habitude(pid, kind) {
  const l = S.log.filter(x => x.p === pid && (kind === 'choix' || x.k === kind || x.k === 'choix') && x.at > Date.now() - 60 * 864e5).map(x => enMin(hm(x.at))).sort((a, b) => a - b);
  return l.length < 3 ? null : enHm(Math.min(1435, Math.round(l[l.length >> 1] / 5) * 5));
}
/* Une heure déjà prise par quelqu'un d'autre le même jour est décalée de 15 min. */
function libre(t, r) {
  let m = enMin(t);
  const pris = S.people.flatMap(p => p.rules).filter(x => x.id !== r.id && x.on && x.mode === 'fixe' && x.days.some(d => r.days.includes(d))).map(x => enMin(x.time));
  while (pris.some(x => Math.abs(x - m) < 10) && m < 1410) m += 15;
  return enHm(m);
}
const KINDS = { choix: 'Écrire ou appeler', ecrire: 'Écrire', appeler: 'Appeler' };
function jours(d) {
  const s = d.slice().sort().join('');
  return s === '1234567' ? 'tous les jours' : s === '12345' ? 'du lundi au vendredi' : s === '67' ? 'samedi et dimanche' : d.slice().sort().map(j => JOURS[j - 1]).join(', ').replace(/, ([^,]*)$/, ' et $1');
}
const heure = r => r.mode === 'auto' ? `entre ${r.from} et ${r.to}` : `à ${r.time}`;
function dernier(pid) {
  const l = S.log.filter(x => x.p === pid).pop();
  if (!l) return 'Pas encore de contact noté';
  const j = Math.round((plus(new Date(), 0) - plus(new Date(l.at), 0)) / 864e5);
  return `${{ ecrire: 'Message', appeler: 'Appel', choix: 'Contact' }[l.k]} ${j <= 0 ? "aujourd'hui" : j === 1 ? 'hier' : `il y a ${j} jours`}`;
}

/* ---------- Pages ---------- */
const P = {};
const haut = (t, s, dr) => `<div class="haut"><button class="rond" data-a="retour" aria-label="Retour">${ic('retour')}</button><h1>${t}${s ? `<p>${s}</p>` : ''}</h1>${dr || ''}</div>`;
const boutons = (e, p) => `<div class="rang">${e.kind !== 'appeler' ? `<button class="btn r" data-a="ecrire" data-e='${esc(JSON.stringify(e))}'>${ic('lettre')}Écrire</button>` : ''}${e.kind !== 'ecrire' ? `<button class="btn ${e.kind === 'appeler' ? 'r' : ''}" data-a="appeler" data-e='${esc(JSON.stringify(e))}'>${ic('appel')}Appeler</button>` : ''}</div>`;

P.accueil = () => {
  if (!S.pret) return P.debut();
  const now = Date.now(), d = new Date(), auj = JSON.parse(Native.day(iso(d))), dem = JSON.parse(Native.day(iso(plus(d, 1)))), st = JSON.parse(Native.status());
  let h = `<div class="haut"><h1>${maj(JOURS[dow(d) - 1])} ${jm(d)}</h1><button class="rond" data-a="aller" data-v="reglages" aria-label="Réglages">${ic('reglages')}</button></div>`;
  if (!st.notifs) h += `<div class="alerte"><b>Les notifications sont bloquées.</b> Aucun rappel ne peut s'afficher.<br><button class="btn" data-a="notifs">Autoriser les notifications</button></div>`;
  else if (!st.batterie) h += `<div class="alerte"><b>Encore une autorisation.</b> Le téléphone peut endormir l'application et retarder tes rappels.<br><button class="btn" data-a="batterie">Empêcher la mise en veille</button></div>`;
  const reste = auj.filter(e => !e.done), e = reste[0] || dem.filter(x => !x.done)[0] || JSON.parse(Native.next(1))[0];
  if (e) {
    const p = qui(e.pid), j = Math.round((plus(new Date(e.at), 0) - plus(d, 0)) / 864e5), dt = Math.round((e.at - now) / 6e4);
    const q = j > 1 ? maj(JOURS[dow(new Date(e.at)) - 1]) : j === 1 ? 'Demain' : dt < 0 ? "C'était prévu, il est encore temps" : dt < 1 ? 'Maintenant' : dt < 60 ? `Dans ${dt} min` : `Dans ${Math.floor(dt / 60)} h ${deux(dt % 60)}`;
    const m = e.kind !== 'appeler' ? Native.message(e.pid, String(e.at), 0) : '';
    h += `<div class="env"><div><div class="quand"><b>${hm(e.at)}</b>${q}</div>${cachet(hm(e.at))}<div class="dr">${timbre(p)}</div>
      <div class="tt">${e.kind === 'appeler' ? 'Appeler ' : 'À '}${milieu(p.name)}</div>${m ? `<q>${esc(m)}</q>` : `<p class="doux">${dernier(p.id)}</p>`}${boutons(e, p)}</div></div>`;
  } else h += `<div class="liste"><p class="vide">${S.people.length ? 'Aucun rappel prévu cette semaine. Ouvre un proche pour lui en ajouter un.' : 'Ajoute une première personne dans « Proches » pour recevoir tes rappels.'}</p></div>`;
  const ligne = (e, futur) => { const p = qui(e.pid); return `<div class="li ${e.done ? 'fait' : ''}"><button class="m" style="display:flex;gap:12px;align-items:center" data-a="menu" data-e='${esc(JSON.stringify(e))}'><time>${hm(e.at)}</time><span class="m"><b>${esc(p.name)}</b><small>${KINDS[e.kind]}${e.done ? ', réglé' : e.at < now ? ', pas encore fait' : ''}</small></span></button>${futur ? '' : `<button class="etat" data-a="fait" data-e='${esc(JSON.stringify(e))}' ${e.done ? 'disabled' : ''} aria-label="${e.done ? 'Réglé' : "C'est fait"} : ${esc(p.name)}">${ic('ok')}</button>`}</div>`; };
  if (auj.length) h += `<h2>Aujourd'hui</h2><div class="liste">${auj.map(x => ligne(x)).join('')}</div>`;
  if (dem.length) h += `<h2>Demain</h2><div class="liste">${dem.map(x => ligne(x, 1)).join('')}</div>`;
  return h;
};

/* Premier lancement : on choisit qui, l'application propose le rythme. */
const choixRel = sel => Object.entries(RELS).map(([k, r]) => `<button class="puce ${sel === k ? 'on' : ''}" data-a="${sel === undefined ? 'ajoute' : 'rel'}" data-v="${k}">${sel === undefined ? ic('plus') : ''}${r.n}</button>`).join('');
P.debut = () => `<div class="haut"><h1>Qui compte pour toi ?<p>Choisis les personnes. Je te propose des heures, tu pourras tout changer.</p></h1></div>
  <div class="puces">${choixRel()}</div>
  ${S.people.length ? `<div class="liste">${S.people.map(p => `<button class="li" data-a="aller" data-v="fiche" data-i="${p.id}">${timbre(p, 1)}<span class="m"><b>${esc(p.name || RELS[p.rel].n)}</b><small>${p.rules.map(resume).join('<br>')}</small></span>${ic('crayon')}</button>`).join('')}</div>
  <p style="margin-top:18px"><button class="btn r l" data-a="commencer">Commencer</button></p>` : ''}`;
const resume = r => `${KINDS[r.kind]} ${jours(r.days)}, ${heure(r)}`;

P.gens = () => `<div class="haut"><h1>Proches</h1><button class="rond" data-a="aller" data-v="fiche" aria-label="Ajouter une personne">${ic('plus')}</button></div>
  ${S.people.length ? `<div class="album">${S.people.map(p => `<button class="fiche" data-a="aller" data-v="qui" data-i="${p.id}">${timbre(p)}<span><b class="n">${esc(p.name)}</b><small>${dernier(p.id)}</small></span></button>`).join('')}</div>` : `<div class="liste"><p class="vide">Personne pour l'instant.</p></div>`}
  <p style="margin-top:16px"><button class="btn l" data-a="aller" data-v="fiche">${ic('plus')}Ajouter une personne</button></p>`;

P.qui = ({ i }) => {
  const p = qui(i); if (!p) return P.gens();
  const e = { pid: p.id, id: '', day: '', kind: 'choix' }, log = S.log.filter(x => x.p === i).slice(-8).reverse();
  return haut(esc(p.name), RELS[p.rel].n + (p.tel ? ', ' + esc(p.tel) : ''), `<button class="rond" data-a="aller" data-v="fiche" data-i="${i}" aria-label="Modifier">${ic('crayon')}</button>`) + boutons(e, p)
    + `<h2>Rappels</h2><div class="liste">${p.rules.map(r => `<div class="li"><button class="m" data-a="regle" data-i="${i}" data-r="${r.id}"><b>${KINDS[r.kind]}, ${heure(r)}</b><small>${maj(jours(r.days))}</small></button><button class="inter ${r.on ? 'on' : ''}" role="switch" aria-checked="${r.on}" aria-label="Activer ce rappel" data-a="onoff" data-i="${i}" data-r="${r.id}"></button></div>`).join('') || '<p class="vide">Aucun rappel pour cette personne.</p>'}</div>
    <button class="lien" data-a="regle" data-i="${i}">${ic('plus')}Ajouter un rappel</button>
    <h2>Derniers contacts</h2><div class="liste">${log.map(x => { const d = new Date(x.at); return `<div class="li"><span class="m"><b>${{ ecrire: 'Message', appeler: 'Appel', choix: 'Contact' }[x.k]}</b><small>${maj(JOURS[dow(d) - 1])} ${jm(d)}, ${hm(x.at)}</small></span></div>`; }).join('') || '<p class="vide">Ils s\'inscrivent ici quand tu confirmes un appel ou un message.</p>'}</div>`;
};

P.fiche = ({ i }) => {
  if (!R || R.t !== 'fiche' || R.i !== i) { const p = i && qui(i); R = { t: 'fiche', i, rel: p ? p.rel : 'maman', name: p ? p.name : 'Maman', tel: p ? p.tel : '' }; }
  return haut(i ? 'Modifier' : 'Nouvelle personne') + `<span class="et">Qui est-ce ?</span><div class="puces">${choixRel(R.rel)}</div>
    <button class="btn l" data-a="contact" style="margin-bottom:16px">${ic('gens')}Choisir dans mes contacts</button>
    <label class="champ"><span>Nom affiché dans les rappels</span><input id="f-name" value="${esc(R.name)}" maxlength="40" autocomplete="off"></label>
    <label class="champ"><span>Numéro de téléphone</span><input id="f-tel" type="tel" value="${esc(R.tel)}" maxlength="24" autocomplete="off"><small style="margin-top:6px">Sans numéro, le rappel marche, mais l'appel et WhatsApp ne s'ouvrent pas tout seuls.</small></label>
    <button class="btn r l" data-a="garderFiche">Enregistrer</button>${i ? `<p style="text-align:center;margin-top:10px"><button class="lien danger" data-a="oter">Retirer cette personne</button></p>` : ''}`;
};

P.regle = () => {
  const r = R.r, p = qui(R.i), auj = iso(new Date()), hab = habitude(R.i, r.kind), repos = r.days.length && r.days.every(d => d > 5);
  const prop = HEURES[repos ? 'repos' : r.kind === 'appeler' ? 'appeler' : 'ecrire'].map(([t, w]) => [libre(t, r), w]);
  if (hab) prop.unshift([hab, 'ton habitude']);
  return haut(R.neuf ? 'Nouveau rappel' : 'Rappel', esc(p.name)) + `<div class="seg">${Object.entries(KINDS).map(([k, n]) => `<button class="${r.kind === k ? 'on' : ''}" data-a="k" data-v="${k}">${n}</button>`).join('')}</div>
    <span class="et">Quels jours ?</span><div class="jours">${JOURS.map((j, n) => `<button class="puce ${r.days.includes(n + 1) ? 'on' : ''}" data-a="j" data-v="${n + 1}" aria-pressed="${r.days.includes(n + 1)}" aria-label="${j}">${j[0].toUpperCase()}</button>`).join('')}</div>
    <button class="lien" data-a="tous" style="margin-bottom:10px">Tous les jours</button>
    <div class="seg"><button class="${r.mode === 'fixe' ? 'on' : ''}" data-a="mode" data-v="fixe">Je fixe l'heure</button><button class="${r.mode === 'auto' ? 'on' : ''}" data-a="mode" data-v="auto">L'app choisit</button></div>
    <div class="boite">${r.mode === 'fixe' ? `<label class="champ"><span>Heure</span><input type="time" id="t-time" value="${r.time}"></label><span class="et">Heures proposées</span><div class="puces">${prop.map(([t, w]) => `<button class="puce ${r.time === t ? 'on' : ''}" data-a="t" data-v="${t}">${t} <small>${w}</small></button>`).join('')}</div>`
      : `<p class="doux" style="margin-bottom:12px">L'heure change chaque jour dans la plage que tu donnes, pour que ça ne devienne pas mécanique.</p><div class="puces">${MOMENTS.map(([n, a, b]) => `<button class="puce ${r.from === a && r.to === b ? 'on' : ''}" data-a="mom" data-v="${a} ${b}">${n}</button>`).join('')}</div>
      <div class="deux"><label class="champ"><span>Entre</span><input type="time" id="t-from" value="${r.from}"></label><label class="champ"><span>et</span><input type="time" id="t-to" value="${r.to}"></label></div>`}</div>
    <div class="liste" style="margin-bottom:18px"><button class="li ${r.insist ? 'on' : ''}" role="switch" aria-checked="${r.insist}" data-a="b" data-v="insist"><span class="m"><b>Insister</b><small>Nouveau rappel après 30 min, puis 1 h</small></span><span class="inter"></span></button>
    <button class="li ${r.alarm ? 'on' : ''}" role="switch" aria-checked="${r.alarm}" data-a="b" data-v="alarm"><span class="m"><b>Sonner comme une alarme</b><small>Sonnerie longue, même en silencieux</small></span><span class="inter"></span></button></div>
    <button class="btn r l" data-a="garderRegle" ${r.days.length ? '' : 'disabled'}>${r.days.length ? 'Enregistrer' : 'Choisis au moins un jour'}</button>${R.neuf ? '' : `<p style="text-align:center;margin-top:10px"><button class="lien danger" data-a="oterRegle">Supprimer ce rappel</button></p>`}`;
};

P.ecrire = ({ e }) => {
  const p = qui(e.pid); if (!p) return P.gens();
  if (!R || R.t !== 'ecrire' || R.pid !== e.pid) R = { t: 'ecrire', pid: e.pid, n: 0, at: String(e.at && e.day === iso(new Date()) ? e.at : Date.now()), txt: null };
  if (R.txt === null) R.txt = Native.message(e.pid, R.at, R.n);
  return haut('À ' + milieu(p.name)) + `<label class="champ"><textarea id="txt" aria-label="Message">${esc(R.txt)}</textarea></label>
    <button class="lien" data-a="idee" style="margin:-6px 0 14px">${ic('autre')}Une autre idée</button>
    ${p.tel ? `<button class="btn r l" data-a="envoi" data-v="whatsapp">Envoyer sur WhatsApp</button><div class="rang" style="margin-top:10px"><button class="btn" data-a="envoi" data-v="sms">SMS</button><button class="btn" data-a="envoi" data-v="share">Autre application</button></div>`
      : `<button class="btn r l" data-a="envoi" data-v="share">Envoyer</button><p class="doux" style="margin-top:12px">Ajoute le numéro de ${esc(p.name)} pour ouvrir directement sa conversation.</p>`}`;
};

P.textes = () => {
  const g = ici().g || 'amour';
  return `<div class="haut"><h1>Messages<p>L'application en propose un différent chaque jour.</p></h1></div><div class="puces">${Object.entries(GROUPES).map(([k, n]) => `<button class="puce ${g === k ? 'on' : ''}" data-a="g" data-v="${k}">${n}</button>`).join('')}</div>
  <div class="liste">${S.msgs[g].map((m, n) => `<button class="li" data-a="texte" data-g="${g}" data-n="${n}"><span class="m">${esc(m.t).replace(/{nom}/g, 'Prénom')}<small>${{ matin: 'Le matin', soir: 'Le soir', '': 'À toute heure' }[m.m]}</small></span></button>`).join('') || '<p class="vide">Aucun message. Ajoute le tien.</p>'}</div>
  <p style="margin-top:16px"><button class="btn l" data-a="texte" data-g="${g}">${ic('plus')}Écrire le mien</button></p>`;
};
P.texte = () => haut(R.n === undefined ? 'Nouveau message' : 'Message', GROUPES[R.g]) + `<label class="champ"><textarea id="m-t" maxlength="600" aria-label="Message">${esc(R.m.t)}</textarea><small style="margin-top:6px">{nom} sera remplacé par le nom de la personne.</small></label>
  <span class="et">Quand le proposer ?</span><div class="seg">${[['matin', 'Matin'], ['', 'Toute heure'], ['soir', 'Soir']].map(([k, n]) => `<button class="${R.m.m === k ? 'on' : ''}" data-a="mm" data-v="${k}">${n}</button>`).join('')}</div>
  <button class="btn r l" data-a="garderTexte">Enregistrer</button>${R.n === undefined ? '' : `<p style="text-align:center;margin-top:10px"><button class="lien danger" data-a="oterTexte">Supprimer ce message</button></p>`}`;

P.reglages = () => haut('Réglages') + `<span class="et">Apparence</span><div class="seg">${[['auto', 'Comme le téléphone'], ['jour', 'Clair'], ['nuit', 'Sombre']].map(([k, n]) => `<button class="${S.theme === k ? 'on' : ''}" data-a="theme" data-v="${k}">${n}</button>`).join('')}</div>
  <label class="champ"><span>Indicatif du pays, pour WhatsApp</span><input id="pays" inputmode="numeric" maxlength="4" value="${esc(S.pays)}"><small style="margin-top:6px">243 pour la RDC. Il s'ajoute aux numéros qui commencent par 0.</small></label>
  <h2>Vérifier les rappels</h2><div class="liste"><button class="li" data-a="essai"><span class="m"><b>Essayer un rappel</b><small>Il arrive dans 5 secondes</small></span></button><button class="li" data-a="essai" data-v="1"><span class="m"><b>Essayer l'alarme</b><small>Elle sonne dans 5 secondes</small></span></button><button class="li" data-a="sons"><span class="m"><b>Sons et vibrations</b><small>Dans les réglages du téléphone</small></span>${ic('suite')}</button></div>
  <p class="doux" style="margin-top:18px">Tes proches, tes messages et ton historique restent dans ton téléphone.</p>`;

/* ---------- Navigation ---------- */
function rendre(garderPos) {
  const c = ici(), m = $('#page'), y = m.scrollTop, racine = pile.length === 1 && S.pret;
  $('#nav').innerHTML = racine ? [['accueil', "Aujourd'hui", 'jour'], ['gens', 'Proches', 'gens'], ['textes', 'Messages', 'bulle']].map(([k, n, i]) => `<button class="${c.n === k ? 'on' : ''}" data-a="onglet" data-v="${k}" ${c.n === k ? 'aria-current="page"' : ''}>${ic(i)}${n}</button>`).join('') : '';
  m.innerHTML = P[c.n](c);
  m.scrollTop = garderPos ? y : 0;
  theme();
}
const aller = (n, o) => { pile.push(Object.assign({ n }, o)); rendre(); };
const retour = () => { R = null; if (pile.length > 1) pile.pop(); rendre(); };
const fermer = () => { $('#voile').className = ''; $('#voile').innerHTML = ''; };
const feuille = h => { $('#voile').innerHTML = `<div class="feuille" role="dialog">${h}</div>`; $('#voile').className = 'on'; };
/* Reprend ce qui est tapé avant de redessiner la page. */
function saisie() {
  if (!R) return;
  const v = id => $(id) ? $(id).value : undefined, p = (o, k, x) => { if (x !== undefined && x !== '') o[k] = x; };
  if (R.t === 'fiche' && $('#f-name')) { R.name = v('#f-name'); R.tel = v('#f-tel'); }
  if (R.t === 'regle') { p(R.r, 'time', v('#t-time')); p(R.r, 'from', v('#t-from')); p(R.r, 'to', v('#t-to')); }
  if (R.t === 'texte' && $('#m-t')) R.m.t = v('#m-t');
  if (R.t === 'ecrire' && $('#txt')) R.txt = v('#txt');
}
const attente = (e, kind) => { S.attente = { e, kind, at: Date.now() }; garder(); };
function appeler(e) {
  const p = qui(e.pid); if (!p) return;
  if (!p.tel) { mot(`Ajoute d'abord le numéro de ${p.name}.`); R = null; return aller('fiche', { i: p.id }); }
  attente(e, 'appeler'); Native.dial(p.tel);
}
/* Au retour d'un appel ou d'un message : est-ce fait ? */
function demander() {
  const a = S.attente, p = a && qui(a.e.pid);
  if (!a || Date.now() - a.at < 1500) return;
  if (!p || Date.now() - a.at > 6 * 36e5) { delete S.attente; garder(); return; }
  const t = a.kind === 'appeler';
  feuille(`<h2>${t ? `Tu as eu ${milieu(p.name)} ?` : `Message envoyé à ${milieu(p.name)} ?`}</h2><p>${t ? 'Si oui, les rappels s\'arrêtent pour ce moment.' : 'Si oui, je ne te relance plus pour ce moment.'}</p>
    <button class="btn r" data-a="rep" data-v="oui">${t ? 'Oui, on s\'est parlé' : 'Oui, c\'est envoyé'}</button><button class="btn" data-a="rep" data-v="tard">${t ? 'Pas de réponse, rappelle-moi dans 30 min' : 'Pas encore, rappelle-moi dans 30 min'}</button><button class="btn" data-a="rep" data-v="non">Fermer</button>`);
}

const A = {
  retour, aller: d => { R = null; aller(d.v, { i: d.i }); },
  onglet: d => { R = null; pile = [{ n: d.v }]; rendre(); },
  notifs: () => Native.askNotifs(), batterie: () => Native.askBattery(), sons: () => Native.sounds(),
  essai: d => { Native.test(!!d.v); mot('Verrouille l\'écran si tu veux : ça arrive.'); },
  theme: d => { S.theme = d.v; garder(); rendre(1); },
  ajoute: d => { const r = RELS[d.v]; S.people.push({ id: uid(), rel: d.v, name: r.nom, tel: '', rules: rythme(d.v) }); garder(); if (!r.nom) { R = null; aller('fiche', { i: S.people[S.people.length - 1].id }); } else rendre(1); },
  commencer: () => { const p = S.people.find(x => !x.name); if (p) { R = null; mot('Il manque un nom.'); return aller('fiche', { i: p.id }); } S.pret = true; garder(); rendre(); if (!JSON.parse(Native.status()).notifs) Native.askNotifs(); },
  rel: d => { const avant = RELS[R.rel].nom; if (!R.name || R.name === avant) R.name = RELS[d.v].nom; R.rel = d.v; rendre(1); },
  contact: () => Native.pick(),
  garderFiche: () => {
    const name = R.name.trim(), tel = R.tel.trim();
    if (!name) return mot('Écris un nom pour les rappels.');
    if (tel && tel.replace(/\D/g, '').length < 6) return mot('Ce numéro semble trop court.');
    let p = R.i && qui(R.i);
    if (p) Object.assign(p, { name, tel, rel: R.rel });
    else { p = { id: uid(), rel: R.rel, name, tel, rules: rythme(R.rel) }; S.people.push(p); }
    garder(); const neuve = !R.i; R = null; pile.pop(); if (neuve) return aller('qui', { i: p.id }); rendre();
  },
  oter: () => feuille(`<h2>Retirer ${esc(qui(R.i).name)} ?</h2><p>Ses rappels et son historique seront effacés.</p><button class="btn r" data-a="oterOui">Retirer</button><button class="btn" data-a="fermer">Annuler</button>`),
  oterOui: () => { const i = R.i; S.people = S.people.filter(p => p.id !== i); S.log = S.log.filter(x => x.p !== i); S.snoozes = S.snoozes.filter(x => x.p !== i); R = null; garder(); fermer(); pile = [{ n: S.pret ? 'gens' : 'accueil' }]; rendre(); },
  fermer, 
  onoff: d => { const r = qui(d.i).rules.find(x => x.id === d.r); r.on = !r.on; garder(); rendre(1); },
  regle: d => { const r = d.r && qui(d.i).rules.find(x => x.id === d.r); R = { t: 'regle', i: d.i, neuf: !r, r: r ? JSON.parse(JSON.stringify(r)) : regle(grp(qui(d.i)) === 'amour' ? 'appeler' : 'ecrire', TOUS.slice(), MOMENTS[3], { mode: 'fixe', time: '20:00' }) }; aller('regle'); },
  k: d => { R.r.kind = d.v; rendre(1); }, tous: () => { R.r.days = TOUS.slice(); rendre(1); },
  j: d => { const v = +d.v, l = R.r.days; R.r.days = l.includes(v) ? l.filter(x => x !== v) : l.concat(v); rendre(1); },
  mode: d => { R.r.mode = d.v; rendre(1); }, t: d => { R.r.time = d.v; rendre(1); },
  mom: d => { [R.r.from, R.r.to] = d.v.split(' '); rendre(1); }, b: d => { R.r[d.v] = !R.r[d.v]; rendre(1); },
  garderRegle: () => {
    const r = R.r, l = qui(R.i).rules, k = l.findIndex(x => x.id === r.id);
    if (r.mode === 'auto' && enMin(r.to) < enMin(r.from)) return mot('La deuxième heure doit venir après la première.');
    if (k < 0) l.push(r); else {
      const o = l[k]; l[k] = r;
      // Heure déplacée : le rappel d'aujourd'hui redevient à faire, sauf si le contact a déjà eu lieu.
      if (o.time !== r.time || o.mode !== r.mode || o.from !== r.from || o.to !== r.to) delete S.later[r.id];
    }
    garder(); retour(); mot('Rappel enregistré.');
  },
  oterRegle: () => { const p = qui(R.i); p.rules = p.rules.filter(x => x.id !== R.r.id); garder(); retour(); mot('Rappel supprimé.'); },
  ecrire: d => { R = null; aller('ecrire', { e: JSON.parse(d.e) }); }, appeler: d => appeler(JSON.parse(d.e)),
  idee: () => { R.n++; R.txt = null; rendre(1); },
  envoi: d => {
    const t = R.txt.trim(), e = ici().e, p = qui(e.pid); if (!t) return mot('Le message est vide.');
    attente(e, 'ecrire'); R = null; pile.pop(); rendre();
    d.v === 'share' ? Native.share(t) : Native[d.v](p.tel, t);
  },
  rep: d => {
    const { e, kind } = S.attente; delete S.attente; garder(); fermer();
    if (d.v === 'oui') { Native.done(e.pid, e.id, kind, e.day); mot('Noté.'); }
    if (d.v === 'tard') { Native.later(e.pid, e.id, kind, e.day, 30); mot('Je te le rappelle dans 30 min.'); }
    lire(); rendre(1);
  },
  fait: d => { const e = JSON.parse(d.e); Native.done(e.pid, e.id, e.kind, e.day); lire(); rendre(1); mot('Noté.'); },
  menu: d => {
    const e = JSON.parse(d.e), p = qui(e.pid), x = `data-e='${esc(d.e)}'`, auj = e.day === iso(new Date());
    feuille(`<h2>${esc(e.title)}</h2><p>${hm(e.at)}, ${dernier(p.id).toLowerCase()}</p>${e.kind !== 'appeler' ? `<button class="btn r" data-a="ecrire" ${x}>${ic('lettre')}Écrire</button>` : ''}${e.kind !== 'ecrire' ? `<button class="btn ${e.kind === 'appeler' ? 'r' : ''}" data-a="appeler" ${x}>${ic('appel')}Appeler</button>` : ''}
      ${e.done ? '' : `<button class="btn" data-a="passer" ${x}>${auj ? "Pas aujourd'hui" : 'Pas demain'}</button>`}<button class="btn" data-a="regle" data-i="${p.id}" data-r="${e.id}">Changer l'heure ou les jours</button><button class="btn" data-a="fermer">Fermer</button>`);
  },
  passer: d => { const e = JSON.parse(d.e); Native.skip(e.id, e.day); lire(); rendre(1); },
  g: d => { ici().g = d.v; rendre(); },
  texte: d => { R = { t: 'texte', g: d.g, n: d.n === undefined ? undefined : +d.n, m: d.n === undefined ? { t: '', m: '' } : Object.assign({}, S.msgs[d.g][d.n]) }; aller('texte'); },
  mm: d => { R.m.m = d.v; rendre(1); },
  garderTexte: () => { if (!R.m.t.trim()) return mot('Le message est vide.'); R.m.t = R.m.t.trim(); if (R.n === undefined) S.msgs[R.g].unshift(R.m); else S.msgs[R.g][R.n] = R.m; garder(); retour(); },
  oterTexte: () => { S.msgs[R.g].splice(R.n, 1); garder(); retour(); },
};
document.addEventListener('click', ev => {
  if (ev.target.id === 'voile') { if (!S.attente) fermer(); return; }
  const b = ev.target.closest('[data-a]'); if (!b || b.disabled) return;
  saisie();
  if (b.closest('#voile') && !['oterOui', 'rep'].includes(b.dataset.a)) fermer();
  A[b.dataset.a](Object.assign({}, b.dataset));
});
document.addEventListener('change', ev => {
  if (ev.target.type === 'time') { saisie(); rendre(1); }
  if (ev.target.id === 'pays') { S.pays = ev.target.value.replace(/\D/g, '') || '243'; ev.target.value = S.pays; garder(); }
});

/* Appelé par Android */
const App = {
  theme, reload: () => { saisie(); lire(); rendre(1); }, resume: () => { App.reload(); if (!$('#voile').className) demander(); },
  back: () => { if ($('#voile').className) { if (S.attente) A.rep({ v: 'non' }); else fermer(); return true; } if (pile.length > 1) { retour(); return true; } if (ici().n !== 'accueil') { A.onglet({ v: 'accueil' }); return true; } return false; },
  contact: c => { if (!R || R.t !== 'fiche') return; saisie(); if (!R.name || R.name === RELS[R.rel].nom && !RELS[R.rel].nom) R.name = c.name || ''; R.tel = c.tel || ''; rendre(1); },
  go: (page, e) => { lire(); fermer(); R = null; pile = [{ n: 'accueil' }]; if (!S.pret || !qui(e.pid)) return rendre(); if (page === 'ecrire') return aller('ecrire', { e }); rendre(); if (page === 'appeler') appeler(e); },
};
lire(); rendre();
setInterval(() => { if (pile.length === 1 && ici().n === 'accueil' && S.pret && !$('#voile').className) rendre(1); }, 30000);
