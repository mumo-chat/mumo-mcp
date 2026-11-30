The mumo MCP server is bundled with this plugin (`mcp.json` at the plugin root). It uses HTTP transport against `https://mumo.chat/api/mcp/oauth` and connects with a browser sign-in; no API key is required.

If the server is not signed in or tools return auth errors, ask the user to open Customize → MCPs in Grok Build (formerly Cursor), click **Authenticate** on the `mumo` server, and allow access in the browser, then stop. Full setup: https://mumo.chat/install/grok-build
