import * as fs from "fs";
import * as path from "path";
import * as os from "os";

export interface TestResult {
  name: string;
  passed: boolean;
  error?: Error;
  duration: number;
}

export interface TestSuite {
  name: string;
  tests: (() => Promise<void> | void)[];
}

export function createTempDir(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), "wje28-test-"));
}

export function setTestConfigPath(dir: string): string {
  const configPath = path.join(dir, "groups.json");
  process.env.WJE28_GROUP_CONFIG_PATH = configPath;
  return configPath;
}

export function clearTestConfigPath(): void {
  delete process.env.WJE28_GROUP_CONFIG_PATH;
}

export function cleanupTempDir(dir: string): void {
  if (fs.existsSync(dir)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

export async function runTest(name: string, fn: () => Promise<void> | void): Promise<TestResult> {
  const start = Date.now();
  try {
    await fn();
    return { name, passed: true, duration: Date.now() - start };
  } catch (error) {
    return { name, passed: false, error: error as Error, duration: Date.now() - start };
  }
}

export async function runSuite(suite: TestSuite): Promise<{ results: TestResult[]; passed: number; failed: number }> {
  console.log(`\n${"=".repeat(60)}`);
  console.log(`  ${suite.name}`);
  console.log(`${"=".repeat(60)}`);

  const results: TestResult[] = [];
  let passed = 0;
  let failed = 0;

  for (const test of suite.tests) {
    const testName = test.name || "anonymous";
    const result = await runTest(testName, test);
    results.push(result);

    if (result.passed) {
      passed++;
      console.log(`  ✓ ${result.name} (${result.duration}ms)`);
    } else {
      failed++;
      console.log(`  ✗ ${result.name} (${result.duration}ms)`);
      if (result.error) {
        console.log(`    ${result.error.message}`);
        if (result.error.stack) {
          const stackLines = result.error.stack.split("\n").slice(1, 3);
          stackLines.forEach((line) => console.log(`    ${line.trim()}`));
        }
      }
    }
  }

  console.log(`\n  ${passed} passed, ${failed} failed`);
  return { results, passed, failed };
}

export function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(message);
  }
}

export function assertEqual<T>(actual: T, expected: T, message?: string): void {
  if (actual !== expected) {
    throw new Error(
      `${message || "Assertion failed"}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`
    );
  }
}

export function assertDeepEqual<T>(actual: T, expected: T, message?: string): void {
  const actualStr = JSON.stringify(actual);
  const expectedStr = JSON.stringify(expected);
  if (actualStr !== expectedStr) {
    throw new Error(
      `${message || "Deep equality assertion failed"}:\n  expected: ${expectedStr}\n  got:      ${actualStr}`
    );
  }
}

export function assertThrows(fn: () => void, expectedMessage?: string): void {
  let thrown = false;
  try {
    fn();
  } catch (error) {
    thrown = true;
    if (expectedMessage) {
      const msg = (error as Error).message;
      if (!msg.includes(expectedMessage)) {
        throw new Error(
          `Expected error message to include "${expectedMessage}", got "${msg}"`
        );
      }
    }
  }
  if (!thrown) {
    throw new Error(`Expected function to throw, but it didn't`);
  }
}

export async function assertThrowsAsync(fn: () => Promise<void>, expectedMessage?: string): Promise<void> {
  let thrown = false;
  try {
    await fn();
  } catch (error) {
    thrown = true;
    if (expectedMessage) {
      const msg = (error as Error).message;
      if (!msg.includes(expectedMessage)) {
        throw new Error(
          `Expected error message to include "${expectedMessage}", got "${msg}"`
        );
      }
    }
  }
  if (!thrown) {
    throw new Error(`Expected async function to throw, but it didn't`);
  }
}

export function assertArrayEqual<T>(actual: T[], expected: T[], message?: string): void {
  if (actual.length !== expected.length) {
    throw new Error(
      `${message || "Array length assertion failed"}: expected length ${expected.length}, got ${actual.length}`
    );
  }
  for (let i = 0; i < actual.length; i++) {
    if (JSON.stringify(actual[i]) !== JSON.stringify(expected[i])) {
      throw new Error(
        `${message || "Array element assertion failed"} at index ${i}: expected ${JSON.stringify(expected[i])}, got ${JSON.stringify(actual[i])}`
      );
    }
  }
}

export function assertIncludes(haystack: string, needle: string, message?: string): void {
  if (!haystack.includes(needle)) {
    throw new Error(
      `${message || "String inclusion assertion failed"}: expected "${haystack}" to include "${needle}"`
    );
  }
}
