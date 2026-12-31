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

import { TestSuite as TestbedSuite } from 'mobile-testbed'

/** Adds the assertions of the Mobile Token suites to the suite of `mobile-testbed`. */
export class TestSuite extends TestbedSuite {

    // The suites rely on the loose equality of null and undefined.
    protected assertEquals(a: any, b: any, message: string = "Objects are not equal") {
        if (a != b) this.fail(`${message}: ${a} != ${b}`)
    }

    protected assertNotNull(a: any, message: string = "Object is null") {
        if (a == null) this.fail(message)
    }

    protected assertNull(a: any, message: string = "Object is not null") {
        if (a != null) this.fail(message)
    }

    protected assertTrue(a: boolean, message: string = "Object is false") {
        if (!a) this.fail(message)
    }

    protected assertFalse(a: boolean, message: string = "Object is true") {
        if (a) this.fail(message)
    }

    protected assertThrow(call: () => void, message: string = "Function did not throw") {
        try {
            call()
        } catch {
            return
        }
        this.fail(message)
    }

    protected fail(message: string = "Test failed"): never {
        throw new Error(`Assertion failed: ${message}`)
    }

    protected skip(reason: string): never {
        this.reportSkip(reason)
        throw new Error("reportSkip() did not stop the test")
    }
}
