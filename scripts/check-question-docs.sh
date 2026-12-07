#!/bin/sh
set -eu
python3 scripts/sync-question-sets.py --docs "${1:-../docs}" --check
node tests/category-hierarchy.test.cjs
