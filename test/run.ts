import { runSuite } from "./utils";
import { groupConfigSuite } from "./group-config.test";
import { groupCrudSuite } from "./group-crud.test";
import { groupVariablesSuite } from "./group-variables.test";
import { groupErrorsSuite } from "./group-errors.test";

async function runAllTests(): Promise<void> {
  const suites = [
    groupConfigSuite,
    groupCrudSuite,
    groupVariablesSuite,
    groupErrorsSuite,
  ];

  let totalPassed = 0;
  let totalFailed = 0;
  const allResults: { suite: string; passed: number; failed: number }[] = [];

  for (const suite of suites) {
    const result = await runSuite(suite);
    totalPassed += result.passed;
    totalFailed += result.failed;
    allResults.push({
      suite: suite.name,
      passed: result.passed,
      failed: result.failed,
    });
  }

  console.log(`\n${"=".repeat(60)}`);
  console.log(`  TEST SUMMARY`);
  console.log(`${"=".repeat(60)}`);

  for (const r of allResults) {
    const status = r.failed === 0 ? "✓" : "✗";
    console.log(`  ${status} ${r.suite}: ${r.passed} passed, ${r.failed} failed`);
  }

  console.log(`\n  Total: ${totalPassed} passed, ${totalFailed} failed`);
  console.log(`${"=".repeat(60)}\n`);

  if (totalFailed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runAllTests().catch((error) => {
  console.error("Test runner error:", error);
  process.exit(1);
});
