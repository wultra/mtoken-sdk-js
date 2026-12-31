# `mobile-test-reporter`

The reporter that sends the events of an on-device test run to the collector (`mobile-test-runner`) over HTTP. Both
example apps use it: `exampleReactNative` and `exampleCordova`.

This package is internal to this repository and not published.

The test apps bundle the TypeScript sources (`src`). The collector runs in Node and loads the compiled package
(`dist`), so build it before the collector: `yarn workspace mobile-test-reporter build`.

## Usage

`HttpTestReporter` implements `TestMonitor`, so it can be one of the monitors of a `TestMonitorGroup`.

- Create the reporter with `collectorUrl`, `runName`, and the `client` that runs the tests.
- Call `await startRun()` before the test run starts.
- Run the tests. The reporter collects the events and sends them in batches.
- Call `await completeRun(success, counters)` after the tests finish.

`collectorUrl` must have a scheme, for example `http://127.0.0.1:8137`. Without a port, it gets the port 8137. On
Android, the reporter replaces `127.0.0.1` and `localhost` with `10.0.2.2`, the address of the host computer in an
emulator.
