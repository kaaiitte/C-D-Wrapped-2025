## Overview

This repository currently contains **no source code** beyond this `README.md`.

As a result, there are **no public APIs, exported functions, or components** to document yet.

## Documentation

- `docs/README.md`: documentation index and navigation
- `docs/public-apis.md`: current public API inventory (empty today) + templates
- `docs/components.md`: current component inventory (empty today) + templates
- `docs/usage.md`: usage patterns and examples (templates until code exists)

## How to add public API docs (when code is added)

1. Define your “public surface area” (what you expect downstream consumers to import/call/use).
2. Add or update entries in:
   - `docs/public-apis.md` for exported functions/classes/modules
   - `docs/components.md` for UI components
3. Keep docs examples runnable and versioned with the code (prefer small “happy path” examples plus one error/edge case).
