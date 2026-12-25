# Requisiti

Le regole decise. Il significato dei termini è nel [glossario](glossario.md).

- La lingua dell'interfaccia parte da quella del browser, se è tra italiano, inglese, spagnolo, francese e tedesco; altrimenti parte dall'inglese. Il visitatore NON può cambiarla.

- Gli amministratori possono essere più di uno. L'accesso dura 8 ore, e con «Esci» finisce prima.
- Dopo 5 tentativi di accesso falliti con lo stesso nome utente, l'accesso con quel nome è bloccato fino a 15 minuti dal primo tentativo.
- Il visitatore può prenotare da oggi fino a 3 mesi, ultimo giorno compreso. Se tra 3 mesi quel giorno non esiste, vale l'ultimo del mese: dal 30 novembre si arriva al 28 febbraio.
- Una visita già cominciata non si può prenotare, nemmeno dall'amministratore. Valgono la data e l'ora di Rossano.
- Il visitatore vede solo gli orari che può prenotare: non quanti gruppi possono ancora prenotare, né gli orari esauriti.
- Il visitatore sceglie la lingua della visita quando prenota, tra le stesse cinque dell'interfaccia: può essere diversa da quella dell'interfaccia.
- Il QR code è univoco, non si può indovinare e permette un solo ingresso.
- Il gruppo entra solo se la prenotazione è confermata, nella data e nello slot giusti, con il pagamento risolto. Può entrare da 30 minuti prima dell'orario prenotato, fino alla fine della visita.
- Il sistema non accetta prenotazioni oltre la disponibilità delle guide, oltre il limite di visite contemporanee o in giorni e orari di chiusura. Nemmeno l'amministratore può fare eccezioni.
- Il sistema non invia email: la conferma è il riepilogo a video con il QR code, che il visitatore può scaricare in PDF.
- I dati personali dei visitatori si eliminano 12 mesi dopo la visita.
- Nel numero di partecipanti contano tutte le tariffe, anche quelle gratuite. Un gruppo di 0 persone è sempre rifiutato, anche con la conferma dell'amministratore.
- Il totale di una prenotazione è la somma dei biglietti e della quota guida.
- Una prenotazione creata dall'amministratore risulta pagata, come quelle dei visitatori. È lui a scaricare il PDF con il QR code e a darlo al gruppo.
- Nemmeno l'amministratore può creare o spostare una prenotazione in un giorno già passato.
- Se l'amministratore modifica una prenotazione, valgono i prezzi fissati quando è stata fatta e i limiti di partecipanti attuali. Se il totale cambia, in questa prima versione il sistema mostra solo la differenza, senza rimborsi né incassi.
- Il pagamento è simulato in questa prima versione: quello reale si collegherà dopo, senza riscrivere la prenotazione.
- L'interfaccia per i visitatori funziona su smartphone, tablet e computer.
- I testi delle cinque lingue li rivede il museo prima della pubblicazione.
- Un giorno che ha prenotazioni non si può chiudere. Vale anche per i cambi di orari e di chiusure che lascerebbero fuori una prenotazione: il sistema li rifiuta e indica i giorni interessati. Contano solo le prenotazioni future e non cancellate.
- Ogni giorno dell'anno ha un solo periodo di apertura, oltre a quello dei festivi. Il sistema rifiuta periodi che lasciano un giorno scoperto o doppio, orari che mettono una visita fuori dall'apertura, e visite che iniziano a meno di 60 minuti l'una dall'altra.
- Ogni periodo ha le ore di inizio dei suoi slot, che l'amministratore può cambiare insieme agli orari. Quelle iniziali sono: nei giorni d'inverno che non sono festivi alle 10:00, 11:30 e 15:00; nei festivi d'inverno alle 10:00 e 16:00; d'estate alle 10:00, 11:30, 16:00 e 17:30.
- Se in uno slot sono libere più guide, il sistema assegna quella che parla meno lingue: chi ne parla molte resta libera per altri gruppi.
- Una guida ha un nome, un cognome e almeno una lingua tra le cinque. Telefono ed email sono facoltativi. Due guide possono avere lo stesso nome.
- Le assenze di una guida sono di giorni interi. Se nel calendario cambia l'ora di inizio di una visita, una guida è disponibile nell'ora nuova solo dopo che l'amministratore lo ha indicato.
- I festivi sono le feste nazionali: le domeniche seguono gli orari normali. Con i valori iniziali il museo è chiuso nei festivi d'inverno che cadono di lunedì, come Pasquetta, ma l'amministratore può aprirli.
- Quando una guida lascia il museo, l'amministratore può togliere i suoi dati: scrive un nome e un cognome generici al posto di quelli veri, e svuota telefono, email e assenze. La guida resta tra quelle disattivate, perché le statistiche contano le visite passate.
- Se una guida ha prenotazioni future, togliere una lingua o un orario, o aggiungere un'assenza, segue la regola della disattivazione: le visite che non può più condurre passano ad altre guide libere che parlano la lingua della visita. Se per uno slot non c'è alternativa, il sistema rifiuta la modifica e indica gli slot interessati.
- Il visitatore vede solo il nome della guida: non il cognome, né il telefono o l'email.
- Le statistiche non contano le prenotazioni cancellate, guardano la data della visita e usano il totale aggiornato delle prenotazioni modificate.
- Prezzi e limiti accettano solo valori validi: prezzi da 0 a 100 euro, anche con i centesimi; numeri interi da 1 a 100 per il minimo e il massimo di partecipanti e per il limite di visite contemporanee; un minimo non più alto del massimo. Il limite di visite contemporanee si può anche togliere.
- Se il limite di visite contemporanee si abbassa, le prenotazioni già fatte restano. Uno slot che ha già raggiunto il limite nuovo non ne accetta altre.
- Se un prezzo cambia mentre il visitatore sta prenotando e il totale è diverso da quello che ha visto, il sistema mostra il totale nuovo e chiede di confermare di nuovo.
