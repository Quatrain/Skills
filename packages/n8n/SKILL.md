---
name: n8n-integration
description: Query workflows, check execution logs, and trigger workflows on n8n automation instances
---

# n8n Integration Skill

Use this skill to list workflows, retrieve specific workflow configuration details, monitor execution logs for troubleshooting, and trigger n8n workflows via custom webhooks.

## Commands

All commands output results to a JSON file specified by `--output`.

### 1. List Workflows
Retrieves workflows configured on the n8n instance.
```bash
bun run packages/n8n/cli.ts list-workflows --output <output_path> [options]
```
- `--limit <number>`: Limit the number of workflows retrieved (default: 50).
- `--active <boolean>`: Filter by active status (`true` or `false`).

### 2. Get Workflow Details
Retrieves details of a specific workflow, including its nodes, connections, and status.
```bash
bun run packages/n8n/cli.ts get-workflow --id <id> --output <output_path>
```

### 3. List Execution Logs
Retrieves the execution logs on the instance, useful for monitoring and debugging.
```bash
bun run packages/n8n/cli.ts list-executions --output <output_path> [options]
```
- `--limit <number>`: Limit the number of logs retrieved (default: 50).
- `--workflow-id <id>`: Filter execution logs for a specific workflow ID.
- `--status <status>`: Filter logs by status (e.g. `success`, `failed`, `waiting`).

### 4. Trigger Webhook Workflow
Triggers an n8n workflow via its webhook trigger node.
```bash
bun run packages/n8n/cli.ts trigger-webhook --webhook-path <path> --output <output_path> [options]
```
- `--test`: Use test webhook environment (`webhook-test`) instead of production (`webhook`).
- `--method <method>`: HTTP method (default: `POST`).
- `--data <json-string>`: JSON string payload representing payload body to send.

### 5. Create Workflow
Creates a new workflow on the n8n instance from a local JSON file.
```bash
bun run packages/n8n/cli.ts create-workflow --file <local_json_path> --output <output_path>
```

### 6. Update Workflow
Updates an existing workflow on the n8n instance from a local JSON file.
```bash
bun run packages/n8n/cli.ts update-workflow --id <id> --file <local_json_path> --output <output_path>
```
