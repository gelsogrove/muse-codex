# Gestionale prenotazioni visite guidate

Applicazione web per prenotare le visite guidate di un museo e gestirne date, posti e prenotazioni.

Il progetto è anche un esempio didattico per imparare a usare Claude Code con regole, skill, agenti e test.

## Documentazione

- [PRD](docs/prd.md): cosa costruiamo e perché.
- [Setup](docs/setup.md): come avviare il progetto in locale.

## Livello agentico

Il progetto è configurato per lavorare con Claude Code:

- [CLAUDE.md](CLAUDE.md): stack, regole generali e definizione di finito.
- [Regole](.claude/rules/): regole per frontend, backend, test e documentazione, attive sui file giusti.
- [Agenti](.claude/agents/): revisione del codice e controllo di sicurezza.
- [Skill](.claude/skills/): procedure che Claude usa da solo, come la creazione di un componente.
- [Comandi](.claude/commands/): azioni che lanci tu con `/nome`, per esempio `/verifica` e `/review`.
- [Hook](.claude/hooks/README.md): controlli automatici sulle modifiche ai file `.env`.

```mermaid
mindmap
  root((Livello agentico))
    CLAUDE.md
      Stack
      Regole generali
      Definizione di finito
    Regole
      Frontend
      Backend
        TDD
      Test unitari
      Test e2e
      Documentazione
    Skill
      commit-message
      create-component
    Agenti
      code-reviewer
      security-reviewer
    Comandi
      feature
      review
      verifica
      test-unit
      test-e2e
      security-review
      update-docs
      create-pr
      commit
    Hook
      Claude guard-sensitive
      Git pre-commit
      Git pre-push
```

Le cose ancora da fare sono in [.claude/todo.md](.claude/todo.md).
