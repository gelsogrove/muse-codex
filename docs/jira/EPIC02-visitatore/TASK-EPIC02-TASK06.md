# TASK-EPIC02-TASK06: Eliminazione dei dati personali dopo 12 mesi

**Stato**: Da fare

**Descrizione**: 12 mesi dopo la visita il sistema elimina da solo i dati personali del referente.

**Sotto-task**
- Trovare le prenotazioni con la visita passata da più di 12 mesi.
- Eliminare nome, email e telefono del referente, senza bisogno di un intervento manuale.
- Conservare il resto della prenotazione, che serve alle statistiche. Decidere se togliere anche il codice e l'identificativo della richiesta, che dopo la visita non servono più. Le copie delle email nel servizio di posta non le può cancellare il sistema: tocca al museo.

**Criteri di accettazione**
- L'eliminazione avviene senza che nessuno la avvii, e recupera anche le prenotazioni rimaste indietro.
- Una prenotazione con la visita passata da più di 12 mesi non ha più nome, email e telefono del referente.
- Una prenotazione con la visita passata da meno di 12 mesi non cambia.
- Vale anche per le prenotazioni cancellate, contando dalla data prevista della visita.
- Le statistiche di un periodo passato (TASK-EPIC03-TASK07) non cambiano dopo l'eliminazione.
- Nome, email e telefono del referente non vengono mai scritti nei log, né quando si prenota né quando si eliminano.
