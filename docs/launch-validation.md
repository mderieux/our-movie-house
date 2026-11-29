# Public launch validation

## 2026-11-29: production database checks

Executed two isolated PostgreSQL test transactions with authenticated administrator and ordinary member roles, plus anonymous checks. Both deliberately rolled back all test records. Verified 87 movies, 98 ratings, one administrator, and zero temporary test polls, collections or lists remaining.

Passed: admin poll creation and closing; member voting and changing a vote without creating duplicates; hidden open-poll totals; correct closed totals; rejection of closed-poll votes and nonadmin closing; private draft collection visibility; admin publishing and anonymous reading of published collection items; nonadmin collection editing denied; private follow/unfollow and duplicate prevention; personal diary and private list creation; watchlist and ownership insertion; cross-member private-record isolation including admin accounts.

These are database-level tests, not browser end-to-end tests. Public production route smoke tests previously passed. Pending performance and SEO source changes are not yet deployed or build-tested.

## Browser acceptance checklist before launch

- Sign up, confirm email, sign in, sign out, reset/change password.
- Verify six-category rubric and saved rating editing with a consenting test account.
- Create/remove watchlist, diary, ownership, list and follow entries; check mobile layout.
- Test mutual friends, family invitations, group ratings and privacy, movie nights, clubs, classrooms and trivia.
- Verify admin access and publishing workflows; confirm ordinary members cannot access admin tools.
- Verify filters, random picker, comparison, recap, challenges, timeline navigation.
- Verify sitemap, robots.txt, canonical URLs, metadata and private X-Robots-Tag after SEO deployment; verify domain before submitting sitemap.
- Measure page load performance and visually test at mobile/tablet/desktop widths.

Do not treat a successful build or database role test as full browser acceptance. No live member credentials were collected and no production rating was modified.
