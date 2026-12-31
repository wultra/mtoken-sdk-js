# E2E tests

The React Native and Cordova examples run the same test suites on a device, against the native PowerAuth SDK and PowerAuth Cloud (PAC).

```bash
yarn e2e <rn|cordova> <ios|android>
```

The command builds and starts the app, collects the results, and fails when a test fails, the app crashes, or the results don't arrive within 10 minutes. The React Native app uses the packed npm package, not the workspace source.

## Setup

1. Run `yarn install`.
2. Copy `exampleReactNative/src/tests/utils/credentials.json` to `credentials-private.json` in the same directory, and fill in the values. Git ignores the file. Use a test environment only: the tests create and remove registrations, operations, and inbox messages.
3. For Android, start an emulator. Physical phones can't reach the collector. You need Java 17.
4. For iOS, install Xcode. For React Native, run `bundle install` in `exampleReactNative`. For Cordova, install CocoaPods 1.16 or newer.

Choose a device with `ANDROID_SERIAL` or `E2E_IOS_UDID`. Run one combination at a time, because all of them use port 8137.

PAC needs the operation templates `login` and `login_preApproval`. The OIDC tests are skipped when `oidcProviderId` and `oidcProviderIdPkce` are empty.

## Results

`artifacts/e2e/<runtime>-<platform>/` has `junit.xml`, `summary.json`, and every event in `events.jsonl`. The command also prints the failed and skipped tests. After a failure, there is also `device.log` with the log of the app (Android) or its crash report (iOS). It is the only file when the app crashed.

## CI

`.github/workflows/mobile-e2e.yml` runs all four combinations on pull requests and on `develop`. The credentials come from the secret `MTOKEN_TEST_CREDENTIALS`, which has the content of `credentials-private.json`. Pull requests from forks and Dependabot don't get the secret, so their jobs are skipped. To test a Dependabot pull request, start the workflow by hand on its branch.

## Test framework

`packages/mobile-testbed`, `mobile-test-reporter`, and `mobile-test-runner` are copies from `iap-sdk-js`, which shares them with `react-native-powerauth-mobile-sdk`. Keep them free of Mobile Token code, so that fixes are easy to copy in both directions.
