## Context

- Il backend ha l'accesso dell'amministratore, le migrazioni e il router protetto `/admin` (`backend/src/adapters/inbound/http/adminRouter.ts`). Non ci sono ancora guide né prenotazioni.
- La pagina `/admin`, gli stili e l'ambiente separato per i test end-to-end sono in costruzione su un altro branch (seconda parte di `admin-access`). La schermata del calendario può partire solo dopo.
- Il PRD descrive il calendario in `docs/prd/flussi.md:13-20` e fissa gli inizi degli slot in `docs/prd/requisiti.md:25`.
- Il disegno è «Aperture e orari». La tabella ha tre righe: Inverno, Estate e Festivi d'inverno, che non ha un giorno di chiusura. Non mostra gli inizi delle visite, né il modulo che si apre con «Modifica» e «+ Nuovo periodo».
- Useranno il calendario le guide (`TASK-EPIC03-TASK03`), la prenotazione (`TASK-EPIC02-TASK03`) e la creazione da parte dell'amministratore (`TASK-EPIC03-TASK06`).

## Goals / Non-Goals

**Goals:**
- Una sola funzione che dice quali slot ha un giorno, usata da tutti i task che seguono.
- Una configurazione che l'amministratore può cambiare senza poterla rompere.

**Non-Goals:**
- Prenotazioni, guide, limite di visite contemporanee, finestra dei 3 mesi, calendario del visitatore.
- Orari diversi per un singolo giorno: il PRD chiede solo di aprirlo o chiuderlo.
- Storia delle modifiche, più musei, più di un giorno di chiusura settimanale.

## Decisions

**1. Gli slot si calcolano, non si salvano.** Uno slot è identificato da giorno e ora di inizio. `slotsOn(day, settings, exception)` è una funzione pura del dominio che restituisce gli inizi di quel giorno, o un elenco vuoto se il museo è chiuso.
Alternativa: una tabella di slot generati. Va riempita in anticipo e riallineata a ogni cambio di orari.

**2. Un elenco di periodi, come le righe del disegno.**

| Campo | Inverno | Festivi d'inverno | Estate |
|---|---|---|---|
| `startsOn` - `endsOn` | 09-08 - 06-30 | 09-08 - 06-30 | 07-01 - 09-07 |
| `holidaysOnly` | no | sì | no |
| `morning` | 09:30-12:30 | 10:00-12:00 | 09:30-13:00 |
| `afternoon` | 15:00-18:00 | 16:00-18:00 | 16:00-20:00 |
| `slotStarts` | 10:00, 11:30, 15:00 | 10:00, 16:00 | 10:00, 11:30, 16:00, 17:30 |
| `closedWeekday` | lunedì | nessuno | lunedì |
| `closedWeekdayExceptMonth` | - | - | agosto |

Le date sono mese e giorno, senza anno; un periodo può passare da un anno all'altro. In un giorno festivo vale il periodo `holidaysOnly` che lo contiene; se non c'è, come d'estate, vale quello normale.
Alternativa per agosto: dividere l'estate in tre periodi. Toglie un campo, ma la tabella non sarebbe più quella del disegno e del PRD.

**3. L'ordine delle regole di un giorno.**
1. Il giorno aperto o chiuso a mano vince su tutto.
2. Una chiusura speciale chiude il giorno.
3. Il giorno di chiusura settimanale del periodo chiude il giorno.
4. Altrimenti il museo è aperto, con gli inizi del periodo.

Un giorno aperto a mano, anche di lunedì o il 25 dicembre, usa gli orari del suo periodo.

**4. Festivi: una funzione e un dato, così le risposte del museo non cambiano la struttura.**
- *Quali giorni sono festivi* lo dice solo `isHoliday(day)`, in `domain/holidays.ts`. Ipotesi: le feste nazionali, cioè 1 e 6 gennaio, Pasqua, Lunedì dell'Angelo, 25 aprile, 1° maggio, 2 giugno, 15 agosto, 4 ottobre (dal 2026), 1° novembre, 8, 25 e 26 dicembre. Se contano anche le domeniche si aggiunge una condizione, con il suo test.
- *Se il museo apre quando un festivo cade di lunedì* è il giorno di chiusura della riga «Festivi d'inverno»: «nessuno» vuol dire aperto, «lunedì» vuol dire chiuso. È un dato che l'amministratore cambia da solo. Si parte da «nessuno», come nel disegno.

Alternativa: un elenco di feste modificabile dall'amministratore. Nessun documento lo chiede.

