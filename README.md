# Lead Cleaner – n8n

Workflow **n8n** che prende lead grezzi da fonti diverse (OpenStreetMap, annunci, CSV) e li rende pronti per il commerciale:
**normalizza → deduplica → assegna uno score → ordina per priorità.**

Nessuna API a pagamento: solo un Code node in JavaScript.

## Cosa fa

| Passo | Dettaglio |
|---|---|
| Normalizzazione | nomi e città in formato corretto, email in minuscolo e validate, telefono in formato `+39…`, sito ridotto al dominio |
| Deduplica | chiave = dominio → email → azienda+città; i duplicati vengono **uniti** (i campi mancanti si completano) |
| Lead scoring | 0–100 con motivazione leggibile |
| Priorità | alta ≥ 60 · media ≥ 35 · bassa |

### Regole di scoring

| Segnale | Punti |
|---|---|
| L'azienda cerca personale | +40 |
| Settore target (manifattura, logistica, meccanica, ceramica…) | +20 |
| Sito web | +15 |
| Email sul dominio aziendale (+5 se generica) | +15 |
| Telefono | +10 |

## Esempio

Input: 4 righe sporche, 2 sono la stessa azienda.

```
  ACME  srl | bologna | www.acme.it | INFO@acme.it | 051 123456
```

Output:

```json
{ "azienda": "Acme Srl", "citta": "Bologna", "sito": "https://acme.it",
  "email": "info@acme.it", "telefono": "+39051123456",
  "score": 100, "priorita": "alta", "duplicati": 2,
  "motivi": "sito, email aziendale, telefono, settore target, cerca personale" }
```

## Uso

1. n8n → **Import from file** → `workflow/lead-cleaner.json`
2. **Execute workflow**: vedi il risultato con i lead di esempio.
3. Sostituisci il nodo *Lead di esempio* con la tua fonte (Google Sheets, HTTP Request, CSV).

Il codice è anche in [`code/normalize-score.js`](code/normalize-score.js).

Fa parte di **LeadPilot**, il mio sistema di lead generation su n8n.
