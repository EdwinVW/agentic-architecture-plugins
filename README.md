# Agentic Architecture Plugins

A Claude Code plugin marketplace. It bundles skills and agents useful for IT architects.

## Adding this marketplace

```
/plugin marketplace add EdwinVW/agentic-architecture-plugins
```

Once added, list and install available plugins with `/plugin`, or install one
directly by name:

```
/plugin install <plugin-name>@agentic-architecture-plugins
```

## Available plugins

| Plugin | Description |
|---|---|
| [architecture-scan](plugins/architecture-scan/README.md) | Generic, resumable architecture/codebase assessment scan. Produces evidence-based findings and an upgrade roadmap for any codebase, in any technology, plus an optional migration mode that prepares an agentic migration to another tech stack (functional spec, contracts, behavior baseline, strategy, agent work packages, traceability index). |
| [architecture-diagrams](plugins/architecture-diagrams/README.md) | Architecture diagram tools. Produces hand-drawn style Excalidraw diagrams (editable source + PNG) for use in architecture documentation. |

## Work in progress

This repository is work in progress. More plugins will be added over time, and existing plugins may change shape as they mature.

## Contributing

Contributions are welcome. To add or improve a plugin:

1. Fork or branch from `main`.
2. Add your plugin under `plugins/<plugin-name>/`, following the structure of an existing plugin (e.g. [architecture-scan](plugins/architecture-scan/README.md)).
3. Include a `README.md` in your plugin folder describing what it does and how to use it (including release notes).
4. Test your plugin locally by adding this repository as a marketplace (see above) and installing it.
5. Register the plugin in the marketplace file (`/.claude-plugin/marketplace.json`).
5. Add the plugin to the main `/README.md` file under the "Available plugins" section.
6. Open a pull request with a clear description of the plugin's purpose and scope.

Keep plugins focused: each plugin should solve one clear problem well rather than bundling unrelated capabilities.

## Disclaimer

These plugins are provided "as is", without warranty of any kind. Use of the plugins is entirely at your own risk. The owner of this repository cannot be held responsible for any direct or indirect damage, loss, or other consequences resulting from the use of these plugins.

## License

All plugins are licensed under the terms of the Apache 2.0 license. See [LICENSE.md](LICENSE.md) for details.

