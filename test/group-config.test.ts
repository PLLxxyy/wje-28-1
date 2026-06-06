import * as fs from "fs";
import {
  createTempDir,
  setTestConfigPath,
  clearTestConfigPath,
  cleanupTempDir,
  assertEqual,
  assertDeepEqual,
  assert,
  TestSuite,
} from "./utils";
import {
  getGroupConfigPath,
  loadGroupConfig,
  saveGroupConfig,
  DEFAULT_GROUP_CONFIG,
} from "../src/utils";
import { GroupConfig } from "../src/types";

let tempDir: string;
let configPath: string;

function setup(): void {
  tempDir = createTempDir();
  configPath = setTestConfigPath(tempDir);
}

function teardown(): void {
  clearTestConfigPath();
  cleanupTempDir(tempDir);
}

export const groupConfigSuite: TestSuite = {
  name: "Group Config Read/Write Tests",
  tests: [
    function test_getGroupConfigPath_returnsCustomPath() {
      setup();
      try {
        const result = getGroupConfigPath();
        assertEqual(result, configPath, "Should return custom config path from env");
      } finally {
        teardown();
      }
    },

    function test_getGroupConfigPath_returnsDefaultPath() {
      clearTestConfigPath();
      const result = getGroupConfigPath();
      assert(
        result.includes(".wje-28") && result.endsWith("groups.json"),
        `Should return default path, got ${result}`
      );
    },

    function test_loadGroupConfig_returnsDefaultWhenFileNotExists() {
      setup();
      try {
        const result = loadGroupConfig();
        assertDeepEqual(result, DEFAULT_GROUP_CONFIG, "Should return default config when file not exists");
      } finally {
        teardown();
      }
    },

    function test_loadGroupConfig_returnsDefaultWhenFileInvalid() {
      setup();
      try {
        fs.writeFileSync(configPath, "invalid json content");
        const result = loadGroupConfig();
        assertDeepEqual(result, DEFAULT_GROUP_CONFIG, "Should return default config when file is invalid");
      } finally {
        teardown();
      }
    },

    function test_saveGroupConfig_createsFile() {
      setup();
      try {
        const config: GroupConfig = {
          version: "1.0",
          groups: {
            test: {
              name: "test",
              variables: ["VAR1", "VAR2"],
              createdAt: "2024-01-01T00:00:00.000Z",
              updatedAt: "2024-01-01T00:00:00.000Z",
            },
          },
        };

        saveGroupConfig(config);

        assert(fs.existsSync(configPath), "Config file should exist after save");

        const savedContent = JSON.parse(fs.readFileSync(configPath, "utf-8"));
        assertDeepEqual(savedContent, config, "Saved content should match input");
      } finally {
        teardown();
      }
    },

    function test_saveGroupConfig_createsDirectory() {
      setup();
      try {
        const nestedDir = `${tempDir}/nested/dir`;
        const nestedConfigPath = `${nestedDir}/groups.json`;
        process.env.WJE28_GROUP_CONFIG_PATH = nestedConfigPath;

        const config: GroupConfig = {
          version: "1.0",
          groups: {},
        };

        saveGroupConfig(config);

        assert(fs.existsSync(nestedConfigPath), "Config file should exist in nested directory");
      } finally {
        teardown();
      }
    },

    function test_saveAndLoadRoundTrip() {
      setup();
      try {
        const original: GroupConfig = {
          version: "1.0",
          groups: {
            "dev-tools": {
              name: "dev-tools",
              description: "Development tools",
              variables: ["HOME", "PATH", "SHELL"],
              createdAt: "2024-01-01T00:00:00.000Z",
              updatedAt: "2024-01-01T00:00:00.000Z",
            },
            "db-config": {
              name: "db-config",
              variables: ["DB_HOST", "DB_PORT"],
              createdAt: "2024-01-02T00:00:00.000Z",
              updatedAt: "2024-01-02T00:00:00.000Z",
            },
          },
        };

        saveGroupConfig(original);
        const loaded = loadGroupConfig();

        assertDeepEqual(loaded, original, "Loaded config should match saved config");
        assertEqual(Object.keys(loaded.groups).length, 2, "Should have 2 groups");
        assertEqual(loaded.groups["dev-tools"].variables.length, 3, "dev-tools should have 3 variables");
        assertEqual(loaded.groups["db-config"].variables.length, 2, "db-config should have 2 variables");
      } finally {
        teardown();
      }
    },

    function test_saveGroupConfig_overwritesExistingFile() {
      setup();
      try {
        const config1: GroupConfig = {
          version: "1.0",
          groups: {
            old: {
              name: "old",
              variables: ["OLD_VAR"],
              createdAt: "2024-01-01T00:00:00.000Z",
              updatedAt: "2024-01-01T00:00:00.000Z",
            },
          },
        };

        const config2: GroupConfig = {
          version: "1.0",
          groups: {
            new: {
              name: "new",
              variables: ["NEW_VAR"],
              createdAt: "2024-01-02T00:00:00.000Z",
              updatedAt: "2024-01-02T00:00:00.000Z",
            },
          },
        };

        saveGroupConfig(config1);
        saveGroupConfig(config2);

        const loaded = loadGroupConfig();
        assertDeepEqual(loaded, config2, "Should load the latest saved config");
        assert(!loaded.groups["old"], "Old group should not exist after overwrite");
        assert(!!loaded.groups["new"], "New group should exist");
      } finally {
        teardown();
      }
    },
  ],
};
