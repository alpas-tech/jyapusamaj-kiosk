#!/bin/sh
# Narrates several languages one after another, in memory-bounded batches (tools/narrate-loop.sh), and stops before
# the disk fills: one heavy media job at a time (CLAUDE.md). Resumable: finished clips are skipped.
#   tools/narrate-langs.sh de nl ru …
cd "$(dirname "$0")/.." || exit 1
for l in "$@"; do
  echo "== $l $(date '+%F %T')"
  while :; do
    free=$(df -k /System/Volumes/Data 2>/dev/null | awk 'NR==2{print int($4/1048576)}'); [ -n "$free" ] || free=$(df -k . | awk 'NR==2{print int($4/1048576)}')
    [ "$free" -ge 3 ] || { echo "STOP: only ${free} GB free"; exit 4; }
    nice -n 5 tools/.venv/bin/python tools/narrate.py "$l" --max-new=40 2>&1 | grep -E "^\[|DONE|Error|error" | grep -v "it/s"; rc=$?
    # narrate.py's own exit code is lost in the pipe; finished when every job has a clip
    python3 -c "import json,os,sys;j=json.load(open('build/narration-jobs-$l.json'));sys.exit(0 if all(os.path.exists(f'production/audio-src/$l/{x[\"id\"]}.wav') for x in j) else 3)" && break
    sleep 5
  done
  echo "DONE $l $(date '+%F %T')"
done
