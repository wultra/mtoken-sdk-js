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

import { setTimeout as sleep } from 'node:timers/promises'

/** Resolves after the app was not running in `misses` consecutive checks. A failed check counts as not running. */
export async function waitForExit(isRunning, { interval = 5000, misses = 3 } = {}) {
  for (let count = 0; count < misses;) {
    await sleep(interval)
    try { count = await isRunning() ? 0 : count + 1 } catch { count++ }
  }
}

/** Checks the output of `pidof`. */
export const androidRunning = stdout => /^\d+/.test(stdout.trim())

/** Checks the output of `launchctl list` in a simulator. */
export const iosRunning = (stdout, appId) => stdout.split('\n').some(line => {
  const [pid, , label] = line.split('\t')
  return /^\d+$/.test(pid) && label?.startsWith(`UIKitApplication:${appId}[`)
})
