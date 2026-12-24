# TASK-EPIC03-TASK02: Calendario delle visite

**Stato**: In corso

**Descrizione**: il museo ha orari di apertura, giorni di chiusura settimanale e chiusure speciali. Gli slot di visita cadono solo dentro gli orari di apertura.

**Sotto-task**
- Modellare i periodi dell'anno con orari di mattina e pomeriggio.
- Gestire il giorno di chiusura settimanale e le chiusure speciali.
- Caricare gli orari e le chiusure iniziali scritti nei [flussi](../../prd/flussi.md).
- Generare gli slot da 60 minuti dentro gli orari di apertura.
- Permettere all'amministratore di aprire o chiudere un singolo giorno.

**Criteri di accettazione**
- Nessuno slot compare in un giorno di chiusura settimanale o speciale.
- In un giorno di apertura d'inverno che non è festivo gli slot iniziano alle 10:00, 11:30 e 15:00. In un festivo d'inverno in cui il museo è aperto iniziano alle 10:00 e 16:00.
- Con i valori iniziali un lunedì di luglio è chiuso, un lunedì di agosto è aperto, e in un giorno di apertura di luglio gli slot iniziano alle 10:00, 11:30, 16:00 e 17:30.
- Nessuno slot cade fuori dagli orari di apertura del periodo.
- Dopo una chiusura di un giorno, quel giorno non ha più slot.
- L'amministratore può cambiare gli orari e le ore di inizio di un periodo. Il server rifiuta un giorno scoperto o doppio, una visita fuori dagli orari e due visite a meno di 60 minuti l'una dall'altra.

I controlli sulle prenotazioni già fatte sono in TASK-EPIC02-TASK03.

**Da decidere prima delle prenotazioni**: quali giorni sono «festivi d'inverno», e se il museo apre quando cadono di lunedì. Vedi «Cose ancora da analizzare» nel [PRD](../../prd/prd.md).
