# Release history maintenance (mandatory before production)
- Update app/admin/releases/release-history.json draft with every planned release: features, improvements, fixes, security, database, tests and deferred items.
- Check actual GitHub and Vercel records, then append production deployment IDs, commit SHA, timestamp and verified build outcome. Promote draft notes into details keyed by actual deployment ID. Never assume READY means all functionality verified. Add failures and cancellations separately; retain previous entries.
- Update the snapshot date/coverage; preserve prior historical notes. Use historical commit summaries when detail cannot be verified. Do not invent version numbers; date plus commit is the release reference.
- Review actual migrations and backup status separately. Confirm build and live smoke tests; distinguish test results from plans.
- No secrets, private member information, sensitive vulnerability exploit details or credentials in release notes: GitHub is public even though website routes require admin authentication. No live API tokens or database tables required.
- Run regression tests and build before deployment; no previews. After production, reconcile the archive on the next staged update. The archive is a maintained snapshot, not an automatic feed. Live Vercel dashboard remains authoritative.

Record published database-only content updates separately from staged code releases and actual deployment attempts. Keep the data update date, affected records, verified outcome and whether a deployment or schema change occurred. Both pages of available historical deployment records were retrieved; the snapshot includes 151 attempts.

The no-deploy Production release notes workflow checks pull requests targeting main for app, public asset, database, dependency or configuration changes without a corresponding release-history JSON update. It is an automated check, not a required branch protection rule unless configured by the repository owner. Direct pushes are not blocked by this workflow; retain the documented pre-release review. Draft downloads remain administrator-only.

December 2 reconciliation: 158 recorded deployment attempts; added 4 actual Vercel records, detailed consolidated security/catalog and Member Experience 2.0 release notes, and retired the obsolete draft. Prepared on a nonproduction branch for inclusion in the next consolidated production release; no deployment initiated for this archive-only change.
