# TASK-EPIC04-TASK01: Accesso dell'operatore

**Stato**: Fatto

**Descrizione**: l'operatore all'ingresso entra con il proprio accesso, dal telefono. Può solo scansionare e registrare gli ingressi.

Scansione e registrazione arrivano con TASK-EPIC04-TASK02: qui nasce la zona del server riservata all'operatore, dove saranno già protette, e la sua pagina `/ingresso`.

**Sotto-task**
- Creare il login dell'operatore.
- Controllare i permessi lato server: l'operatore non accede all'area amministrativa.

**Criteri di accettazione**
- Senza autenticazione la scansione e la registrazione degli ingressi sono rifiutate.
- Un operatore che prova ad aprire l'area amministrativa viene respinto.
