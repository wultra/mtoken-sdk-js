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

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { androidRunning, iosRunning, waitForExit } from './process-monitor.mjs'

test('reports an exit only after consecutive misses, counting failed checks', async () => {
  const states = [true, false, true, false, 'error', false]
  let checks = 0
  await waitForExit(async () => {
    const state = states[checks++]
    if (state === 'error') throw new Error('adb offline')
    return state
  }, { interval: 1, misses: 3 })
  assert.equal(checks, states.length)
})

test('Android probe requires a pid from pidof', () => {
  assert.equal(androidRunning('12345\n'), true)
  assert.equal(androidRunning(''), false)
  assert.equal(androidRunning('error: device offline'), false)
})

test('iOS probe requires a running UIKit job for the exact bundle id', () => {
  const list = 'PID\tStatus\tLabel\n96404\t0\tUIKitApplication:com.wultra.mtokentest[dc71][rb-legacy]\n' +
    '-\t9\tUIKitApplication:com.wultra.crashed[aa11][rb-legacy]\n'
  assert.equal(iosRunning(list, 'com.wultra.mtokentest'), true)
  assert.equal(iosRunning(list, 'com.wultra.mtoken'), false)
  assert.equal(iosRunning(list, 'com.wultra.crashed'), false)
  assert.equal(iosRunning('', 'com.wultra.mtokentest'), false)
})
