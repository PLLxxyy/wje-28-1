#!/usr/bin/env node

import { Command } from "commander";
import {
  listEnv,
  exportSnapshot,
  diffSnapshot,
  copyVariable,
  showVariable,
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

program.parse();
