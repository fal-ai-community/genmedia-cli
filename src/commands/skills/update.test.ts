import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

let registry = "";
const cli = resolve(import.meta.dir, "../../index.ts");
let server: ReturnType<typeof Bun.serve>;

async function run(cwd: string, args: string[]) {
  const proc = Bun.spawn(["bun", cli, "skills", ...args, "--json"], {
    cwd,
    env: {
      ...process.env,
      GENMEDIA_SKILLS_URL: `http://127.0.0.1:${server.port}`,
      GENMEDIA_NO_UPDATE: "1",
    },
    stdout: "pipe",
    stderr: "pipe",
  });
  const code = await proc.exited;
  if (code !== 0) {
    throw new Error(await new Response(proc.stderr).text());
  }
}

describe("skills update target selection", () => {
  beforeAll(() => {
    registry = mkdtempSync(join(tmpdir(), "genmedia-registry-"));
    const skill =
      "---\nname: demo\ndescription: Demo skill\n---\n# Demo\n\nBody.\n";
    mkdirSync(join(registry, "demo"));
    writeFileSync(join(registry, "demo", "SKILL.md"), skill);
    const sha256 = createHash("sha256").update(skill).digest("hex");
    writeFileSync(
      join(registry, "index.json"),
      JSON.stringify({
        version: 1,
        skills: [
          {
            name: "demo",
            description: "Demo skill",
            files: [{ path: "SKILL.md", sha256, bytes: skill.length }],
          },
        ],
      }),
    );
    server = Bun.serve({
      port: 0,
      fetch(req) {
        const path = new URL(req.url).pathname;
        return new Response(Bun.file(join(registry, path)));
      },
    });
  });
  afterAll(() => {
    server.stop(true);
    rmSync(registry, { recursive: true, force: true });
  });

  test("keeps the targets chosen at install time", async () => {
    const cwd = mkdtempSync(join(tmpdir(), "genmedia-update-"));
    try {
      await run(cwd, ["install", "demo", "--no-cursor", "--no-agents-md"]);
      expect(existsSync(join(cwd, ".cursor"))).toBe(false);
      expect(existsSync(join(cwd, "AGENTS.md"))).toBe(false);
      await run(cwd, ["update", "demo"]);
      expect(existsSync(join(cwd, ".cursor"))).toBe(false);
      expect(existsSync(join(cwd, "AGENTS.md"))).toBe(false);
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  });

  test("respects --no-cursor and --no-agents-md passed to update", async () => {
    const cwd = mkdtempSync(join(tmpdir(), "genmedia-update-"));
    try {
      await run(cwd, ["install", "demo", "--no-cursor", "--no-agents-md"]);
      await run(cwd, ["update", "demo", "--no-cursor", "--no-agents-md"]);
      expect(existsSync(join(cwd, ".cursor"))).toBe(false);
      expect(existsSync(join(cwd, "AGENTS.md"))).toBe(false);
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  });
});
