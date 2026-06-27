import { CliCommand } from '@quatrain/cli';
import { ApiClient } from '@quatrain/api-client';
import { Skills } from '@quatrain/skills';
import path from 'node:path';
import fs from 'node:fs';

export class N8nClient {
  private client: ApiClient;
  private apiKey: string;
  private baseUrl: string;

  constructor() {
    this.baseUrl = process.env.N8N_URL || '';
    this.apiKey = process.env.N8N_API_KEY || '';

    if (!this.baseUrl) {
      Skills.error(
        'Error: The N8N_URL environment variable must be defined.\n' +
        'Please declare it in your local `.env` file.'
      );
      process.exit(1);
    }
    if (!this.apiKey) {
      Skills.error(
        'Error: The N8N_API_KEY environment variable must be defined.\n' +
        'Please declare it in your local `.env` file.'
      );
      process.exit(1);
    }

    const cleanBaseUrl = this.baseUrl.endsWith('/') ? this.baseUrl.slice(0, -1) : this.baseUrl;
    this.client = new ApiClient(`${cleanBaseUrl}/api/v1`);
  }

  private getHeaders() {
    return {
      'X-N8N-API-KEY': this.apiKey
    };
  }

  async listWorkflows(limit = 50, active?: boolean) {
    try {
      const options: any = {
        headers: this.getHeaders(),
        limit
      };
      if (active !== undefined) {
        options.active = active.toString();
      }
      const response = await this.client.get('workflows', options);
      return response.data;
    } catch (err: any) {
      Skills.error(`n8n API error (listWorkflows): ${err.message}`);
      process.exit(1);
    }
  }

  async getWorkflow(id: string) {
    try {
      const response = await this.client.get(`workflows/${id}`, {
        headers: this.getHeaders()
      });
      return response.data;
    } catch (err: any) {
      Skills.error(`n8n API error (getWorkflow): ${err.message}`);
      process.exit(1);
    }
  }

  async listExecutions(limit = 50, workflowId?: string, status?: string) {
    try {
      const options: any = {
        headers: this.getHeaders(),
        limit
      };
      if (workflowId) options.workflowId = workflowId;
      if (status) options.status = status;

      const response = await this.client.get('executions', options);
      return response.data;
    } catch (err: any) {
      Skills.error(`n8n API error (listExecutions): ${err.message}`);
      process.exit(1);
    }
  }

  async triggerWebhook(webhookPath: string, isTest = false, method = 'POST', data?: string) {
    try {
      const cleanBaseUrl = this.baseUrl.endsWith('/') ? this.baseUrl.slice(0, -1) : this.baseUrl;
      const typePath = isTest ? 'webhook-test' : 'webhook';
      const webhookUrl = `${cleanBaseUrl}/${typePath}/${webhookPath}`;
      
      Skills.info(`[n8n] Triggering webhook: ${method} ${webhookUrl}`);
      
      const headers: Record<string, string> = {
        'content-type': 'application/json'
      };
      
      let payload = {};
      if (data) {
        try {
          payload = JSON.parse(data);
        } catch (e: any) {
          Skills.error(`Failed to parse webhook data JSON: ${e.message}`);
          process.exit(1);
        }
      }

      const response = await this.client.query(
        webhookUrl,
        method as any,
        payload,
        { headers }
      );
      
      return response.data;
    } catch (err: any) {
      Skills.error(`n8n API error (triggerWebhook): ${err.message}`);
      process.exit(1);
    }
  }

  private cleanWorkflowData(data: any) {
    const allowedKeys = ['name', 'nodes', 'connections', 'settings', 'staticData', 'pinData'];
    const clean: any = {};
    for (const key of allowedKeys) {
      if (data[key] !== undefined) {
        clean[key] = data[key];
      }
    }
    if (clean.settings) {
      const allowedSettings = [
        'errorWorkflow', 'timezone', 'saveExecutionProgress', 'saveManualExecutions', 
        'saveDataErrorExecution', 'saveDataSuccessExecution', 'executionTimeout', 
        'maxExecutionTimeout', 'callerPolicy', 'executionOrder'
      ];
      const cleanSettings: any = {};
      for (const key of allowedSettings) {
        if (clean.settings[key] !== undefined) {
          cleanSettings[key] = clean.settings[key];
        }
      }
      clean.settings = cleanSettings;
    }
    return clean;
  }

  async updateWorkflow(id: string, workflowData: any) {
    try {
      const cleanData = this.cleanWorkflowData(workflowData);
      const response = await this.client.query(
        `workflows/${id}`,
        'PUT' as any,
        cleanData,
        { headers: this.getHeaders() }
      );
      return response.data;
    } catch (err: any) {
      Skills.error(`n8n API error (updateWorkflow): ${err.message}`);
      process.exit(1);
    }
  }

