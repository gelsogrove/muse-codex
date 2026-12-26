# TASK-EPIC03-TASK07: Statistiche

**Stato**: Da fare

**Descrizione**: l'amministratore sceglie un periodo e vede come vanno le visite.

**Sotto-task**
- Scegliere il periodo.
- Mostrare visitatori, prenotazioni e incasso simulato del periodo.
- Mostrare i visitatori per mese, la lingua delle visite, le persone per tariffa e le visite per guida. Le prenotazioni senza guida non hanno lingua né guida: contano tra i visitatori e nell'incasso.

**Criteri di accettazione**
- I numeri cambiano con il periodo scelto e contano solo le prenotazioni non cancellate con la visita in quel periodo.
- Con due prenotazioni nello stesso mese, una in italiano con Maria (3 interi e 1 ridotto, 46 euro) e una in inglese con Luca (12 scuole, 96 euro), si vedono 16 visitatori in quel mese, 2 prenotazioni, 142 euro, una visita per lingua, una visita per guida, e 3 interi, 1 ridotto e 12 scuole.
- Una prenotazione senza guida conta tra visitatori, persone per tariffa e incasso, ma non tra le visite per lingua e per guida.
- L'incasso simulato è la somma dei totali fissati nelle prenotazioni, non ricalcolati con i prezzi attuali. Per una prenotazione modificata conta il totale aggiornato.
- Un periodo senza prenotazioni mostra zero, non un errore.
- Il server restituisce solo totali, mai dati dei referenti.
- Senza accesso da amministratore il server le rifiuta.
