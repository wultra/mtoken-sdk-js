//
// Copyright 2024 Wultra s.r.o.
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
// See the License for the specific language governing permissions
// and limitations under the License.
//

import { TestLog, TestMonitorGroup, TestRunner } from 'mobile-testbed'
import { HttpTestReporter, type PlatformOS, type Runtime } from 'mobile-test-reporter'
import { TestSuite_Deserialization } from './TestSuite_Deserialization'
import { TestSuite_Integration } from './TestSuite_Integration'
import { TestSuite_IntegrationInbox } from './TestSuite_IntegrationInbox'
import { TestSuite_PACUtils } from './TestSuite_PACUtils'
import { TestSuite_QRParser } from './TestSuite_QRParser'
import { TestSuite_Logger } from './TestSuite_Logger'
import { TestSuite_OIDC } from './TestSuite_OIDC'
import { TestSuite_PreApprovalScreens } from './TestSuite_PreApprovalScreens'

/** `yarn e2e` collects the results here. The reporter uses the address of the host on an Android emulator. */
const COLLECTOR_URL = 'http://127.0.0.1:8137'

export class TestExecutor {

    private runner?: TestRunner

    constructor(private readonly platformOS: PlatformOS, private readonly runtime: Runtime) {}

    async runAllTests(): Promise<{ totalTests: number, succeededTests: number, skippedTests: number }> {
        const monitor = new TestMonitorGroup([new TestLog(this.platformOS)])
        const reporter = await this.connectReporter()
        if (reporter) monitor.addMonitor(reporter)

        const runner = this.runner = new TestRunner('Mobile Token', monitor, undefined, this.platformOS)
        const success = await runner.runTests([
            // Explicit names, because a release build may minify the class names.
            new TestSuite_Deserialization('Deserialization'),
            new TestSuite_PreApprovalScreens('PreApprovalScreens'),
            new TestSuite_PACUtils('PACUtils'),
            new TestSuite_QRParser('QRParser'),
            new TestSuite_Logger('Logger'),
            new TestSuite_Integration('Integration'),
            new TestSuite_IntegrationInbox('IntegrationInbox'),
            new TestSuite_OIDC('OIDC'),
        ])
        const { total, progress, succeeded, skipped } = runner.allTestsCounter
        // The runner reports success also when a run is cancelled.
        await reporter?.completeRun(success && progress === total).catch(e => console.log(`Results not delivered: ${e}`))

        return { totalTests: total, succeededTests: succeeded, skippedTests: skipped }
    }

    stopAllTests() {
        this.runner?.cancelRunningTests()
    }

    /** Without a collector, for example when the app is started by hand, the results are only logged. */
    private async connectReporter(): Promise<HttpTestReporter | undefined> {
        const reporter = new HttpTestReporter({
            collectorUrl: COLLECTOR_URL,
            runName: 'Mobile Token',
            client: { appName: `mtoken-${this.runtime}`, platformOS: this.platformOS, runtime: this.runtime },
        })
        try {
            await Promise.race([
                reporter.startRun(),
                new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 5000)),
            ])
            return reporter
        } catch (e) {
            console.log(`No test collector: ${e}`)
            return undefined
        }
    }
}
