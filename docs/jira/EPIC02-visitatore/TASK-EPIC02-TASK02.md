# TASK-EPIC02-TASK02: Calcolo del totale della prenotazione

**Stato**: Da fare

**Descrizione**: il sistema calcola il totale di una prenotazione sommando i biglietti per tariffa e la quota guida, con i prezzi del momento della prenotazione.

**Sotto-task**
- Modellare le tariffe (intero, ridotto, ridotto ragazzi, scuole, gratuito) con il loro prezzo.
- Calcolare il totale a partire dal numero di partecipanti per tariffa.
- Aggiungere la quota guida, diversa per visita in italiano e in un'altra lingua.
- Salvare il prezzo unitario nella prenotazione, così un cambio di prezzo successivo non la altera.

**Criteri di accettazione**
- Dato un gruppo con 2 interi (7 euro), 1 ridotto (5 euro) e una guida in italiano (30 euro), il totale è 49 euro.
- I bambini sotto i 7 anni e le persone con disabilità oltre il 74% non pagano il biglietto.
- Il prezzo salvato nella prenotazione non cambia quando il prezzo viene modificato dopo.
- Da confermare: se la quota guida comprende già i biglietti.
