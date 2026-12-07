import { SANITARIO, USCITA, CIFRA_VALUTA, contiene } from '../../lib/assistente-filtri.mjs';

const MODELLO = '@cf/google/gemma-4-26b-a4b-it';
const MAX_CARATTERI = 200;
const MAX_TOKEN = 150;
const ATTESA_MS = 8000;
const FINESTRA_MS = 60000;
const MAX_PER_FINESTRA = 5;

// Contatore in memoria dell'istanza: chiave = hash di IP + sale che non lascia mai la memoria.
// Niente storage, niente log: si azzera quando l'istanza riparte.
// Il sale nasce alla prima richiesta: nello scope globale i Workers vietano i valori casuali.
let SALE = null;
const contatori = new Map();

const HEADER = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};
const rispondi = (stato, corpo) => new Response(JSON.stringify(corpo), { status: stato, headers: HEADER });

async function chiave(ip) {
  if (!SALE) SALE = crypto.randomUUID();
  const dati = new TextEncoder().encode(`${SALE}|${ip}`);
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', dati));
  return Array.from(hash.slice(0, 12), (b) => b.toString(16).padStart(2, '0')).join('');
}

async function sopraIlLimite(ip) {
  const ora = Date.now();
  if (contatori.size > 2000) {
    for (const [k, v] of contatori) if (ora - v.inizio > FINESTRA_MS) contatori.delete(k);
  }
  const k = await chiave(ip || 'sconosciuto');
  const v = contatori.get(k);
  if (!v || ora - v.inizio > FINESTRA_MS) { contatori.set(k, { inizio: ora, n: 1 }); return false; }
  v.n += 1;
  return v.n > MAX_PER_FINESTRA;
}

function testoDalModello(r) {
  const m = r && r.choices && r.choices[0] && r.choices[0].message;
  const t = (m && m.content) || (r && r.response) || '';
  return String(t).trim();
}

export async function onRequestPost({ request, env }) {
  const origine = new URL(request.url).origin;
  if (request.headers.get('Origin') !== origine) return rispondi(403, { esito: 'errore' });
  if (!(request.headers.get('Content-Type') || '').startsWith('application/json')) return rispondi(415, { esito: 'errore' });

  let corpo;
  try { corpo = await request.json(); } catch { return rispondi(400, { esito: 'errore' }); }
  const lingua = corpo && corpo.lingua === 'en' ? 'en' : 'it';
  const testo = String((corpo && corpo.testo) || '').replace(/\s+/g, ' ').trim();
  if (!testo || testo.length > MAX_CARATTERI) return rispondi(400, { esito: 'errore' });

  if (await sopraIlLimite(request.headers.get('CF-Connecting-IP'))) return rispondi(429, { esito: 'limite' });

  if (contiene(testo, SANITARIO)) return rispondi(200, { esito: 'richiamo', motivo: 'ingresso' });

  try {
    const d = await env.ASSETS.fetch(new URL(`/assets/assistente/dati-${lingua}.json`, origine));
    if (!d.ok) return rispondi(503, { esito: 'errore' });
    const { sistema } = await d.json();

    const scaduto = new Promise((_, no) => setTimeout(() => no(new Error('tempo')), ATTESA_MS));
    const r = await Promise.race([
      env.AI.run(MODELLO, {
        messages: [{ role: 'system', content: sistema }, { role: 'user', content: testo }],
        max_completion_tokens: MAX_TOKEN,
        temperature: 0.2,
        // Senza, il ragionamento del modello consuma tutti i token e la risposta arriva vuota (misurato il 07/12/2026).
        chat_template_kwargs: { enable_thinking: false },
      }),
      scaduto,
    ]);
    const uscita = testoDalModello(r);
    // Il motivo dice solo quale regola ha deciso, mai il testo del modello.
    const motivo = !uscita ? 'vuota' : /RICHIAMO/.test(uscita) ? 'modello' : (contiene(uscita, USCITA) || CIFRA_VALUTA.test(uscita)) ? 'uscita' : '';
    if (motivo === 'vuota') {
      // Solo numeri e nomi di campo, mai testo: servono a capire se il ragionamento consuma i token.
      const c = r && r.choices && r.choices[0];
      const diagnosi = { fine: c && c.finish_reason, token: r && r.usage, campi: c && c.message ? Object.keys(c.message) : Object.keys(r || {}) };
      return rispondi(200, { esito: 'richiamo', motivo, diagnosi });
    }
    if (motivo) return rispondi(200, { esito: 'richiamo', motivo });
    return rispondi(200, { esito: 'ok', testo: uscita.slice(0, 600) });
  } catch {
    return rispondi(503, { esito: 'errore' });
  }
}

export function onRequest() {
  return new Response(null, { status: 405, headers: { Allow: 'POST', 'Cache-Control': 'no-store' } });
}
