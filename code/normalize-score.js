// n8n Code node ("Run Once for All Items")
// Normalizza, deduplica e assegna uno score ai lead.
const FREE = ['gmail.com','yahoo.com','yahoo.it','hotmail.com','hotmail.it','outlook.com','libero.it','virgilio.it','icloud.com','tiscali.it'];
const TARGET = ['manifattur','logistic','meccanic','alimentar','ceramic','packaging','automotive','commercio'];

const clean = s => (s ?? '').toString().trim().replace(/\s+/g, ' ');
const title = s => clean(s).toLowerCase().replace(/(^|[\s'-])\p{L}/gu, m => m.toUpperCase());
const domainOf = url => {
  const u = clean(url).toLowerCase();
  if (!u) return '';
  try { return new URL(u.startsWith('http') ? u : 'https://' + u).hostname.replace(/^www\./, ''); }
  catch { return ''; }
};
const phone = p => {
  let d = clean(p).replace(/[^\d+]/g, '');
  if (!d) return '';
  if (d.startsWith('00')) d = '+' + d.slice(2);
  if (!d.startsWith('+')) d = '+39' + d;
  return d;
};

const seen = new Map();
const out = [];
for (const { json: r } of $input.all()) {
  const email = clean(r.email).toLowerCase();
  const emailOk = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(email);
  const emailDomain = emailOk ? email.split('@')[1] : '';
  const domain = domainOf(r.website) || (FREE.includes(emailDomain) ? '' : emailDomain);
  const lead = {
    azienda: title(r.company),
    citta: title(r.city),
    settore: clean(r.sector).toLowerCase(),
    sito: domain ? 'https://' + domain : '',
    email: emailOk ? email : '',
    telefono: phone(r.phone),
    fonte: clean(r.source) || 'sconosciuta',
  };
  const key = domain || lead.email || (lead.azienda + '|' + lead.citta).toLowerCase();
  if (!key || key === '|') continue;

  let score = 0; const motivi = [];
  if (lead.sito) { score += 15; motivi.push('sito'); }
  if (lead.email && domain && lead.email.endsWith('@' + domain)) { score += 15; motivi.push('email aziendale'); }
  else if (lead.email) { score += 5; motivi.push('email generica'); }
  if (lead.telefono) { score += 10; motivi.push('telefono'); }
  if (TARGET.some(t => lead.settore.includes(t))) { score += 20; motivi.push('settore target'); }
  if (/^(si|sì|yes|true|1)$/i.test(clean(r.hiring))) { score += 40; motivi.push('cerca personale'); }
  lead.score = Math.min(score, 100);
  lead.motivi = motivi.join(', ');
  lead.priorita = score >= 60 ? 'alta' : score >= 35 ? 'media' : 'bassa';

  if (seen.has(key)) {
    const prev = seen.get(key);
    for (const k of Object.keys(lead)) if (!prev[k] && lead[k]) prev[k] = lead[k];
    prev.duplicati = (prev.duplicati || 1) + 1;
    continue;
  }
  seen.set(key, lead); out.push(lead);
}
out.sort((a, b) => b.score - a.score);
return out.map(json => ({ json }));
