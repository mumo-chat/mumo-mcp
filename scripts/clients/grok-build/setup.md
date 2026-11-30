The mumo MCP server is bundled with this plugin. It uses HTTP transport against `https://mumo.chat/api/mcp/oauth` and connects with a browser sign-in; no API key is required.

If the server is not signed in or tools return auth errors, ask the user to sign in to mumo, then stop:

- **Grok Build app:** open **Customize**, type `mumo` in the search box, and click **Sign In** on the `mumo` server. Complete the sign-in in the browser and accept the prompt to return to the app.
- **Grok Build CLI:** type `/plugins`, press **Tab** to reach **MCP Servers**, select `mumo` (it reads "needs sign-in") and press **i**. Complete the sign-in in the browser, then return to the terminal.

The browser's consent screen still calls the app Cursor (Grok Build's former name). That is expected.

If a tool answers `Error: region_unavailable`, mumo is not available where the user is connecting from. Relay the message as written and do not retry.

Full setup: https://mumo.chat/install/grok-build
