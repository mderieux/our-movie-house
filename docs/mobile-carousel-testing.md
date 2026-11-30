# Carousel verification — 2026-11-30

Tested the carousel's committed CSS and the same scroll-centering calculation in a local isolated Chromium fixture using synthetic posters. This is not an authenticated Next.js application or a deployed preview.

- 18/18 layout scenarios passed: 320, 360, 390, 430, 768 and 1280 CSS pixels, each with 1, 2 and 30 posters. First/middle/last centering within 2 CSS pixels and no document-level horizontal overflow.
- Native touch gestures via Chromium touch dispatch passed forward and backward at 320, 390 and 430 CSS pixels; the nearest poster snapped within 2 CSS pixels.
- The same Web Audio oscillator/envelope completed after a user-initiated click at all three phone sizes; no audible assessment or physical haptic validation was possible. Browser vibration API was present in emulation; this is not proof of hardware feedback.
- Source review confirms three modes, device-local preferences, default carousel/library and quick-list/check, private rating filter, fallback for empty and detail views, keyboard arrows/Home/End, pagination, and opt-in sound/vibration. React integration, persistence and authenticated behavior still need browser acceptance.
- The latest CI history scan failed on a historical database credential URL pattern (blob prefix 6c28626f0a73); 728 blobs checked, one large blob skipped. No scanner exemption. The scan is now an independent failing job so the no-deploy dependency/build/test job can run for diagnostic purposes; a green build alone does not authorize deployment.
- Still required: actual app build, real Android and iOS Safari, audible click and supported physical vibration, user preference reload, keyboard and accessibility acceptance, multiple-format add/edit, private title fallback, and authenticated browser testing. No production deployment or live database edits.

## Follow-up
The diagnostic application build and regression suite passed at d4c33134; the independent history scan failed. Added real-component browser acceptance tests with synthetic data on a temporary loopback-only Next.js fixture in CI (Chromium and WebKit). Fixed reselecting the active display mode resetting the poster state. Test execution is pending; no preview deployment, no production data, no change to security scan. Physical device sound/haptics and authenticated production acceptance remain separate.

## Browser runner correction
At 00b6dbd8, all 13 regression tests, dependency audit and production compilation passed. Browser install failed before running any component assertions because Playwright 1.55.0 does not support ubuntu-26.04. Pin the diagnostic runner to Ubuntu 24.04 and use patched Playwright 1.55.1; use webpack in the isolated fixture. Rechecked the exact historical blob identified by the history scan: it is a mocked backup test using synthetic passwords, no real database connection. Restored the previously reviewed immutable-blob exception from feature/admin-release-history, for that URL pattern only. No other patterns or blobs exempted. New run pending. No deployment.
