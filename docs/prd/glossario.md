# Glossario

Il vocabolario del prodotto: gli altri file del PRD usano questi termini con questo significato.

Uno **slot** è una fascia oraria di 60 minuti, in una data, in cui un gruppo entra al museo, con o senza una visita guidata. Gli slot cadono dentro gli orari di apertura del museo. Una **guida** può essere attiva o disattivata e ha le lingue che parla: la **lingua della visita** è quella in cui conduce il gruppo. La sua **disponibilità** sono i giorni della settimana e le ore di inizio in cui può condurre una visita: vale tutte le settimane, tranne nei giorni di **assenza**, per esempio ferie o malattia. Una guida conduce al massimo un gruppo per slot.

Un **gruppo** ha un referente (nome, email e telefono; l'email può mancare se prenota l'amministratore, per esempio per chi telefona) e un numero di partecipanti, che non supera il massimo configurato (inizialmente 16). Chi prende la guida deve anche raggiungere il minimo configurato (inizialmente 1: anche una persona sola o una coppia possono prenotare una guida). Ogni partecipante ha una **tariffa**.

Le **tariffe** sono il biglietto a persona (intero, ridotto, ridotto ragazzi da 7 a 17 anni, scuole) e due tariffe gratuite: una per i bambini sotto i 7 anni, una per le persone con disabilità oltre il 74% con il loro accompagnatore. Chi prende la guida paga in più la **quota guida**: un importo a persona, che non pagano i bambini sotto i 7 anni. I valori iniziali sono 7, 5, 4 e 3 euro per i biglietti, presi dal sito del museo, e 5 euro a persona per la quota guida. La tariffa scuole vale solo per le scolaresche, che prenotano chiamando il museo: il visitatore non la vede. Chi ha diritto al ridotto è scritto nei [requisiti](requisiti.md).

Una **prenotazione** è un gruppo in uno slot, con un pagamento e, se il gruppo la vuole, una guida. La guida la sceglie chi prenota, tra quelle libere nello slot, insieme alla lingua della visita, e l'amministratore può cambiarla. Una prenotazione nasce già confermata: non esiste uno stato "in attesa". Solo l'amministratore può cancellarla, e cancellandola la guida e lo slot tornano liberi.

Il **pagamento**, nella prima versione, è simulato: il sistema ne registra lo stato nella prenotazione senza gestire denaro reale.

Il **QR code** è il codice che il sistema mostra a video dopo la prenotazione e manda per email in un PDF. Contiene solo il **codice** della prenotazione, scritto anche sotto perché si possa inserire a mano, ed è il documento con cui il gruppo entra al museo. L'**ingresso** è la registrazione del gruppo entrato.

Uno slot è prenotabile senza guida se il museo è aperto, se la visita non è cominciata e se il gruppo sta nei posti rimasti: le persone già prenotate e quelle del gruppo, insieme, non superano la **capienza**, cioè il numero massimo di persone che possono entrare nello stesso slot, configurato dall'amministratore (inizialmente 50, da confermare con il museo). Una guida è prenotabile in uno slot prenotabile, se è libera e se le visite guidate già confermate in quello slot sono meno del **limite di visite contemporanee**, un numero configurato dall'amministratore. All'inizio non è impostato: contano solo le guide libere.
