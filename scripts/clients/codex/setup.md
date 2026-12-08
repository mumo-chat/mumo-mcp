The plugin bundles the mumo MCP server (`https://mumo.chat/api/mcp/oauth`) and connects with a browser sign-in; no API key is required. If the server is not connected or tools return auth errors, ask the user to sign in:

- **ChatGPT or Codex app:** open **Plugins**, select `mumo`, then under **MCP servers** select `mumo`, choose **Connect**, and allow access in the browser.
- **Codex CLI:** run `codex mcp login mumo`, allow access in the browser, then start a new thread. `codex mcp list` shows `OAuth` in the Auth column once it is signed in.

If a tool answers `Error: region_unavailable`, mumo is not available where the user is connecting from. Relay the message as written and do not retry.
