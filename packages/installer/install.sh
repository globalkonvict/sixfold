#!/bin/sh
# Sixfold one-line installer for macOS and Linux.
#   curl -fsSL https://raw.githubusercontent.com/globalkonvict/sixfold/main/packages/installer/install.sh | sh
#   ... | sh -s -- --theme hardwire --dry-run        (arguments go to `npx sixfold`; see --help)
# With Node.js 20+ it runs the full installer (`npx sixfold`). Without Node it installs the two extensions with the
# editor's own CLI, verified against the release's SHA256SUMS, and the editor's first-run notification does the rest.
# It never uses sudo.
set -eu

VERSION="0.1.0"
REPO="globalkonvict/sixfold"
PACKAGE="${SIXFOLD_PACKAGE:-sixfold@$VERSION}"   # test hook: a local package folder

say() { printf '%s\n' "$*"; }

node_major() { node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0; }

if [ -z "${SIXFOLD_FORCE_FALLBACK:-}" ] && command -v node >/dev/null 2>&1 && command -v npx >/dev/null 2>&1 && [ "$(node_major)" -ge 20 ]; then
  # Piped into sh, stdin is the script itself: read answers from the terminal when there is one.
  if [ -r /dev/tty ] && [ -t 1 ]; then exec npx --yes "$PACKAGE" "$@" < /dev/tty; fi
  exec npx --yes "$PACKAGE" "$@"
fi

# --- Fallback: no Node.js 20+ -----------------------------------------------------------------------------------
DRY=""
for a in "$@"; do [ "$a" = "--dry-run" ] && DRY=1; done
say "Node.js 20+ was not found, so this installs the Sixfold extensions only."
say "Open the editor afterwards: a notification offers \"Apply full makeover\", \"Colors only\" or \"What will change?\"."

# One CLI path per line: macOS app paths contain spaces.
NL='
'
CLIS=""
add() { case "$NL$CLIS$NL" in *"$NL$1$NL"*) ;; *) CLIS="${CLIS:+$CLIS$NL}$1" ;; esac; }
for c in code code-insiders cursor windsurf codium antigravity-ide; do
  if command -v "$c" >/dev/null 2>&1; then add "$(command -v "$c")"; fi
done
if [ "$(uname)" = "Darwin" ]; then
  for app in "Visual Studio Code:code" "Visual Studio Code - Insiders:code-insiders" "Cursor:cursor" "Windsurf:windsurf" "VSCodium:codium" "Antigravity IDE:antigravity-ide"; do
    for base in /Applications "$HOME/Applications"; do
      p="$base/${app%%:*}.app/Contents/Resources/app/bin/${app##*:}"
      if [ -x "$p" ]; then add "$p"; fi
    done
  done
fi
if [ -z "$CLIS" ]; then
  say "No VS Code-based editor CLI found (code, cursor, windsurf, codium, antigravity-ide). Install one and try again."
  exit 1
fi

BASE="${SIXFOLD_RELEASE_BASE:-https://github.com/$REPO/releases/download/v$VERSION}"   # test hook: a locally served release
FILES="sixfold-themes-$VERSION.vsix sixfold-$VERSION.vsix"
if [ -n "$DRY" ]; then
  say "Dry run. Would download $FILES from $BASE, check them against SHA256SUMS, and install them with:"
  printf '%s\n' "$CLIS" | while IFS= read -r c; do say "  \"$c\" --install-extension <both files> --force"; done
  exit 0
fi

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
cd "$TMP"
curl -fsSL -o SHA256SUMS "$BASE/SHA256SUMS"
for f in $FILES; do curl -fsSL -o "$f" "$BASE/$f"; done
if command -v sha256sum >/dev/null 2>&1; then SUM="sha256sum"; else SUM="shasum -a 256"; fi
for f in $FILES; do
  want="$(grep " \*\{0,1\}$f\$" SHA256SUMS | cut -d' ' -f1)"
  got="$($SUM "$f" | cut -d' ' -f1)"
  if [ -z "$want" ] || [ "$want" != "$got" ]; then say "Checksum mismatch for $f. Nothing was installed."; exit 1; fi
done
printf '%s\n' "$CLIS" | while IFS= read -r c; do
  say "Installing into $c"
  # Antigravity IDE's CLI crashes on about 2 runs in 5 ("... is NOT registered"); retry that crash only.
  n=0
  until out="$("$c" --install-extension "sixfold-themes-$VERSION.vsix" --install-extension "sixfold-$VERSION.vsix" --force 2>&1 </dev/null)"; do # stdin is the editor list
    n=$((n + 1))
    case "$out" in *"is NOT registered"*) [ "$n" -lt 5 ] && continue ;; esac
    printf '%s\n' "$out"; say "Installing into $c failed. Nothing else was changed."; exit 1
  done
  printf '%s\n' "$out"
done
say "Done. Open your editor and choose \"Apply full makeover\" or \"Colors only\" in the Sixfold notification."
