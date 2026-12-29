---
paths:
  - "frontend/**"
---

# Frontend (React + TypeScript)

Questa regola vale per i file dentro `frontend/`.

## Disegni

- L'interfaccia segue i disegni del canvas indicato in `docs/prd/prd.md`: prima di costruire o cambiare una schermata, guarda il suo disegno. Se il codice deve discostarsi, dillo e chiedi. Dove `docs/prd/prd.md` dice che un disegno è da aggiornare, valgono i flussi e i requisiti.

## Componenti

- Utilizzare componenti funzionali, con gli Hook di React (`useState`, `useEffect`…), che non c'entrano con gli hook di Claude Code. Vietati i componenti a classe.
- Un componente per file, con nome in PascalCase e file con lo stesso nome.
- Props e risposte API devono avere tipi TypeScript espliciti. Vietato utilizzare `any`.
- Mantenere TypeScript in modalità strict.
- I componenti non devono chiamare `fetch` direttamente: le chiamate HTTP devono stare in `frontend/src/api/`.

## Componenti riutilizzabili

- Ogni componente generico si progetta per essere riusato: riceve tutto ciò che gli serve tramite props, senza sapere in quale pagina è usato.
- Le props hanno nomi chiari e tipi espliciti. Le varianti (per esempio dimensione o stato) si esprimono con props tipizzate, non con copie del componente.
- Il contenuto variabile si passa con `children` o con slot (spazi che il chiamante riempie) espliciti, non con logica interna al componente.
- Un componente gestisce una sola responsabilità. Se fa due cose, si divide in due.
- Non contiene testi fissi: le etichette arrivano dall'esterno o dalle chiavi di traduzione.
- È accessibile di default: il ruolo ARIA (l'informazione che dice ai lettori di schermo che cos'è l'elemento), il focus e la tastiera sono gestiti dentro il componente, non lasciati al chiamante.
- I componenti usati da più aree stanno in `frontend/src/components/`, ciascuno con la sua cartella: componente, stile modulare e test. Quelli usati in una sola pagina restano accanto alla pagina.
- Ogni componente condiviso è esportato da `frontend/src/components/index.ts`. Quel file è l'unico punto da cui le aree importano i componenti condivisi: nessun import diretto dalle cartelle interne.
- Quando si aggiunge o si rinomina un componente condiviso, si aggiorna `index.ts` nello stesso lavoro.
- Ogni componente riutilizzabile ha un test che verifica le varianti principali. Se è interattivo, il test verifica anche il comportamento da tastiera.
- Prima di creare un componente nuovo, si legge `frontend/src/components/index.ts`, se esiste, e si cerca se ne esiste già uno da riusare o estendere. Se esiste, si usa quello; se manca una variante, si aggiunge una prop al componente esistente.
- Il codice di un componente deve restare minimo: niente funzionalità non richieste dal caso d'uso attuale.

## Stile e organizzazione del CSS

- Oggi in `frontend/src/styles/` ci sono solo `main.scss`, `abstracts/_variables.scss`, `abstracts/_mixins.scss` e `base/_base.scss`. Le altre cartelle si creano quando servono.
- Utilizzare SCSS (Sass) per tutti gli stili.
- Organizzare gli stili globali secondo la Sass 7-1 Architecture (sette cartelle e un file che le riunisce): abstracts, base, layout, components, pages, themes e vendors.
- Utilizzare `frontend/src/styles/main.scss` come entry point (il file da cui parte tutto) degli stili globali.
- Variabili, mixin, funzioni e breakpoint (le larghezze dello schermo a cui cambia l'impaginazione) devono essere centralizzati in `abstracts/`.
- Evitare CSS inline e stili duplicati.
- Gli stili specifici dei componenti React devono utilizzare CSS Modules (`.module.scss`).
- Gli stili globali devono essere riservati a reset, tipografia, layout e temi.
- Utilizzare le variabili SCSS per colori, spaziature, font e breakpoint.
- Evitare selettori troppo annidati e selettori HTML globali non necessari.
- Utilizzare Flexbox e CSS Grid per i layout.
- Non usare `!important`; se è inevitabile, spiega il motivo in un commento.

## Layout

- Mobile first (si parte dal telefono): gli stili base valgono per gli schermi piccoli; i breakpoint aggiungono le versioni per schermi più grandi (`min-width`).
- I breakpoint devono essere definiti in un unico file SCSS.
- Evitare larghezze fisse in pixel per i contenitori principali: utilizzare percentuali, `max-width`, Flexbox o Grid.

## Prestazioni

- Le pagine dell'area amministrativa e di quella dell'operatore si caricano con `React.lazy`, solo quando servono.
- Evitare rendering e ricalcoli non necessari.

## Accessibilità

- Ogni campo di un form deve avere una label associata (`htmlFor` e `id`).
- Gli errori di validazione devono comparire vicino al campo ed essere annunciati (`role="alert"` o `aria-describedby`).
- Ogni elemento interattivo deve essere raggiungibile da tastiera.
- Le icone senza testo devono avere un `aria-label`.
- Rispettare la semantica HTML e rendere visibile lo stato di focus.

## Stato e dati

- Mantenere separati i dati provenienti dal server e lo stato dell'interfaccia.
- Non salvare dati personali di visitatori, amministratori o operatori in `localStorage` o `sessionStorage`.
- Gestire sempre gli stati di caricamento, errore e assenza di dati.
- Le variabili d'ambiente del frontend hanno il prefisso `VITE_` e sono visibili nel browser: non contengono mai segreti, password o chiavi.

## Lingue (i18n)

«i18n» è l'abbreviazione di «internationalization»: preparare l'applicazione per più lingue.

- Le traduzioni sono in `backend/src/shared/`, perché servono anche all'email che manda il server, senza librerie: un file per lingua e la funzione `t(chiave)`. È l'unica cartella del backend da cui il frontend può importare. `en.ts` definisce le chiavi, e il compilatore segnala quelle che mancano negli altri. I testi li scrive Claude e li rivede il museo prima della pubblicazione.
- L'interfaccia per i visitatori è disponibile in cinque lingue: italiano (`it`), inglese (`en`), spagnolo (`es`), francese (`fr`) e tedesco (`de`).
- Nell'interfaccia per i visitatori nessun testo visibile è scritto direttamente nei componenti: ogni testo usa una chiave di traduzione. Fa eccezione la pagina tecnica `/stato` (`HealthPage.tsx`), che resta in inglese.
- Ogni chiave esiste in tutte e cinque le lingue: aggiungere una chiave significa aggiungerla a tutti i file.
- Le chiavi hanno nomi stabili e descrittivi per area (per esempio `booking.form.email`), non il testo in una lingua.
- Date, orari e numeri si formattano con la lingua dell'interfaccia (`Intl`), mai con formati scritti a mano.
- I messaggi di errore dell'API arrivano come codici: è il frontend a tradurli.
- Un test verifica che tutti i file di traduzione abbiano le stesse chiavi.
- La lingua dell'interfaccia è quella del browser se è tra le cinque, altrimenti l'inglese; il visitatore può cambiarla con le sigle in alto. La lingua della visita è un'altra cosa: è un campo della prenotazione, che il visitatore sceglie insieme alla guida. Le bandierine si usano solo per la lingua delle guide.
- L'area amministrativa e quella dell'operatore sono solo in italiano e non usano i file di traduzione.

## Test

- Utilizzare Jest e React Testing Library per i test dei componenti con logica o comportamenti significativi.
- La logica di business (calcoli, validazioni, trasformazioni di dati) sta in funzioni o hook separati dai componenti e si sviluppa con TDD: il metodo è in `.claude/rules/unit-testing.md`.
- Utilizzare Playwright per verificare con test end-to-end i principali flussi di visitatori, amministratore e operatore.
- Selezionare gli elementi per ruolo accessibile o testo visibile, mai tramite classi CSS.
- Per i mock seguire le regole di `.claude/rules/unit-testing.md`.
