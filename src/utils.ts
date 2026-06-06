import * as fs from "fs";
import * as path from "path";
import * as os from "os";
import * as child_process from "child_process";
import {
  EnvVariable,
  EnvCategory,
  ValidationResult,
  EnvSnapshot,
  DiffResult,
  CategoryConfig,
  EnvGroup,
  GroupConfig,
} from "./types";

const CATEGORY_CONFIGS: Record<EnvCategory, CategoryConfig> = {
  path: {
    name: "Path",
    color: "#4FC1E9",
    patterns: [
      /^PATH$/i,
      /_PATH$/i,
      /^HOME$/i,
      /^PWD$/i,
      /^OLDPWD$/i,
      /^CDPATH$/i,
      /^MANPATH$/i,
      /^INFOPATH$/i,
    ],
  },
  auth: {
    name: "Authentication",
    color: "#ED5565",
    patterns: [
      /PASS/i,
      /PASSWORD/i,
      /SECRET/i,
      /TOKEN/i,
      /KEY/i,
      /CREDENTIAL/i,
      /AUTH/i,
      /API_KEY/i,
      /PRIVATE/i,
      /CERT/i,
    ],
  },
  development: {
    name: "Development Tools",
    color: "#A0D468",
    patterns: [
      /^NODE/i,
      /^NPM/i,
      /^YARN/i,
      /^PNPM/i,
      /^JAVA/i,
      /^JDK/i,
      /^PYTHON/i,
      /^PIP/i,
      /^GO/i,
      /^RUST/i,
      /^CARGO/i,
      /^RUBY/i,
      /^GEM/i,
      /^BUNDLE/i,
      /^COMPOSER/i,
      /^PHP/i,
      /^DOCKER/i,
      /^KUBERNETES/i,
      /^KUBECTL/i,
      /^HELM/i,
      /^TERRAFORM/i,
      /^ANSIBLE/i,
      /^VAGRANT/i,
      /^GRADLE/i,
      /^MAVEN/i,
      /^ANT/i,
      /^CMAKE/i,
      /^GCC/i,
      /^G\+\+/i,
      /^CLANG/i,
      /^LLVM/i,
      /^VSCODE/i,
      /^EDITOR/i,
      /^VISUAL/i,
    ],
  },
  system: {
    name: "System",
    color: "#AC92EC",
    patterns: [
      /^LANG/i,
      /^LC_/i,
      /^TERM/i,
      /^SHELL$/i,
      /^SHLVL/i,
      /^USER$/i,
      /^LOGNAME/i,
      /^HOSTNAME/i,
      /^COMPUTERNAME/i,
      /^OS$/i,
      /^OSTYPE/i,
      /^MACHTYPE/i,
      /^PROCESSOR/i,
      /^NUMBER_OF_PROCESSORS/i,
      /^TMPDIR/i,
      /^TEMP$/i,
      /^TMP$/i,
      /^XDG_/i,
      /^GNOME_/i,
      /^KDE_/i,
      /^DESKTOP_/i,
      /^DISPLAY$/i,
      /^WAYLAND/i,
      /^SSH_/i,
      /^MAIL$/i,
      /^LOGNAME/i,
      /^UID$/i,
      /^EUID$/i,
      /^GID$/i,
      /^EGID$/i,
      /^PPID$/i,
      /^PID$/i,
    ],
  },
  database: {
    name: "Database",
    color: "#FFCE54",
    patterns: [
      /DATABASE/i,
      /DB_/i,
      /POSTGRES/i,
      /MYSQL/i,
      /MONGO/i,
      /REDIS/i,
      /ELASTIC/i,
      /SQLITE/i,
      /MARIADB/i,
      /CASSANDRA/i,
      /COUCH/i,
      /DYNAMO/i,
      /FIREBASE/i,
      /SUPABASE/i,
      /PRISMA/i,
      /TYPEORM/i,
      /SEQUELIZE/i,
      /MONGOOSE/i,
      /KNEX/i,
      /ORM/i,
    ],
  },
  cloud: {
    name: "Cloud & Services",
    color: "#5D9CEC",
    patterns: [
      /^AWS/i,
      /^AZURE/i,
      /^GCP$/i,
      /^GOOGLE_/i,
      /^FIREBASE/i,
      /^HEROKU/i,
      /^VERCEL/i,
      /^NETLIFY/i,
      /^RAILWAY/i,
      /^RENDER/i,
      /^FLY_/i,
      /^DIGITALOCEAN/i,
      /^LINODE/i,
      /^CLOUDFLARE/i,
      /^TWILIO/i,
      /^SENDGRID/i,
      /^STRIPE/i,
      /^GITHUB/i,
      /^GITLAB/i,
      /^BITBUCKET/i,
      /^SLACK/i,
      /^DISCORD/i,
      /^TELEGRAM/i,
    ],
  },
  shell: {
    name: "Shell",
    color: "#48CFAD",
    patterns: [
      /^PS\d/i,
      /^PROMPT/i,
      /^CLICOLOR/i,
      /^LS_COLORS/i,
      /^GREP_COLORS/i,
      /^LESS/i,
      /^MORE/i,
      /^PAGER/i,
      /^HIST/i,
      /^FCEDIT/i,
      /^IGNOREEOF/i,
      /^TMOUT/i,
      /^PS1/i,
      /^PS2/i,
      /^BASH/i,
      /^ZSH/i,
      /^FISH/i,
      /^OMZ/i,
      /^OH_MY/i,
    ],
  },
  other: {
    name: "Other",
    color: "#CCD1D9",
    patterns: [],
  },
};

