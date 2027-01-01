import { describe, expect, test } from "bun:test";
import { parseDownloadFlag } from "./download";
import { parseModelInput } from "./model-input";

describe("parseModelInput", () => {
  test("parses --key=value, the form shown by `run <endpoint> --help`", () => {
    expect(
      parseModelInput(["run", "fal-ai/x", "--resolution=480P", "--duration=5"]),
    ).toEqual({ resolution: "480P", duration: 5 });
  });

  test("keeps everything after the first = in the value", () => {
    expect(
      parseModelInput(["--image_url=https://x.test/a.png?w=1&h=2"]),
    ).toEqual({ image_url: "https://x.test/a.png?w=1&h=2" });
  });

  test("keeps empty and dash-prefixed inline values", () => {
    expect(parseModelInput(["--negative_prompt=", "--prompt=--hi"])).toEqual({
      negative_prompt: "",
      prompt: "--hi",
    });
  });

  test("still parses --key value and bare --key", () => {
    expect(
      parseModelInput(["--prompt", "a cat", "--seed", "-5", "--sync_mode"]),
    ).toEqual({ prompt: "a cat", seed: -5, sync_mode: true });
  });

  test("leaves CLI flags out of the model input", () => {
    expect(
      parseModelInput([
        "--async",
        "--json",
        "--download",
        "./out",
        "--download=./out",
        "--prompt=a",
      ]),
    ).toEqual({ prompt: "a" });
  });
});

test("--download accepts an inline template", () => {
  expect(parseDownloadFlag(["run", "x", "--download=./out/"])).toEqual({
    mode: "on",
    template: "./out/",
  });
});
