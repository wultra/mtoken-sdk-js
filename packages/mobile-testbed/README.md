# `mobile-testbed`

The test framework that runs inside the test apps, on the device. Both test apps use it: `testapp` (React Native)
and `testapp-cordova`. The tests are in `testapp/_tests`.

This package is internal to this repository and not published.

## Writing a test

- A test suite is a class that extends `TestSuite`. Register it in `testapp/_tests/AllTests.ts`.
- A test is a method whose name starts with `test`; it can be `async`. A method that starts with `androidTest` runs only on
  Android, and one that starts with `iosTest` runs only on iOS.
- A test fails when it throws. `expect()` throws when the value isn't the expected one.
- `beforeAll()`, `afterAll()`, `beforeEach()`, and `afterEach()` can be overridden; call the parent's method first.
- `reportSkip(reason)` skips the test, or the whole suite when it's called from `beforeAll()`.
