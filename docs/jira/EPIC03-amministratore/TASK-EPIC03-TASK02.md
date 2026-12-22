# TASK-EPIC03-TASK02: Calendario delle visite

**Stato**: Da fare

**Descrizione**: il museo ha orari di apertura, giorni di chiusura settimanale e chiusure speciali. Gli slot di visita cadono solo dentro gli orari di apertura.

**Sotto-task**
- Modellare i periodi dell'anno con orari di mattina e pomeriggio.
- Gestire il giorno di chiusura settimanale e le chiusure speciali.
- Generare gli slot da 60 minuti dentro gli orari di apertura.
- Permettere all'amministratore di aprire o chiudere un singolo giorno.

**Criteri di accettazione**
- Nessuno slot compare in un giorno di chiusura settimanale o speciale.
- Nessuno slot cade fuori dagli orari di apertura del periodo.
- Dopo una chiusura di un giorno, quel giorno non è più prenotabile.
- Un giorno che ha prenotazioni future e non cancellate non si può chiudere.
- Un cambio di orari o di chiusure che lascerebbe fuori una prenotazione futura e non cancellata viene rifiutato, e il messaggio elenca i giorni interessati.