  async createWorkflow(workflowData: any) {
    try {
      const cleanData = this.cleanWorkflowData(workflowData);
      const response = await this.client.query(
        'workflows',
        'POST' as any,
        cleanData,
        { headers: this.getHeaders() }
      );
      return response.data;
    } catch (err: any) {
      Skills.error(`n8n API error (createWorkflow): ${err.message}`);
      process.exit(1);
    }
  }

  async getExecution(id: string) {
    try {
      const response = await this.client.get(`executions/${id}`, {
        headers: this.getHeaders()
      });
      return response.data;
    } catch (err: any) {
      Skills.error(`n8n API error (getExecution): ${err.message}`);
      process.exit(1);
    }
  }
}

async function main() {
  const program = new CliCommand();
  program
    .name('n8n_cli')
    .description('CLI to control and query n8n automation instances');

  // Command: list-workflows
  program
    .command('list-workflows')
    .description('List workflows from the n8n instance')
    .option('--limit <number>', 'Number of workflows to retrieve', (val) => parseInt(val, 10), 50)
    .option('--active <boolean>', 'Filter by active status (true/false)', (val) => val === 'true')
    .requiredOption('--output <path>', 'Output JSON file path')
    .action(async (options) => {
      const client = new N8nClient();
      const result = await client.listWorkflows(options.limit, options.active);
      await Skills.writeOutput(result, options.output);
    });

  // Command: get-workflow
  program
    .command('get-workflow')
    .description('Retrieve details of a specific workflow')
    .requiredOption('--id <id>', 'Workflow ID')
    .requiredOption('--output <path>', 'Output JSON file path')
    .action(async (options) => {
      const client = new N8nClient();
      const result = await client.getWorkflow(options.id);
      await Skills.writeOutput(result, options.output);
    });

  // Command: list-executions
  program
    .command('list-executions')
    .description('List workflow execution logs')
    .option('--limit <number>', 'Number of execution logs to retrieve', (val) => parseInt(val, 10), 50)
    .option('--workflow-id <id>', 'Filter executions by Workflow ID')
    .option('--status <status>', 'Filter by status (e.g. success, failed, waiting)')
    .requiredOption('--output <path>', 'Output JSON file path')
    .action(async (options) => {
      const client = new N8nClient();
      const result = await client.listExecutions(options.limit, options.workflowId, options.status);
      await Skills.writeOutput(result, options.output);
    });

  // Command: trigger-webhook
  program
    .command('trigger-webhook')
    .description('Trigger an n8n webhook workflow')
    .requiredOption('--webhook-path <path>', 'Webhook identifier path')
    .option('--test', 'Use test webhook path (webhook-test) instead of production')
    .option('--method <method>', 'HTTP method (GET, POST, etc.)', 'POST')
    .option('--data <json-string>', 'JSON string payload to send to webhook')
    .requiredOption('--output <path>', 'Output JSON file path')
    .action(async (options) => {
      const client = new N8nClient();
      const result = await client.triggerWebhook(options.webhookPath, options.test, options.method, options.data);
      await Skills.writeOutput(result, options.output);
    });

  // Command: get-execution
  program
    .command('get-execution')
    .description('Retrieve details of a specific execution log')
    .requiredOption('--id <id>', 'Execution ID')
    .requiredOption('--output <path>', 'Output JSON file path')
    .action(async (options) => {
      const client = new N8nClient();
      const result = await client.getExecution(options.id);
      await Skills.writeOutput(result, options.output);
    });

  // Command: create-workflow
  program
    .command('create-workflow')
    .description('Create a new workflow on the n8n instance using a local JSON file')
    .requiredOption('--file <path>', 'Path to local workflow JSON file')
    .requiredOption('--output <path>', 'Output JSON file path')
    .action(async (options) => {
      const client = new N8nClient();
      let workflowData;
      try {
        const fileContent = fs.readFileSync(options.file, 'utf-8');
        workflowData = JSON.parse(fileContent);
      } catch (e: any) {
        Skills.error(`Failed to read or parse local workflow JSON file: ${e.message}`);
        process.exit(1);
      }
      const result = await client.createWorkflow(workflowData);
      await Skills.writeOutput(result, options.output);
    });

  // Command: update-workflow
  program
    .command('update-workflow')
    .description('Update an existing workflow on the n8n instance using a local JSON file')
    .requiredOption('--id <id>', 'Workflow ID to update')
    .requiredOption('--file <path>', 'Path to local workflow JSON file')
    .requiredOption('--output <path>', 'Output JSON file path')
    .action(async (options) => {
      const client = new N8nClient();
      let workflowData;
      try {
        const fileContent = fs.readFileSync(options.file, 'utf-8');
        workflowData = JSON.parse(fileContent);
      } catch (e: any) {
        Skills.error(`Failed to read or parse local workflow JSON file: ${e.message}`);
        process.exit(1);
      }
      const result = await client.updateWorkflow(options.id, workflowData);
      await Skills.writeOutput(result, options.output);
    });

  await program.parseAsync(process.argv);
}

if (import.meta.main) {
  main().catch((err) => {
    Skills.error(`Unexpected process error: ${err.message}`);
    process.exit(1);
  });
}
