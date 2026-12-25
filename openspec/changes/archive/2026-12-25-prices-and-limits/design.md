## Context

- Il dominio ha già i prezzi in centesimi con i valori iniziali (`backend/src/domain/pricing.ts:4-19`), il calcolo del totale e il controllo del gruppo, che ricevono prezzi e limiti come parametri (`pricing.ts:31`, `groupLimits.ts:12`). Nessun caso d'uso li chiama ancora: le prenotazioni non esistono.
- Il calendario salva già una configurazione unica, con i valori iniziali nel dominio (`backend/src/adapters/outbound/postgres/postgresCalendarStore.ts`).
- L'area amministrativa ha due schermate, il menu e l'avviso per le modifiche non salvate.
- Il disegno «Prezzi e limiti» ha due colonne, un solo «Salva», e «nessuno» nel campo delle visite contemporanee. Non mostra gli errori, né un prezzo con i centesimi.
- Useranno prezzi e limiti `TASK-EPIC02-TASK03`, `TASK-EPIC03-TASK04` e `TASK-EPIC03-TASK06`.

## Goals / Non-Goals

**Goals:**
- Salvare prezzi e limiti in un posto solo, da cui li leggeranno le prenotazioni.
- Una schermata che non lascia salvare valori impossibili.

**Non-Goals:**
- Ogni controllo sulle prenotazioni.
- Storia dei prezzi, date di validità, tariffe nuove, durata dello slot modificabile: nessun documento li chiede.

## Decisions

**1. L'uso dei valori salvati va nel task che crea le prenotazioni.** È la strada già scelta per calendario e guide. Collegarli oggi vorrebbe dire scrivere funzioni che nessuno chiama, vietate da `CLAUDE.md:23`.

| In `TASK-EPIC03-TASK05.md` | Dove va |
|---|---|
| riga 13, prima metà: un nuovo prezzo vale per le nuove prenotazioni | `TASK-EPIC02-TASK03`, criterio nuovo: «Una prenotazione nuova usa i prezzi e i limiti salvati in quel momento dall'amministratore.» |
| riga 13, seconda metà: quelle già fatte non cambiano | c'è già: `TASK-EPIC02-TASK03.md:34` |
| riga 15: senza un limite contano solo le guide libere | `TASK-EPIC02-TASK03`, criterio nuovo, accanto alla riga 21 |
| riga 10, sotto-task: usare i valori salvati | `TASK-EPIC02-TASK03`, righe 11 e 12 |
| riga 5: i nuovi limiti valgono anche quando si modifica una prenotazione | c'è già: `TASK-EPIC03-TASK04.md:14` |

Qui restano le righe 14 e 16, e due criteri nuovi:
- L'amministratore cambia prezzi e limiti e li ritrova dopo aver ricaricato la pagina. Prima di ogni modifica vede i valori iniziali del glossario.
- Il limite di visite contemporanee si può impostare e togliere.

La nota del disegno «I nuovi prezzi valgono per le nuove prenotazioni; quelle già fatte non cambiano.» si mostra subito: a differenza delle note di calendario e guide, non promette un controllo che manca.

**2. Un solo oggetto, salvato tutto insieme come il calendario.** Riusa i tipi che ci sono già:

```ts
export interface PricesAndLimits {
  prices: PriceList;                    // euro cents
  groupLimits: GroupLimits;
  maxSimultaneousVisits: number | null; // null: only the free guides count
}
```

Una tabella `prices_and_limits` con una sola riga possibile e una colonna `jsonb`, come `calendar_settings`. Finché è vuota vale `INITIAL_PRICES_AND_LIMITS`, fatto con `INITIAL_PRICES` e `INITIAL_GROUP_LIMITS`: i valori iniziali restano scritti in un posto solo.
Alternative: otto colonne con i vincoli del database (più conversioni, e i controlli servono comunque nel server); due salvataggi separati per prezzi e limiti (il disegno ha un solo pulsante). Per due amministratori insieme vedi la domanda 6.

