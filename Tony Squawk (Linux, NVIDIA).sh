#!/usr/bin/env bash
# Plays Tony Squawk on the NVIDIA chip of a laptop that has two graphics chips. Close your browser first: one that is already open stays on the chip it started with.
here="$(cd "$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")" && pwd)"
TONY_NVIDIA=1 exec bash "$here/Tony Squawk (Linux).sh"
