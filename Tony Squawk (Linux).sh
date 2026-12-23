#!/usr/bin/env bash
# Plays Tony Squawk on Linux (Ubuntu, CachyOS and most others). Keep this file in the game folder.
# The first run also adds Tony Squawk to your applications menu, so after that you can start it from there. Without Node.js 22 or newer it fetches its own copy.
here="$(cd "$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")" && pwd)"; cd "$here" || exit 1
say() { echo "$1"; if [ ! -t 1 ]; then { command -v notify-send >/dev/null && notify-send "Tony Squawk" "$1"; } || { command -v zenity >/dev/null && zenity --error --text="$1"; } || { command -v kdialog >/dev/null && kdialog --passivepopup "$1" 8; }; fi; }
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
. ./get-node.sh
if ! find_node; then
  say "Getting Node.js, which the game runs on. About 50 MB, only this once."
  fetch_node || { say "Could not get Node.js: $NODE_WHY. Try again, or install version 22 or newer from nodejs.org."; exit 1; }
fi
if ! out="$("$NODE" launch.mjs 2>&1)"; then say "$out"; exit 1; fi
echo "$out"
