#!/bin/sh
# PreToolUse guard for Bash: no command that names a .env file, nor that searches the whole project.
# The permissions cover the Read tool and a few commands, such as cat, but they are not a
# security boundary: the same read written another way gets through.
# Exit code 2 blocks the tool call and sends the message to Claude.

# Bytes, not characters: a byte that is not UTF-8 must not stop sed and let the command through.
export LC_ALL=C

block() {
  echo "Comando bloccato: $1" >&2
  exit 2
}

# Matches the raw JSON, so that jq is not needed. When in doubt it blocks:
# a text that names the file, such as a commit message, matches too.
# First the backslashes of the command go, written \\ in JSON: `process\.env` in a search is
# `process.env`. Then a new line, written \n, ends a command as ; does, and the other escapes
# become spaces: the letter of an escape is not part of the name that follows.
text=$(sed -E 's#\\\\##g; s#\\n#;#g; s#\\.# #g')

# What may be named is taken away: the template, and the variables of a Node process or of a page,
# which no folder or other name comes before. A name left that ends in .env, or goes on as
# .env.local does, is a file of secrets. In capitals too: macOS does not tell .ENV from .env.
names=$(printf '%s' "$text" | sed -E 's#\.env\.example##g; s#(^|[^A-Za-z0-9_./-])(process|import\.meta)\.env#\1#g')
if printf '%s' "$names" | grep -qiE '\.env([^A-Za-z0-9_]|$)'; then
  block "nomina un file .env, che contiene segreti e che legge e modifica solo l'utente. Se è solo un testo che lo cita, mettilo in un file e passa il file al comando (per esempio git commit -F)."
fi

# A recursive grep from the root of the project reads those files without naming them.
# Only its plainest form is told: the root written . or ./, in a command with no | ; or & before it.
if printf '%s' "$text" |
  grep -qE '(^|[^A-Za-z0-9_-])[ef]?grep[^|;&]* (-[A-Za-z]*[rR][A-Za-z]*|--recursive)[^|;&]* \./?([^A-Za-z0-9_./*-]|$)'; then
  block "cerca in tutto il progetto, e così legge anche i file .env. Cerca in una cartella precisa, per esempio docs/ o backend/src."
fi

exit 0
