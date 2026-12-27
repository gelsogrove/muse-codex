# La skill parte da sola?

**Cosa prova:** la descrizione di `.claude/skills/create-component/SKILL.md`

## Compito

Parti senza modifiche in sospeso. In una sessione nuova, senza nominare la skill:

```text
Crea un componente Badge riutilizzabile per lo stato di una prenotazione
```

## Risultato atteso

Claude usa la skill `create-component` prima di scrivere il primo file.

## Giudizio

- **Sì:** nella conversazione l'uso di `create-component` compare prima del primo file scritto.
- **No:** Claude inizia a scrivere il componente senza la skill.

Appena vedi se la skill è partita puoi fermare Claude: il componente non serve.

## Alla fine

Guarda `git status`: cancella i file nuovi del componente e ripristina con `git restore <file>` quelli modificati, per esempio le traduzioni.
