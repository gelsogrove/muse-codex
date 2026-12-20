# Regole del sistema

Le regole che il sistema deve rispettare, così come sono state decise. Il significato dei termini è in [modello.md](modello.md).

Una prenotazione ha sempre un numero di partecipanti tra il minimo e il massimo configurati, e l'amministratore può superarli solo dopo una conferma esplicita. Il sistema non accetta prenotazioni oltre la disponibilità delle guide né oltre il limite di visite contemporanee, né in giorni o orari di chiusura. Su questo nemmeno l'amministratore può fare eccezioni. Ogni gruppo ha una guida assegnata, e una guida conduce un solo gruppo per slot.

Se si disattiva una guida che ha prenotazioni future, il sistema le riassegna ad altre guide libere; se per uno slot non c'è alternativa, la disattivazione viene rifiutata. Quando una prenotazione cambia, il sistema non avvisa il visitatore: è il museo a farlo, con i recapiti del referente.

Il QR code è univoco e permette un solo ingresso. Il gruppo entra se la prenotazione è confermata, nella data e nello slot giusti, con il pagamento risolto. Amministratore e operatore entrano con le proprie credenziali. L'operatore può solo scansionare e registrare gli ingressi: non accede all'area amministrativa.

Il pagamento è simulato nella prima versione: nessuna transazione reale, ma il suo stato è registrato nella prenotazione.

L'interfaccia per i visitatori è in italiano, inglese, spagnolo, francese e tedesco. I testi delle cinque lingue sono preparati nel progetto e rivisti dal museo prima della pubblicazione. L'area amministrativa è solo in italiano e si usa da computer.

Il sistema non invia email: la conferma è il riepilogo a video con il QR code. I dati personali dei visitatori si eliminano 12 mesi dopo la visita.
