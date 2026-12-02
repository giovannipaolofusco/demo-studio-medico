import { TESTI, ORARI, ASSISTENTE } from './dati.mjs';
import { S, esc, ico, tel, ora, orariBrevi, percorso } from './guscio.mjs';
import { SANITARIO } from '../../lib/assistente-filtri.mjs';

function fasce(lang) {
  const M = ASSISTENTE[lang].modulo;
  const viste = new Map();
  for (const g of ORARI.giorni) for (const t of g.turni) viste.set(`${t.apre}-${t.chiude}`, t);
  return [...viste.values()].sort((a, b) => a.apre.localeCompare(b.apre)).map((t) => ({
    valore: `${t.apre}-${t.chiude}`,
    nome: `${t.apre < '13:00' ? M.mattina : M.pomeriggio} ${ora(t.apre)}–${ora(t.chiude)}`,
  }));
}

function modulo(lang) {
  const M = ASSISTENTE[lang].modulo;
  const campo = (id, etichetta, aiuto, errore, controllo) => `<div class="assistente__campo">
  <label for="ar-${id}">${esc(etichetta)}</label>
  ${controllo}${aiuto ? `
  <p class="assistente__aiuto" id="ar-${id}-aiuto">${esc(aiuto)}</p>` : ''}
  <p class="assistente__errore" id="ar-${id}-errore" data-errore="${esc(errore)}"></p>
</div>`;
  const descr = (id, aiuto = true) => `aria-describedby="${aiuto ? `ar-${id}-aiuto ` : ''}ar-${id}-errore"`;
  return `<p class="assistente__demo">${esc(M.demo)}</p>
<form class="assistente__modulo">
${campo('nome', M.nome, M.nome_aiuto, M.nome_errore, `<input id="ar-nome" name="nome" type="text" autocomplete="name" required ${descr('nome')}>`)}
${campo('telefono', M.telefono, M.telefono_aiuto, M.telefono_errore, `<input id="ar-telefono" name="telefono" type="tel" autocomplete="tel" inputmode="tel" pattern="\\+?[0-9 ]{6,20}" required ${descr('telefono')}>`)}
${campo('fascia', M.fascia, '', M.fascia_errore, `<select id="ar-fascia" name="fascia" required ${descr('fascia', false)}>
    <option value="">${esc(M.fascia_scegli)}</option>
${fasce(lang).map((f) => `    <option value="${f.valore}">${esc(f.nome)}</option>`).join('\n')}
  </select>`)}
<fieldset class="assistente__motivi" aria-describedby="ar-motivo-errore">
  <legend>${esc(M.motivo)}</legend>
${M.motivi.map((m, i) => `  <label class="assistente__scelta-radio"><input type="radio" name="motivo" value="${esc(m)}" required${i === 0 ? ' id="ar-motivo"' : ''}> ${esc(m)}</label>`).join('\n')}
  <p class="assistente__errore" id="ar-motivo-errore" data-errore="${esc(M.motivo_errore)}"></p>
</fieldset>
<button class="pulsante assistente__invia" type="submit">${esc(M.invia)}</button>
<p class="assistente__conferma" data-conferma="${esc(M.conferma)}"></p>
</form>`;
}

function risposte(lang) {
  const A = ASSISTENTE[lang];
  const richiama = `<p class="assistente__azione"><button class="assistente__scelta" type="button" data-voce="richiamami">${esc(A.richiamami.domanda)}</button></p>`;
  const elenco = (voci) => `<ul class="assistente__elenco">${voci.map((v) => `<li>${v}</li>`).join('')}</ul>`;
  return {
    orari: `<p>${esc(A.orari.testo)}</p>${elenco(orariBrevi(lang))}<p>${esc(A.orari.coda)}</p>${richiama}`,
    dove: `<p>${esc(A.dove.testo)} ${esc(S.via)}, ${S.cap} ${esc(S.citta)} (${S.provincia}).</p><p>${esc(A.dove.coda)} <a href="${percorso(lang, 'contatti')}">${esc(A.dove.link)}</a>.</p>${richiama}`,
    servizi: `<p>${esc(A.servizi.testo)}</p>${elenco(TESTI.specialita.map((s) => `<strong>${esc(s.nome[lang])}</strong>: ${esc(s.breve[lang])}`))}<p><a href="${percorso(lang, 'servizi')}">${esc(A.servizi.link)}</a></p>${richiama}`,
    prima: `<p>${esc(A.prima.testo)}</p>${elenco(A.prima.porta.map(esc))}<p>${esc(A.prima.coda)} <a href="tel:${S.telefono_href}">${esc(tel(lang))}</a>.</p>${richiama}`,
    richiamami: `<p>${esc(A.richiamami.testo)}</p>${modulo(lang)}`,
  };
}

export const PANNELLO = (lang) => `/assets/assistente/pannello-${lang}.json`;
export const CSS_PANNELLO = '/assets/css/assistente.css';

