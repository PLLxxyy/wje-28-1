import * as fs from "fs";
import {
  createTempDir,
  setTestConfigPath,
  clearTestConfigPath,
  cleanupTempDir,
  assertEqual,
  assertDeepEqual,
  assert,
  assertArrayEqual,
  assertThrows,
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
  getAllGroups,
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

export const groupCrudSuite: TestSuite = {
  name: "Group CRUD Tests",
  tests: [
    function test_createGroup_createsEmptyGroup() {
      setup();
      try {
        const group = createGroup("test-group");

        assertEqual(group.name, "test-group");
        assertEqual(group.variables.length, 0);
        assert(!!group.createdAt, "Should have createdAt");
        assert(!!group.updatedAt, "Should have updatedAt");
        assertEqual(group.createdAt, group.updatedAt);

        const saved = loadGroupConfig();
        assert(!!saved.groups["test-group"], "Group should be saved to config");
      } finally {
        teardown();
      }
    },

    function test_createGroup_withVariablesAndDescription() {
      setup();
      try {
        const group = createGroup("test-group", ["VAR1", "VAR2", "VAR3"], "Test description");

        assertEqual(group.name, "test-group");
        assertEqual(group.description, "Test description");
        assertArrayEqual(group.variables, ["VAR1", "VAR2", "VAR3"]);

        const saved = loadGroupConfig();
        assertEqual(saved.groups["test-group"].description, "Test description");
        assertArrayEqual(saved.groups["test-group"].variables, ["VAR1", "VAR2", "VAR3"]);
      } finally {
        teardown();
      }
    },

    function test_createGroup_deduplicatesVariables() {
      setup();
      try {
        const group = createGroup("test-group", ["VAR1", "VAR2", "VAR1", "VAR3", "VAR2"]);

        assertArrayEqual(group.variables, ["VAR1", "VAR2", "VAR3"]);
      } finally {
        teardown();
      }
    },

    function test_createGroup_throwsWhenGroupExists() {
      setup();
      try {
        createGroup("test-group");
        assertThrows(() => createGroup("test-group"), 'already exists');
      } finally {
        teardown();
      }
    },

    function test_getGroup_returnsGroupWhenExists() {
      setup();
      try {
        createGroup("test-group", ["VAR1"], "Description");
        const group = getGroup("test-group");

        assert(!!group, "Group should exist");
        assertEqual(group!.name, "test-group");
        assertEqual(group!.description, "Description");
        assertArrayEqual(group!.variables, ["VAR1"]);
      } finally {
        teardown();
      }
    },

    function test_getGroup_returnsUndefinedWhenNotExists() {
      setup();
      try {
        const group = getGroup("nonexistent");
        assertEqual(group, undefined);
      } finally {
        teardown();
      }
    },

    function test_getAllGroups_returnsEmptyArrayWhenNoGroups() {
      setup();
      try {
        const groups = getAllGroups();
        assertArrayEqual(groups, []);
      } finally {
        teardown();
      }
    },

    function test_getAllGroups_returnsAllGroupsSorted() {
      setup();
      try {
        createGroup("zebra", ["VAR1"]);
        createGroup("apple", ["VAR2"]);
        createGroup("monkey", ["VAR3"]);

        const groups = getAllGroups();
        assertEqual(groups.length, 3);
        assertEqual(groups[0].name, "apple");
        assertEqual(groups[1].name, "monkey");
        assertEqual(groups[2].name, "zebra");
      } finally {
        teardown();
      }
    },

    function test_deleteGroup_deletesGroup() {
      setup();
      try {
        createGroup("test-group", ["VAR1"]);
        assert(!!getGroup("test-group"), "Group should exist before delete");

        deleteGroup("test-group");

        assertEqual(getGroup("test-group"), undefined);
        const config = loadGroupConfig();
        assert(!config.groups["test-group"], "Group should not exist in config");
      } finally {
        teardown();
      }
    },

    function test_deleteGroup_throwsWhenGroupNotExists() {
      setup();
      try {
        assertThrows(() => deleteGroup("nonexistent"), 'does not exist');
      } finally {
        teardown();
      }
    },

    function test_renameGroup_renamesGroup() {
      setup();
      try {
        createGroup("old-name", ["VAR1", "VAR2"], "Old description");
        const renamed = renameGroup("old-name", "new-name");

        assertEqual(renamed.name, "new-name");
        assertEqual(renamed.description, "Old description");
        assertArrayEqual(renamed.variables, ["VAR1", "VAR2"]);
        assert(renamed.updatedAt >= renamed.createdAt, "updatedAt should be >= createdAt");

        assertEqual(getGroup("old-name"), undefined);
        assert(!!getGroup("new-name"), "Group should exist with new name");
      } finally {
        teardown();
      }
    },

    function test_renameGroup_throwsWhenSourceNotExists() {
      setup();
      try {
        assertThrows(() => renameGroup("nonexistent", "new-name"), 'does not exist');
      } finally {
        teardown();
      }
    },

    function test_renameGroup_throwsWhenTargetExists() {
      setup();
      try {
        createGroup("group1");
        createGroup("group2");
        assertThrows(() => renameGroup("group1", "group2"), 'already exists');
      } finally {
        teardown();
      }
    },

    function test_updateGroupDescription_updatesDescription() {
      setup();
      try {
        createGroup("test-group", ["VAR1"], "Old description");
        const before = getGroup("test-group")!;
        const beforeTime = before.updatedAt;

        const waitMs = 2;
        const start = Date.now();
        while (Date.now() - start < waitMs) {
          // 等待确保时间戳变化
        }

        const updated = updateGroupDescription("test-group", "New description");

        assertEqual(updated.description, "New description");
        assert(updated.updatedAt >= beforeTime, "updatedAt should be >= before");

        const saved = getGroup("test-group")!;
        assertEqual(saved.description, "New description");
      } finally {
        teardown();
      }
    },

    function test_updateGroupDescription_throwsWhenGroupNotExists() {
      setup();
      try {
        assertThrows(() => updateGroupDescription("nonexistent", "desc"), 'does not exist');
      } finally {
        teardown();
      }
    },

    function test_addVariablesToGroup_addsNewVariables() {
      setup();
      try {
        createGroup("test-group", ["VAR1"]);
        const updated = addVariablesToGroup("test-group", ["VAR2", "VAR3"]);

        assertArrayEqual(updated.variables, ["VAR1", "VAR2", "VAR3"]);

        const saved = getGroup("test-group")!;
        assertArrayEqual(saved.variables, ["VAR1", "VAR2", "VAR3"]);
      } finally {
        teardown();
      }
    },

    function test_addVariablesToGroup_deduplicatesExisting() {
      setup();
      try {
        createGroup("test-group", ["VAR1", "VAR2"]);
        const updated = addVariablesToGroup("test-group", ["VAR2", "VAR3", "VAR1"]);

        assertArrayEqual(updated.variables, ["VAR1", "VAR2", "VAR3"]);
      } finally {
        teardown();
      }
    },

    function test_addVariablesToGroup_throwsWhenGroupNotExists() {
      setup();
      try {
        assertThrows(() => addVariablesToGroup("nonexistent", ["VAR1"]), 'does not exist');
      } finally {
        teardown();
      }
    },

    function test_removeVariablesFromGroup_removesVariables() {
      setup();
      try {
        createGroup("test-group", ["VAR1", "VAR2", "VAR3", "VAR4"]);
        const updated = removeVariablesFromGroup("test-group", ["VAR2", "VAR4"]);

        assertArrayEqual(updated.variables, ["VAR1", "VAR3"]);

        const saved = getGroup("test-group")!;
        assertArrayEqual(saved.variables, ["VAR1", "VAR3"]);
      } finally {
        teardown();
      }
    },

    function test_removeVariablesFromGroup_ignoresNonexistentVariables() {
      setup();
      try {
        createGroup("test-group", ["VAR1", "VAR2"]);
        const updated = removeVariablesFromGroup("test-group", ["VAR2", "VAR3", "VAR4"]);

        assertArrayEqual(updated.variables, ["VAR1"]);
      } finally {
        teardown();
      }
    },

    function test_removeVariablesFromGroup_throwsWhenGroupNotExists() {
      setup();
      try {
        assertThrows(() => removeVariablesFromGroup("nonexistent", ["VAR1"]), 'does not exist');
      } finally {
        teardown();
      }
    },

    function test_createGroup_updatesTimestamps() {
      setup();
      try {
        const before = new Date();
        const group = createGroup("test-group");
        const after = new Date();

        const createdAt = new Date(group.createdAt);
        const updatedAt = new Date(group.updatedAt);

        assert(createdAt >= before && createdAt <= after, "createdAt should be within time range");
        assert(updatedAt >= before && updatedAt <= after, "updatedAt should be within time range");
      } finally {
        teardown();
      }
    },

    function test_operationsPersistToDisk() {
      setup();
      try {
        createGroup("group1", ["VAR1"]);
        addVariablesToGroup("group1", ["VAR2"]);
        createGroup("group2", ["VAR3"]);

        const config = loadGroupConfig();
        assertEqual(Object.keys(config.groups).length, 2);
        assertArrayEqual(config.groups["group1"].variables, ["VAR1", "VAR2"]);
        assertArrayEqual(config.groups["group2"].variables, ["VAR3"]);
      } finally {
        teardown();
      }
    },
  ],
};