**5. Gli inizi delle visite sono un campo del periodo.** Da `requisiti.md:25` non si ricava una regola che li calcoli: una visita ogni 90 minuti darebbe anche le 16:30 d'inverno e le 19:00 d'estate, che il museo non fa. Li scrive quindi l'amministratore, insieme agli orari. Il server controlla che ogni visita di 60 minuti stia tutta nella mattina o tutta nel pomeriggio, e che tra due inizi ci siano almeno 60 minuti: altrimenti una guida avrebbe due gruppi insieme.
Alternativa: inizi fissi nel codice per i tre periodi del museo. Un periodo nuovo non avrebbe slot.

**6. La configurazione si salva tutta insieme.** Periodi e chiusure speciali sono un solo oggetto, che «Salva» sostituisce per intero. È necessario: spostare il confine tra inverno ed estate un periodo alla volta lascerebbe per un momento giorni scoperti o doppi, e quando ci saranno prenotazioni in quei giorni il salvataggio verrebbe rifiutato.
- I periodi normali coprono ogni giorno dell'anno, 29 febbraio compreso, una volta sola. Così ogni giorno ha i suoi orari e si può sempre aprire. Due periodi `holidaysOnly` non si sovrappongono.
- Si salva in una sola riga, come `jsonb`: si legge e si scrive sempre intera, e nessuna query cerca al suo interno. Il controllo sta nel dominio, perché il database non saprebbe comunque esprimere queste regole.
- Finché nessuno salva vale `INITIAL_CALENDAR`, nel dominio, come `INITIAL_PRICES`. I valori iniziali stanno in un posto solo e li provano i test unitari.

| Tabella | Colonne |
|---|---|
| `calendar_settings` | `id` (una sola riga possibile), `settings` (`jsonb`) |
| `calendar_days` | `day` (`date`, chiave), `open` |

Alternative: tabelle per periodi, inizi e chiusure (una transazione e più conversioni, senza un vantaggio oggi); valori iniziali scritti nella migrazione (starebbero nel SQL, dove i test unitari non li vedono).

**7. I controlli sulle prenotazioni vanno nel task che le crea.** Oggi non c'è nulla da controllare: una porta o un codice di errore per le prenotazioni sarebbero codice inutilizzato, vietato da `CLAUDE.md`. Finché non ci sono prenotazioni le regole di `requisiti.md:24` non si possono violare.
Il calendario cambia solo da due casi d'uso, `saveCalendarSettings` e `setCalendarDay`: è lì che `TASK-EPIC02-TASK03` aggiungerà il controllo. Con `slotsOn` basta chiedere, per ogni prenotazione futura e non cancellata, se il suo inizio esiste ancora con le regole nuove.
Si propone di spostare in `TASK-EPIC02-TASK03`:
- i due criteri di `TASK-EPIC03-TASK02.md:20-21`, con il messaggio che elenca i giorni e la nota del disegno «Un giorno che ha prenotazioni non si può chiudere.»;
- un criterio che oggi gli manca: uno slot in un giorno chiuso, o a un'ora che non è un inizio, non è prenotabile. È la seconda metà di `TASK-EPIC03-TASK02.md:19`; la prima, «quel giorno non ha più slot», si fa qui;
- una nota: una prenotazione e una chiusura che arrivano insieme non devono passare entrambe.

Alternativa: lasciare `TASK-EPIC03-TASK02` in corso fino alle prenotazioni. Bloccherebbe la chiusura per un lavoro che sta altrove.

**8. Quattro endpoint, tutti sul router `/admin`.**

| Endpoint | Cosa fa |
|---|---|
| `GET /admin/calendar` | restituisce la configurazione |
| `PUT /admin/calendar` | la sostituisce: 204 |
| `GET /admin/calendar/days?month=2027-07` | ogni giorno del mese con i suoi slot; elenco vuoto se chiuso |
| `PUT /admin/calendar/days/{day}` | `{ "open": false }` chiude il giorno, `true` lo apre: 204 |

Un formato sbagliato è 400 `INVALID_REQUEST`, controllato nell'adapter. Le regole di coerenza stanno nel dominio e rispondono 400 con due codici: `INVALID_PERIODS` (giorni scoperti o doppi) e `INVALID_OPENING_HOURS` (orari in disordine, visita fuori orario, inizi troppo vicini). In questi casi non si salva niente.
Il giorno singolo è separato dalla configurazione: con un salvataggio unico, un amministratore che cambia gli orari riaprirebbe senza accorgersene un giorno chiuso nel frattempo da un altro.
Se il giorno torna allo stato previsto dalle regole, l'eccezione si cancella: così le modifiche future agli orari valgono anche per lui.

