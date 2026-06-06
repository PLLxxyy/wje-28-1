# wje-28

Environment variable inspection CLI tool. Scan, categorize, validate, export, and compare environment variables.

## Features

- **Categorized Display**: Groups environment variables into Path, Authentication, Development Tools, System, Database, Cloud & Services, Shell, and Other
- **Validation**: Checks common development variables (Node.js paths, PATH entries, database connection strings, JAVA_HOME, editors, etc.)
- **Snapshot Export**: Save environment variable snapshots to JSON files for backup or migration
- **Diff Comparison**: Compare current environment against a saved snapshot to find added, modified, or removed variables
- **Sensitive Data Masking**: Automatically masks passwords, tokens, secrets, and API keys
- **Clipboard Copy**: Copy any environment variable value to the system clipboard
- **Keyword Filtering**: Filter variables by keywords in keys or values
- **Category Filtering**: Show only variables from a specific category

## Installation

```bash
npm install
npm run build
```

For global usage:

```bash
npm link
```

## Usage

### List all environment variables

```bash
wje-28 list
```

### List with sensitive values masked

```bash
wje-28 list --mask
```

### List with validation checks

```bash
wje-28 list --validate
```

### Filter by keywords

```bash
wje-28 list --filter NODE PATH
```

### Filter by category

```bash
wje-28 list --category development
```

### Show a specific variable

```bash
wje-28 show PATH
wje-28 show DATABASE_URL --mask
```

### Export snapshot

```bash
wje-28 export
# or specify a custom path
wje-28 export ./my-env.json
```

### Compare with snapshot

```bash
wje-28 diff
# or specify a custom path
wje-28 diff ./my-env.json
```

### Copy variable to clipboard

```bash
wje-28 copy PATH
```

## Categories

| Category | Description | Examples |
|----------|-------------|----------|
| Path | Directory and path variables | PATH, HOME, PWD, MANPATH |
| Authentication | Credentials and secrets | PASSWORD, API_KEY, TOKEN, SECRET |
| Development Tools | Programming language and build tools | NODE, JAVA, PYTHON, DOCKER, GCC |
| System | Operating system variables | LANG, TERM, USER, HOSTNAME, TMPDIR |
| Database | Database connection variables | DATABASE_URL, POSTGRES, MONGO, REDIS |
| Cloud & Services | Cloud provider and service configs | AWS, AZURE, GITHUB, VERCEL, STRIPE |
| Shell | Shell configuration variables | PS1, HISTSIZE, BASH, ZSH |
| Other | Uncategorized variables | - |

## Validation Checks

The tool validates the following types of variables:

- **NODE**: Checks if the Node.js binary path exists
- **PATH**: Verifies all PATH entries exist on the filesystem
- **DATABASE_URL / DB_URL / POSTGRES / MYSQL / MONGO**: Validates connection string format and protocol
- **HOME**: Verifies the home directory exists
- **JAVA_HOME**: Checks if the Java installation directory exists
- **EDITOR / VISUAL**: Verifies the editor is available in PATH

## File Structure

```
wje-28/
├── package.json
├── tsconfig.json
├── README.md
├── bin/
│   └── cli.ts          # CLI entry point with commander
└── src/
    ├── index.ts        # Core logic and display functions
    ├── types.ts        # TypeScript type definitions
    └── utils.ts        # Utility functions for categorization, validation, snapshots
```

## License

MIT
