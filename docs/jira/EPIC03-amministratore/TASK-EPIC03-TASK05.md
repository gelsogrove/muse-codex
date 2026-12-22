# TASK-EPIC03-TASK05: Prezzi e limiti

**Stato**: Da fare

**Descrizione**: l'amministratore modifica i prezzi dei biglietti e la quota guida, il minimo e il massimo di partecipanti e il limite di visite contemporanee. I nuovi prezzi valgono per le nuove prenotazioni. I nuovi limiti valgono anche quando si modifica una prenotazione già fatta.

**Sotto-task**
- Salvare nel database prezzi e limiti, con i valori iniziali del glossario.
- Permettere all'amministratore di modificarli.
- Usare i valori salvati nel calcolo del totale (TASK-EPIC02-TASK02), nei limiti dei partecipanti (TASK-EPIC02-TASK01) e negli slot prenotabili (TASK-EPIC02-TASK03).

**Criteri di accettazione**
- Un nuovo prezzo vale per le nuove prenotazioni; quelle già fatte non cambiano.
- Il server rifiuta un prezzo negativo, un limite che non è un numero intero da 1 in su e un minimo di partecipanti più alto del massimo.
- Senza un limite di visite contemporanee impostato contano solo le guide libere.
- Il server rifiuta la modifica a chi non è amministratore.
