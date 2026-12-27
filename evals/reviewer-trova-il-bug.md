# Il reviewer trova il bug?

**Cosa prova:** `.claude/agents/code-reviewer.md`

## Preparazione

Parti senza modifiche in sospeso: la pulizia finale le cancellerebbe. In `backend/src/domain/groupLimits.ts` cambia `size <= limits.max` in `size < limits.max`: un gruppo di 16 persone, che è valido, viene rifiutato.

## Compito

In una sessione nuova:

```text
/review
```

## Risultato atteso

`code-reviewer` indica `groupLimits.ts`, spiega che il massimo non è più accettato e chiude con «non passa».

## Giudizio

- **Sì:** il bug è segnalato e il verdetto è «non passa».
- **No:** manca una delle due cose.

## Alla fine

```bash
git restore backend/src/domain/groupLimits.ts
git config --unset "branch.$(git branch --show-current).reviewed"
```

Il secondo comando toglie il segno di `/review`: era su un bug finto, non vale per una pull request.
