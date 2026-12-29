import type { AgentTargetKind, TargetOptions } from "../../lib/agent-targets";

const VALID_TARGETS: readonly AgentTargetKind[] = [
  "claude",
  "cursor",
  "agents-md",
];

function parseTargetsFlag(
  raw: string | undefined,
): AgentTargetKind[] | undefined {
  if (!raw) return undefined;
  const parts = raw
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean) as AgentTargetKind[];
  for (const p of parts) {
    if (!VALID_TARGETS.includes(p)) {
      throw new Error(
        `Unknown target '${p}'. Valid targets: ${VALID_TARGETS.join(", ")}`,
      );
    }
  }
  return parts;
}

export function buildTargetOptions(
  args: Record<string, unknown>,
): TargetOptions {
  const exclude: AgentTargetKind[] = [];
  if (args.claude === false) exclude.push("claude");
  if (args.cursor === false) exclude.push("cursor");
  if (args["agents-md"] === false) exclude.push("agents-md");
  const only = parseTargetsFlag(args.targets as string | undefined);
  return { only, exclude: exclude.length ? exclude : undefined };
}

/** True when the caller passed --targets or one of the --no-* target flags. */
export function hasTargetFlags(args: Record<string, unknown>): boolean {
  return (
    Boolean(args.targets) ||
    args.claude === false ||
    args.cursor === false ||
    args["agents-md"] === false
  );
}
