# TASK-EPIC02-TASK02: Calcolo del totale della prenotazione

**Stato**: Da fare

**Descrizione**: il sistema calcola il totale di una prenotazione sommando i biglietti per tariffa e la quota guida, con i prezzi del momento della prenotazione.

**Sotto-task**
- Modellare le tariffe (intero, ridotto, ridotto ragazzi, scuole, gratuita per i bambini sotto i 7 anni, gratuita per le persone con disabilità e l'accompagnatore) con il loro prezzo.
- Calcolare il totale a partire dal numero di partecipanti per tariffa.
- Aggiungere la quota guida: un importo a persona, che pagano tutti tranne i bambini sotto i 7 anni.
- Salvare il prezzo unitario nella prenotazione, così un cambio di prezzo successivo non la altera.

**Criteri di accettazione**
- Dato un gruppo con 3 interi (7 euro) e 1 ridotto (5 euro), con la quota guida a 5 euro a persona, il totale è 46 euro.
- I bambini sotto i 7 anni non pagano né il biglietto né la quota guida.
- Le persone con disabilità oltre il 74% e il loro accompagnatore non pagano il biglietto, ma pagano la quota guida.
- Il prezzo salvato nella prenotazione non cambia quando il prezzo viene modificato dopo.
