## Context

- Il backend ha `/health` e il calcolo dei prezzi in `backend/src/domain/pricing.ts`, che definisce già `TARIFFS` e `Participants` (persone per tariffa).
- Non esistono prenotazioni, tabelle, utenti né un errore di dominio.

## Goals / Non-Goals

**Goals:**
- Una sola regola per i limiti, che useranno la prenotazione, la modifica e la creazione da parte dell'amministratore.

**Non-Goals:**
- Caso d'uso, endpoint, schermate, salvataggio dei limiti, ruoli e permessi: arrivano con i task che ne hanno bisogno.
- Validazione delle quantità ricevute (`TASK-EPIC02-TASK03`) e dei valori di minimo e massimo (`TASK-EPIC03-TASK05`).

## Decisions

**1. Una funzione pura in `backend/src/domain/groupLimits.ts`.**

```ts
export interface GroupLimits { min: number; max: number }
export const INITIAL_GROUP_LIMITS: GroupLimits = { min: 4, max: 16 };

export type GroupSizeError = 'GROUP_SIZE_OUT_OF_LIMITS';

export function checkGroupSize(
  participants: Participants,
  limits: GroupLimits,
  confirmedByAdmin = false,
): GroupSizeError | null
```

I limiti sono un parametro, come i prezzi in `priceBooking`: `TASK-EPIC03-TASK05` passerà quelli salvati senza toccare la regola.

**2. L'errore è un codice restituito, non un'eccezione.** Il task chiede di restituire un codice, e la stringa è già il codice stabile richiesto da `.claude/rules/backend.md`.
Alternativa: una classe di errore lanciata. Non si può ignorare per sbaglio, ma oggi aggiungerebbe solo codice.

**3. Un solo codice per visitatore e amministratore.** La schermata dell'amministratore lo userà per chiedere la conferma.
Alternativa: un secondo codice per «conferma richiesta». Non serve: cambia solo chi lo riceve.

**4. La conferma è il parametro `confirmedByAdmin`, falso se manca.** Il dominio non sa chi è l'utente. Il valore lo passa solo un caso d'uso dell'amministratore, dopo il controllo dei permessi.
Alternativa: passare il ruolo. Anticiperebbe `TASK-EPIC03-TASK01`.

**5. Si sommano le tariffe di `TARIFFS`, e una tariffa assente vale 0,** come in `priceBooking`. Così le persone contate sono le stesse che entrano nel totale. Il gruppo è accettato solo se la somma è compresa tra i limiti: scritta così, la condizione rifiuta anche una somma che non è un numero.

**6. Il gruppo di 0 persone si rifiuta dove arriva l'input,** anche con la conferma: `TASK-EPIC02-TASK03`, `TASK-EPIC03-TASK04` e `TASK-EPIC03-TASK06`. Questa regola non lo tratta come caso a parte.

## Risks / Trade-offs

- [Chi chiama la funzione ignora il codice restituito] → ogni task che la usa ha un criterio di accettazione sui limiti.
- [La prenotazione del visitatore passa la conferma ricevuta dal client] → `TASK-EPIC02-TASK03` esclude la conferma, e `TASK-EPIC03-TASK06` ha già il criterio che la rende senza effetto.
- [Con la conferma, la sola funzione accetta 0 persone] → il rifiuto è scritto nei tre task della decisione 6.

## Open Questions

1. **Conferma ripetuta.** Se l'amministratore cambia solo la guida di un gruppo già fuori dai limiti, deve confermare di nuovo? `docs/prd/requisiti.md:18` e `docs/prd/flussi.md:32` applicano i limiti attuali a ogni modifica; `TASK-EPIC03-TASK04.md:14` parla di una modifica che «porta» il gruppo fuori dai limiti. Si decide in `TASK-EPIC03-TASK04`. Non blocca: la funzione non cambia.

**Ipotesi:** `docs/prd/glossario.md:7` descrive i limiti senza eccezioni; per l'amministratore vale l'eccezione di `docs/prd/flussi.md:24`, ripresa da `TASK-EPIC02-TASK01`.
