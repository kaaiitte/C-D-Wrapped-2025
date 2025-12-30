## Documentation index

This folder contains documentation for the repository’s **public surface area**: public APIs, exported functions, and reusable components.

Today, the repository contains **no source code**, so the “API reference” sections are intentionally empty and provided as templates.

## Contents

- `public-apis.md`: Public API inventory + reference templates
- `components.md`: Component inventory + reference templates
- `usage.md`: Usage guides and example templates

## What counts as “public”

- **Libraries / packages**: anything exported from the package entrypoint(s) and intended for external consumers.
- **Services / apps**: any HTTP endpoints, CLI commands, configuration keys, or SDK functions meant to be used by other systems/teams.
- **UI**: reusable components intended to be imported and used outside their defining module.

## Keeping docs accurate

- Document **inputs/outputs**, **error cases**, and **versioning/compatibility** expectations.
- Prefer examples that can be turned into tests later (or embed examples that can run as snippets once code exists).
