# Prossimi passi

Note di lavoro sul livello agentico. Quello che è ancora da fare, e quando.

## Skill

- **`create-endpoint`**: già scritta, da provare sul primo endpoint vero.
- **`create-migration`**, **`create-page`**, **`create-form`**, **`create-data-view`**: da scrivere dopo il primo lavoro su quella parte.
- **`create-component`**: già scritta, da provare sul primo componente vero.

## Hook

- Da decidere quando ci sarà codice: un hook che lancia il lint dopo ogni modifica in `frontend/`.
- I permessi vietano a Claude di leggere `.env`, ma non a uno script lanciato con Bash: valutare un hook.

## Prima della produzione

Segnalati da `security-reviewer` sullo scheletro, non bloccanti in locale:

- l'API si collega al database come superutente: creare un ruolo con privilegi minimi, separato da quello che applica le migrazioni;
- l'accesso è limitato per nome utente, non per indirizzo: aggiungere un limite nel proxy, e un tetto alle verifiche di password contemporanee, perché molte insieme rallentano anche il resto dell'API;
- Swagger è pubblico: disattivarlo o proteggerlo;
- il web è il server di sviluppo di Vite e l'immagine contiene le dipendenze di sviluppo;
- gli accessi riusciti, i cambi di password dell'amministratore e le sue modifiche a calendario, guide, prezzi e limiti non sono registrati nel log;
- impedire che altri siti mostrino `/admin` dentro una loro pagina: `Content-Security-Policy: frame-ancestors 'none'` nel server di produzione;
- immagini di base indicate per tag, non fissate per digest;
- `/health` e `/slots` interrogano il database a ogni chiamata, senza accesso e senza limite di frequenza: aggiungerlo nel proxy, perché molte richieste insieme bloccano anche l'amministratore;
- privacy: il museo deve fornire l'informativa prima di raccogliere dati veri (`docs/prd/prd.md`, «Cose ancora da analizzare»).

## Infrastruttura

- `.env` non è più tracciato, ma resta nella storia pubblicata (`d7402bb`): i valori veri vanno cambiati.
- Docker: il codice è copiato nell'immagine, quindi ogni modifica richiede di ricostruirla. Da valutare il ricaricamento automatico.
- Server Atlassian: serve solo se si passa dai task in `docs/jira/` a un Jira vero.
