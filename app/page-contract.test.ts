import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const source = readFileSync(new URL("./page.tsx", import.meta.url), "utf8");

describe("product page contract", () => {
  it("uses the approved default and local privacy copy", () => {
    expect(source).toContain('const initialInput = "今天出来看了场雨"');
    expect(source).toContain("内容只在本机处理");
  });

  it("contains the support path and hotline", () => {
    expect(source).toContain('role="alert"');
    expect(source).toContain('href="tel:12356"');
  });

  it("renders reasons inside the receipt", () => {
    expect(source).toContain("主要损耗");
    expect(source).toContain("data.reasons");
  });

  it("wires successful mobile printing to the output stage", () => {
    expect(source).toContain("const outputRef = useRef<HTMLDivElement>(null)");
    expect(source).toContain("ref={outputRef}");
    expect(source).toContain("printScrollBehavior(");
    expect(source).toContain("outputRef.current?.scrollIntoView");
  });
});