export function categorizeVariable(key: string): EnvCategory {
  for (const [category, config] of Object.entries(CATEGORY_CONFIGS)) {
    if (config.patterns.some((pattern) => pattern.test(key))) {
      return category as EnvCategory;
    }
  }
  return "other";
}

export function getCategoryConfig(category: EnvCategory): CategoryConfig {
  return CATEGORY_CONFIGS[category];
}

export function getAllEnvVariables(): EnvVariable[] {
  return Object.entries(process.env).map(([key, value]) => ({
    key,
    value: value || "",
    category: categorizeVariable(key),
  }));
}

export function maskSensitiveValue(key: string, value: string): string {
  const sensitivePatterns = [
    /PASS/i,
    /SECRET/i,
    /TOKEN/i,
    /KEY/i,
    /CREDENTIAL/i,
    /PRIVATE/i,
    /AUTH/i,
  ];

  const isSensitive = sensitivePatterns.some((pattern) => pattern.test(key));
  if (!isSensitive) return value;
  if (value.length <= 4) return "****";
  return value.slice(0, 2) + "****" + value.slice(-2);
}

export function validateEnvVariable(variable: EnvVariable): ValidationResult {
  const { key, value } = variable;

  // Node.js path validation
  if (/^NODE$/i.test(key)) {
    const nodePath = value;
    if (!fs.existsSync(nodePath)) {
      return { valid: false, message: `Node path does not exist: ${nodePath}` };
    }
    return { valid: true, message: "Node path exists" };
  }

  // PATH entries validation
  if (/^PATH$/i.test(key)) {
    const paths = value.split(path.delimiter);
    const missing = paths.filter((p) => !fs.existsSync(p));
    if (missing.length > 0) {
      return {
        valid: false,
        message: `${missing.length} PATH entries do not exist: ${missing.join(", ")}`,
      };
    }
    return { valid: true, message: `All ${paths.length} PATH entries exist` };
  }

  // Database connection string validation
  if (/DATABASE_URL|DB_URL|POSTGRES|MYSQL|MONGO/i.test(key)) {
    try {
      const url = new URL(value);
      const protocols = ["postgres:", "postgresql:", "mysql:", "mongodb:", "mongodb+srv:", "redis:"];
      if (!protocols.includes(url.protocol)) {
        return {
          valid: false,
          message: `Unsupported database protocol: ${url.protocol}`,
        };
      }
      return {
        valid: true,
        message: `Valid ${url.protocol.replace(":", "")} connection string`,
      };
    } catch {
      return {
        valid: false,
        message: "Invalid database connection string format",
      };
    }
  }

  // Home directory validation
  if (/^HOME$/i.test(key)) {
    if (!fs.existsSync(value)) {
      return { valid: false, message: `Home directory does not exist: ${value}` };
    }
    return { valid: true, message: "Home directory exists" };
  }

  // Java home validation
  if (/^JAVA_HOME$/i.test(key)) {
    if (!fs.existsSync(value)) {
      return { valid: false, message: `JAVA_HOME does not exist: ${value}` };
    }
    return { valid: true, message: "JAVA_HOME exists" };
  }

  // Editor validation
  if (/^EDITOR$/i.test(key) || /^VISUAL$/i.test(key)) {
    const editorPath = value.split(" ")[0];
    if (!fs.existsSync(editorPath)) {
      // Try to find in PATH
      try {
        child_process.execSync(`which "${editorPath}"`, { stdio: "pipe" });
        return { valid: true, message: "Editor found in PATH" };
      } catch {
        return {
          valid: false,
          message: `Editor not found: ${editorPath}`,
        };
      }
    }
    return { valid: true, message: "Editor path exists" };
  }

  return { valid: true, message: "No specific validation available" };
}

