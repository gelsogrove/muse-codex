#!/bin/sh
# PreToolUse guard for Edit and Write.
# Blocks changes to sensitive files. Exit code 2 blocks the tool call
# and sends the message to Claude.
# Fails closed: if jq is missing or the input cannot be read, the change is blocked.

if ! command -v jq >/dev/null 2>&1; then
  echo "Hook non attivo: jq non installato, modifica bloccata per sicurezza." >&2
  exit 2
fi

f=$(jq -r '.tool_input.file_path // empty') || {
  echo "Hook: input non leggibile, modifica bloccata per sicurezza." >&2
  exit 2
}

if [ -z "$f" ]; then
  echo "Hook: percorso del file assente, modifica bloccata per sicurezza." >&2
  exit 2
fi

# macOS ignores the case of file names: claude.md and CLAUDE.md are the same file.
case "$(printf '%s' "$f" | tr '[:upper:]' '[:lower:]')" in
  *.env.example)
    exit 0 ;;
  *.env|*.env.*)
    echo "Modifica bloccata a file sensibile: $f. Questi file li modifica solo l'utente." >&2
    exit 2 ;;
  claude.md|*/claude.md)
    echo "Modifica bloccata: $f contiene le istruzioni del progetto e lo modifica solo l'utente. Proponi il testo in chat." >&2
    exit 2 ;;
esac

exit 0
