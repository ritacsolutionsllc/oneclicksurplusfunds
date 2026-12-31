# Pending server fixes (2026-12-31)

`server-fixes-2026-12-31.patch` holds reviewed and tested changes to `base44/` functions and `tests/` that are NOT live.
Files under `base44/` go live as soon as they are written, so apply only after approval: `patch -p1 --dry-run < audit/server-fixes-2026-12-31.patch`, then without `--dry-run`.
The patch does not include the entity access rule changes. Delete this folder once the patch is applied.
