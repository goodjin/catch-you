#!/usr/bin/env node
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import inquirer from "inquirer";
import chalk from "chalk";
import ora from "ora";
import fs from "fs/promises";
import path from "path";

// 移除 inquirer 类型扩展，因为新版可能不需要或者冲突
// declare module "inquirer" {
//   // eslint-disable-next-line @typescript-eslint/no-unused-vars
//   interface Question {
//     choices?: any[];
//   }
// }

class CLIApp {
  private client: Client;
  private transport: StdioClientTransport;
  private currentUrl: string = "";

  constructor() {
    this.transport = new StdioClientTransport({
      command: "node",
      args: ["--loader", "ts-node/esm", "src/index.ts"],
    });

    this.client = new Client(
      { name: "web-scraper-cli", version: "1.0.0" },
      { capabilities: {} }
    );
  }

  async init() {
    const spinner = ora("Connecting to MCP Server...").start();
    try {
      await this.client.connect(this.transport);
      spinner.succeed("Connected to Web Scraper Engine");
    } catch (error) {
      spinner.fail("Failed to connect to MCP Server");
      console.error(error);
      process.exit(1);
    }
  }

  async start() {
    await this.init();
    console.log(chalk.cyan("\nWelcome to Catch-You Web Scraper CLI"));
    console.log(chalk.gray("Type 'help' for available commands\n"));

    while (true) {
      const { command } = await inquirer.prompt([
        {
          type: "list",
          name: "command",
          message: "What would you like to do?",
          choices: [
            "Navigate (goto)",
            "Extract Resources (grab)",
            "Select Elements (query)",
            "Take Screenshot (snap)",
            "Batch Process (batch)",
            "Exit",
          ],
        },
      ]);

      try {
        if (command.includes("Navigate")) await this.handleNavigate();
        else if (command.includes("Extract")) await this.handleExtract();
        else if (command.includes("Select")) await this.handleQuery();
        else if (command.includes("Screenshot")) await this.handleScreenshot();
        else if (command.includes("Batch")) await this.handleBatch();
        else if (command === "Exit") {
          console.log(chalk.green("Goodbye!"));
          await this.transport.close();
          process.exit(0);
        }
      } catch (error: any) {
        console.error(chalk.red(`Error: ${error.message}`));
      }
      
      console.log(""); // Empty line for readability
    }
  }

  private async handleNavigate() {
    const { url } = await inquirer.prompt([
      {
        type: "input",
        name: "url",
        message: "Enter URL:",
        validate: (input) => input.startsWith("http") || "Please enter a valid URL starting with http/https",
      },
    ]);

    const spinner = ora(`Navigating to ${url}...`).start();
    await this.client.callTool({
      name: "navigate",
      arguments: { url },
    });
    this.currentUrl = url;
    spinner.succeed(`Arrived at ${url}`);
  }

  private async handleExtract() {
    if (!this.currentUrl) {
      console.log(chalk.yellow("Warning: No URL loaded. Please navigate first."));
      return;
    }

    const { types } = await inquirer.prompt([
      {
        type: "checkbox",
        name: "types",
        message: "Select resource types to extract:",
        choices: ["links", "images", "videos"],
        validate: (answer) => answer.length > 0 || "You must choose at least one type.",
      },
    ]);

    const spinner = ora("Extracting resources...").start();
    const result = await this.client.callTool({
      name: "extract_resources",
      arguments: { types },
    });
    spinner.stop();

  const data = JSON.parse(((result as any).content[0] as any).text);
    
    // Display summary
    if (data.links) console.log(chalk.blue(`Found ${data.links.length} links`));
    if (data.images) console.log(chalk.blue(`Found ${data.images.length} images`));
    if (data.videos) console.log(chalk.blue(`Found ${data.videos.length} videos`));

    // Ask to save
    const { save } = await inquirer.prompt([
      {
        type: "confirm",
        name: "save",
        message: "Do you want to save these results to a file?",
        default: true,
      },
    ]);

    if (save) {
      const { filename } = await inquirer.prompt([
        {
          type: "input",
          name: "filename",
          message: "Filename (e.g., resources.json):",
          default: `resources-${Date.now()}.json`,
        },
      ]);
      await fs.writeFile(filename, JSON.stringify(data, null, 2));
      console.log(chalk.green(`Saved to ${filename}`));
    }
  }

