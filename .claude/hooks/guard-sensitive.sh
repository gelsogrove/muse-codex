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

case "$f" in
  *.env.example)
    exit 0 ;;
  *.env|*.env.*|*/.claude/settings.json|*/.claude/hooks/*|*/.husky/*|*/.github/workflows/*|*.pem|*.key)
    echo "Modifica bloccata a file sensibile: $f. Questi file li modifica solo l'utente." >&2
    exit 2 ;;
esac

exit 0
