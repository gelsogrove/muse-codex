#!/bin/sh
# Reads the names of the files a branch changes, one per line.
# Exit code 0: the code of the application changed and no spec did. Exit code 1: nothing to ask.
# Used by guard-pr.sh; apart from it, so that test-hooks.sh can try it without a repository.

changed=$(cat)

# Code and migrations change what the application does. Only the files named *.test.* are left out.
printf '%s\n' "$changed" | grep -E '^((backend|frontend)/src|backend/migrations)/' | grep -qvE '\.test\.[a-z]+$' || exit 1
printf '%s\n' "$changed" | grep -q '^openspec/specs/' && exit 1
exit 0
