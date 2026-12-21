# TASK-EPIC02-TASK02: Calcolo del totale della prenotazione

**Stato**: Da fare

**Descrizione**: il sistema calcola il totale di una prenotazione sommando i biglietti per tariffa e la quota guida, con i prezzi del momento della prenotazione.

**Sotto-task**
- Modellare le tariffe (intero, ridotto, ridotto ragazzi, scuole, gratuito) con il loro prezzo.
- Calcolare il totale a partire dal numero di partecipanti per tariffa.
- Aggiungere la quota guida: un importo a persona, che i bambini sotto i 7 anni non pagano.
- Salvare il prezzo unitario nella prenotazione, così un cambio di prezzo successivo non la altera.

**Criteri di accettazione**
- Dato un gruppo con 2 interi (7 euro) e 1 ridotto (5 euro), con la quota guida a 5 euro a persona, il totale è 34 euro.
- I bambini sotto i 7 anni e le persone con disabilità oltre il 74% non pagano il biglietto.
- I bambini sotto i 7 anni non pagano la quota guida.
- Il prezzo salvato nella prenotazione non cambia quando il prezzo viene modificato dopo.
