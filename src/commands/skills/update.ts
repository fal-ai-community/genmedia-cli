import { defineCommand } from "citty";
import type { TargetOptions } from "../../lib/agent-targets";
import { track } from "../../lib/analytics";
import { isJsonOutput, output } from "../../lib/output";
import { getIndex, installSkill } from "../../lib/skills-install";
import { readInstalledManifest } from "../../lib/skills-registry";
import { colors, symbols } from "../../lib/ui";
import { buildTargetOptions, hasTargetFlags } from "./targets";

export default defineCommand({
  meta: {
    name: "update",
    description: "Re-fetch installed skills (or a specific one)",
  },
  args: {
    name: {
      type: "positional",
      required: false,
      description: "Skill name (omit to update all installed skills)",
    },
    targets: {
      type: "string",
      description:
        "Comma-separated list of agent targets (claude, cursor, agents-md). Default: the targets recorded at install time.",
    },
    claude: {
      type: "boolean",
      default: true,
      description:
        "Write to .claude/skills/ (or .agents/skills/). Use --no-claude to skip.",
    },
    cursor: {
      type: "boolean",
      default: true,
      description:
        "Write the Cursor rule (.cursor/rules/<name>.mdc). Use --no-cursor to skip.",
    },
    "agents-md": {
      type: "boolean",
      default: true,
      description:
        "Append a fenced block to AGENTS.md. Use --no-agents-md to skip.",
    },
  },
  async run({ args }) {
    const cwd = process.cwd();
    const manifest = readInstalledManifest(cwd);
    const targets = args.name
      ? [args.name]
      : manifest.skills.map((s) => s.name);

    if (targets.length === 0) {
      if (isJsonOutput()) {
        output({ updated: [] });
      } else {
        process.stdout.write(
          `\n  ${colors.dim("No skills installed. Try:")} genmedia skills install <name>\n\n`,
        );
      }
      return;
    }

    const index = await getIndex();
    const updated: Array<{ name: string; status: string }> = [];

    const explicitTargets = hasTargetFlags(args as Record<string, unknown>);

    for (const name of targets) {
      let targetOptions: TargetOptions | undefined;
      if (explicitTargets) {
        targetOptions = buildTargetOptions(args as Record<string, unknown>);
      } else {
        // Keep the targets recorded when the skill was installed.
        const previous = manifest.skills.find((s) => s.name === name);
        const kinds = previous?.targets?.map((t) => t.kind);
        if (kinds && kinds.length > 0) targetOptions = { only: kinds };
      }
      const result = await installSkill(cwd, name, {
        force: true,
        sharedIndex: index,
        targetOptions,
      });
      updated.push({ name, status: result.status });
      track("skills_updated", { name, status: result.status });
    }

    if (isJsonOutput()) {
      output({ updated });
      return;
    }

    process.stdout.write("\n");
    for (const u of updated) {
      process.stdout.write(
        `  ${colors.green(symbols.success)} ${colors.bold(u.name)}  ${colors.dim(u.status)}\n`,
      );
    }
    process.stdout.write("\n");
  },
});
