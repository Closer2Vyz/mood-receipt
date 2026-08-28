import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const configSource = readFileSync(
  new URL("../next.config.ts", import.meta.url),
  "utf8",
);
const packageJson = JSON.parse(
  readFileSync(new URL("../package.json", import.meta.url), "utf8"),
) as { scripts: Record<string, string> };

describe("static hosting build contract", () => {
  it("provides a native Next.js static export for file hosting", () => {
    expect(configSource).toContain('output: "export"');
    expect(packageJson.scripts["build:static"]).toBe("next build");
  });
});
