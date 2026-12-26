# TASK-EPIC02-TASK01: Limiti dei partecipanti per gruppo

**Stato**: Fatto

**Descrizione**: un gruppo deve avere un numero di partecipanti tra il minimo e il massimo configurati. Da TASK-EPIC02-TASK07 il minimo vale solo per chi prende la guida. L'amministratore può superare i limiti solo con conferma esplicita.

**Sotto-task**
- Validare il numero di partecipanti con i limiti configurati: all'inizio 1 e 16, poi quelli scelti dall'amministratore (TASK-EPIC03-TASK05).
- Restituire un codice di errore del dominio, senza codici HTTP.
- Gestire la conferma esplicita dell'amministratore fuori dai limiti.

**Criteri di accettazione**
- Con minimo 4 e massimo 16, un gruppo con la guida di 3 persone e uno di 17 vengono rifiutati; 4 e 16 vengono accettati.
- Un gruppo fuori dai limiti, inserito dal visitatore, viene rifiutato.
- Un gruppo fuori dai limiti, inserito dall'amministratore, richiede una conferma esplicita.