**3. Prezzi in centesimi interi, dal database al browser.** È la forma che il dominio usa già, e non ha arrotondamenti. Solo la pagina converte: mostra «7» e «7,50», e accetta «7», «7,5», «7,50» e «7.50». La conversione sta in due funzioni pure, con i test: moltiplicare per 100 un numero con la virgola può dare un centesimo sbagliato.

**4. «Nessun limite» è `null` nell'API e un campo vuoto nella pagina.** Il campo vuoto mostra «nessuno», come nel disegno, e l'amministratore non deve scrivere la parola. Nell'API il campo deve esserci sempre: se manca la richiesta è rifiutata, così nessuno toglie il limite per dimenticanza. 0 non vuol dire «nessuno»: è rifiutato.

**5. Un massimo per ogni valore.** Senza un massimo un errore di battitura come 700 al posto di 7 passerebbe, e un numero enorme non entrerebbe nelle colonne delle future prenotazioni. Ipotesi: 100 euro e 100 persone o visite (domanda 3).

**6. Due codici di errore.** Forma e intervallo dei numeri si controllano nell'adapter, con `isIntegerBetween` che c'è già: 400 `INVALID_REQUEST`. Il minimo più alto del massimo è una regola del dominio, in `groupLimits.ts`: errore `InvalidGroupLimits`, 400 `INVALID_GROUP_LIMITS`. Gli altri errori la pagina li ferma prima dell'invio, vicino al campo; questo lo segnala il server e la pagina lo traduce, come per il calendario.

**7. Struttura come quella del calendario.** `domain/pricesAndLimits.ts`, `ports/pricesAndLimitsStore.ts`, i casi d'uso `getPricesAndLimits` e `savePricesAndLimits` con `Admin` come primo parametro, un adapter PostgreSQL, `pricesAndLimitsInput.ts` e `pricesAndLimitsRouter.ts` registrato in `adminRouter.ts`. Le prenotazioni useranno la porta, non l'endpoint.

**8. La schermata.** Indirizzo `/admin/prezzi-e-limiti`, voce di menu dopo «Guide».
- Un modulo con due tabelle, una accanto all'altra sugli schermi larghi. L'etichetta di ogni campo è la prima cella della riga.
- I controlli prima dell'invio sono quelli del browser, come nella scheda della guida.
- Si riusano gli stili comuni, `useUnsavedChanges` e i messaggi. L'etichetta verde «Gratis» usa lo stile di «attiva», che da `GuideState.module.scss` passa in un file comune.
- Il salvataggio che legge il codice di errore, oggi in `saveCalendarSettings`, passa in `api/http.ts` e lo usano tutte e due le schermate: i test del calendario non cambiano.
- «Gratis» riguarda il biglietto: le persone con disabilità e il loro accompagnatore pagano la quota guida (`docs/prd/glossario.md:9`).

**9. Le specifiche che ci sono già.** `group-size-limits` non cambia: i limiti iniziali restano 4 e 16, e la regola li riceve già come parametro. Non si scrive una specifica per il calcolo del totale: questo task non lo tocca, e la scriverà chi lo collega alle prenotazioni.

## Risks / Trade-offs

