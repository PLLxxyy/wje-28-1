#!/usr/bin/env node

import { Command } from "commander";
import {
  listEnv,
  exportSnapshot,
  diffSnapshot,
  copyVariable,
  showVariable,
  listGroups,
  showGroup,
  createGroup,
  deleteGroup,
  renameGroup,
  updateGroupDesc,
  addToGroup,
  removeFromGroup,
  exportGroup,
} from "../src/index";

const program = new Command();

program
  .name("wje-28")
  .description("Environment variable inspection CLI tool")
  .version("1.0.0");

program
  .command("list")
  .description("List all environment variables by category")
  .option("-m, --mask", "Mask sensitive values", false)
  .option("-v, --validate", "Validate common development variables", false)
  .option("-f, --filter <keywords...>", "Filter by keywords")
  .option("-c, --category <category>", "Filter by category (path, auth, development, system, database, cloud, shell, other)")
  .action((options) => {
    listEnv({
      mask: options.mask,
      validate: options.validate,
      filter: options.filter,
      category: options.category,
    });
  });

program
  .command("show <key>")
  .description("Show details of a specific environment variable")
  .option("-m, --mask", "Mask sensitive value", false)
  .action((key, options) => {
    showVariable(key, { mask: options.mask });
  });

program
  .command("export [file]")
  .description("Export environment variables snapshot to a file")
  .action((file) => {
    exportSnapshot(file);
  });

program
  .command("diff [file]")
  .description("Compare current environment with a saved snapshot")
  .action((file) => {
    diffSnapshot(file);
  });

program
  .command("copy <key>")
  .description("Copy an environment variable value to clipboard")
  .action((key) => {
    copyVariable(key);
  });

const groupCmd = program
  .command("group")
  .description("Manage environment variable groups");

groupCmd
  .command("list")
  .description("List all groups")
  .action(() => {
    listGroups();
  });

groupCmd
  .command("show <name>")
  .description("Show variables in a group")
  .option("-m, --mask", "Mask sensitive values", false)
  .option("-v, --validate", "Validate variables", false)
  .action((name, options) => {
    showGroup(name, { mask: options.mask, validate: options.validate });
  });

groupCmd
  .command("create <name> [variables...]")
  .description("Create a new group")
  .option("-d, --description <text>", "Group description")
  .action((name, variables, options) => {
    createGroup(name, variables, options.description);
  });

groupCmd
  .command("delete <name>")
  .description("Delete a group")
  .action((name) => {
    deleteGroup(name);
  });

groupCmd
  .command("rename <oldName> <newName>")
  .description("Rename a group")
  .action((oldName, newName) => {
    renameGroup(oldName, newName);
  });

groupCmd
  .command("desc <name> <description...>")
  .description("Update group description")
  .action((name, descriptionParts) => {
    updateGroupDesc(name, descriptionParts.join(" "));
  });

groupCmd
  .command("add <name> <variables...>")
  .description("Add variables to a group")
  .action((name, variables) => {
    addToGroup(name, variables);
  });

groupCmd
  .command("remove <name> <variables...>")
  .description("Remove variables from a group")
  .action((name, variables) => {
    removeFromGroup(name, variables);
  });

groupCmd
  .command("export <name> [file]")
  .description("Export group variables")
  .option("-f, --format <format>", "Output format: json, env, shell", "json")
  .action((name, file, options) => {
    const format = options.format as "json" | "env" | "shell";
    exportGroup(name, file, format);
  });

program.parse();