export function assistente(lang) {
  const A = ASSISTENTE[lang];
  return `<a class="assistente-apri" href="${percorso(lang, 'contatti')}" aria-label="${esc(A.senza_js_aria)}" data-pannello="${PANNELLO(lang)}" data-css="${CSS_PANNELLO}" data-apri="${esc(A.apri)}" data-chiudi="${esc(A.chiudi)}">${ico('messaggio', 'ico ico--msg')}${ico('chiudi', 'ico ico--x')}<span class="assistente-apri__testo" data-js="${esc(A.etichetta)}">${esc(A.senza_js)}</span></a>`;
}

export function pannello(lang) {
  const A = ASSISTENTE[lang];
  const VOCI = ['orari', 'dove', 'servizi', 'prima', 'richiamami'];
  const R = risposte(lang);
  const coppie = VOCI.map((v) => `  <li class="assistente__msg assistente__msg--domanda" data-domanda="${v}"><span class="assistente__chi">${esc(A.chi_domanda)} </span>${esc(A[v].domanda)}</li>
  <li class="assistente__msg assistente__msg--risposta" data-risposta="${v}"><span class="assistente__chi">${esc(A.chi_risposta)} </span>${R[v]}</li>`).join('\n');
  const html = `<section class="assistente" id="assistente" role="dialog" aria-modal="false" aria-labelledby="assistente-titolo" aria-describedby="assistente-avviso" tabindex="-1">
  <div class="assistente__testa">
    <h2 id="assistente-titolo">${esc(A.titolo)}</h2>
    <button class="assistente__chiudi" type="button" aria-label="${esc(A.chiudi)}">${ico('chiudi')}</button>
  </div>
  <p class="assistente__avviso" id="assistente-avviso">${esc(A.avviso)}</p>
  <div class="assistente__corpo">
    <ol class="assistente__registro" aria-live="polite" aria-label="${esc(A.registro)}">
      <li class="assistente__msg assistente__msg--risposta"><p>${esc(A.saluto)}</p></li>
    </ol>
    <div class="assistente__scelte" role="group" aria-label="${esc(A.scelte)}">
${VOCI.map((v) => `      <button class="assistente__scelta" type="button" data-voce="${v}">${esc(A[v].domanda)}</button>`).join('\n')}
    </div>
    <form class="assistente__chiedi" novalidate>
      <label for="ar-domanda">${esc(A.chiedi.etichetta)}</label>
      <p class="assistente__aiuto" id="ar-domanda-avviso">${esc(A.chiedi.avviso)}</p>
      <p class="assistente__aiuto" id="ar-domanda-minori">${esc(A.chiedi.minori)}</p>
      <div class="assistente__riga">
        <input id="ar-domanda" name="domanda" type="text" maxlength="200" autocomplete="off" aria-describedby="ar-domanda-avviso ar-domanda-minori" required>
        <button class="assistente__scelta assistente__invia-domanda" type="submit">${esc(A.chiedi.invia)}</button>
      </div>
    </form>
  </div>
</section>
<ol class="assistente__riserva">
${coppie}
  <li class="assistente__msg assistente__msg--domanda" data-domanda="libera"><span class="assistente__chi">${esc(A.chi_domanda)} </span><span data-testo></span></li>
  <li class="assistente__msg assistente__msg--risposta" data-risposta="libera"><span class="assistente__chi">${esc(A.chi_risposta)} </span><p data-testo></p><p class="assistente__azione"><button class="assistente__scelta" type="button" data-voce="richiamami">${esc(A.richiamami.domanda)}</button></p></li>
</ol>`;
  const C = A.chiedi;
  return JSON.stringify({
    html: html.replace(/\n\s*/g, ''),
    filtro: SANITARIO,
    testi: { attesa: C.attesa, richiamo: C.richiamo, non_disponibile: C.non_disponibile, limite: C.limite },
  });
}

const senzaTag = (t) => t.replace(/<[^>]+>/g, '');

export function dati(lang) {
  const A = ASSISTENTE[lang];
  const C = A.chiedi;
  const voci = [
    `${lang === 'it' ? 'Studio' : 'Practice'}: ${S.nome}, ${S.via}, ${S.cap} ${S.citta} (${S.provincia}).`,
    `${lang === 'it' ? 'Telefono' : 'Phone'}: ${tel(lang)}.`,
    `${lang === 'it' ? 'Orari' : 'Opening hours'}: ${orariBrevi(lang).map(senzaTag).join('; ')}. ${A.orari.coda}`,
    `${lang === 'it' ? 'Specialità' : 'Specialties'}: ${TESTI.specialita.map((x) => `${x.nome[lang]} (${x.breve[lang]})`).join(' ')}`,
    `${lang === 'it' ? 'Prenotazioni: solo per telefono, negli orari di apertura.' : 'Bookings: by phone only, during opening hours.'}`,
    `${lang === 'it' ? 'Prima visita, cosa portare' : 'First visit, what to bring'}: ${C.porta_prompt}.`,
  ];
  return JSON.stringify({
    sistema: `${C.prompt.replace('{nome}', S.nome)}\n\n${lang === 'it' ? 'Informazioni' : 'Information'}:\n${voci.join('\n')}`,
    richiamo: C.richiamo,
  });
}
