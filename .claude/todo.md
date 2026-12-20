# Prossimi passi

Note di lavoro sul livello agentico. Quello che è ancora da fare, e quando.

## Skill

- **`create-endpoint`**: da scrivere dopo il primo endpoint reale. Prima la procedura sarebbe ipotetica.
- **`create-migration`**, **`create-page`**, **`create-form`**, **`create-data-view`**: da scrivere dopo il primo lavoro su quella parte.
- **`create-component`**: già scritta, da provare sul primo componente vero.

## Hook

- Da decidere quando ci sarà codice: un hook che lancia il lint dopo ogni modifica in `frontend/`, e uno che blocca la lettura di `.env`.

## Prima della produzione

Segnalati da `security-reviewer` sullo scheletro, non bloccanti in locale:

- l'API si collega al database come superutente: creare un ruolo con privilegi minimi con la prima migrazione;
- Swagger è pubblico: disattivarlo o proteggerlo;
- il web è il server di sviluppo di Vite e l'immagine contiene le dipendenze di sviluppo;
- immagini di base indicate per tag, non fissate per digest;
- `/health` interroga il database a ogni chiamata, senza limite di frequenza.

## Infrastruttura

- `.env` non è più tracciato, ma resta nella storia pubblicata (`d7402bb`): i valori veri vanno cambiati.
- Docker: il codice è copiato nell'immagine, quindi ogni modifica richiede di ricostruirla. Da valutare il ricaricamento automatico.
- Copertura 80%: richiesta in `CLAUDE.md`, ma nessuno script la misura ancora.
- Server Atlassian: serve solo se si passa dai task in `docs/jira/` a un Jira vero.
