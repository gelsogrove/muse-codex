# TASK-EPIC02-TASK07: Guida facoltativa e scelta della guida

**Stato**: Fatto

**Descrizione**: la guida non è obbligatoria. Il visitatore sceglie giorno e orario e compra il biglietto; se vuole la guida, la sceglie tra quelle libere a quell'ora e la paga in più.

Questo task ha cambiato le fondamenta del PRD, che prima prevedeva solo visite guidate, con la guida assegnata dal sistema. Il disegno del primo passo è approvato dall'utente: giorno, orario d'ingresso, poi la guida facoltativa, con «senza guida» già selezionato.

**Deciso dall'utente**
- Il visitatore può prenotare senza guida: paga solo i biglietti.
- Se vuole la guida, per ogni orario vede le guide libere, con il nome e la bandierina della lingua, e sceglie quella che preferisce.
- La guida si paga solo se il visitatore la prende.
- Gli orari con la guida nascono dalla disponibilità delle guide, impostata dall'amministratore.
- Una guida che parla più lingue le offre tutte in ogni sua ora: nel disegno approvato compare una volta per lingua.
- In alto la lingua della pagina si sceglie con le sigle (IT, EN, ES, FR, DE). Le bandierine restano solo accanto alle guide.
- La pagina comincia con la domanda «Chi siete?»: visitatori, residenti a Corigliano-Rossano, oppure scuola o gruppo numeroso. Dopo, mostra solo quello che serve: i prezzi adatti alla risposta, con «Altre tariffe» per i casi misti, oppure solo i contatti del museo per scuole e gruppi numerosi.
- Il massimo di partecipanti vale per ogni prenotazione: sopra il massimo si contatta il museo. Il minimo vale solo per chi prende la guida.
- Il limite di visite contemporanee conta solo le visite con la guida.

L'esempio dato dall'utente era: Luisa in italiano alle 11 e alle 12, Paola in spagnolo alle 15, Luisa in inglese alle 18. Per ora la lingua non cambia secondo l'ora: una guida offre tutte le sue lingue in ogni ora in cui è disponibile.

**Ipotesi accettate dall'utente, da verificare con il museo**
- Senza guida si sceglie comunque giorno e orario d'ingresso, tra gli orari di apertura.
- La guida costa 5 euro a persona, come oggi. Sul sito del museo costa 30 euro a gruppo in italiano e 40 nelle altre lingue.

**Fuori da questo task**
- Il numero massimo di persone per orario, con o senza guida: TASK-EPIC02-TASK08.
- Cosa succede se la guida scelta non può più condurre la visita: è la parte 3 di TASK-EPIC02-TASK03.
- Le prenotazioni create o modificate dall'amministratore: TASK-EPIC03-TASK06 e TASK-EPIC03-TASK04.

**Sotto-task**
- Permettere una prenotazione senza guida, con il totale dei soli biglietti.
- Mostrare per ogni orario le guide libere, con nome e bandierina, e far scegliere guida e lingua.
- Aggiungere la quota guida al totale solo quando il visitatore sceglie una guida.
- Cominciare con la domanda «Chi siete?» e mostrare solo i prezzi o i contatti adatti alla risposta.

**Criteri di accettazione**
- Un orario di apertura senza guide libere si può prenotare senza guida.
- Una prenotazione senza guida non occupa nessuna guida e il suo totale non contiene la quota guida.
- Per ogni orario il visitatore vede solo le guide che può prenotare in quel momento, con il nome e la lingua.
- Una guida già prenotata in un orario non compare in quell'orario.
- Due visitatori che scelgono insieme la stessa guida nello stesso orario non la ottengono entrambi.
- Il visitatore vede solo il nome della guida: non il cognome, né il telefono o l'email. Nel riepilogo e nella conferma guida e lingua stanno insieme, per esempio «Maria (Italiano)».
- Il totale è calcolato dal server: un prezzo inviato dal client non lo cambia.
- Senza guida un gruppo sotto il minimo è accettato; sopra il massimo è rifiutato, con o senza guida.
- La prima schermata chiede chi prenota, con «Visitatori» già selezionato.
- Chi sceglie «Scuola o gruppo numeroso» vede solo i contatti del museo, senza calendario, e può tornare indietro.
- Ai visitatori il passo dei partecipanti mostra l'intero e tiene il ridotto sotto «Altre tariffe»; ai residenti il contrario. Una tariffa con almeno una persona resta sempre visibile.
- Chi supera il massimo di partecipanti legge anche che per gruppi più grandi si contatta il museo.
- Se la guida scelta viene presa da un altro gruppo prima della conferma, il visitatore torna alla scelta della guida senza perdere giorno, orario, partecipanti e dati.
