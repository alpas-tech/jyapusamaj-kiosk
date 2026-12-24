#!/bin/sh
# Narrates several languages one after another in memory-bounded batches, as the only heavy job (CLAUDE.md).
# VoxCPM2 needs about 13 GB on Apple silicon (float32 is forced on MPS); when memory runs short macOS swaps to the data
# disk, so a watchdog stops the batch if free space falls below 2 GB. Resumable: finished clips are skipped.
#   tools/narrate-langs.sh de nl ru …
cd "$(dirname "$0")/.." || exit 1
freegb() { df -k /System/Volumes/Data 2>/dev/null | awk 'NR==2{print int($4/1048576)}'; }
for l in "$@"; do
  echo "== $l $(date '+%F %T')"
  while :; do
    [ "$(freegb)" -ge 3 ] || { echo "STOP: only $(freegb) GB free"; exit 4; }
    nice -n 5 tools/.venv/bin/python tools/narrate.py "$l" --max-new=25 > "build/narrate-$l.log" 2>&1 &
    pid=$!
    while kill -0 $pid 2>/dev/null; do
      sleep 15
      [ "$(freegb)" -ge 2 ] || { kill $pid; echo "STOP: disk below 2 GB (swap); stopped $l"; exit 4; }
    done
    tr '\r' '\n' < "build/narrate-$l.log" | grep -E "^\[$l\]|^DONE|^PARTIAL|Error" | tail -3
    python3 -c "import json,os,sys;j=json.load(open('build/narration-jobs-$l.json'));sys.exit(0 if all(os.path.exists(f'production/audio-src/$l/{x[\"id\"]}.wav') for x in j) else 3)" && break
    grep -q "Error\|Traceback" "build/narrate-$l.log" && { echo "ERROR in $l: see build/narrate-$l.log"; exit 5; }
    sleep 5
  done
  echo "DONE $l $(date '+%F %T')"
done
