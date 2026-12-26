# Backlog simulato (JIRA)

Simula un backlog Jira, in attesa di un collegamento reale. Per collegare un Jira vero si installa il plugin Atlassian (`/plugin install atlassian@claude-plugins-official`), che porta con sé il server MCP: oggi non è installato. Ogni epica ha una cartella con un `EPIC.md`, che la descrive, e un file per ogni task, con descrizione, sotto-task e criteri di accettazione.

Stati possibili: Da fare, In corso, Fatto, Bloccato. «Fatto» vale quando i criteri di accettazione sono verificati e la pull request è unita. Quando lo stato di un task cambia, aggiornalo nel file del task e in questa tabella.

## Epiche

- [EPIC01: Settings](EPIC01-settings/EPIC.md)
- [EPIC02: Visitatore](EPIC02-visitatore/EPIC.md)
- [EPIC03: Amministratore](EPIC03-amministratore/EPIC.md)
- [EPIC04: Operatore all'ingresso](EPIC04-operatore-ingresso/EPIC.md)

## Task

| Epica | Chiave | Titolo | Stato |
|---|---|---|---|
| Settings | [TASK-EPIC01-TASK01](EPIC01-settings/TASK-EPIC01-TASK01.md) | Scheletro end-to-end (hello world) | Fatto |
| Visitatore | [TASK-EPIC02-TASK01](EPIC02-visitatore/TASK-EPIC02-TASK01.md) | Limiti dei partecipanti per gruppo | Fatto |
| Visitatore | [TASK-EPIC02-TASK02](EPIC02-visitatore/TASK-EPIC02-TASK02.md) | Calcolo del totale della prenotazione | Fatto |
| Visitatore | [TASK-EPIC02-TASK03](EPIC02-visitatore/TASK-EPIC02-TASK03.md) | Prenotazione di uno slot | In corso |
| Visitatore | [TASK-EPIC02-TASK04](EPIC02-visitatore/TASK-EPIC02-TASK04.md) | QR code e riepilogo | Fatto |
| Visitatore | [TASK-EPIC02-TASK05](EPIC02-visitatore/TASK-EPIC02-TASK05.md) | Interfaccia visitatore responsive e multilingua | In corso |
| Visitatore | [TASK-EPIC02-TASK06](EPIC02-visitatore/TASK-EPIC02-TASK06.md) | Eliminazione dei dati personali dopo 12 mesi | Da fare |
| Visitatore | [TASK-EPIC02-TASK07](EPIC02-visitatore/TASK-EPIC02-TASK07.md) | Guida facoltativa e scelta della guida | Fatto |
| Visitatore | [TASK-EPIC02-TASK08](EPIC02-visitatore/TASK-EPIC02-TASK08.md) | Capienza per slot | Da fare |
| Visitatore | [TASK-EPIC02-TASK09](EPIC02-visitatore/TASK-EPIC02-TASK09.md) | Email di conferma con il QR code | Da fare |
| Amministratore | [TASK-EPIC03-TASK01](EPIC03-amministratore/TASK-EPIC03-TASK01.md) | Accesso dell'amministratore | Fatto |
| Amministratore | [TASK-EPIC03-TASK02](EPIC03-amministratore/TASK-EPIC03-TASK02.md) | Calendario delle visite | Fatto |
| Amministratore | [TASK-EPIC03-TASK03](EPIC03-amministratore/TASK-EPIC03-TASK03.md) | Gestione delle guide e della disponibilità | Fatto |
| Amministratore | [TASK-EPIC03-TASK04](EPIC03-amministratore/TASK-EPIC03-TASK04.md) | Modifica e cancellazione delle prenotazioni | Da fare |
| Amministratore | [TASK-EPIC03-TASK05](EPIC03-amministratore/TASK-EPIC03-TASK05.md) | Prezzi e limiti | Fatto |
| Amministratore | [TASK-EPIC03-TASK06](EPIC03-amministratore/TASK-EPIC03-TASK06.md) | Elenco e creazione delle prenotazioni | Da fare |
| Amministratore | [TASK-EPIC03-TASK07](EPIC03-amministratore/TASK-EPIC03-TASK07.md) | Statistiche | Da fare |
| Operatore all'ingresso | [TASK-EPIC04-TASK01](EPIC04-operatore-ingresso/TASK-EPIC04-TASK01.md) | Accesso dell'operatore | Da fare |
| Operatore all'ingresso | [TASK-EPIC04-TASK02](EPIC04-operatore-ingresso/TASK-EPIC04-TASK02.md) | Verifica dell'ingresso dal telefono | Da fare |