  private async handleQuery() {
    if (!this.currentUrl) {
      console.log(chalk.yellow("Warning: No URL loaded. Please navigate first."));
      return;
    }

    const { selector, attributes } = await inquirer.prompt([
      {
        type: "input",
        name: "selector",
        message: "Enter CSS Selector (e.g., .class, #id, div):",
        validate: (input) => input.length > 0 || "Selector cannot be empty",
      },
      {
        type: "input",
        name: "attributes",
        message: "Enter attributes to extract (comma separated, optional):",
      },
    ]);

    const attrList = attributes ? attributes.split(",").map((s: string) => s.trim()) : [];
    
    const spinner = ora("Querying DOM...").start();
    const result = await this.client.callTool({
      name: "get_dom_elements",
      arguments: { 
        selector, 
        attributes: attrList.length > 0 ? attrList : undefined 
      },
    });
    spinner.stop();

    const elements = JSON.parse(((result as any).content[0] as any).text);
    console.log(chalk.blue(`Found ${elements.length} elements matching "${selector}"`));
    
    // Preview first few items
    if (elements.length > 0) {
      console.log(chalk.gray("Preview of first 3 items:"));
      console.log(elements.slice(0, 3));
    }

    // Save option
    const { save } = await inquirer.prompt([
      {
        type: "confirm",
        name: "save",
        message: "Save results?",
        default: true,
      },
    ]);

    if (save) {
      const { filename } = await inquirer.prompt([
        {
          type: "input",
          name: "filename",
          message: "Filename:",
          default: `dom-${Date.now()}.json`,
        },
      ]);
      await fs.writeFile(filename, JSON.stringify(elements, null, 2));
      console.log(chalk.green(`Saved to ${filename}`));
    }
  }

  private async handleScreenshot() {
    if (!this.currentUrl) {
      console.log(chalk.yellow("Warning: No URL loaded. Please navigate first."));
      return;
    }

    const { filename } = await inquirer.prompt([
      {
        type: "input",
        name: "filename",
        message: "Screenshot filename:",
        default: `screenshot-${Date.now()}.png`,
      },
    ]);

    const spinner = ora("Taking screenshot...").start();
    await this.client.callTool({
      name: "take_screenshot",
      arguments: { name: filename },
    });
    spinner.succeed(`Screenshot saved to ${process.cwd()}/${filename}`); // Note: Server saves relative to CWD
  }

  private async handleBatch() {
    const { filePath } = await inquirer.prompt([
      {
        type: "input",
        name: "filePath",
        message: "Enter path to file containing URLs (one per line):",
      },
    ]);

    try {
      const content = await fs.readFile(filePath, "utf-8");
      const urls = content.split("\n").map(line => line.trim()).filter(line => line.startsWith("http"));
      
      console.log(chalk.blue(`Found ${urls.length} URLs to process`));
      
      const { types } = await inquirer.prompt([
        {
          type: "checkbox",
          name: "types",
          message: "What to extract from each URL?",
          choices: ["links", "images", "videos"],
        },
      ]);

      const results: any = {};
      
      for (const url of urls) {
        const spinner = ora(`Processing ${url}...`).start();
        try {
          await this.client.callTool({
            name: "navigate",
            arguments: { url },
          });
          
          const result = await this.client.callTool({
            name: "extract_resources",
            arguments: { types },
          });
          
          results[url] = JSON.parse(((result as any).content[0] as any).text);
          spinner.succeed(`Processed ${url}`);
        } catch (err: any) {
          spinner.fail(`Failed to process ${url}: ${err.message}`);
        }
      }

      const outputFile = `batch-result-${Date.now()}.json`;
      await fs.writeFile(outputFile, JSON.stringify(results, null, 2));
      console.log(chalk.green(`\nBatch processing complete! All results saved to ${outputFile}`));

    } catch (error: any) {
      console.error(chalk.red(`Failed to read file: ${error.message}`));
    }
  }
}

// Start the app
const app = new CLIApp();
app.start().catch(console.error);
