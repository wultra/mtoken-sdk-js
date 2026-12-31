# `mobile-test-runner`

The collector of the on-device test runs. It runs in Node on the computer that starts the test apps, gets the events
that `mobile-test-reporter` sends from the apps, and writes a JUnit report.

This package is internal to this repository and not published.

## Usage

`yarn e2e` does all of this, see `E2E-Tests.md`. To start the collector alone, build the reporter that it loads, and the
collector:

```sh
yarn workspace mobile-test-reporter build
yarn workspace mobile-test-runner build
```

Start the collector:

```sh
node packages/mobile-test-runner/dist/cli.js collect \
  --host 127.0.0.1 \
  --port 8137 \
  --out artifacts/e2e \
  --expected-runs 1 \
  --timeout 30m
```

The collector ends when it has the expected number of completed runs, or at the timeout. With
`--expected-platforms android,ios` it ends when each of these platforms has a completed run instead, so a second
run of one platform doesn't stand for the run of the other. It exits with `0` when
every expected run succeeded, and with `1` otherwise. With `--watch` it ignores `--expected-runs` and `--timeout`
and runs until it is interrupted.

It writes these files into the output directory:

- `junit.xml`: the JUnit report of the completed runs;
- `summary.json`: the result of each run;
- `events.jsonl`: every event that it got;
- `runs/<run ID>/`: the start request, the events, and the completion request of each completed run.

`GET /health` answers with the number of started runs (`runs`) and completed runs (`completed`).
