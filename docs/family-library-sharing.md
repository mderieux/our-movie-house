# Family Movie Library Sharing — implementation specification

Status: database migration, member UI, combined inventory, CSV export, guide and isolated regression tests staged. Workflow 46630902725 passed the family database regression and integrated production compile. No production activation or authenticated browser acceptance has occurred. This extends the existing personal library, not the public film catalog or the family watchlist. No production change.

## Member workflow

- From a family group, open Family Movie Library. By default, show only inventories whose owners explicitly share with that group. A member can enable or disable sharing for their own inventory in that group. Sharing with one group must never grant access in another.
- Search by title and year (including private titles), owner and owned format. Show film title/year, display name, format, edition and quantity. Show copies separately from distinct films. Preserve different editions and formats; do not merge unrelated releases by title alone.
- Mobile ownership checking uses a large search field and compact result rows. If the query returns no authorized matching record, say "No matching shared copies found" rather than claiming nobody owns the film.
- Export only the same authorized inventory as the page, using formula-safe CSV cells. Explain that already downloaded files cannot be recalled when sharing is revoked.
- Existing My Movie Library and Do I Own It? remain private and unchanged; add an explicit family browsing link. Rating visibility and profile visibility are independent from library sharing.

## Database contract

- Review actual keys, constraints and existing functions before choosing migration identifiers. Introduce an opt-in record scoped to (group_id, user_id), with no enabled rows for existing members. A member must currently belong to the group to grant sharing. An owner or group administrator cannot opt in for another member.
- Prefer a foreign key to the membership identity with cascading removal where compatible, so leaving, removal and rejoining cannot silently restore consent. Otherwise enforce equivalent cleanup and membership-incarnation checks. Deny access if membership or consent cannot be verified.
- The existing ownership tables and views remain owner-only; do not broaden their policies. Use a narrowly scoped authenticated read function that checks both viewer and owner membership and owner consent on every call. If privileged execution is necessary, use a fixed search path, explicit schema qualification, restricted grants and a minimal result projection. No caller-supplied viewer identity.
- Include current and legacy editions without counting the same migrated copy twice. Verify existing ownership view semantics before writing the projection. Exclude notes, barcode, storage location, purchase details, email, and other private account information. Resolve a safe display name without bypassing private profile details. Never publish a private title or alter the pre-1970 publication safeguard.
- Use deterministic pagination, bounded page sizes, literal search handling, validated format/group filters, and no shared caching of member-specific data. Exports must recheck access and use the same rules as the screen.

## Acceptance tests

1. No sharing consent means no other member can see a library, even in a public family.
2. A member shares with group A; unrelated viewers and members only in group B are denied. Overlapping group members see only their authorized group.
3. Removing a viewer or owner, revoking sharing, or leaving and rejoining removes access immediately; rejoining requires fresh consent.
4. A group administrator cannot grant another member's sharing or read an unshared inventory.
5. Anonymous viewers cannot access the inventory or export; another member cannot mutate someone else's copies.
6. Multiple formats, edition quantities, legacy ownership and private post-1969 titles are represented accurately without publishing titles.
7. Private fields, private profile details and ratings are not leaked in page responses or exports.
8. Search, pagination, filtering and CSV export cover authorized rows only; special characters cannot alter queries or execute spreadsheet formulas.
9. Confirm responsive desktop/mobile layout, update guide and administrator release notes, run isolated regression tests and the integrated build before any production activation.

The scope decision is per-group opt-in, with private collector details excluded. No paid service or test website deployment is required for development. Backup verification remains deferred; this document does not authorize live migration execution.

## Verification result — 2026-12-01

Workflow 46630902725 passed the family fixture using the existing security-invoker combined edition view. It covers initial opt-out, consent, independent groups, owner/format filters, literal search, quantities, distinct private title identities, hidden collector fields, revoked consent, membership deletion/rejoin and reassignment, test-account denial, export limit, anonymous function grants and direct ownership isolation. The fixture is not a complete copy of the live database. Browser/mobile interaction, direct production RPC and RLS validation, spreadsheet rendering and activation remain pending. CSV downloads contain at most 5,000 editions and fail rather than silently truncate. Subsequent staged revisions add genre/decade filtering and shared ownership lookup in the personal ownership checker. Genre filtering applies to catalog films with known genre metadata; private films are not assigned invented genres. Shared lookup excludes the viewer's copies when requested and remains scoped to an explicitly selected family. Review the latest CI run for these revisions before release. No new cost or deployment.

## Consolidated release dependency — 2026-12-01

Read-only live schema inspection confirmed the existing combined edition view, personal titles, family membership identifiers and catalog genre columns. The test-account isolation helper `omh_private.is_test_account(uuid)` is not installed yet. Apply the reviewed test-account personal-workflows migration before either independent rating sharing or family-library sharing. Keep `OMH_TEST_ACCOUNT_ENABLED` disabled until a separately approved isolated account is registered and verified. No production migration or deployment occurred. Fresh CI verification is required for any changes after the previously successful workflow.
