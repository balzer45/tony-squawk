#!/bin/bash
cd "$(dirname "$0")" && (sleep 1; open "http://localhost:5179") & 
cd "$(dirname "$0")" && PORT=5179 node server.mjs
