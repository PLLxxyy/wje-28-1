import * as fs from "fs";
import * as path from "path";
import {
  createTempDir,
  setTestConfigPath,
  clearTestConfigPath,
  cleanupTempDir,
  assertEqual,
  assert,
  assertArrayEqual,
  assertThrows,
  assertIncludes,
  TestSuite,
} from "./utils";
import {
  createGroup,
  getGroupVariables,
  getGroupExportFormat,
  saveGroupExport,
} from "../src/utils";
import { EnvVariable } from "../src/types";

let tempDir: string;
let originalEnv: NodeJS.ProcessEnv;

function setup(): void {
  tempDir = createTempDir();
  setTestConfigPath(tempDir);
  originalEnv = { ...process.env };
}

function teardown(): void {
  clearTestConfigPath();
  cleanupTempDir(tempDir);
  process.env = originalEnv;
}

function setMockEnv(vars: Record<string, string>): void {
  const preservedKeys = ["PATH", "HOME", "SHELL", "WJE28_GROUP_CONFIG_PATH"];
  for (const key of Object.keys(process.env)) {
    if (!preservedKeys.includes(key)) {
      delete process.env[key];
    }
  }
  for (const [key, value] of Object.entries(vars)) {
    process.env[key] = value;
  }
}

export const groupVariablesSuite: TestSuite = {
  name: "Group Variables & Export Tests",
  tests: [
    function test_getGroupVariables_returnsMatchingVariables() {
      setup();
      try {
        setMockEnv({
          DB_HOST: "localhost",
          DB_PORT: "5432",
          DB_USER: "admin",
          DB_PASS: "secret",
          API_KEY: "abc123",
          OTHER_VAR: "ignore",
        });

        createGroup("db-config", ["DB_HOST", "DB_PORT", "DB_USER", "DB_PASS"]);

        const variables = getGroupVariables("db-config");

        assertEqual(variables.length, 4);
        const keys = variables.map((v) => v.key);
        assertArrayEqual(keys.sort(), ["DB_HOST", "DB_PASS", "DB_PORT", "DB_USER"]);

        const values = new Map(variables.map((v) => [v.key, v.value]));
        assertEqual(values.get("DB_HOST"), "localhost");
        assertEqual(values.get("DB_PORT"), "5432");
      } finally {
        teardown();
      }
    },

    function test_getGroupVariables_caseInsensitive() {
      setup();
      try {
        setMockEnv({
          DB_HOST: "localhost",
          db_port: "5432",
        });

        createGroup("db-config", ["db_host", "DB_PORT"]);

        const variables = getGroupVariables("db-config");
        assertEqual(variables.length, 2);
      } finally {
        teardown();
      }
    },

    function test_getGroupVariables_filtersMissingVariables() {
      setup();
      try {
        setMockEnv({
          DB_HOST: "localhost",
        });

        createGroup("db-config", ["DB_HOST", "DB_PORT", "DB_USER"]);

        const variables = getGroupVariables("db-config");
        assertEqual(variables.length, 1);
        assertEqual(variables[0].key, "DB_HOST");
      } finally {
        teardown();
      }
    },

    function test_getGroupVariables_returnsEmptyWhenAllMissing() {
      setup();
      try {
        setMockEnv({});

        createGroup("test-group", ["VAR1", "VAR2", "VAR3"]);

        const variables = getGroupVariables("test-group");
        assertArrayEqual(variables, []);
      } finally {
        teardown();
      }
    },

    function test_getGroupVariables_preservesOrder() {
      setup();
      try {
        setMockEnv({
          C: "3",
          A: "1",
          B: "2",
        });

        createGroup("ordered", ["A", "B", "C"]);

        const variables = getGroupVariables("ordered");
        assertEqual(variables.length, 3);
        assertEqual(variables[0].key, "A");
        assertEqual(variables[1].key, "B");
        assertEqual(variables[2].key, "C");
      } finally {
        teardown();
      }
    },

    function test_getGroupVariables_includesCategory() {
      setup();
      try {
        setMockEnv({
          DB_HOST: "localhost",
          API_KEY: "secret",
          NODE_ENV: "production",
        });

        createGroup("mixed", ["DB_HOST", "API_KEY", "NODE_ENV"]);

        const variables = getGroupVariables("mixed");
        const categories = new Map(variables.map((v) => [v.key, v.category]));

        assertEqual(categories.get("DB_HOST"), "database");
        assertEqual(categories.get("API_KEY"), "auth");
        assertEqual(categories.get("NODE_ENV"), "development");
      } finally {
        teardown();
      }
    },

    function test_getGroupVariables_throwsWhenGroupNotExists() {
      setup();
      try {
        assertThrows(() => getGroupVariables("nonexistent"), 'does not exist');
      } finally {
        teardown();
      }
    },

    function test_getGroupExportFormat_json() {
      setup();
      try {
        setMockEnv({
          DB_HOST: "localhost",
          DB_PORT: "5432",
        });

        createGroup("db-config", ["DB_HOST", "DB_PORT"]);

        const result = getGroupExportFormat("db-config", "json");
        const parsed = JSON.parse(result);

        assertEqual(parsed.DB_HOST, "localhost");
        assertEqual(parsed.DB_PORT, "5432");
      } finally {
        teardown();
      }
    },

    function test_getGroupExportFormat_env() {
      setup();
      try {
        setMockEnv({
          DB_HOST: "localhost",
          DB_PORT: "5432",
        });

        createGroup("db-config", ["DB_HOST", "DB_PORT"]);

        const result = getGroupExportFormat("db-config", "env");

        assertIncludes(result, 'DB_HOST="localhost"');
        assertIncludes(result, 'DB_PORT="5432"');
        assert(!result.includes("export "), "Should not include export keyword");
      } finally {
        teardown();
      }
    },

    function test_getGroupExportFormat_shell() {
      setup();
      try {
        setMockEnv({
          DB_HOST: "localhost",
          DB_PORT: "5432",
        });

        createGroup("db-config", ["DB_HOST", "DB_PORT"]);

        const result = getGroupExportFormat("db-config", "shell");

        assertIncludes(result, 'export DB_HOST="localhost"');
        assertIncludes(result, 'export DB_PORT="5432"');
      } finally {
        teardown();
      }
    },

    function test_getGroupExportFormat_defaultsToJson() {
      setup();
      try {
        setMockEnv({
          VAR1: "value1",
        });

        createGroup("test", ["VAR1"]);

        const result = getGroupExportFormat("test");
        const parsed = JSON.parse(result);
        assertEqual(parsed.VAR1, "value1");
      } finally {
        teardown();
      }
    },

    function test_getGroupExportFormat_escapesQuotes() {
      setup();
      try {
        setMockEnv({
          VAR1: 'value with "quotes" inside',
        });

        createGroup("test", ["VAR1"]);

        const envResult = getGroupExportFormat("test", "env");
        assertIncludes(envResult, 'VAR1="value with \\"quotes\\" inside"');
      } finally {
        teardown();
      }
    },

    function test_getGroupExportFormat_handlesEmptyValues() {
      setup();
      try {
        setMockEnv({
          EMPTY_VAR: "",
        });

        createGroup("test", ["EMPTY_VAR"]);

        const result = getGroupExportFormat("test", "json");
        const parsed = JSON.parse(result);
        assertEqual(parsed.EMPTY_VAR, "");
      } finally {
        teardown();
      }
    },

    function test_saveGroupExport_jsonFormat() {
      setup();
      try {
        setMockEnv({
          DB_HOST: "localhost",
          DB_PORT: "5432",
        });

        createGroup("db-config", ["DB_HOST", "DB_PORT"]);

        const outputPath = path.join(tempDir, "output.json");
        saveGroupExport("db-config", outputPath, "json");

        assert(fs.existsSync(outputPath), "File should exist");

        const content = JSON.parse(fs.readFileSync(outputPath, "utf-8"));
        assertEqual(content.DB_HOST, "localhost");
        assertEqual(content.DB_PORT, "5432");
      } finally {
        teardown();
      }
    },

    function test_saveGroupExport_envFormat() {
      setup();
      try {
        setMockEnv({
          DB_HOST: "localhost",
        });

        createGroup("db-config", ["DB_HOST"]);

        const outputPath = path.join(tempDir, ".env");
        saveGroupExport("db-config", outputPath, "env");

        const content = fs.readFileSync(outputPath, "utf-8");
        assertIncludes(content, 'DB_HOST="localhost"');
      } finally {
        teardown();
      }
    },

    function test_saveGroupExport_shellFormat() {
      setup();
      try {
        setMockEnv({
          DB_HOST: "localhost",
        });

        createGroup("db-config", ["DB_HOST"]);

        const outputPath = path.join(tempDir, "setup.sh");
        saveGroupExport("db-config", outputPath, "shell");

        const content = fs.readFileSync(outputPath, "utf-8");
        assertIncludes(content, 'export DB_HOST="localhost"');
      } finally {
        teardown();
      }
    },

    function test_saveGroupExport_createsNestedDirectories() {
      setup();
      try {
        setMockEnv({ VAR1: "test" });
        createGroup("test", ["VAR1"]);

        const outputPath = path.join(tempDir, "nested", "deep", "output.json");
        saveGroupExport("test", outputPath, "json");

        assert(fs.existsSync(outputPath), "File should exist in nested directory");
      } finally {
        teardown();
      }
    },

    function test_saveGroupExport_overwritesExistingFile() {
      setup();
      try {
        setMockEnv({ VAR1: "new-value" });
        createGroup("test", ["VAR1"]);

        const outputPath = path.join(tempDir, "output.json");
        fs.writeFileSync(outputPath, JSON.stringify({ old: "data" }));

        saveGroupExport("test", outputPath, "json");

        const content = JSON.parse(fs.readFileSync(outputPath, "utf-8"));
        assertEqual(content.VAR1, "new-value");
        assertEqual(content.old, undefined);
      } finally {
        teardown();
      }
    },

    function test_getGroupExportFormat_jsonWithSpecialChars() {
      setup();
      try {
        setMockEnv({
          SPECIAL: 'value with "quotes", \'single quotes\', and \\ backslashes',
        });

        createGroup("test", ["SPECIAL"]);

        const result = getGroupExportFormat("test", "json");
        const parsed = JSON.parse(result);
        assertEqual(parsed.SPECIAL, 'value with "quotes", \'single quotes\', and \\ backslashes');
      } finally {
        teardown();
      }
    },

    function test_getGroupExportFormat_multilineValues() {
      setup();
      try {
        setMockEnv({
          MULTILINE: "line1\nline2\nline3",
        });

        createGroup("test", ["MULTILINE"]);

        const jsonResult = getGroupExportFormat("test", "json");
        const parsed = JSON.parse(jsonResult);
        assertEqual(parsed.MULTILINE, "line1\nline2\nline3");
      } finally {
        teardown();
      }
    },
  ],
};