**9. Giorni e ore sono testi** (`2027-07-05`, `07-01`, `09:30`), dal database al browser. Si confrontano in ordine alfabetico e non passano mai da un fuso orario. Le chiusure speciali sono `MM-GG` oppure `easter`, che il dominio calcola anno per anno.
Questo task non usa la data di oggi: il server non rifiuta di aprire o chiudere un giorno passato, perché non ha effetti.

**10. Struttura del backend, come quella dell'accesso.** `domain/calendar.ts` e `domain/holidays.ts`; un file per caso d'uso (`getCalendarSettings`, `saveCalendarSettings`, `listCalendarDays`, `setCalendarDay`), con `Admin` come primo parametro; una porta `ports/calendarStore.ts` con un adapter PostgreSQL; un `calendarRouter.ts` registrato dentro `adminRouter.ts`. Prenotazioni e guide useranno la porta e `slotsOn`, non questi endpoint.

**11. Schermata senza shadcn/ui.** `admin-access` ha rimandato qui la scelta. Servono una tabella, un modulo con orari e tendine, una griglia di pulsanti: bastano l'HTML e gli stili Sass che arrivano con la pagina `/admin`. shadcn/ui richiederebbe Tailwind accanto a Sass e altri pacchetti.
La griglia del mese è fatta di pulsanti con la data per esteso e lo stato nel nome accessibile: il giorno sbarrato non basta a chi usa uno screen reader.

**12. Come funziona la schermata.**
- `AdminPage` resta il guscio con l'accesso e «Esci»: riceve la schermata come `children` e la mostra solo a chi è entrato. I test che ha già non cambiano.
- Il modulo di un periodo lavora direttamente sui dati della pagina: non ha una sua conferma, c'è un solo «Salva». Un testo fisso ricorda che periodi e chiusure valgono dopo «Salva».
- Il calendario del mese mostra sempre ciò che è salvato sul server: si rilegge dopo un giorno toccato e dopo «Salva». Si apre sul mese di oggi.
- «Pasqua» si può togliere come le altre chiusure, quindi si deve anche poter rimettere: il modulo «+ Aggiungi data» la propone quando manca.
- I controlli di coerenza restano solo nel server: la pagina ne traduce i codici.
- Rispetto al disegno mancano il menu (domanda 11) e la nota sulle prenotazioni (decisione 7); in più ci sono la colonna degli inizi, le frecce dei mesi e i moduli.

## Risks / Trade-offs

