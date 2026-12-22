# PRD: prenotazione delle visite guidate del Museo del Codex di Rossano

Il Museo del Codex di Rossano vuole un'applicazione web con cui i gruppi prenotano le visite guidate.
Oggi la visita guidata si prenota per telefono o per email.

## Indice

- [Ruoli](ruoli.md): visitatore, amministratore, operatore all'ingresso e guide.
- [Obiettivi e non obiettivi](obiettivi.md): cosa include la prima versione e cosa resta fuori.
- [Glossario](glossario.md): slot, guida, prenotazione, tariffe, pagamento e QR code.
- [Flussi](flussi.md): come si prenota, come si entra e come l'amministratore gestisce il sistema.
- [Requisiti](requisiti.md): le regole che il sistema deve rispettare.
- [Schermate](https://claude.ai/artifact/FZh8HXGCjv8wPwhbnhokJB): i disegni di visitatore, operatore e amministratore. Sono dentro un artifact di Claude, un canvas privato: non ci sono immagini nel repository. Se il link non si apre, chiedi a Claude: «Apri l'artifact Museo del Codex - prenotazione visite».

## Cose ancora da analizzare

Queste cose non sono ancora decise.

- Privacy: il visitatore deve accettare l'informativa quando prenota? Da chiedere al museo, ricordando che la tariffa per le persone con disabilità rivela un dato sulla salute, che si prenota anche al telefono, e che dopo 12 mesi, tolti nome, email e telefono, il resto della prenotazione può ancora far riconoscere un gruppo.
- Slot in estate e nei festivi d'inverno: a che ore iniziano? Quelli invernali non vanno bene: d'estate il pomeriggio apre alle 16:00, e nei festivi la mattina chiude alle 12:00.
- Festivi d'inverno: sono solo le feste nazionali, o anche le domeniche?
