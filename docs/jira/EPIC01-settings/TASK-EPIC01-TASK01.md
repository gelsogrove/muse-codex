# TASK-EPIC01-TASK01: Scheletro end-to-end (hello world)

**Stato**: Fatto

**Descrizione**: prima di qualunque funzionalità, il progetto deve girare dall'inizio alla fine. Frontend, backend e database partono in Docker, e una chiamata attraversa tutti e tre. È la base su cui si costruiscono gli altri task. Il quarto servizio di oggi, `mail` (la casella di prova), è arrivato dopo, con TASK-EPIC02-TASK09.

**Sotto-task**
- Creare `docker-compose.yml` con i servizi `db` (PostgreSQL), `api` (backend) e `web` (frontend).
- Creare `backend/` con un endpoint `GET /health` che risponde `{ "status": "ok" }` solo se il database è raggiungibile.
- Creare `frontend/` con una pagina che chiama `/health` e mostra il risultato.
- Creare `.env.example` con le variabili necessarie, senza segreti reali.
- Aggiungere al `package.json` gli script `build`, `lint`, `test:unit` e `test:e2e`.
- Aggiornare `README.md` con i passi per avviare il progetto.

**Criteri di accettazione**
- `docker compose up` avvia i tre servizi senza errori.
- `GET /health` risponde 200 con `status: ok` quando il database è raggiungibile, e 503 quando non lo è.
- La pagina del frontend mostra "ok" quando l'API risponde.
- `npm run build` e `npm run test:unit` passano, con almeno un test per `/health`.
- Un test e2e apre la pagina e verifica il messaggio "ok".
