import chalk from "chalk";
import {
  getAllEnvVariables,
  getCategoryConfig,
  maskSensitiveValue,
  validateEnvVariable,
  saveSnapshot,
  loadSnapshot,
  compareWithSnapshot,
  copyToClipboard,
  getDefaultSnapshotPath,
  getAllGroups,
  getGroupVariables,
  createGroup as createGroupUtil,
  deleteGroup as deleteGroupUtil,
  renameGroup as renameGroupUtil,
  updateGroupDescription as updateGroupDescriptionUtil,
  addVariablesToGroup as addVariablesToGroupUtil,
  removeVariablesFromGroup as removeVariablesFromGroupUtil,
  saveGroupExport,
  getGroupConfigPath,
  getGroup,
} from "./utils";
import { EnvVariable, EnvCategory } from "./types";

const CATEGORIES_ORDER: EnvCategory[] = [
  "path",
  "auth",
  "development",
  "system",
  "database",
  "cloud",
  "shell",
  "other",
];

function printHeader(title: string): void {
  console.log();
  console.log(chalk.bold.cyan("═".repeat(60)));
  console.log(chalk.bold.cyan(`  ${title}`));
  console.log(chalk.bold.cyan("═".repeat(60)));
}

function printCategoryHeader(category: EnvCategory, count: number): void {
  const config = getCategoryConfig(category);
  const color = chalk.hex(config.color);
  console.log();
  console.log(color.bold(`▸ ${config.name} (${count})`));
  console.log(color("─".repeat(50)));
}

function printVariable(
  variable: EnvVariable,
  options: { mask?: boolean; showValidation?: boolean; maxValueLength?: number } = {}
): void {
  const { key, value, category } = variable;
  const config = getCategoryConfig(category);
  const color = chalk.hex(config.color);

  const displayValue = options.mask
    ? maskSensitiveValue(key, value)
    : value;

  const truncatedValue =
    options.maxValueLength && displayValue.length > options.maxValueLength
      ? displayValue.slice(0, options.maxValueLength) + " ..."
      : displayValue;

  console.log(`  ${color("●")} ${chalk.bold(key)}`);
  console.log(`    ${chalk.gray(truncatedValue)}`);

  if (options.showValidation) {
    const validation = validateEnvVariable(variable);
    const statusIcon = validation.valid ? chalk.green("✓") : chalk.red("✗");
    const statusColor = validation.valid ? chalk.green : chalk.red;
    console.log(`    ${statusIcon} ${statusColor(validation.message)}`);
  }
}

export function listEnv(options: {
  mask?: boolean;
  validate?: boolean;
  filter?: string[];
  category?: string;
}): void {
  let variables = getAllEnvVariables();

  // Filter by keywords
  if (options.filter && options.filter.length > 0) {
    const keywords = options.filter.map((k) => k.toLowerCase());
    variables = variables.filter((v) =>
      keywords.some(
        (k) => v.key.toLowerCase().includes(k) || v.value.toLowerCase().includes(k)
      )
    );
  }

  // Filter by category
  if (options.category) {
    variables = variables.filter(
      (v) => v.category === (options.category as EnvCategory)
    );
  }

  printHeader(`Environment Variables (${variables.length} total)`);

  const grouped = new Map<EnvCategory, EnvVariable[]>();
  for (const cat of CATEGORIES_ORDER) {
    grouped.set(cat, []);
  }

  for (const variable of variables) {
    const list = grouped.get(variable.category) || [];
    list.push(variable);
    grouped.set(variable.category, list);
  }

  for (const category of CATEGORIES_ORDER) {
    const list = grouped.get(category) || [];
    if (list.length === 0) continue;

    printCategoryHeader(category, list.length);

    for (const variable of list) {
      printVariable(variable, {
        mask: options.mask,
        showValidation: options.validate,
        maxValueLength: 100,
      });
    }
  }

  console.log();
}

export function exportSnapshot(filePath?: string): void {
  const targetPath = filePath || getDefaultSnapshotPath();
  const variables = getAllEnvVariables();

  saveSnapshot(variables, targetPath);

  printHeader("Snapshot Exported");
  console.log(`  ${chalk.green("✓")} Saved ${variables.length} variables to:`);
  console.log(`    ${chalk.cyan(targetPath)}`);
  console.log();
}

