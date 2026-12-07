# Demo: sito per studio medico con pannello di modifica

**Italiano** · [English](#english)

Sito dimostrativo di un poliambulatorio inventato, lo *Studio Medico Esempio* di Fondi (LT): medicina generale, pediatria e cardiologia. Mostra come lavoro sui siti degli studi e dei professionisti: sito statico veloce, in italiano e inglese, con orari e avvisi che la segreteria aggiorna da sola da un pannello, senza database e senza canone mensile.

- **Sito:** https://demo-studio-medico.pages.dev
- **Dati:** tutti inventati. Indirizzo, telefono, email `example.invalid`, P.IVA a zeri. Nessun nome di medico, nessuna recensione, nessuna foto di persone.

## Cosa mostra

| Funzione | Come è fatta |
|---|---|
| Pagine | Home, Lo studio, Servizi e specialità, Orari e prenotazioni, Contatti, Privacy, in italiano e inglese |
| Orari e avvisi (chiusure, vaccinazioni) | File JSON in `contenuti/`, modificabili dal pannello |
| Pannello di modifica | [Decap CMS](https://decapcms.org) in `admin/`, accesso con GitHub tramite un Worker OAuth su Cloudflare |
| Generazione delle pagine | Script Node in `scripts/` che costruiscono l'HTML dai JSON |
| Ottimizzazione | HTML, CSS e JS minificati, immagini convertite con `sharp` |
| Hosting | Cloudflare Pages, deploy automatico a ogni salvataggio |
| Assistente | Pulsante in basso a destra: cinque argomenti con risposte generate dai JSON, modulo «Richiamami» dimostrativo e campo libero che risponde con [Cloudflare Workers AI](https://developers.cloudflare.com/workers-ai/) tramite una Pages Function (`functions/api/assistente.js`) |
| Sicurezza | Content-Security-Policy e altri header in `_headers`, `security.txt` |

## Scelte per un sito sanitario

- **Nessun modulo che raccolga dati.** Le prenotazioni passano dal telefono. Il modulo «Richiamami» dell'assistente è dimostrativo: non invia e non salva niente.
- **Assistente con intelligenza artificiale, tenuto stretto.** L'avviso in testa al pannello dice che le risposte sono generate da un'AI e che non dà pareri medici. Le domande con parole sanitarie (sintomi, farmaci, diagnosi) non partono nemmeno: il browser le ferma e propone il richiamo. La Function rifà lo stesso controllo, accetta al massimo 200 caratteri e dà al modello solo i dati dello studio presi dagli stessi JSON delle pagine. Se la risposta contiene prezzi, cifre con valuta, diagnosi o farmaci, al visitatore arriva il richiamo al posto della risposta.
- **Niente conservato.** Nessun log del testo e nessun database. L'IP serve solo a limitare le domande ed esiste solo come hash in memoria per 60 secondi. Workers AI non conserva domande e risposte. Sul piano gratuito di Cloudflare c'è un tetto giornaliero: oltre, il campo libero si ferma e restano i pulsanti, senza costi.
- **Nessun tracciamento.** Niente analytics né cookie di profilazione. Font e icone sono ospitati sul sito, senza chiamate a servizi esterni.
- **Fuori dai motori di ricerca.** Tutte le pagine hanno `noindex`, nel meta e nell'header `X-Robots-Tag`: la demo non deve comparire su Google al posto di uno studio vero. In ogni pagina c'è un banner che la dichiara sito dimostrativo.

## Come funziona per la segreteria

1. Entra nel pannello `/admin/` con il suo account.
2. Cambia un orario o aggiunge un avviso, in italiano e in inglese.
3. Salva: la modifica diventa un commit, Cloudflare Pages ricostruisce il sito da solo.

Ogni modifica resta nella storia di git, quindi si può sempre tornare indietro.

## Avvio in locale

```bash
npm install
npm run build
npx serve dist
```

Serve Node 22. Le pagine HTML non sono nel repository: le genera `npm run build` dai file di `contenuti/`, così quello che si legge qui è sempre quello che va online.

In locale il campo libero dell'assistente risponde con il messaggio di ripiego: la Function e il modello girano solo su Cloudflare Pages, dove il progetto ha il binding Workers AI chiamato `AI`.

## Licenze di terze parti

Decap CMS (MIT, `admin/LICENSE`), icone Lucide (ISC, `assets/icons/LICENSE-lucide.txt`), font Public Sans e Source Serif 4 (SIL OFL, `assets/fonts/`).

## Autore

Giovanni Paolo Fusco, sviluppatore web a Fondi (LT). Sito: https://giovannipaolofusco.it

---

## English

Demo website for a fictional medical practice, *Studio Medico Esempio* in Fondi, Italy: general practice, paediatrics and cardiology. It shows how I build sites for practices and professionals: a fast static site in Italian and English, where the front desk updates opening hours and notices from an editing panel, with no database and no monthly fee.

- **Live site:** https://demo-studio-medico.pages.dev
- **Data:** all fictional. No doctors' names, no reviews, no photos of people.

**What it shows**

- Six pages in Italian and English. Opening hours and notices (closures, vaccinations) stored as JSON in `contenuti/`, edited through [Decap CMS](https://decapcms.org) in `admin/` with GitHub login via a Cloudflare OAuth Worker.
- Node scripts in `scripts/` generate the HTML at build time (the pages are not stored in the repository); HTML, CSS and JS are minified and images optimized with `sharp`.
- Hosted on Cloudflare Pages with automatic deploys on every save. Security headers in `_headers`.

**Healthcare choices:** no forms that collect data (bookings go through the phone; the assistant's call-back form is a demo and sends nothing); no tracking, with fonts and icons self-hosted; every page is `noindex` (meta and `X-Robots-Tag`) and carries a banner stating it is a demo.

**AI assistant:** a free-text field answered by Cloudflare Workers AI through a Pages Function, with a notice that answers are AI-generated and no medical advice is given. Questions containing health-related words are stopped in the browser and again in the Function, and answers containing prices, diagnoses or medicines are replaced by a call-back offer. No logs and no storage; the IP is used only for rate limiting, as an in-memory hash kept for 60 seconds. On Cloudflare's free plan a daily cap stops the field at no cost.

**Run locally:** `npm install && npm run build && npx serve dist` (Node 22).

**Author:** Giovanni Paolo Fusco, web developer in Fondi, Italy. https://giovannipaolofusco.it
