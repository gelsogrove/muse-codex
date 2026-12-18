# Regole del sistema

Le regole che il sistema deve rispettare, così come sono state decise. Il significato dei termini è in [modello.md](modello.md).

Una prenotazione ha sempre un numero di partecipanti tra il minimo e il massimo configurati, e l'amministratore può superarli solo dopo una conferma esplicita. Il sistema non accetta prenotazioni oltre la disponibilità delle guide né oltre il limite di visite contemporanee, e su questo nemmeno l'amministratore può fare eccezioni. Ogni gruppo ha una guida assegnata, e una guida conduce un solo gruppo per slot.

Se si disattiva una guida che ha prenotazioni future, il sistema le riassegna ad altre guide libere; se per uno slot non c'è alternativa, la disattivazione viene rifiutata. Quando una guida cambia dopo la prenotazione, il sistema non avvisa il visitatore: è il museo a farlo, con i recapiti del referente.

Al termine della prenotazione il visitatore riceve a video un QR code, che è il suo documento per entrare alla visita. All'ingresso l'amministratore lo scansiona dal telefono, e il sistema indica se il gruppo può passare: la prenotazione deve essere confermata, nella data e nello slot giusti, con il pagamento risolto.

Il pagamento è simulato nella prima versione: il sistema finge che vada a buon fine, senza gestire denaro reale. Il pagamento reale, con le sue misure di sicurezza, è rimandato alla versione ufficiale.

L'interfaccia per i visitatori è in italiano, inglese, spagnolo, francese e tedesco. I testi delle cinque lingue sono preparati nel progetto e rivisti dal museo prima della pubblicazione. L'area amministrativa è solo in italiano.

Il sistema non invia email: la conferma è il riepilogo a video con il QR code. I dati personali dei visitatori si eliminano 12 mesi dopo la visita.
