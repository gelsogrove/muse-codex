# Glossario

Il vocabolario del prodotto: gli altri file del PRD usano questi termini con questo significato.

Uno **slot** è una fascia oraria di 60 minuti, in una data, in cui il museo offre una visita guidata. Gli slot cadono dentro gli orari di apertura del museo. Una **guida** può essere attiva o disattivata e ha le lingue che parla: la **lingua della visita** è quella in cui conduce il gruppo. La sua **disponibilità** sono i giorni della settimana e le ore di inizio in cui può condurre una visita: vale tutte le settimane, tranne nei giorni di **assenza**, per esempio ferie o malattia. Una guida conduce al massimo un gruppo per slot.

Un **gruppo** ha un referente (nome, email e telefono) e un numero di partecipanti, compreso tra il minimo e il massimo configurati (inizialmente 4 e 16). Ogni partecipante ha una **tariffa**.

Le **tariffe** sono il biglietto a persona (intero, ridotto, ridotto ragazzi da 7 a 17 anni, scuole) e due tariffe gratuite: una per i bambini sotto i 7 anni, una per le persone con disabilità oltre il 74% con il loro accompagnatore. A queste si aggiunge la **quota guida**: un importo a persona, che pagano tutti tranne i bambini sotto i 7 anni. I valori iniziali sono 7, 5, 4 e 3 euro per i biglietti, presi dal sito del museo, e 5 euro a persona per la quota guida.

Una **prenotazione** è un gruppo in uno slot, con una guida assegnata e un pagamento. La guida viene assegnata automaticamente al momento della prenotazione, scegliendo tra quelle libere nello slot che parlano la lingua della visita, e l'amministratore può cambiarla. Una prenotazione nasce già confermata: non esiste uno stato "in attesa". Solo l'amministratore può cancellarla, e cancellandola la guida e lo slot tornano liberi.

Il **pagamento**, nella prima versione, è simulato: il sistema ne registra lo stato nella prenotazione senza gestire denaro reale.

Il **QR code** è il codice che il sistema mostra a video dopo la prenotazione. Contiene il riferimento alla prenotazione, ed è il documento con cui il gruppo entra alla visita. L'**ingresso** è la registrazione del gruppo entrato.

Uno slot è prenotabile se il museo è aperto, se ha almeno una guida libera che parla la lingua della visita e se le visite già confermate sono meno del **limite di visite contemporanee**, un numero configurato dall'amministratore. All'inizio non è impostato: contano solo le guide libere.
