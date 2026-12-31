//
// Copyright 2026 Wultra s.r.o.
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
// http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.
//

// Builds a standalone test app, runs it on a simulator or an emulator, and collects its results.
// Usage: yarn e2e <rn|cordova> <ios|android>. See E2E-Tests.md.

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFile, execFileSync, spawnSync } from 'node:child_process'
import { setTimeout as sleep } from 'node:timers/promises'
import { promisify } from 'node:util'
import { androidRunning, iosRunning, waitForExit } from './process-monitor.mjs'

function fail(message) {
  console.error(message)
  process.exit(1)
}

const [runtime, platform] = process.argv.slice(2)
if (!['rn', 'cordova'].includes(runtime) || !['ios', 'android'].includes(platform)) {
  fail('Usage: yarn e2e <rn|cordova> <ios|android>')
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const app = path.join(root, runtime === 'rn' ? 'exampleReactNative' : 'exampleCordova')
const outDir = path.join(root, 'artifacts/e2e', `${runtime}-${platform}`)

function run(command, args, cwd = root) {
  const { status } = spawnSync(command, args, { cwd, stdio: 'inherit' })
  if (status !== 0) fail(`Failed: ${command} ${args.join(' ')}`)
}
const output = (command, args) => execFileSync(command, args, { encoding: 'utf8' })
// Does not block, so the collector can serve the app in the meantime.
const outputAsync = async (command, args) => (await promisify(execFile)(command, args, { timeout: 60000 })).stdout

function buildApp() {
  run('yarn', ['workspace', 'mobile-test-reporter', 'build'])
  run('yarn', ['workspace', 'mobile-test-runner', 'build'])
  if (runtime === 'cordova') {
    run('yarn', ['build:cdv'])
    run('node', ['scripts/add-platforms.mjs', platform], app)
    run('node', ['scripts/install-plugins.mjs'], app)
    run('yarn', ['build', platform], app)
    return
  }
  // Test the npm package that we publish, not the workspace source that Metro loads during development.
  run('yarn', ['packReactNative'])
  const { name, version } = JSON.parse(fs.readFileSync(path.join(root, 'packages/lib-rn/package.json'), 'utf8'))
  const sdkDir = path.join(root, '.build/e2e/rn-sdk')
  fs.rmSync(sdkDir, { recursive: true, force: true })
  fs.mkdirSync(sdkDir, { recursive: true })
  run('tar', ['-xzf', path.join(root, 'packages/lib-rn/build', `${name}-${version}.tgz`), '-C', sdkDir])
  process.env.MTOKEN_E2E_SDK_PACKAGE = path.join(sdkDir, 'package')
}

/** Installs the app on the running emulator. Returns how to launch it, check that it still runs, and read its log. */
function prepareAndroid() {
  const emulators = output('adb', ['devices']).match(/^emulator-\d+(?=\tdevice$)/gm) ?? []
  const serial = process.env.ANDROID_SERIAL ?? emulators[0]
  if (!emulators.includes(serial)) fail('Start an Android emulator first.')

  let apk = 'android/app/build/outputs/apk/release/app-release.apk'
  let appId = 'com.examplereactnative'
  if (runtime === 'rn') {
    // Gradle doesn't see changes of the packed SDK, so it would reuse an old bundle without --rerun.
    run('./gradlew', [':app:createBundleReleaseJsAndAssets', '--rerun', ':app:assembleRelease', '--console=plain'], path.join(app, 'android'))
  } else {
    run('yarn', ['exec', 'cordova', 'build', 'android', '--debug'], app)
    apk = 'platforms/android/app/build/outputs/apk/debug/app-debug.apk'
    appId = 'com.wultra.mtokentest'
  }
  const adb = ['-s', serial]
  run('adb', [...adb, 'install', '-r', path.join(app, apk)])
  return {
    launch: () => outputAsync('adb', [...adb, 'shell', 'am', 'start', '-S', '-W', '-n', `${appId}/.MainActivity`]),
    isRunning: async () => androidRunning(await outputAsync('adb', [...adb, 'shell', 'pidof', appId])),
    readLog: () => outputAsync('adb', [...adb, 'logcat', '-d', '-t', '2000', '-s', 'ReactNativeJS', 'chromium', 'AndroidRuntime', 'DEBUG']),
  }
}

/** Installs the app on a simulator. Returns how to launch it, check that it still runs, and read its log. */
function prepareIos() {
  const devices = Object.values(JSON.parse(output('xcrun', ['simctl', 'list', 'devices', 'available', '--json'])).devices).flat()
  const iPhones = devices.filter(device => device.name.includes('iPhone'))
  const wanted = process.env.E2E_IOS_UDID
  const udid = (wanted ? devices.find(device => device.udid === wanted)
    : iPhones.find(device => device.state === 'Booted') ?? iPhones[0])?.udid
  if (!udid) fail(`iOS simulator not found${wanted ? `: ${wanted}` : ''}.`)

  // Build before booting the simulator, so they do not compete for the CI runner.
  const workspace = runtime === 'rn' ? 'ios/exampleReactNative.xcworkspace' : 'platforms/ios/App.xcworkspace'
  const scheme = runtime === 'rn' ? 'exampleReactNative' : 'App'
  const product = runtime === 'rn' ? 'exampleReactNative' : 'MtokenTest'
  const derivedData = path.join(root, '.build/e2e', `${runtime}-ios`)
  if (runtime === 'rn') run('bundle', ['exec', 'pod', 'install'], path.join(app, 'ios'))
  run('xcodebuild', ['-quiet', '-workspace', workspace, '-scheme', scheme, '-configuration', 'Release',
    '-destination', `platform=iOS Simulator,id=${udid}`, '-derivedDataPath', derivedData, 'CODE_SIGNING_ALLOWED=NO', 'ONLY_ACTIVE_ARCH=YES', 'build'], app)
  const bundle = path.join(derivedData, 'Build/Products/Release-iphonesimulator', `${product}.app`)
  const appId = output('/usr/libexec/PlistBuddy', ['-c', 'Print CFBundleIdentifier', path.join(bundle, 'Info.plist')]).trim()

  if (process.env.CI) run('bash', ['scripts/e2e/disable-simulator-services.sh', udid])
  run('xcrun', ['simctl', 'bootstatus', udid, '-b'])
  run('xcrun', ['simctl', 'install', udid, bundle])
  const installed = Date.now()
  return {
    launch: () => outputAsync('xcrun', ['simctl', 'launch', '--terminate-running-process', udid, appId]),
    isRunning: async () => iosRunning(await outputAsync('xcrun', ['simctl', 'spawn', udid, 'launchctl', 'list']), appId),
    // Reads the crash reports instead of the system log, which has the address of the PAC server. CI artifacts are public.
    readLog: async () => {
      await sleep(10000) // macOS writes the report a few seconds after the crash.
      const reports = path.join(os.homedir(), 'Library/Logs/DiagnosticReports')
      const files = fs.readdirSync(reports).map(name => path.join(reports, name))
        .filter(file => path.basename(file).startsWith(`${product}-`) && fs.statSync(file).mtimeMs > installed)
      return files.map(file => fs.readFileSync(file, 'utf8')).join('\n') || 'No crash report.'
    },
  }
}

/** Prints what did not pass, so that the CI log is enough to see the reason. */
function printProblems() {
  const events = fs.readFileSync(path.join(outDir, 'events.jsonl'), 'utf8').split('\n').filter(Boolean)
  for (const { event } of events.map(line => JSON.parse(line))) {
    const reason = event.failure?.message ?? event.message
    if (reason && /_(FAIL|SKIP|SKIPPED)$/.test(event.type)) {
      console.error(`${event.type} ${event.suite}${event.test ? `.${event.test}` : ''}: ${reason}`)
    }
  }
}

if (!fs.existsSync(path.join(root, 'exampleReactNative/src/tests/utils/credentials-private.json'))) {
  fail('Create credentials-private.json first, see E2E-Tests.md.')
}
fs.rmSync(outDir, { recursive: true, force: true })
buildApp()
const { launch, isRunning, readLog } = platform === 'android' ? prepareAndroid() : prepareIos()

const { runCollector } = await import('../../packages/mobile-test-runner/dist/index.js')
const collected = runCollector({ host: '127.0.0.1', port: 8137, outDir, expectedRuns: 1, timeoutMs: 10 * 60 * 1000 })
await launch()
const result = await Promise.race([collected, waitForExit(isRunning)])
if (!result?.success) {
  fs.mkdirSync(outDir, { recursive: true })
  fs.writeFileSync(path.join(outDir, 'device.log'), await readLog())
}
if (!result) fail('The test app stopped before it finished the tests.')
printProblems()
// Any test app on this computer can reach the collector, so check that the results are from the right one.
const client = `${runtime === 'rn' ? 'react-native' : 'cordova'}-${platform}`
if (result.runs.some(run => run.displayName !== client)) fail(`Got the results of another test app instead of ${client}.`)
process.exit(result.success ? 0 : 1)
