import { parseValue } from "./parse-value";

const CLI_FLAGS = new Set(["async", "json", "help", "logs", "download"]);

// Collects model input params from the raw `run` arguments (citty can't
// enumerate them). Supports `--key value`, `--key=value` and bare `--key`.
export function parseModelInput(argv: string[]): Record<string, unknown> {
  const input: Record<string, unknown> = {};

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith("--")) continue;

    const equalsIndex = arg.indexOf("=");
    const hasInlineValue = equalsIndex !== -1;
    const name = arg.slice(2, hasInlineValue ? equalsIndex : undefined);
    const next = argv[i + 1];
    const takesNext =
      !hasInlineValue && Boolean(next) && !next.startsWith("--");

    if (CLI_FLAGS.has(name)) {
      if (name === "download" && takesNext) i++;
      continue;
    }

    if (hasInlineValue) {
      input[name] = parseValue(arg.slice(equalsIndex + 1));
    } else if (takesNext) {
      input[name] = parseValue(next);
      i++;
    } else {
      input[name] = true;
    }
  }

  return input;
}
