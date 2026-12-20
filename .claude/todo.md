# Prossimi passi

Note di lavoro sul livello agentico. Quello che è ancora da fare, e quando.

## Skill

- **`create-endpoint`**: da scrivere dopo il primo endpoint reale. Prima la procedura sarebbe ipotetica.
- **`create-migration`**, **`create-page`**, **`create-form`**, **`create-data-view`**: da scrivere dopo il primo lavoro su quella parte.
- **`create-component`**: già scritta, da provare quando esiste la cartella `frontend/`.

## Hook

- Da decidere quando ci sarà codice: un hook che lancia il lint dopo ogni modifica in `frontend/`, e uno che blocca la lettura di `.env`.

## Infrastruttura

- `.env` è ancora tracciato da Git ed è nella storia già pubblicata: va tolto, e i valori veri vanno cambiati.
- Script `build`, `lint` e dei test: presenti. `test:integration` e `test:e2e` falliscono finché non si scrivono i primi test.
- `build` compila solo il backend: quando esiste l'app React va aggiunta la build di Vite.
- `playwright.config.ts`: aggiungere `webServer` quando esiste l'applicazione; installare il browser con `npx playwright install chromium`.
- Copertura 80%: richiesta in `CLAUDE.md`, ma nessuno script la misura ancora.
- Server Atlassian: serve solo se si passa dai task in `docs/jira/` a un Jira vero.