- [Il museo risponde sui festivi dopo che i visitatori hanno prenotato] → la risposta serve prima di `TASK-EPIC02-TASK03`; prima di allora cambiare `isHoliday` non tocca nessuno.
- [Due amministratori salvano la configurazione insieme: vale l'ultima] → accettato, perché gli orari cambiano di rado; se nello stesso istante uno dei due apre o chiude un giorno, quella scelta può andare persa. Si chiude con le prenotazioni, che avranno bisogno di una transazione.
- [Non si registra chi cambia il calendario e quando] → rimandato: nessun requisito lo chiede. È in `.claude/todo.md`, prima della produzione.
- [Un `jsonb` non ha vincoli del database] → scrive solo il caso d'uso che lo controlla. Se la sua forma cambierà, servirà una migrazione.
- [Un cambio degli inizi può togliere uno slot per cui una guida era disponibile] → riguarda `TASK-EPIC03-TASK03`, che deciderà cosa farne.
- [Le query non sono provate su un database vero dai test unitari] → nella prima pull request si provano a mano sullo stack acceso, nella seconda con il test end-to-end.
- [Le due cartelle di lavoro usano lo stesso progetto Compose] → la prova a mano si fa quando l'altra sessione non ha lo stack acceso.
- [La configurazione è una sola per tutta l'applicazione, e i test end-to-end girano in parallelo] → un solo spec la modifica, e ogni test usa un mese diverso.

## Migration Plan

Non ci sono dati da convertire: la migrazione crea due tabelle vuote. Per tornare indietro basta il codice precedente, che le ignora.

**Due pull request.**
1. *Server* (gruppi 1-5 dei task): dominio, casi d'uso, migrazione, endpoint, Swagger e documenti. Tocca `backend/` e `docs/`, quindi può partire subito senza conflitti con la pagina `/admin`. Sblocca `TASK-EPIC03-TASK03`.
2. *Schermata* (gruppi 6-8): «Aperture e orari» e test end-to-end. Parte dopo l'unione della pagina `/admin`. Con lei arrivano l'archiviazione di OpenSpec e lo stato «Fatto».

Se la seconda risulta troppo grande, si può dividere ancora: prima calendario del mese e chiusure speciali, poi il modulo dei periodi.

## Open Questions

L'utente ha confermato le ipotesi delle domande 1-6 il 23 dicembre 2026 e delle domande 7-11 il 24: sono decisioni. Resta la risposta del museo sui festivi (domanda 3).

1. **Da dove vengono gli inizi delle visite di un periodo nuovo o modificato?** `docs/prd/requisiti.md:25` li fissa per inverno, festivi ed estate; `docs/prd/flussi.md:15` permette di cambiare gli orari ma non dice cosa succede agli inizi. Ipotesi: sono un campo del periodo e quelli del PRD diventano i valori iniziali (decisione 5). Se confermata, si precisa `requisiti.md:25`. *Blocca il salvataggio della configurazione, prima pull request.*
2. **I criteri sulle prenotazioni passano a `TASK-EPIC02-TASK03`?** `docs/jira/EPIC03-amministratore/TASK-EPIC03-TASK02.md:20-21`. Ipotesi: sì (decisione 7). *Non blocca il codice; senza risposta il task non si può chiudere.*
3. **Festivi d'inverno.** `docs/prd/prd.md:20` lascia aperto se contano anche le domeniche e se il museo apre quando un festivo cade di lunedì. Il Lunedì dell'Angelo cade sempre di lunedì, e nel 2027 anche il 4 ottobre e il 1° novembre. `TASK-EPIC03-TASK02.md:23` chiede la risposta prima di iniziare. Ipotesi: si parte lo stesso, con le sole feste nazionali e il museo aperto (decisione 4). Da chiedere al museo anche se conta la festa del patrono. *Non blocca il codice; la risposta serve prima delle prenotazioni.*
4. **Giorni senza periodo o con due periodi.** Nessun documento ne parla. Ipotesi: il server rifiuta la configurazione, e per chiudere un giorno si usano le chiusure (decisione 6). *Blocca il salvataggio della configurazione, prima pull request.*
5. **Test esistenti.** `createApp` riceve una dipendenza obbligatoria in più: le sue 6 chiamate in `app.test.ts`, `admin.test.ts` e `session.test.ts` non compilano finché non la passano. Ipotesi: si aggiunge un oggetto finto, senza toccare le asserzioni, come per l'accesso. `CLAUDE.md` chiede l'autorizzazione. *Blocca gli endpoint, prima pull request.*
6. **Due pull request per un task.** `CLAUDE.md` ne prevede una. Ipotesi: due, come per l'accesso. *Blocca l'ordine del lavoro.*
7. **shadcn/ui.** `CLAUDE.md:7` lo vuole nell'area amministrativa, `.claude/rules/frontend.md:40` vuole Sass per tutti gli stili. Ipotesi: non si usa, e si corregge `CLAUDE.md:7` (decisione 11). *Blocca la schermata, seconda pull request.*
8. **Che cosa aggiunge «+ Aggiungi data» nelle chiusure speciali?** Ipotesi: una chiusura che si ripete ogni anno, come le tre già presenti; per una volta sola si tocca il giorno nel calendario. Se invece vale una volta sola, il server non cambia. *Blocca la schermata, seconda pull request.*
9. **Quando si salva un giorno toccato?** Ipotesi: subito; «Salva» riguarda periodi e chiusure speciali. *Blocca la schermata, seconda pull request.*
10. **Parti che il disegno non mostra.** Ipotesi: «Modifica» e «+ Nuovo periodo» aprono lo stesso modulo, con nome, date, orari, inizi delle visite, giorno di chiusura, mese di eccezione, «solo nei giorni festivi» ed «Elimina»; ogni chiusura speciale si può togliere. *Blocca la schermata, seconda pull request.*
11. **Dove compare la schermata.** Ipotesi: subito dopo l'accesso, come nel disegno, senza menu finché è l'unica. *Blocca la schermata, seconda pull request.*

**Altre ipotesi:**
- Ogni periodo ha sia la mattina sia il pomeriggio, come nel disegno.
- Un giorno di chiusura settimanale o speciale aperto a mano ha gli slot: il criterio «nessuno slot in un giorno di chiusura» vale per i giorni che restano chiusi.
- D'estate i festivi, come il 15 agosto, seguono gli orari normali: il PRD ha orari festivi solo per l'inverno.
- Un giorno passato si può aprire o chiudere, senza effetti.
