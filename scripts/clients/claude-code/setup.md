The plugin bundles the mumo MCP server (`https://mumo.chat/api/mcp/oauth`) and connects with a browser sign-in; no API key is required. If the server is not connected or tools return auth errors, ask the user to sign in:

- **Claude Code:** run `/mcp`, select `mumo`, choose **Authenticate**, and allow access in the browser.
- **Claude app (chat or Cowork):** open **Customize → Connectors**, select `mumo`, choose **Connect**, and allow access in the browser.

If a tool answers `Error: region_unavailable`, mumo is not available where the user is connecting from. Relay the message as written and do not retry.
