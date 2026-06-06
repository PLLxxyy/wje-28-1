export interface EnvVariable {
  key: string;
  value: string;
  category: EnvCategory;
}

export type EnvCategory =
  | "path"
  | "auth"
  | "development"
  | "system"
  | "database"
  | "cloud"
  | "shell"
  | "other";

export interface ValidationResult {
  valid: boolean;
  message: string;
}

export interface EnvSnapshot {
  timestamp: string;
  variables: Record<string, string>;
}

export interface DiffResult {
  added: EnvVariable[];
  modified: { variable: EnvVariable; oldValue: string }[];
  removed: EnvVariable[];
}

export interface CategoryConfig {
  name: string;
  color: string;
  patterns: RegExp[];
}

export interface EnvGroup {
  name: string;
  description?: string;
  variables: string[];
  createdAt: string;
  updatedAt: string;
}

export interface GroupConfig {
  version: string;
  groups: Record<string, EnvGroup>;
}
