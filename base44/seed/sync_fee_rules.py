"""Copy the <fee-cap-rules> block from src/lib/feeCapRules.js into backend functions.
Run from the repo root: python3 base44/seed/sync_fee_rules.py"""
import pathlib, re, sys
src = pathlib.Path('src/lib/feeCapRules.js').read_text()
m = re.search(r'// <fee-cap-rules>.*?// </fee-cap-rules>', src, re.S)
if not m: sys.exit('fee-cap-rules block not found')
block = m.group(0)
targets = ['getAgreementForSigning', 'submitSignature', 'generateClaimAgreementPdf']
for t in targets:
    p = pathlib.Path(f'base44/functions/{t}/entry.ts'); s = p.read_text()
    if '// <fee-cap-rules>' in s:
        s = re.sub(r'// <fee-cap-rules>.*?// </fee-cap-rules>', lambda _: block, s, flags=re.S)
    else:
        # insert after the import lines
        lines = s.split('\n'); i = max(k for k, l in enumerate(lines) if l.startswith('import ')) + 1
        lines.insert(i, '\n' + block + '\n'); s = '\n'.join(lines)
    p.write_text(s); print('synced', t)
