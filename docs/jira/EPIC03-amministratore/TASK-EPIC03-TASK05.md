# TASK-EPIC03-TASK05: Prezzi e limiti

**Stato**: Fatto

**Descrizione**: l'amministratore modifica i prezzi dei biglietti e la quota guida, il minimo e il massimo di partecipanti e il limite di visite contemporanee. Da TASK-EPIC02-TASK07 il minimo e il limite di visite contemporanee valgono solo per chi prende la guida. La capienza degli slot, nella stessa schermata, è arrivata con TASK-EPIC02-TASK08.

**Sotto-task**
- Salvare nel database prezzi e limiti, con i valori iniziali del glossario.
- Permettere all'amministratore di modificarli.

**Criteri di accettazione**
- L'amministratore vede i valori iniziali del glossario, li cambia, e ritrova quelli nuovi dopo aver ricaricato la pagina.
- Il limite di visite contemporanee si può impostare e togliere.
- Il server rifiuta un prezzo che non è tra 0 e 100 euro, un limite che non è un numero intero da 1 a 100, una capienza che non è un numero intero da 1 a 999 e un minimo di partecipanti più alto del massimo.
- Il server rifiuta la modifica a chi non è amministratore.

I valori salvati hanno effetto con le prenotazioni: in TASK-EPIC02-TASK03 quelle nuove, in TASK-EPIC03-TASK04 quelle modificate.
