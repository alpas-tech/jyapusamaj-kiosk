#!/bin/zsh
# Synthetic readings of the museum collection, one language after another (e.g. `tools/narrate-collection.sh en ne`).
# Restarts narrate.py every 25 clips to release GPU memory; resumes where it stopped; stops below 4 GB free disk.
cd "${0:A:h}/.."
for l in "$@"; do
  while true; do
    free=$(df -g /System/Volumes/Data | awk 'NR==2{print $4}'); [ "$free" -lt 4 ] && { echo "disk low ($free GB)"; exit 4; }
    nice tools/.venv/bin/python tools/narrate.py $l --max-new=25 --jobs=build/narration-jobs-collection-$l.json --out=production/audio-src/collection-$l 2>&1 | grep --line-buffered -E "^\[|DONE|PARTIAL|Error|Traceback"
    rc=${pipestatus[1]}; [ $rc -eq 3 ] && continue; [ $rc -eq 0 ] && break; echo "exit $rc"; exit $rc
  done
done