export function diffSnapshot(filePath?: string): void {
  const targetPath = filePath || getDefaultSnapshotPath();
  const current = getAllEnvVariables();

  let snapshot;
  try {
    snapshot = loadSnapshot(targetPath);
  } catch (error: any) {
    console.error(chalk.red(`Error: ${error.message}`));
    process.exit(1);
  }

  const diff = compareWithSnapshot(current, snapshot);

  printHeader("Environment Diff");
  console.log(`  Comparing with snapshot: ${chalk.cyan(targetPath)}`);
  console.log(`  Snapshot time: ${chalk.gray(snapshot.timestamp)}`);
  console.log();

  if (diff.added.length === 0 && diff.modified.length === 0 && diff.removed.length === 0) {
    console.log(chalk.green("  ✓ No changes detected"));
    console.log();
    return;
  }

  if (diff.added.length > 0) {
    console.log(chalk.green.bold(`▸ Added (${diff.added.length})`));
    console.log(chalk.green("─".repeat(50)));
    for (const variable of diff.added) {
      console.log(`  ${chalk.green("+")} ${chalk.bold(variable.key)}`);
      console.log(`    ${chalk.gray(maskSensitiveValue(variable.key, variable.value))}`);
    }
    console.log();
  }

  if (diff.modified.length > 0) {
    console.log(chalk.yellow.bold(`▸ Modified (${diff.modified.length})`));
    console.log(chalk.yellow("─".repeat(50)));
    for (const { variable, oldValue } of diff.modified) {
      console.log(`  ${chalk.yellow("~")} ${chalk.bold(variable.key)}`);
      console.log(`    ${chalk.gray("old:")} ${chalk.strikethrough.gray(maskSensitiveValue(variable.key, oldValue))}`);
      console.log(`    ${chalk.gray("new:")} ${chalk.gray(maskSensitiveValue(variable.key, variable.value))}`);
    }
    console.log();
  }

  if (diff.removed.length > 0) {
    console.log(chalk.red.bold(`▸ Removed (${diff.removed.length})`));
    console.log(chalk.red("─".repeat(50)));
    for (const variable of diff.removed) {
      console.log(`  ${chalk.red("-")} ${chalk.bold(variable.key)}`);
      console.log(`    ${chalk.gray(maskSensitiveValue(variable.key, variable.value))}`);
    }
    console.log();
  }
}

export function copyVariable(key: string): void {
  const variables = getAllEnvVariables();
  const variable = variables.find(
    (v) => v.key.toLowerCase() === key.toLowerCase()
  );

  if (!variable) {
    console.error(chalk.red(`Error: Environment variable "${key}" not found`));
    process.exit(1);
  }

  const success = copyToClipboard(variable.value);

  if (success) {
    printHeader("Copy to Clipboard");
    console.log(`  ${chalk.green("✓")} Copied value of ${chalk.bold(variable.key)} to clipboard`);
    console.log(`    ${chalk.gray(maskSensitiveValue(variable.key, variable.value))}`);
    console.log();
  } else {
    console.error(chalk.red("Error: Failed to copy to clipboard"));
    console.log(`  Value: ${chalk.gray(variable.value)}`);
    process.exit(1);
  }
}

export function showVariable(key: string, options: { mask?: boolean } = {}): void {
  const variables = getAllEnvVariables();
  const variable = variables.find(
    (v) => v.key.toLowerCase() === key.toLowerCase()
  );

  if (!variable) {
    console.error(chalk.red(`Error: Environment variable "${key}" not found`));
    process.exit(1);
  }

  printHeader(`Variable: ${variable.key}`);
  console.log(`  Category: ${chalk.hex(getCategoryConfig(variable.category).color)(getCategoryConfig(variable.category).name)}`);
  console.log(`  Value:`);

  const displayValue = options.mask
    ? maskSensitiveValue(variable.key, variable.value)
    : variable.value;

  // Wrap long values
  const lines = displayValue.match(/.{1,80}/g) || [displayValue];
  for (const line of lines) {
    console.log(`    ${chalk.gray(line)}`);
  }

  const validation = validateEnvVariable(variable);
  const statusIcon = validation.valid ? chalk.green("✓") : chalk.red("✗");
  const statusColor = validation.valid ? chalk.green : chalk.red;
  console.log(`  Validation: ${statusIcon} ${statusColor(validation.message)}`);
  console.log();
}

function printGroupHeader(name: string, count: number, description?: string): void {
  console.log();
  console.log(chalk.bold.magenta(`▸ ${name} (${count} variables)`));
  if (description) {
    console.log(chalk.gray(`  ${description}`));
  }
  console.log(chalk.magenta("─".repeat(50)));
}

export function listGroups(): void {
  const groups = getAllGroups();

  printHeader(`Groups (${groups.length} total)`);
  console.log(`  Config file: ${chalk.cyan(getGroupConfigPath())}`);

  if (groups.length === 0) {
    console.log();
    console.log(chalk.gray("  No groups created yet. Use 'group create' to add one."));
    console.log();
    return;
  }

  for (const group of groups) {
    printGroupHeader(group.name, group.variables.length, group.description);
    console.log(`  Created: ${chalk.gray(group.createdAt)}`);
    console.log(`  Updated: ${chalk.gray(group.updatedAt)}`);
    console.log(`  Variables: ${chalk.white(group.variables.join(", "))}`);
  }
  console.log();
}

