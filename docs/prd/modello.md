# Concetti

Il vocabolario del prodotto: gli altri file del PRD usano questi termini con questo significato.

Uno **slot** è una fascia oraria di 60 minuti, in una data, in cui il museo offre una visita guidata. Una **guida** può essere attiva o disattivata, e la sua **disponibilità** è l'elenco degli slot in cui può condurre una visita. Una guida conduce al massimo un gruppo per slot.

Un **gruppo** ha un referente (nome, email e telefono) e un numero di partecipanti, compreso tra il minimo e il massimo configurati (inizialmente 4 e 16).

Una **prenotazione** è un gruppo in uno slot, con una guida assegnata e un pagamento. La guida viene assegnata automaticamente al momento della prenotazione, scegliendo tra quelle libere nello slot, e l'amministratore può cambiarla. Una prenotazione nasce già confermata: non esiste uno stato "in attesa". Solo l'amministratore può cancellarla, e cancellandola la guida e lo slot tornano liberi.

Il **pagamento**, nella prima versione, è simulato: il sistema lo registra come risolto senza gestire denaro reale. Il pagamento reale arriverà con la versione ufficiale.

Il **QR code** è il codice che il sistema mostra a video dopo la prenotazione. Contiene il riferimento alla prenotazione, ed è il documento con cui il gruppo entra alla visita.

Uno slot è prenotabile se ha almeno una guida libera e se le visite già confermate sono meno del **limite di visite contemporanee**, un numero configurato dall'amministratore che vale anche se ci sono più guide libere. All'inizio non è impostato: contano solo le guide libere.
