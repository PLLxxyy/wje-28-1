import * as fs from "fs";
import * as path from "path";
import {
  createTempDir,
  setTestConfigPath,
  clearTestConfigPath,
  cleanupTempDir,
  assertThrows,
  assertEqual,
  assert,
  TestSuite,
} from "./utils";
import {
  createGroup,
  deleteGroup,
  renameGroup,
  updateGroupDescription,
  addVariablesToGroup,
  removeVariablesFromGroup,
  getGroup,
  getGroupVariables,
  getGroupExportFormat,
  saveGroupExport,
  loadGroupConfig,
} from "../src/utils";

let tempDir: string;

function setup(): void {
  tempDir = createTempDir();
  setTestConfigPath(tempDir);
}

function teardown(): void {
  clearTestConfigPath();
  cleanupTempDir(tempDir);
}

export const groupErrorsSuite: TestSuite = {
  name: "Group Error Handling Tests",
  tests: [
    function test_createGroup_throwsOnDuplicate() {
      setup();
      try {
        createGroup("test-group");
        assertThrows(() => createGroup("test-group"), 'already exists');
      } finally {
        teardown();
      }
    },

    function test_deleteGroup_throwsOnNonexistent() {
      setup();
      try {
        assertThrows(() => deleteGroup("nonexistent"), 'does not exist');
      } finally {
        teardown();
      }
    },

    function test_renameGroup_throwsOnSourceNonexistent() {
      setup();
      try {
        assertThrows(() => renameGroup("nonexistent", "new-name"), 'does not exist');
      } finally {
        teardown();
      }
    },

    function test_renameGroup_throwsOnTargetExists() {
      setup();
      try {
        createGroup("group1");
        createGroup("group2");
        assertThrows(() => renameGroup("group1", "group2"), 'already exists');
      } finally {
        teardown();
      }
    },

    function test_updateGroupDescription_throwsOnNonexistent() {
      setup();
      try {
        assertThrows(() => updateGroupDescription("nonexistent", "desc"), 'does not exist');
      } finally {
        teardown();
      }
    },

    function test_addVariablesToGroup_throwsOnNonexistent() {
      setup();
      try {
        assertThrows(() => addVariablesToGroup("nonexistent", ["VAR1"]), 'does not exist');
      } finally {
        teardown();
      }
    },

    function test_removeVariablesFromGroup_throwsOnNonexistent() {
      setup();
      try {
        assertThrows(() => removeVariablesFromGroup("nonexistent", ["VAR1"]), 'does not exist');
      } finally {
        teardown();
      }
    },

    function test_getGroupVariables_throwsOnNonexistent() {
      setup();
      try {
        assertThrows(() => getGroupVariables("nonexistent"), 'does not exist');
      } finally {
        teardown();
      }
    },

    function test_getGroupExportFormat_throwsOnNonexistent() {
      setup();
      try {
        assertThrows(() => getGroupExportFormat("nonexistent", "json"), 'does not exist');
      } finally {
        teardown();
      }
    },

    function test_saveGroupExport_throwsOnNonexistent() {
      setup();
      try {
        const outputPath = path.join(tempDir, "output.json");
        assertThrows(() => saveGroupExport("nonexistent", outputPath, "json"), 'does not exist');
      } finally {
        teardown();
      }
    },

    function test_loadGroupConfig_handlesCorruptedFile() {
      setup();
      try {
        const configPath = process.env.WJE28_GROUP_CONFIG_PATH!;
        fs.writeFileSync(configPath, "{ invalid json: }");
        const result = loadGroupConfig();
        assertEqual(result.version, "1.0");
        assertEqual(Object.keys(result.groups).length, 0);
      } finally {
        teardown();
      }
    },

    function test_loadGroupConfig_handlesEmptyFile() {
      setup();
      try {
        const configPath = process.env.WJE28_GROUP_CONFIG_PATH!;
        fs.writeFileSync(configPath, "");
        const result = loadGroupConfig();
        assertEqual(result.version, "1.0");
        assertEqual(Object.keys(result.groups).length, 0);
      } finally {
        teardown();
      }
    },

    function test_loadGroupConfig_handlesNonJsonContent() {
      setup();
      try {
        const configPath = process.env.WJE28_GROUP_CONFIG_PATH!;
        fs.writeFileSync(configPath, "this is not json at all");
        const result = loadGroupConfig();
        assertEqual(result.version, "1.0");
        assertEqual(Object.keys(result.groups).length, 0);
      } finally {
        teardown();
      }
    },

    function test_loadGroupConfig_handlesMissingVersion() {
      setup();
      try {
        const configPath = process.env.WJE28_GROUP_CONFIG_PATH!;
        fs.writeFileSync(configPath, JSON.stringify({ groups: {} }));
        const result = loadGroupConfig();
        assert(!!result, "Should return config even without version");
      } finally {
        teardown();
      }
    },

    function test_loadGroupConfig_handlesMissingGroups() {
      setup();
      try {
        const configPath = process.env.WJE28_GROUP_CONFIG_PATH!;
        fs.writeFileSync(configPath, JSON.stringify({ version: "1.0" }));
        const result = loadGroupConfig();
        assert(!!result, "Should return config even without groups");
      } finally {
        teardown();
      }
    },

    function test_createGroup_errorMessageContainsGroupName() {
      setup();
      try {
        createGroup("my-special-group");
        let errorMessage = "";
        try {
          createGroup("my-special-group");
        } catch (e: any) {
          errorMessage = e.message;
        }
        assert(errorMessage.includes("my-special-group"), "Error message should contain group name");
      } finally {
        teardown();
      }
    },

    function test_deleteGroup_errorMessageContainsGroupName() {
      setup();
      try {
        let errorMessage = "";
        try {
          deleteGroup("missing-group-123");
        } catch (e: any) {
          errorMessage = e.message;
        }
        assert(errorMessage.includes("missing-group-123"), "Error message should contain group name");
      } finally {
        teardown();
      }
    },

    function test_getGroup_returnsUndefinedNotError() {
      setup();
      try {
        const result = getGroup("definitely-not-there");
        assertEqual(result, undefined);
      } finally {
        teardown();
      }
    },

    function test_removeVariablesFromGroup_allowsRemovingNonexistentVars() {
      setup();
      try {
        createGroup("test-group", ["VAR1", "VAR2"]);
        const result = removeVariablesFromGroup("test-group", ["VAR3", "VAR4"]);
        assertEqual(result.variables.length, 2);
      } finally {
        teardown();
      }
    },

    function test_addVariablesToGroup_allowsAddingExistingVars() {
      setup();
      try {
        createGroup("test-group", ["VAR1", "VAR2"]);
        const result = addVariablesToGroup("test-group", ["VAR1", "VAR2", "VAR3"]);
        assertEqual(result.variables.length, 3);
      } finally {
        teardown();
      }
    },

    function test_operationsAreAtomicOnError() {
      setup();
      try {
        createGroup("group1");
        createGroup("group2");

        let errorThrown = false;
        try {
          renameGroup("group1", "group2");
        } catch (e) {
          errorThrown = true;
        }

        assert(errorThrown, "Should have thrown error");
        assert(!!getGroup("group1"), "group1 should still exist");
        assert(!!getGroup("group2"), "group2 should still exist");
      } finally {
        teardown();
      }
    },

    function test_createGroup_withEmptyVariableList() {
      setup();
      try {
        const group = createGroup("empty-group", []);
        assertEqual(group.variables.length, 0);
      } finally {
        teardown();
      }
    },

    function test_createGroup_withNullDescription() {
      setup();
      try {
        const group = createGroup("test-group", ["VAR1"], undefined);
        assertEqual(group.description, undefined);
      } finally {
        teardown();
      }
    },

    function test_saveGroupExport_handlesInvalidPath() {
      setup();
      try {
        createGroup("test-group", ["VAR1"]);
        process.env.TEST_VAR1 = "value1";

        const invalidPath = "/nonexistent/dir/output.json";
        let errorThrown = false;
        try {
          saveGroupExport("test-group", invalidPath, "json");
        } catch (e) {
          errorThrown = true;
        }

        assert(errorThrown, "Should throw error for invalid path");
      } finally {
        teardown();
      }
    },
  ],
};