- [Fino alle prenotazioni i valori salvati non hanno effetto] → accettato, come per calendario e guide.
- [Un `jsonb` non ha vincoli del database] → scrive solo il caso d'uso, dopo i controlli.
- [Non si registra chi cambia un prezzo e quando] → rimandato come per calendario e guide: si aggiunge alla nota in `.claude/todo.md:24`.
- [La configurazione è una sola per tutta l'applicazione, e i test end-to-end girano in parallelo] → la modifica un solo spec, e i test dello stesso file vanno in ordine. Per ripeterli serve `--workers=1`.

## Migration Plan

La migrazione crea una tabella vuota: non ci sono dati da convertire. Per tornare indietro basta il codice precedente, che la ignora.

Una sola pull request, come chiede `CLAUDE.md:33`: due endpoint e una schermata si rivedono insieme.

## Open Questions

L'utente ha confermato tutte le ipotesi, 1-9, il 25 dicembre 2026: sono decisioni.

1. **I criteri che parlano di prenotazioni passano a `TASK-EPIC02-TASK03`?** `docs/jira/EPIC03-amministratore/TASK-EPIC03-TASK05.md:10`, `:13` e `:15`. Ipotesi: sì, come per calendario e guide (decisione 1). *Non blocca il codice; senza risposta il task non si può chiudere.*
2. **Un prezzo può avere i centesimi, per esempio 7,50 euro?** `docs/prd/requisiti.md:32` chiede numeri interi solo per i limiti, il disegno ha una tastiera con i decimali, ma tutti gli esempi sono euro interi. Ipotesi: sì, al massimo due cifre, con la virgola o con il punto. *Blocca la schermata.*
3. **Qual è il valore più alto ammesso?** `docs/prd/requisiti.md:32` dice solo «da 0 in su» e «da 1 in su». Ipotesi: 100 euro per un prezzo, 100 per i partecipanti e per le visite contemporanee. Serve a fermare gli errori di battitura (decisione 5). *Blocca i controlli del server e della schermata.*
4. **Test esistenti.** `CLAUDE.md:24` chiede l'autorizzazione. *Blocca gli endpoint e il menu.* Ipotesi: si cambiano così, e nient'altro.
   - `createApp` riceve una dipendenza obbligatoria in più: le sue 8 chiamate non compilano finché non la passano. Si aggiunge un oggetto finto, senza toccare i valori attesi, in `app.test.ts` (righe 43, 50, 63 e 76), `admin.test.ts:47`, `session.test.ts:53`, `calendar.test.ts:47` e `guides.test.ts:76`.
   - `AdminLayout.test.tsx:18-21` elenca le voci esatte del menu: qui cambia il valore atteso, con «Prezzi e limiti» in più. Si aggiunge la voce nuova anche ai test della pagina corrente (righe 25-28) e della tastiera (righe 35-43), che passerebbero comunque.
5. **Come si toglie il limite di visite contemporanee?** `docs/prd/glossario.md:17` dice che all'inizio non c'è, ma nessun documento dice se si può togliere dopo averlo messo; il disegno ha un campo con scritto «nessuno». Ipotesi: si svuota il campo, che mostra «nessuno» (decisione 4). *Blocca la schermata.*
6. **Due amministratori che salvano insieme.** Se uno cambia i prezzi e un altro, che aveva aperto la pagina prima, cambia solo un limite, il suo «Salva» rimette i prezzi vecchi. Ipotesi: si accetta, come per il calendario, perché i cambi sono rari; vale l'ultimo salvataggio. L'alternativa è salvare prezzi e limiti separatamente. *Blocca la forma del salvataggio.*
7. **Quali parole per la tariffa gratuita?** Il disegno scrive «Disabili oltre il 74%, con accompagnatore»; `docs/prd/glossario.md:9` parla di «persone con disabilità». Ipotesi: «Persone con disabilità oltre il 74%, con accompagnatore». *Blocca un testo della schermata.*
8. **Cosa succede alle prenotazioni già fatte se si abbassa il limite di visite contemporanee?** Per esempio da 3 a 2, con uno slot che ha già 3 visite. `docs/prd/requisiti.md:24` e `:29` prevedono un rifiuto per calendario e guide, ma nessun documento parla dei limiti. Ipotesi: il limite si salva, le prenotazioni già fatte restano, e lo slot non ne accetta altre. *Non blocca questo task; serve prima delle prenotazioni.*
9. **Quale prezzo paga chi sta prenotando mentre il prezzo cambia?** Il visitatore vede il totale e poi conferma (`docs/prd/flussi.md:7`); `TASK-EPIC02-TASK02.md:5` dice «i prezzi del momento della prenotazione». Ipotesi: se nel frattempo il totale è cambiato, il sistema mostra quello nuovo e chiede di confermare di nuovo. *Non blocca questo task; serve per `TASK-EPIC02-TASK03`.*

**Altre ipotesi:**
- L'indirizzo è in italiano, come `/admin/guide`.
- La durata di uno slot è un testo fisso, «60 minuti (fissa)»: non si salva e non passa dall'API.
- Tutti i prezzi possono essere 0, anche insieme.
