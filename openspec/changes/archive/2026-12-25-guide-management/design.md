## Context

- Il calendario c'è già: `slotsOn` (`backend/src/domain/calendar.ts:102`) dice a che ora iniziano le visite di un giorno. Il router `/admin` è protetto, e la schermata «Aperture e orari» è l'unica dell'area amministrativa.
- Non ci sono ancora prenotazioni, e i tre criteri di accettazione del task parlano solo di quelle (`docs/jira/EPIC03-amministratore/TASK-EPIC03-TASK03.md:15-17`).
- Il glossario definisce la disponibilità come «l'elenco degli slot in cui può condurre una visita» (`docs/prd/glossario.md:5`), e uno slot ha una data. Il disegno mostra invece una settimana: righe 10:00, 11:30 e 15:00, colonne da martedì a domenica.
- I disegni sono «Guide» (l'elenco) e «Modifica guida». Non mostrano assenze, riattivazione, errori, né la scheda di una guida nuova.
- Useranno le guide la prenotazione (`TASK-EPIC02-TASK03`), il riepilogo (`TASK-EPIC02-TASK04`), le prenotazioni dell'amministratore (`TASK-EPIC03-TASK04` e `TASK06`) e le statistiche (`TASK-EPIC03-TASK07`).

## Goals / Non-Goals

**Goals:**
- Salvare tutto ciò che serve per dire se una guida può condurre uno slot in una lingua.
- Far gestire le guide all'amministratore senza compilare un calendario settimana per settimana.
- Una seconda schermata nell'area amministrativa, senza librerie nuove.

**Non-Goals:**
- Assegnazione, riassegnazione e ogni controllo sulle prenotazioni.
- Ricerca ed eliminazione delle guide: il disegno non le ha, e le statistiche contano le visite per guida anche in passato.
- Assenze di mezza giornata, disponibilità in un solo giorno preciso, orari diversi per periodo dell'anno.
- Accesso delle guide al sistema (`docs/prd/ruoli.md:21`) e messaggi alle guide.

## Decisions

**1. I tre criteri sulle prenotazioni vanno nel task che le crea.** È la strada già scelta per il calendario. Oggi si può verificare che una guida si crea, si modifica, si disattiva e si riattiva, e che lingue, disponibilità e assenze si salvano. Non si può verificare chi viene assegnato.
Non si scrive nemmeno la funzione «quali guide possono condurre questo slot»: oggi nessuno la chiamerebbe, e `CLAUDE.md:23` vieta le funzioni inutilizzate. Sarebbe anche incompleta, perché una guida deve essere *libera*, e per saperlo servono le prenotazioni. La scriverà `TASK-EPIC02-TASK03`, che ha già il sotto-task (riga 15), con questi dati: guida attiva, lingua parlata, ora che esiste in `slotsOn`, giorno della settimana e ora spuntati, giorno fuori dalle assenze, nessun altro gruppo nello slot.
Si propone di spostare in `TASK-EPIC02-TASK03`:
- i tre criteri di `TASK-EPIC03-TASK03.md:15-17`, i sotto-task alle righe 11-12 e la nota del disegno sulla riassegnazione, che oggi non sarebbe vera;
- la risposta alla domanda 5;
- una nota: una prenotazione e la disattivazione della sua guida che arrivano insieme non devono passare entrambe.

Qui restano questi criteri:
- L'amministratore crea una guida con nome, cognome e almeno una lingua, e la ritrova nell'elenco come attiva.
- Dati, lingue, disponibilità e assenze di una guida si possono cambiare, e restano dopo aver ricaricato la pagina.
- Una guida si può disattivare e riattivare senza perdere i suoi dati.
- Il server rifiuta una guida senza nome, cognome o lingue, una lingua fuori dalle cinque, e un telefono o un'email non validi.
- Il server rifiuta ogni richiesta sulle guide a chi non è amministratore.

Alternative: scrivere subito la regola nel dominio, come fu fatto per limiti e prezzi (là però la regola era tutto il task); lasciare il task in corso fino alle prenotazioni.

**2. La disponibilità è una settimana che si ripete, meno le assenze.** L'elenco degli slot del glossario si calcola, come gli slot stessi, invece di salvarlo: sono gli slot del calendario che cadono in un giorno e un'ora spuntati, tolti i giorni di assenza. È lo stesso schema del calendario: una regola, più le eccezioni.

| Dato | Forma |
|---|---|
| `availability` | elenco di `{ weekday, start }`, con `weekday` da 0 (domenica) a 6 come in `closedWeekday`, e `start` come `10:00` |
| `absences` | elenco di `{ from, to }`, giorni come `2027-08-01`, estremi compresi |

Senza assenze l'unico modo per dire che una guida è malata sarebbe disattivarla, cioè toglierla da tutte le visite future. Un'assenza ha due date perché le ferie durano più giorni; per un giorno solo le date sono uguali.
Alternative:
- *una settimana precisa*, con le frecce come nel calendario: mostra gli slot veri di quei giorni e non ha bisogno di assenze, ma va compilata per ogni guida e per ogni settimana. I visitatori prenotano fino a 3 mesi avanti: con 5 guide sono circa 65 settimane da tenere aggiornate, e una dimenticata non ha visite prenotabili;
- *mattina e pomeriggio* al posto delle ore: non cambia quando cambiano gli inizi, ma non è né il disegno né il glossario.

**3. La tabella mostra tutti gli inizi e tutti i giorni.** Le righe sono gli inizi di tutti i periodi del calendario, senza doppioni e in ordine: con i valori iniziali 10:00, 11:30, 15:00, 16:00 e 17:30. Le colonne sono sette, lunedì compreso: ad agosto è aperto, un festivo può cadere di lunedì, e l'amministratore può aprirne uno a mano. Con le tre righe e i sei giorni del disegno nessuna guida potrebbe lavorare alle 16:00 d'estate o un lunedì di agosto.
Una casella vale tutto l'anno, nei giorni in cui quell'inizio esiste: «martedì 10:00» vale d'inverno e d'estate, «martedì 15:00» solo d'inverno.
La pagina legge gli inizi da `GET /admin/calendar`, che c'è già. Alternativa: una tabella per ogni periodo. È più precisa, ma sono tre tabelle da compilare per ogni guida.

**4. Se un inizio cambia, la disponibilità non si sposta.** Se la visita delle 15:00 passa alle 15:30, la riga nuova è vuota per tutte le guide e va spuntata: il sistema non decide al posto di una guida che può esserci anche mezz'ora dopo. La casella delle 15:00 resta salvata ma non si vede e non ha effetti, perché conta solo un inizio che esiste nel calendario.
Per questo il server controlla solo che giorno e ora esistano, non che siano un inizio del calendario: altrimenti dopo un cambio di orari la scheda di una guida non si potrebbe più salvare.

**5. Una sola tabella, `guides`.** Una guida si legge e si scrive intera, e le guide di un museo sono poche: nessuna query cerca dentro la disponibilità.

| Colonna | Tipo |
|---|---|
| `id` | numero generato: è l'identità della guida, e due guide possono avere lo stesso nome |
| `first_name`, `last_name` | testo |
| `phone`, `email` | testo, vuoto se manca |
| `languages` | elenco di testi, almeno uno, solo `it`, `en`, `es`, `fr`, `de` |
| `active` | sì o no, all'inizio sì |
| `availability`, `absences` | `jsonb`, all'inizio vuoti |

Nome e cognome sono due campi, come nel disegno: così la domanda 12 resta aperta senza bloccare niente.
Alternativa: tabelle separate per lingue, orari e assenze. Servirebbero una transazione e più conversioni, senza un vantaggio oggi.

**6. Quattro endpoint, sul router `/admin`.**

| Endpoint | Cosa fa |
|---|---|
| `GET /admin/guides` | tutte le guide con tutti i dati: basta per l'elenco e per la scheda |
| `POST /admin/guides` | crea una guida attiva: 201 |
| `PUT /admin/guides/{id}` | ne sostituisce i dati, tranne lo stato: 204 |
| `PUT /admin/guides/{id}/active` | `{ "active": false }` la disattiva, `true` la riattiva: 204 |

Lo stato è separato dai dati, come il giorno singolo dal calendario: con un salvataggio unico, chi corregge un telefono riattiverebbe senza accorgersene una guida disattivata nel frattempo da un altro. È anche il punto in cui `TASK-EPIC02-TASK03` aggiungerà il rifiuto con l'elenco degli slot.
Un formato sbagliato è 400 `INVALID_REQUEST`, controllato nell'adapter. Una guida che non esiste è `GuideNotFound` nel dominio, 404 `GUIDE_NOT_FOUND`.

**7. Struttura del backend, come quella del calendario.** `domain/guides.ts` con i tipi, le cinque lingue e l'errore; un file per caso d'uso (`listGuides`, `createGuide`, `updateGuide`, `setGuideActive`), con `Admin` come primo parametro; `ports/guideStore.ts` con il suo adapter PostgreSQL; `guidesRouter.ts` registrato in `adminRouter.ts`.
I controlli generici di `calendarInput.ts` (testo, ora, giorno, numero intero) servono anche qui: si spostano in un file comune, senza cambiarli.

**8. Dati personali delle guide.** Telefono ed email escono solo dagli endpoint dell'amministratore, che già vietano la cache, e viaggiano nel corpo delle richieste, mai nell'indirizzo. Il log scrive già solo il codice degli errori del client (`app.ts:37-39`): lo conferma un test. Al visitatore arriverà solo il nome, senza contatti (domanda 12).

**9. Due schermate, due indirizzi, nessuna libreria.** `/admin` resta il calendario e `/admin/guide` è l'elenco delle guide. Le voci del menu sono link normali, che ricaricano la pagina: funzionano già «indietro», la ricarica e i segnalibri. `main.tsx` sceglie la schermata dall'indirizzo, come fa oggi.
Un componente `AdminLayout` affianca menu e schermata e si passa come contenuto ad `AdminPage`: i test che ha già restano com'erano.
Con più indirizzi, «Indietro» dopo «Esci» può far riapparire una schermata intera dalla memoria del browser, senza interrogare il server. Quando la pagina torna da lì, `AdminPage` nasconde subito tutto e rilegge la sessione. Non ricarica la pagina: l'avviso per le modifiche non salvate permetterebbe di annullare, e i dati resterebbero in vista.
Alternative: una libreria di routing (una dipendenza per due indirizzi); cambiare schermata senza cambiare indirizzo (ricaricando si tornerebbe sempre al calendario).

**10. Modifiche non salvate: l'avviso del browser.** Poiché le voci del menu ricaricano la pagina, basta l'evento `beforeunload`: copre insieme menu, ricarica, «indietro» e chiusura della scheda. È un piccolo hook usato dal calendario e dalla scheda della guida. Il testo dell'avviso lo decide il browser.
«‹ Torna all'elenco» ed «Esci» non ricaricano la pagina, quindi usano `window.confirm`. `AdminPage` non conosce le schermate: per sapere se c'è qualcosa da salvare manda lei stessa un `beforeunload` annullabile, a cui l'hook risponde.

**11. Come funziona la schermata.**
- `GuidesPage` legge guide e calendario, e mostra l'elenco o la scheda. «Modifica» e «+ Nuova guida» aprono la stessa scheda.
- «Salva modifiche» riporta all'elenco con la conferma. Così una guida nuova non si può creare due volte premendo ancora.
- «Disattiva guida» vale subito, senza conferma, e diventa «Riattiva guida». Le modifiche non salvate della scheda restano dove sono. In una guida nuova il pulsante non c'è.
- I campi usano i controlli del browser (`required`, `type="email"`, `pattern`), che mostrano il messaggio vicino al campo, come nella pagina di accesso. Il server li ripete tutti.
- Le bandierine sono caratteri emoji, nascosti agli screen reader; la sigla della lingua c'è sempre.
- Rispetto al disegno: più righe e più colonne nella tabella, la sezione «Assenze», «Riattiva guida», meno voci nel menu, e nessuna nota sulla riassegnazione finché non esiste.

**12. Niente codice doppio nel frontend.** Le chiamate comuni di `api/calendar.ts` (lettura, invio, sessione scaduta) passano in un file condiviso con `api/guides.ts`; `calendar.ts` continua a esportare il tipo `Loaded`, che un test della schermata importa da lì. Gli stili comuni di `calendar/controls.module.scss` e della tabella dei periodi salgono in `pages/admin/`, e il messaggio di sessione scaduta va in `messages.ts`.

## Risks / Trade-offs

- [Dopo un cambio di orari nel calendario nessuna guida è disponibile nell'ora nuova, e i visitatori non vedono quello slot] → accettato: meglio uno slot in meno che una guida che non c'è. Il cambio è raro e l'amministratore lo fa con le guide a pochi clic.
- [Un lunedì aperto a mano non ha guide, se nessuna ha spuntato il lunedì; e chi lo spunta è disponibile anche i lunedì di agosto] → si toglie con un'assenza. Se succede spesso servirà una disponibilità per un giorno preciso.
- [Una guida disponibile il mercoledì alle 16:00 d'estate lo è anche in un festivo d'inverno che cade di mercoledì] → stesso rimedio.
- [Due amministratori salvano la stessa guida insieme: vale l'ultimo] → accettato, come per il calendario. Lo stato è separato (decisione 6).
- [`TASK-EPIC02-TASK03` cresce ancora: ha già 18 criteri] → quando si pianifica si può dividere in più pull request, ma riassegnazione e rifiuto devono arrivare insieme alle prime prenotazioni.
- [Non si registra chi cambia una guida e quando] → rimandato come per il calendario: si aggiunge alla nota in `.claude/todo.md:24`.
- [Su Windows, Chrome mostra le bandierine come due lettere] → la sigla accanto resta leggibile (domanda 13).
- [Un `jsonb` non ha vincoli del database] → scrive solo l'adapter, dopo i controlli in ingresso.
- [Il menu ricarica la pagina, quindi la sessione si rilegge a ogni cambio] → accettato: è una richiesta sola.

## Migration Plan

La migrazione crea una tabella vuota: non ci sono dati da convertire. Per tornare indietro basta il codice precedente, che la ignora.

**Due pull request.**
1. *Server* (gruppi 1-5 dei task): dominio, casi d'uso, migrazione, endpoint, Swagger e documenti. Sblocca le prenotazioni.
2. *Schermate* (gruppi 6-9): menu, avviso, «Guide», scheda e test end-to-end. Con lei arrivano l'archiviazione di OpenSpec e lo stato «Fatto».

## Open Questions

L'utente ha confermato tutte le ipotesi, 1-13, il 25 dicembre 2026: sono decisioni.

1. **La disponibilità di una guida è una settimana che si ripete, o si compila settimana per settimana?** Il glossario parla di slot con una data (`docs/prd/glossario.md:5`), il disegno di «Disponibilità della settimana», e il task di «disponibilità per slot» (`TASK-EPIC03-TASK03.md:10`). Ipotesi: una settimana che si ripete, compilata una volta sola (decisione 2). Se confermata si precisa il glossario. *Blocca il salvataggio, prima pull request.*
2. **Come si dice che una guida manca per ferie o malattia?** Nessun documento e nessun disegno ne parla, ma con una settimana che si ripete serve. Ipotesi: nella scheda c'è un elenco «Assenze», ognuna dal giorno al giorno; niente mezze giornate (decisione 2). *Blocca il salvataggio, prima pull request.*
3. **Quali giorni e orari mostra la tabella, e cosa succede se gli orari del museo cambiano?** Il disegno ha solo gli inizi d'inverno e i giorni da martedì a domenica, ma d'estate gli inizi sono altri (`docs/prd/requisiti.md:26`) e ad agosto il lunedì è aperto (`docs/prd/flussi.md:19`). Ipotesi: tutti gli inizi dell'anno e tutti e sette i giorni; se un orario cambia, l'amministratore spunta di nuovo quello nuovo (decisioni 3 e 4). *Blocca la schermata, seconda pull request; non cambia i dati salvati.*
4. **I tre criteri sulle prenotazioni passano a `TASK-EPIC02-TASK03`?** `TASK-EPIC03-TASK03.md:15-17`. Ipotesi: sì, come per il calendario, e qui restano i cinque criteri della decisione 1. *Non blocca il codice; senza risposta il task non si può chiudere.*
5. **Cosa succede alle prenotazioni future se a una guida si toglie una lingua o un orario, o si aggiunge un'assenza?** Il PRD parla solo della disattivazione (`docs/prd/flussi.md:28`). Ipotesi: la stessa regola. Le visite che la guida non può più condurre passano a un'altra guida; se per una non c'è nessuno, il sistema rifiuta la modifica ed elenca gli slot. *Non blocca questo task; serve prima delle prenotazioni.*
6. **Quali dati sono obbligatori?** Nessun documento lo dice. Ipotesi: nome, cognome e almeno una lingua; telefono ed email facoltativi, controllati solo se ci sono. Il sistema non li usa per scrivere alle guide, e così si possono cancellare quando una guida lascia il museo. Due guide con lo stesso nome sono ammesse. *Blocca il salvataggio, prima pull request.*
7. **Una guida disattivata si può riattivare?** Il disegno ha solo «Disattiva guida», e `docs/prd/ruoli.md:13` dice «aggiunge, modifica e disattiva»; il glossario dice che una guida può essere attiva o disattivata. Ipotesi: sì, con lo stesso pulsante che diventa «Riattiva guida». Vale subito, senza conferma. *Blocca un endpoint, prima pull request.*
8. **Test esistenti.** `createApp` riceve una dipendenza obbligatoria in più: le sue 7 chiamate in `app.test.ts` (4), `admin.test.ts`, `session.test.ts` e `calendar.test.ts` non compilano finché non la passano. Ipotesi: si aggiunge un oggetto finto, senza toccare le asserzioni, come per il calendario. `CLAUDE.md:24` chiede l'autorizzazione. *Blocca gli endpoint, prima pull request.*
9. **Due pull request per un task.** `CLAUDE.md:33` ne prevede una. Ipotesi: due, come per il calendario. *Blocca l'ordine del lavoro.*
10. **Cosa mostra il menu per le schermate che non esistono ancora?** Il disegno ha cinque voci: Calendario, Prenotazioni, Guide, Prezzi e limiti, Statistiche. Ipotesi: solo «Calendario» e «Guide»; le altre arrivano con le loro schermate. *Blocca la schermata, seconda pull request.*
11. **Avviso per le modifiche non salvate.** Nessun documento lo chiede, ma con un menu è facile perderle, anche nel calendario che c'è già. Ipotesi: il browser chiede conferma prima di uscire, in tutte e due le schermate (decisione 10). *Blocca la schermata, seconda pull request.*
12. **Il visitatore vede solo il nome della guida o anche il cognome?** `docs/prd/flussi.md:7` e `docs/prd/ruoli.md:7` dicono «il nome della guida»; `TASK-EPIC03-TASK07.md:14` usa «Maria» e «Luca». Ipotesi: solo il nome. *Non blocca questo task; serve per `TASK-EPIC02-TASK04`.*
13. **Bandierine delle lingue.** Il disegno le mostra. Ipotesi: caratteri emoji accanto alla sigla; su Windows con Chrome si vedono come lettere. L'alternativa è la sola sigla. *Blocca un dettaglio della schermata, seconda pull request.*

**Altre ipotesi:**
- Le guide attive vengono prima, poi in ordine di cognome, come nell'esempio del disegno.
- Una guida si può salvare senza nessun orario: non sarà assegnata finché non ne ha uno.
- Un'assenza nel passato si può salvare e resta nell'elenco, senza effetti.
- Le lingue si mostrano nell'ordine del disegno: italiano, inglese, francese, spagnolo, tedesco.
