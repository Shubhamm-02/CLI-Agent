import path from "node:path";
import { pathToFileURL } from "node:url";
import { GeminiClient } from "./llm/geminiClient.js";
import { createIntentPrompt, createPlanningPrompt, AGENT_SYSTEM_PROMPT } from "./prompts/scalerPrompt.js";
import { ensureDirectory, listOutputFiles, readOutputFile, writeOutputFile } from "./tools/fileTools.js";
import { buildScalerPlan, generateCss, generateHtml, generateJs } from "./templates/scalerClone.js";

function looksLikeScalerCloneRequest(message) {
  const lower = message.toLowerCase();
  return (
    lower.includes("scaler") &&
    (lower.includes("clone") ||
      lower.includes("website") ||
      lower.includes("webpage") ||
      lower.includes("html") ||
      lower.includes("header") ||
      lower.includes("hero") ||
      lower.includes("footer"))
  );
}

function fallbackIntentSummary() {
  return [
    "Intent: generate a Scaler Academy inspired landing page.",
    "Output files: index.html, style.css, and script.js.",
    "Key sections: header, hero section, trust strip, and footer."
  ].join("\n");
}

function fallbackPlanSummary() {
  return [
    "1. Capture the requested Scaler-like sections and visual tokens.",
    "2. Build semantic HTML for header, hero, and footer.",
    "3. Apply Scaler-inspired blue, white, neutral, and CTA styling.",
    "4. Add JavaScript for menu, dropdown, and callback form interactions.",
    "5. Review generated files for required sections and browser readiness."
  ].join("\n");
}

export class ScalerCloneAgent {
  constructor({ projectRoot, outputDir = "output", offline = false } = {}) {
    this.projectRoot = projectRoot || process.cwd();
    this.outputDir = path.resolve(this.projectRoot, outputDir);

    if (offline) {
      process.env.SCALER_AGENT_OFFLINE = "1";
    }

    this.llm = new GeminiClient({ projectRoot: this.projectRoot });
  }

  getModeLabel() {
    return this.llm.getModeLabel();
  }

  async listFiles() {
    return listOutputFiles(this.outputDir);
  }

  async safeGenerate(promptFactory, fallbackText, hooks) {
    try {
      const text = await this.llm.generateText(promptFactory());
      return text || fallbackText;
    } catch (error) {
      await hooks?.onWarning?.(`AI call failed, using local fallback: ${error.message}`);
      return fallbackText;
    }
  }

  async run(userMessage, hooks = {}) {
    if (!looksLikeScalerCloneRequest(userMessage)) {
      return this.answerGeneralQuestion(userMessage, hooks);
    }

    return this.runScalerClone(userMessage, hooks);
  }

  async answerGeneralQuestion(userMessage, hooks = {}) {
    const answer = await this.safeGenerate(
      () => ({
        system: AGENT_SYSTEM_PROMPT,
        prompt: `Answer this CLI-agent assignment question clearly and briefly:\n\n${userMessage}`,
        temperature: 0.4,
        maxOutputTokens: 700
      }),
      "I am ready to generate the assignment output. Try: Clone the Scaler Academy website with header, hero section, and footer.",
      hooks
    );

    return {
      type: "chat",
      answer
    };
  }

  async runScalerClone(userMessage, hooks = {}) {
    await ensureDirectory(this.outputDir);

    const steps = [
      {
        title: "Understand request",
        reasoning: "I need to confirm the user's natural-language instruction maps to a website generation task.",
        action: async (context) => {
          context.intentSummary = await this.safeGenerate(
            () => ({
              system: AGENT_SYSTEM_PROMPT,
              prompt: createIntentPrompt(userMessage),
              temperature: 0.2,
              maxOutputTokens: 450
            }),
            fallbackIntentSummary(),
            hooks
          );
          return context.intentSummary;
        }
      },
      {
        title: "Plan page structure",
        reasoning: "A clone works best when the agent separates layout planning from file writing.",
        action: async (context) => {
          context.planSummary = await this.safeGenerate(
            () => ({
              system: AGENT_SYSTEM_PROMPT,
              prompt: createPlanningPrompt(userMessage),
              temperature: 0.35,
              maxOutputTokens: 700
            }),
            fallbackPlanSummary(),
            hooks
          );
          context.plan = buildScalerPlan(userMessage, context.planSummary);
          return context.planSummary;
        }
      },
      {
        title: "Generate HTML",
        reasoning: "The HTML should be semantic and link to separate CSS and JS files so the browser output is easy to inspect.",
        action: async (context) => {
          const html = generateHtml(context.plan);
          const filePath = await writeOutputFile(this.outputDir, "index.html", html);
          context.files.push(filePath);
          await hooks.onTool?.({ name: "write_file", path: filePath });
          return "Created index.html with header, hero, trust strip, and footer.";
        }
      },
      {
        title: "Generate CSS",
        reasoning: "The CSS carries most of the visual resemblance: Scaler blue, white background, sharp buttons, spacing, and responsive layout.",
        action: async (context) => {
          const css = generateCss(context.plan);
          const filePath = await writeOutputFile(this.outputDir, "style.css", css);
          context.files.push(filePath);
          await hooks.onTool?.({ name: "write_file", path: filePath });
          return "Created style.css with Scaler-inspired design tokens and responsive styles.";
        }
      },
      {
        title: "Generate JavaScript",
        reasoning: "Small interactions make the page feel like a working webpage instead of a static screenshot.",
        action: async (context) => {
          const js = generateJs(context.plan);
          const filePath = await writeOutputFile(this.outputDir, "script.js", js);
          context.files.push(filePath);
          await hooks.onTool?.({ name: "write_file", path: filePath });
          return "Created script.js for mobile menu, dropdowns, and callback form feedback.";
        }
      },
      {
        title: "Review output",
        reasoning: "Before finishing, I should verify that the generated files contain the required sections and browser links.",
        action: async () => {
          const html = await readOutputFile(this.outputDir, "index.html");
          const css = await readOutputFile(this.outputDir, "style.css");
          const js = await readOutputFile(this.outputDir, "script.js");
          const checks = [
            html.includes("<header") && html.includes("class=\"hero\"") && html.includes("<footer"),
            html.includes("style.css") && html.includes("script.js"),
            css.includes("--brand-50") && css.includes(".site-header") && css.includes(".site-footer"),
            js.includes("menuToggle") && js.includes("callbackForm")
          ];

          if (checks.every(Boolean)) {
            return "Review passed: required files and sections are present.";
          }

          throw new Error("Review failed: one or more required sections are missing.");
        }
      }
    ];

    const context = {
      files: []
    };

    for (let index = 0; index < steps.length; index += 1) {
      const step = steps[index];
      await hooks.onStepStart?.({ index: index + 1, total: steps.length, title: step.title });
      await hooks.onReasoning?.(step.reasoning);
      const summary = await step.action(context);
      await hooks.onStepDone?.(summary);
    }

    const files = await listOutputFiles(this.outputDir);
    return {
      type: "generation",
      files,
      outputDir: this.outputDir,
      browserUrl: pathToFileURL(path.join(this.outputDir, "index.html")).href
    };
  }
}
