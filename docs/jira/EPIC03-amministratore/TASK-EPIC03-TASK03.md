# TASK-EPIC03-TASK03: Gestione delle guide e della disponibilità

**Stato**: Da fare

**Descrizione**: l'amministratore aggiunge, modifica o disattiva le guide, e imposta le lingue che parlano e in quali slot sono disponibili. Alla disattivazione, le prenotazioni future vengono riassegnate.

**Sotto-task**
- Creare, modificare e disattivare le guide.
- Registrare le lingue che ogni guida parla.
- Impostare la disponibilità di una guida per slot.
- Riassegnare le prenotazioni future quando una guida viene disattivata, a guide che parlano la lingua della visita.
- Rifiutare la disattivazione se per uno slot non c'è alternativa.

**Criteri di accettazione**
- Una guida disattivata non viene assegnata a nuove prenotazioni.
- Disattivando una guida con prenotazioni future, queste vengono riassegnate ad altre guide libere nello stesso slot, che parlano la lingua della visita.
- Se per uno slot non c'è alternativa, la disattivazione viene rifiutata e il messaggio elenca gli slot interessati.
