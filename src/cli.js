#!/usr/bin/env node
import path from "node:path";
import readline from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { stdin as input, stdout as output } from "node:process";
import { ScalerCloneAgent } from "./agent.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");

const colors = {
  blue: (text) => `\x1b[34m${text}\x1b[0m`,
  green: (text) => `\x1b[32m${text}\x1b[0m`,
  gray: (text) => `\x1b[90m${text}\x1b[0m`,
  magenta: (text) => `\x1b[35m${text}\x1b[0m`,
  yellow: (text) => `\x1b[33m${text}\x1b[0m`
};

function parseArgs(argv) {
  const options = {
    once: null,
    offline: false,
    outputDir: "output",
    help: false
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") {
      options.help = true;
    } else if (arg === "--offline") {
      options.offline = true;
    } else if (arg === "--out") {
      options.outputDir = argv[index + 1] || "output";
      index += 1;
    } else if (arg === "--once") {
      options.once = argv.slice(index + 1).join(" ").trim();
      break;
    }
  }

  return options;
}

function printHelp() {
  console.log(`
Scaler Agent CLI

Usage:
  npm start
  npm run generate
  node src/cli.js --once "Clone the Scaler Academy website"
  node src/cli.js --offline

Options:
  --once <prompt>   Run one instruction and exit
  --offline         Skip Gemini and use the local demo planner
  --out <dir>       Choose output directory. Default: output
  --help            Show this help

Inside chat:
  help              Show suggested prompt
  files             List generated files
  exit              Quit
`);
}

function createHooks() {
  return {
    onStepStart({ index, total, title }) {
      console.log(`\n${colors.blue(`[${index}/${total}]`)} ${title}`);
    },
    onReasoning(text) {
      console.log(`${colors.gray("reason")} ${text}`);
    },
    onTool({ name, path: filePath }) {
      console.log(`${colors.magenta("tool")} ${name} -> ${path.relative(projectRoot, filePath)}`);
    },
    onStepDone(summary) {
      console.log(`${colors.green("done")} ${summary}`);
    },
    onWarning(message) {
      console.log(`${colors.yellow("note")} ${message}`);
    }
  };
}

function printBanner(agent) {
  console.log(colors.blue("Scaler Agent CLI"));
  console.log(`Mode: ${agent.getModeLabel()}`);
  console.log("Type a natural language instruction, or type help/exit.\n");
}

function printResult(result) {
  if (result.type === "chat") {
    console.log(`\n${colors.green("Agent")} ${result.answer}\n`);
    return;
  }

  console.log(`\n${colors.green("Agent")} Generated website files:`);
  for (const file of result.files) {
    console.log(`  - ${path.join(path.relative(projectRoot, result.outputDir), file)}`);
  }
  console.log(`\nOpen in browser: ${result.browserUrl}\n`);
}

async function runInstruction(agent, prompt) {
  if (!prompt) {
    console.log(colors.yellow("Please provide a prompt after --once."));
    return;
  }

  console.log(`${colors.gray("You")} ${prompt}`);
  const result = await agent.run(prompt, createHooks());
  printResult(result);
}

async function main() {
  const options = parseArgs(process.argv.slice(2));

  if (options.help) {
    printHelp();
    return;
  }

  const agent = new ScalerCloneAgent({
    projectRoot,
    outputDir: options.outputDir,
    offline: options.offline
  });

  printBanner(agent);

  if (options.once !== null) {
    await runInstruction(agent, options.once);
    return;
  }

  const rl = readline.createInterface({ input, output });

  try {
    while (true) {
      const answer = (await rl.question(colors.gray("You > "))).trim();

      if (!answer) {
        continue;
      }

      if (["exit", "quit", "q"].includes(answer.toLowerCase())) {
        console.log(colors.green("Good luck with the submission."));
        break;
      }

      if (answer.toLowerCase() === "help") {
        console.log("Try: Clone the Scaler Academy website with header, hero section, and footer");
        continue;
      }

      if (answer.toLowerCase() === "files") {
        const files = await agent.listFiles();
        console.log(files.length ? files.join("\n") : "No generated files yet.");
        continue;
      }

      const result = await agent.run(answer, createHooks());
      printResult(result);
    }
  } finally {
    rl.close();
  }
}

main().catch((error) => {
  console.error(colors.yellow(`Error: ${error.message}`));
  process.exitCode = 1;
});
