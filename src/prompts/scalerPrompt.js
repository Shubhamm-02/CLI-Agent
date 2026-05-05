export const AGENT_SYSTEM_PROMPT = `
You are a concise coding agent inside a terminal CLI.
You help a student build an assignment project.
Show public reasoning summaries only. Do not reveal private chain-of-thought.
When planning a website clone, focus on visible layout, files to create, and safe actions.
Keep responses short enough to read in a terminal.
`;

export function createIntentPrompt(userInstruction) {
  return `
Classify this user instruction for a CLI website-generation agent.

Instruction:
${userInstruction}

Return a short public summary with:
1. Intent
2. Required output files
3. Key page sections
Do not include hidden chain-of-thought.
`;
}

export function createPlanningPrompt(userInstruction) {
  return `
Create a compact implementation plan for cloning the Scaler Academy homepage style.

User instruction:
${userInstruction}

Reference details:
- Header: Scaler logo, PROGRAM dropdown, MASTERCLASS, AI LABS, ALUMNI, RESOURCES dropdown, Login, Request A Callback.
- Hero: clean education landing page, strong tech-career headline, blue primary CTA, secondary CTA, stats, mentorship/program cards.
- Footer: logo/address, Explore Scaler links, Resources, Others, Socials, Trending Courses, Tutorials, copyright.
- Design tokens: primary blue #004CE5, dark navy #011845, white background, neutral borders, sharp/low-radius buttons.

Return 5 to 7 short numbered public steps. No private chain-of-thought.
`;
}