export function saveSnapshot(variables: EnvVariable[], filePath: string): void {
  const snapshot: EnvSnapshot = {
    timestamp: new Date().toISOString(),
    variables: Object.fromEntries(
      variables.map((v) => [v.key, v.value])
    ),
  };

  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  fs.writeFileSync(filePath, JSON.stringify(snapshot, null, 2));
}

export function loadSnapshot(filePath: string): EnvSnapshot {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Snapshot file not found: ${filePath}`);
  }
  const content = fs.readFileSync(filePath, "utf-8");
  return JSON.parse(content) as EnvSnapshot;
}

export function compareWithSnapshot(
  current: EnvVariable[],
  snapshot: EnvSnapshot
): DiffResult {
  const currentMap = new Map(current.map((v) => [v.key, v.value]));
  const snapshotMap = new Map(Object.entries(snapshot.variables));

  const added: EnvVariable[] = [];
  const modified: { variable: EnvVariable; oldValue: string }[] = [];
  const removed: EnvVariable[] = [];

  for (const [key, value] of currentMap) {
    if (!snapshotMap.has(key)) {
      added.push({ key, value, category: categorizeVariable(key) });
    } else if (snapshotMap.get(key) !== value) {
      modified.push({
        variable: { key, value, category: categorizeVariable(key) },
        oldValue: snapshotMap.get(key) || "",
      });
    }
  }

  for (const [key, value] of snapshotMap) {
    if (!currentMap.has(key)) {
      removed.push({ key, value, category: categorizeVariable(key) });
    }
  }

  return { added, modified, removed };
}

export function copyToClipboard(text: string): boolean {
  const platform = os.platform();
  try {
    if (platform === "darwin") {
      child_process.execSync(`echo ${JSON.stringify(text)} | pbcopy`, {
        stdio: "pipe",
      });
    } else if (platform === "win32") {
      child_process.execSync(
        `echo ${JSON.stringify(text)} | clip`,
        { stdio: "pipe" }
      );
    } else {
      // Linux - try xclip or xsel
      try {
        child_process.execSync(`echo ${JSON.stringify(text)} | xclip -selection clipboard`, {
          stdio: "pipe",
        });
      } catch {
        child_process.execSync(`echo ${JSON.stringify(text)} | xsel --clipboard --input`, {
          stdio: "pipe",
        });
      }
    }
    return true;
  } catch {
    return false;
  }
}

export function getDefaultSnapshotPath(): string {
  const homeDir = os.homedir();
  return path.join(homeDir, ".wje-28", "snapshots", "env-snapshot.json");
}

export function getGroupConfigPath(): string {
  if (process.env.WJE28_GROUP_CONFIG_PATH) {
    return process.env.WJE28_GROUP_CONFIG_PATH;
  }
  const homeDir = os.homedir();
  return path.join(homeDir, ".wje-28", "groups.json");
}

export const DEFAULT_GROUP_CONFIG: GroupConfig = {
  version: "1.0",
  groups: {},
};

export function loadGroupConfig(): GroupConfig {
  const configPath = getGroupConfigPath();
  if (!fs.existsSync(configPath)) {
    return JSON.parse(JSON.stringify(DEFAULT_GROUP_CONFIG));
  }
  try {
    const content = fs.readFileSync(configPath, "utf-8");
    return JSON.parse(content) as GroupConfig;
  } catch {
    return JSON.parse(JSON.stringify(DEFAULT_GROUP_CONFIG));
  }
}

export function saveGroupConfig(config: GroupConfig): void {
  const configPath = getGroupConfigPath();
  const dir = path.dirname(configPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
}

export function createGroup(
  name: string,
  variables: string[] = [],
  description?: string
): EnvGroup {
  const config = loadGroupConfig();
  if (config.groups[name]) {
    throw new Error(`Group "${name}" already exists`);
  }
  const now = new Date().toISOString();
  const group: EnvGroup = {
    name,
    description,
    variables: [...new Set(variables)],
    createdAt: now,
    updatedAt: now,
  };
  config.groups[name] = group;
  saveGroupConfig(config);
  return group;
}

export function deleteGroup(name: string): void {
  const config = loadGroupConfig();
  if (!config.groups[name]) {
    throw new Error(`Group "${name}" does not exist`);
  }
  delete config.groups[name];
  saveGroupConfig(config);
}

export function renameGroup(oldName: string, newName: string): EnvGroup {
  const config = loadGroupConfig();
  if (!config.groups[oldName]) {
    throw new Error(`Group "${oldName}" does not exist`);
  }
  if (config.groups[newName]) {
    throw new Error(`Group "${newName}" already exists`);
  }
  const group = {
    ...config.groups[oldName],
    name: newName,
    updatedAt: new Date().toISOString(),
  };
  config.groups[newName] = group;
  delete config.groups[oldName];
  saveGroupConfig(config);
  return group;
}

export function updateGroupDescription(name: string, description: string): EnvGroup {
  const config = loadGroupConfig();
  if (!config.groups[name]) {
    throw new Error(`Group "${name}" does not exist`);
  }
  config.groups[name].description = description;
  config.groups[name].updatedAt = new Date().toISOString();
  saveGroupConfig(config);
  return config.groups[name];
}

export function addVariablesToGroup(name: string, variables: string[]): EnvGroup {
  const config = loadGroupConfig();
  if (!config.groups[name]) {
    throw new Error(`Group "${name}" does not exist`);
  }
  const existing = config.groups[name].variables;
  const merged = [...new Set([...existing, ...variables])];
  config.groups[name].variables = merged;
  config.groups[name].updatedAt = new Date().toISOString();
  saveGroupConfig(config);
  return config.groups[name];
}

export function removeVariablesFromGroup(name: string, variables: string[]): EnvGroup {
  const config = loadGroupConfig();
  if (!config.groups[name]) {
    throw new Error(`Group "${name}" does not exist`);
  }
  const toRemove = new Set(variables);
  config.groups[name].variables = config.groups[name].variables.filter(
    (v) => !toRemove.has(v)
  );
  config.groups[name].updatedAt = new Date().toISOString();
  saveGroupConfig(config);
  return config.groups[name];
}

export function getGroup(name: string): EnvGroup | undefined {
  const config = loadGroupConfig();
  return config.groups[name];
}

export function getAllGroups(): EnvGroup[] {
  const config = loadGroupConfig();
  return Object.values(config.groups).sort((a, b) =>
    a.name.localeCompare(b.name)
  );
}

export function getGroupVariables(name: string): EnvVariable[] {
  const group = getGroup(name);
  if (!group) {
    throw new Error(`Group "${name}" does not exist`);
  }
  const allVars = getAllEnvVariables();
  const varMap = new Map(allVars.map((v) => [v.key.toUpperCase(), v]));
  return group.variables
    .map((key) => varMap.get(key.toUpperCase()))
    .filter((v): v is EnvVariable => v !== undefined);
}

export function getGroupExportFormat(name: string, format: "json" | "env" | "shell" = "json"): string {
  const variables = getGroupVariables(name);
  const varObj: Record<string, string> = {};
  for (const v of variables) {
    varObj[v.key] = v.value;
  }

  if (format === "json") {
    return JSON.stringify(varObj, null, 2);
  } else if (format === "env") {
    return variables
      .map((v) => `${v.key}="${v.value.replace(/"/g, '\\"')}"`)
      .join("\n");
  } else {
    return variables
      .map((v) => `export ${v.key}="${v.value.replace(/"/g, '\\"')}"`)
      .join("\n");
  }
}

export function saveGroupExport(
  name: string,
  filePath: string,
  format: "json" | "env" | "shell" = "json"
): void {
  const content = getGroupExportFormat(name, format);
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(filePath, content);
}
