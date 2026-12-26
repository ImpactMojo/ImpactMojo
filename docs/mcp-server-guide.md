# MCP server

An MCP server lets an AI assistant look things up in a source directly, instead of answering from memory. Ours lets an assistant search ImpactMojo's courses, NudgeKit techniques, Dataverse and case challenges. It runs on your own computer.

[Model Context Protocol](https://modelcontextprotocol.io/) is an open standard, and any assistant that supports it can use the server.

## Install it

You need Node.js.

```bash
git clone https://github.com/ImpactMojo/ImpactMojo.git
cd ImpactMojo/mcp-server
npm install
npm run build
```

It is also published on GitHub Packages as `@impactmojo/impactmojo-mcp-server`.

Then add it to your assistant's settings:

```json
{
  "mcpServers": {
    "impactmojo": {
      "command": "node",
      "args": ["/full/path/to/ImpactMojo/mcp-server/dist/index.js"]
    }
  }
}
```

## What it can do

| Tool | What it returns |
|---|---|
| `search_content` | Items from across the site |
| `list_courses` | Flagship and 101 courses |
| `lookup_bct`, `search_bcts`, `list_bct_categories` | NudgeKit techniques |
| `browse_dataverse`, `search_dataverse` | Dataverse entries |
| `list_challenges`, `get_challenge` | Case challenges |
| `get_game_info` | Simulations and their opponents |
| `query_climate_data` | India's greenhouse gas emissions, from Climate TRACE |

It also offers an overview, the catalogue and the list of learning tracks as resources to read.

## Try it

- "Search ImpactMojo for material on self-help groups."
- "Find Dataverse entries on Nepal that are free."
- "Which NudgeKit techniques suit a problem of forgetting?"

## Good to know

- The server reads the copy of the data you downloaded. Run `git pull` and build again to update it.
- The assistant can still misread what it finds. Open the page it names.

## Related

- [API reference](api-reference.md)
- [Dataverse](dataverse-guide.md), which lists MCP servers for other sources