export function showGroup(name: string, options: { mask?: boolean; validate?: boolean } = {}): void {
  const group = getGroup(name);
  if (!group) {
    console.error(chalk.red(`Error: Group "${name}" does not exist`));
    process.exit(1);
  }

  const variables = getGroupVariables(name);
  const missingVars = group.variables.filter(
    (key) => !variables.some((v) => v.key.toUpperCase() === key.toUpperCase())
  );

  printHeader(`Group: ${group.name}`);
  if (group.description) {
    console.log(`  ${chalk.gray(group.description)}`);
  }
  console.log(`  ${chalk.green(variables.length)} present, ${chalk.red(missingVars.length)} missing`);

  if (variables.length > 0) {
    printGroupHeader("Variables", variables.length);
    for (const variable of variables) {
      printVariable(variable, {
        mask: options.mask,
        showValidation: options.validate,
        maxValueLength: 100,
      });
    }
  }

  if (missingVars.length > 0) {
    console.log();
    console.log(chalk.red.bold(`▸ Missing (${missingVars.length})`));
    console.log(chalk.red("─".repeat(50)));
    for (const key of missingVars) {
      console.log(`  ${chalk.red("○")} ${chalk.bold(key)} ${chalk.gray("(not set in current environment)")}`);
    }
  }

  console.log();
}

export function createGroup(name: string, variables: string[] = [], description?: string): void {
  try {
    const group = createGroupUtil(name, variables, description);
    printHeader("Group Created");
    console.log(`  ${chalk.green("✓")} Created group "${chalk.bold(group.name)}"`);
    console.log(`  Variables: ${chalk.white(group.variables.join(", ") || "(empty)")}`);
    console.log();
  } catch (error: any) {
    console.error(chalk.red(`Error: ${error.message}`));
    process.exit(1);
  }
}

export function deleteGroup(name: string): void {
  try {
    deleteGroupUtil(name);
    printHeader("Group Deleted");
    console.log(`  ${chalk.green("✓")} Deleted group "${chalk.bold(name)}"`);
    console.log();
  } catch (error: any) {
    console.error(chalk.red(`Error: ${error.message}`));
    process.exit(1);
  }
}

export function renameGroup(oldName: string, newName: string): void {
  try {
    const group = renameGroupUtil(oldName, newName);
    printHeader("Group Renamed");
    console.log(`  ${chalk.green("✓")} Renamed "${chalk.bold(oldName)}" to "${chalk.bold(group.name)}"`);
    console.log();
  } catch (error: any) {
    console.error(chalk.red(`Error: ${error.message}`));
    process.exit(1);
  }
}

export function updateGroupDesc(name: string, description: string): void {
  try {
    const group = updateGroupDescriptionUtil(name, description);
    printHeader("Group Updated");
    console.log(`  ${chalk.green("✓")} Updated description for "${chalk.bold(group.name)}"`);
    console.log(`  ${chalk.gray(group.description)}`);
    console.log();
  } catch (error: any) {
    console.error(chalk.red(`Error: ${error.message}`));
    process.exit(1);
  }
}

export function addToGroup(name: string, variables: string[]): void {
  try {
    const group = addVariablesToGroupUtil(name, variables);
    printHeader("Variables Added");
    console.log(`  ${chalk.green("✓")} Added ${variables.length} variable(s) to "${chalk.bold(group.name)}"`);
    console.log(`  Total variables: ${group.variables.length}`);
    console.log();
  } catch (error: any) {
    console.error(chalk.red(`Error: ${error.message}`));
    process.exit(1);
  }
}

export function removeFromGroup(name: string, variables: string[]): void {
  try {
    const group = removeVariablesFromGroupUtil(name, variables);
    printHeader("Variables Removed");
    console.log(`  ${chalk.green("✓")} Removed ${variables.length} variable(s) from "${chalk.bold(group.name)}"`);
    console.log(`  Remaining variables: ${group.variables.length}`);
    console.log();
  } catch (error: any) {
    console.error(chalk.red(`Error: ${error.message}`));
    process.exit(1);
  }
}

export function exportGroup(
  name: string,
  filePath?: string,
  format: "json" | "env" | "shell" = "json"
): void {
  try {
    const group = getGroup(name);
    if (!group) {
      console.error(chalk.red(`Error: Group "${name}" does not exist`));
      process.exit(1);
    }

    const targetPath = filePath || `${name}-export.${format === "json" ? "json" : format === "env" ? "env" : "sh"}`;
    saveGroupExport(name, targetPath, format);

    const variables = getGroupVariables(name);
    printHeader("Group Exported");
    console.log(`  ${chalk.green("✓")} Exported ${variables.length} variables from "${chalk.bold(name)}"`);
    console.log(`  Format: ${chalk.cyan(format)}`);
    console.log(`  File: ${chalk.cyan(targetPath)}`);
    console.log();
  } catch (error: any) {
    console.error(chalk.red(`Error: ${error.message}`));
    process.exit(1);
  }
}
