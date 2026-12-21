#!/bin/sh
# Runs tools/narrate.py in memory-bounded batches until the shard is complete (exit 0) or errors (other code).
#   tools/narrate-loop.sh ne 0/2
cd "$(dirname "$0")/.." || exit 1
while :; do
  tools/.venv/bin/python tools/narrate.py "$1" --shard="$2" --max-new=25; rc=$?
  [ $rc -eq 3 ] || exit $rc
  sleep 5
done
