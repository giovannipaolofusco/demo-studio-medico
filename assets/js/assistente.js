(function () {
  var link = document.querySelector('.assistente-apri');
  if (!link || !('content' in document.createElement('template')) || !window.fetch) { return; }

  var testoApri = link.getAttribute('data-apri');
  var testoChiudi = link.getAttribute('data-chiudi');
  var contatti = link.getAttribute('href');
  var modello = null;
  var carico = null;
  var filtro = [];
  var testi = {};
  var inglese = document.documentElement.lang === 'en';

  function precarica() {
    if (carico) { return carico; }
    var foglio = new Promise(function (ok, ko) {
      var l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = link.getAttribute('data-css');
      l.onload = ok;
      l.onerror = ko;
      document.head.appendChild(l);
    });
    var dati = fetch(link.getAttribute('data-pannello'), { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) { throw new Error(r.status); }
      return r.json();
    }).then(function (j) {
      modello = document.createElement('template');
      modello.innerHTML = j.html;
      filtro = j.filtro || [];
      testi = j.testi || {};
    });
    carico = Promise.all([foglio, dati]);
    carico.catch(function () { carico = null; });
    return carico;
  }

  var bottone = document.createElement('button');
  bottone.type = 'button';
  bottone.className = link.className;
  while (link.firstChild) { bottone.appendChild(link.firstChild); }
  var etichetta = bottone.querySelector('.assistente-apri__testo');
  if (etichetta) { etichetta.textContent = etichetta.getAttribute('data-js'); }
  bottone.setAttribute('aria-label', testoApri);
  bottone.setAttribute('aria-expanded', 'false');
  link.parentNode.replaceChild(bottone, link);
  ['pointerenter', 'focus', 'touchstart'].forEach(function (ev) {
    bottone.addEventListener(ev, function () { precarica().catch(function () {}); }, { once: true, passive: true });
  });

  var pannello = null;
  var corpo = null;
  var registro = null;
  var ultimoModulo = [];

  function costruisci() {
    pannello = modello.content.querySelector('.assistente').cloneNode(true);
    bottone.parentNode.insertBefore(pannello, bottone.nextSibling);
    corpo = pannello.querySelector('.assistente__corpo');
    registro = pannello.querySelector('.assistente__registro');
    bottone.setAttribute('aria-controls', pannello.id);
    pannello.querySelector('.assistente__chiudi').addEventListener('click', chiudi);
    pannello.addEventListener('click', function (e) {
      var scelta = e.target.closest('[data-voce]');
      if (scelta) { rispondi(scelta.getAttribute('data-voce')); }
    });
    var chiedi = pannello.querySelector('.assistente__chiedi');
    if (chiedi) { chiedi.addEventListener('submit', domandaLibera); }
  }

  function aperto() { return bottone.getAttribute('aria-expanded') === 'true'; }

  function apri() {
    if (!pannello) {
      if (bottone.hasAttribute('aria-busy')) { return; }
      bottone.setAttribute('aria-busy', 'true');
      precarica().then(function () {
        bottone.removeAttribute('aria-busy');
        costruisci();
        apri();
      }, function () { location.assign(contatti); });
      return;
    }
    pannello.hidden = false;
    bottone.setAttribute('aria-expanded', 'true');
    bottone.setAttribute('aria-label', testoChiudi);
    pannello.focus();
  }

  function chiudi() {
    if (!pannello) { return; }
    pannello.hidden = true;
    bottone.setAttribute('aria-expanded', 'false');
    bottone.setAttribute('aria-label', testoApri);
    bottone.focus();
  }

  function copia(selettore) {
    return modello.content.querySelector(selettore).cloneNode(true);
  }

  function rispondi(voce) {
    if (voce === 'richiamami') {
      ultimoModulo.forEach(function (el) { el.remove(); });
    }
    var domanda = copia('[data-domanda="' + voce + '"]');
    var risposta = copia('[data-risposta="' + voce + '"]');
    registro.appendChild(domanda);
    registro.appendChild(risposta);
    corpo.scrollTop = domanda.offsetTop - 8;
    if (voce === 'richiamami') {
      ultimoModulo = [domanda, risposta];
      prepara(risposta.querySelector('form'));
      risposta.querySelector('input').focus();
    }
  }

  function pulito(t) {
    return ' ' + t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ') + ' ';
  }

  function aggiungiLibera(domandaTesto) {
    var domanda = copia('[data-domanda="libera"]');
    domanda.querySelector('[data-testo]').textContent = domandaTesto;
    var risposta = copia('[data-risposta="libera"]');
    registro.appendChild(domanda);
    registro.appendChild(risposta);
    corpo.scrollTop = domanda.offsetTop - 8;
    return risposta;
  }

  function scrivi(risposta, testo, attesa) {
    risposta.querySelector('[data-testo]').textContent = testo;
    risposta.querySelector('.assistente__azione').hidden = !!attesa;
    if (attesa) { risposta.setAttribute('aria-busy', 'true'); } else { risposta.removeAttribute('aria-busy'); }
  }

  var inVolo = false;
  function domandaLibera(e) {
    e.preventDefault();
    var campo = e.currentTarget.querySelector('#ar-domanda');
    var invia = e.currentTarget.querySelector('button[type="submit"]');
    var testo = campo.value.replace(/\s+/g, ' ').trim().slice(0, 200);
    if (!testo || inVolo) { return; }
    campo.value = '';
    var t = pulito(testo);
    var risposta = aggiungiLibera(testo);
    if (filtro.some(function (p) { return t.indexOf(p) !== -1; })) {
      scrivi(risposta, testi.richiamo);
      return;
    }
    inVolo = true;
    invia.disabled = true;
    scrivi(risposta, testi.attesa, true);
    var ferma = new AbortController();
    var timer = setTimeout(function () { ferma.abort(); }, 10000);
    fetch('/api/assistente', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ testo: testo, lingua: inglese ? 'en' : 'it' }),
      credentials: 'same-origin',
      signal: ferma.signal
    }).then(function (r) {
      return r.json().catch(function () { return { esito: 'errore' }; });
    }).then(function (j) {
      if (j.esito === 'ok' && j.testo) { scrivi(risposta, j.testo); return; }
      if (j.esito === 'richiamo') { scrivi(risposta, testi.richiamo); return; }
      if (j.esito === 'limite') {
        scrivi(risposta, testi.limite);
        campo.disabled = true;
        return;
      }
      scrivi(risposta, testi.non_disponibile);
    }, function () {
      scrivi(risposta, testi.non_disponibile);
    }).then(function () {
      clearTimeout(timer);
      inVolo = false;
      invia.disabled = campo.disabled;
    });
  }

  function prepara(modulo) {
    var conferma = modulo.querySelector('.assistente__conferma');
    var campi = modulo.querySelectorAll('input, select');

    function errore(campo) {
      var id = campo.type === 'radio' ? 'ar-motivo-errore' : campo.id + '-errore';
      return modulo.querySelector('#' + id);
    }
    function pulisci(campo) {
      var gruppo = campo.type === 'radio' ? modulo.querySelectorAll('[name="' + campo.name + '"]') : [campo];
      Array.prototype.forEach.call(gruppo, function (c) { c.setCustomValidity(''); c.removeAttribute('aria-invalid'); });
      errore(campo).textContent = '';
    }

    Array.prototype.forEach.call(campi, function (campo) {
      campo.addEventListener('invalid', function () {
        var testo = errore(campo).getAttribute('data-errore');
        campo.setCustomValidity(testo);
        campo.setAttribute('aria-invalid', 'true');
        errore(campo).textContent = testo;
      });
      campo.addEventListener(campo.tagName === 'SELECT' || campo.type === 'radio' ? 'change' : 'input', function () {
        pulisci(campo);
        conferma.textContent = '';
      });
    });

    modulo.addEventListener('submit', function (e) {
      e.preventDefault();
      modulo.reset();
      Array.prototype.forEach.call(campi, pulisci);
      conferma.textContent = conferma.getAttribute('data-conferma');
    });
  }

  bottone.addEventListener('click', function () {
    if (aperto()) { chiudi(); } else { apri(); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && aperto()) { chiudi(); }
  });
})();
