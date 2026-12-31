#!/bin/bash
# Double-click to play. Starts the local server if it is not already running. Without Node.js 22 or newer it fetches its own copy.
cd "$(dirname "$0")" || exit 1; . ./get-node.sh
if ! find_node; then echo "Getting Node.js, which the game runs on. About 50 MB, only this once."; fetch_node || { echo "Could not get Node.js: $NODE_WHY. Try again, or install version 22 or newer from nodejs.org."; exit 1; }; fi
exec "$NODE" launch.mjs
