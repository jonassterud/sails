# Sails

## Development

The project is structured into four different sections, found in `crates`:

* `sensors` - monitoring sensor values
* `server` - main API
* `utils` - various utilities
* `www` - web interface

The web interface (`www`) uses `pnpm`; use `pnpm install` to install dependencies and `pnpm exec webpack` to bundle the assets.

The `sensors` and `server` packages use `cargo`: run them with `cargo run -p <name>`.
