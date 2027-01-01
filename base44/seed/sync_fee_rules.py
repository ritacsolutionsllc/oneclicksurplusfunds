"""Copy the <fee-cap-rules> block from src/lib/feeCapRules.js into base44/shared/feeCapRules.ts.
Run from the repo root: python3 base44/seed/sync_fee_rules.py"""
import pathlib, re, sys
BLOCK = re.compile(r'// <fee-cap-rules>.*?// </fee-cap-rules>', re.S)
m = BLOCK.search(pathlib.Path('src/lib/feeCapRules.js').read_text())
if not m: sys.exit('fee-cap-rules block not found')
p = pathlib.Path('base44/shared/feeCapRules.ts')
p.write_text(BLOCK.sub(lambda _: m.group(0), p.read_text()))
print('synced', p)
