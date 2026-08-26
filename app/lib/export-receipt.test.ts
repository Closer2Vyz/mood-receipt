import { expect, it } from "vitest";
import { receiptFilename } from "./export-receipt";

it("creates a safe PNG filename", () => {
  expect(receiptFilename("NO.001234")).toBe("今日精神小票-001234.png");
});
