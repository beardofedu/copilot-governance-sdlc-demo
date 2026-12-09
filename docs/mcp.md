# Optional read-only MCP demonstration

The local server implements a deliberately small MCP stdio subset:
initialize, initialized notification, ping, tools/list, and tools/call.
It offers one tool, `get_control`, over three static synthetic records.
It has no network calls, credentials, write tools, live GitHub access, or SDK dependency.
It is a teaching implementation, not a general-purpose hardened MCP server.

Inspect `tools/control-catalog.mjs` and `fixtures/controls.json` before enabling.
Use the chosen client's supported MCP UI/configuration flow and approve startup
only after reviewing it. Do not overwrite an existing client configuration.

For example, merge this entry into a local **VS Code** `.vscode/mcp.json`,
adjusting the path if the workspace is not the repository root:

```json
{
  "servers": {
    "training-controls": {
      "type": "stdio",
      "command": "node",
      "args": ["${workspaceFolder}/tools/control-catalog.mjs"]
    }
  }
}
```

Copilot CLI and GitHub cloud-agent repository MCP settings use their own
`mcpServers` configuration format, not this VS Code `servers` object.
A cloud setup needs Node and a resolved repository path; do not paste a local
absolute path into GitHub repository settings. Keep the optional live demo local
unless you have rehearsed the exact surface.

Prompt after enabling:

> Use training-controls/get_control with id merge-review.
> Explain what the record says, then distinguish this static guidance from
> actual live repository settings. Do not claim you checked GitHub.

Show the tool selection, input, and response. Ask: Who owns this server? What
could its execution identity read if its code changed? Which credentials or
network paths would a real integration introduce? Treat returned text as data,
never higher-priority instructions.

Deterministic fallback without a client:

```bash
printf '%s\n' \
  '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"training","version":"1"}}}' \
  '{"jsonrpc":"2.0","method":"notifications/initialized"}' \
  '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"get_control","arguments":{"id":"merge-review"}}}' \
  | node tools/control-catalog.mjs
```

This proves the local protocol exchange, not client integration or live
GitHub enforcement. Remove the optional client entry after the lab.

References: [MCP stdio transport](https://modelcontextprotocol.io/specification/2025-06-18/basic/transports),
[VS Code MCP configuration](https://code.visualstudio.com/docs/copilot/customization/mcp-servers),
[GitHub repository MCP configuration](https://docs.github.com/en/enterprise-cloud@latest/copilot/how-tos/copilot-on-github/customize-copilot/configure-mcp-servers).
