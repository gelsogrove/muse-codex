# TASK-EPIC03-TASK03: Gestione delle guide e della disponibilità

**Stato**: Fatto

**Descrizione**: l'amministratore aggiunge, modifica, disattiva o riattiva le guide, e imposta le lingue che parlano, quando sono disponibili e quando sono assenti.

**Sotto-task**
- Creare, modificare, disattivare e riattivare le guide.
- Registrare le lingue che ogni guida parla.
- Impostare la disponibilità di una guida: i giorni della settimana e le ore di inizio, uguali tutte le settimane.
- Impostare le assenze di una guida, dal primo all'ultimo giorno.
- Aggiungere il menu dell'area amministrativa, con le sole schermate che esistono, e un avviso per chi esce senza salvare.

**Criteri di accettazione**
- L'amministratore crea una guida con nome, cognome e almeno una lingua, e la ritrova nell'elenco come attiva.
- Dati, lingue, disponibilità e assenze di una guida si possono cambiare, e restano dopo aver ricaricato la pagina.
- Una guida si può disattivare e riattivare senza perdere i suoi dati.
- Il server rifiuta una guida senza nome, cognome o lingue, una lingua fuori dalle cinque, e un telefono o un'email non validi.
- Il server rifiuta ogni richiesta sulle guide a chi non è amministratore.

La scelta della guida da parte di chi prenota è in TASK-EPIC02-TASK07. I controlli sulle prenotazioni già fatte sono in TASK-EPIC02-TASK03.
