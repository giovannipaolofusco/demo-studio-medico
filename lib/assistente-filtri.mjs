// Una sola lista per browser e Function: il build la copia nel pannello, la Function la importa.
// Sono radici di parola: si confrontano su testo minuscolo e senza accenti.

export const SANITARIO = [
  // italiano
  'sintom', 'dolor', 'mal di', 'fa male', 'febbr', 'tosse', 'nause', 'vomit', 'diarre', 'sangu', 'emorrag',
  'svenim', 'vertigin', 'glicemi', 'diabet', 'tumor', 'cancr', 'infart', 'ictus', 'ansia', 'depress',
  'attacchi di panico', 'gravidanz', 'incinta', 'aborto', 'allergi', ' asma', ' ferit', 'frattur', 'infezion',
  'covid', 'malatti', 'patologi', 'diagnos', 'terapi', 'farmac', 'pillol', 'antibiot', 'paracetamol',
  'ibuprofen', 'tachipirin', 'aspirin', 'dosaggi', 'pressione alta', 'pressione bassa',
  // inglese
  'symptom', ' pain', ' hurt', 'ache', 'fever', 'cough', 'nausea', 'vomit', 'diarrh', 'bleed', 'blood',
  'dizz', 'faint', 'cancer', 'tumor', 'tumour', 'heart attack', 'stroke', 'anxiety', 'panic attack',
  'pregnan', 'abortion', 'allerg', 'asthma', 'wound', 'fracture', 'infection', 'disease', 'illness',
  'therap', 'medication', ' drug', ' pill', 'antibiotic', 'dosage', ' dose',
];

export const USCITA = [
  '€', 'euro', ' eur ', 'prezz', 'costo', 'costa ', 'tariff', 'price', 'fee ', 'fees', 'cost ',
  'diagnos', 'farmac', 'medication', 'antibiot', 'paracetamol', 'ibuprofen', 'tachipirin', 'aspirin',
  ' mg', 'compress', 'tablet', 'dosag', 'pillol', ' pill',
];

export const pulisci = (t) => ' ' + String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ') + ' ';

export const contiene = (testo, lista) => {
  const t = pulisci(testo);
  return lista.some((p) => t.includes(p));
};

export const CIFRA_VALUTA = /\d[\d.,]*\s?(€|euro|eur\b)|(€|eur)\s?\d/i;
