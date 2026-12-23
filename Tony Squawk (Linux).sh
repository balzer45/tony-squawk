#!/usr/bin/env bash
# Plays Tony Squawk on Linux (Ubuntu, CachyOS and most others). Keep this file in the game folder.
# The first run also adds Tony Squawk to your applications menu, so after that you can start it from there.
here="$(cd "$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")" && pwd)"; cd "$here" || exit 1
say() { echo "$1"; if [ ! -t 1 ]; then { command -v notify-send >/dev/null && notify-send "Tony Squawk" "$1"; } || { command -v zenity >/dev/null && zenity --error --text="$1"; } || { command -v kdialog >/dev/null && kdialog --error "$1"; }; fi; }
export PATH="$PATH:/usr/local/bin:$HOME/.local/bin:$HOME/.volta/bin:$HOME/.local/share/fnm/aliases/default/bin:$HOME/.local/share/mise/shims"
if ! command -v node >/dev/null; then for n in "$HOME"/.nvm/versions/node/*/bin; do [ -x "$n/node" ] && PATH="$n:$PATH"; done; fi
if ! command -v node >/dev/null; then
  if command -v pacman >/dev/null; then say "Tony Squawk needs Node.js. Install it with: sudo pacman -S nodejs"; else say "Tony Squawk needs Node.js 22 or newer. On Ubuntu: sudo snap install node --classic"; fi; exit 1
fi
menu="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
mkdir -p "$menu" && cat > "$menu/tony-squawk.desktop" <<END
[Desktop Entry]
Type=Application
Name=Tony Squawk
Comment=Flamingo racing and party games
Exec=bash "$here/Tony Squawk (Linux).sh"
Icon=$here/icon.png
Terminal=false
Categories=Game;ArcadeGame;
END
if ! out="$(node launch.mjs 2>&1)"; then say "$out"; exit 1; fi
echo "$out"
