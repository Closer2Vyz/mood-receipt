import { describe, expect, it } from "vitest";
import { analyzeInput } from "./assessment";

function scored(input: string) {
  const result = analyzeInput(input);
  expect(result.kind).toBe("scored");
  if (result.kind !== "scored") throw new Error("expected scored result");
  return result.assessment;
}

describe("support detection", () => {
  it.each(["想自杀", "不想活了", "想伤害自己"])(
    "routes %s to support",
    (input) => {
      expect(analyzeInput(input)).toEqual({ kind: "support" });
    },
  );

  it.each(["累死了", "笑死了", "想死你了", "不想死"])(
    "does not overmatch %s",
    (input) => {
      expect(analyzeInput(input).kind).toBe("scored");
    },
  );

  it("keeps scanning after an excluded phrase", () => {
    expect(analyzeInput("累死了，但我真的想死")).toEqual({
      kind: "support",
    });
  });
});

describe("normalization", () => {
  it("keeps equivalent spacing, punctuation, and Chinese numbers stable", () => {
    const a = scored("连续开了三场会，什么也没决定");
    const b = scored("。连续 开了 3 场会,什么也没决定。");

    expect({
      score: a.score,
      dimensions: a.dimensions,
      reasons: a.reasons,
      stableText: a.stableText,
    }).toEqual({
      score: b.score,
      dimensions: b.dimensions,
      reasons: b.reasons,
      stableText: b.stableText,
    });
  });
});

describe("local score calibration", () => {
  it.each([
    ["开了一个会", 34],
    ["连续开了三场会，什么也没决定", 65],
    ["论文还剩七天", 40],
    ["论文明天截止，还没开始", 74],
    ["睡了八小时，醒来还是累", 42],
    ["睡够了，今天状态很好", 8],
    ["今天说不上来", 22],
  ] as const)("scores %s as %i", (input, expected) => {
    expect(scored(input).score).toBe(expected);
  });

  it("keeps the rain example neutral", () => {
    const result = scored("今天出来看了场雨");
    expect(result.score).toBe(22);
    expect(result.reasons).toEqual(["信息较少"]);
  });

  it("reports the two strongest real reasons", () => {
    expect(scored("连续开了三场会，什么也没决定").reasons).toEqual([
      "重复会议",
      "无有效结果",
    ]);
  });
});

describe("rule boundaries", () => {
  it("does not treat ordinary substrings as fatigue", () => {
    const result = scored("论文遇到困难，积累了很多任务");
    expect(result.dimensions.fatigue).toBe(0);
  });

  it("keeps fixed negative phrases despite generic negation", () => {
    const result = scored("没精神，没完成，一点也不轻松");
    expect(result.dimensions.fatigue).toBeGreaterThan(0);
    expect(result.dimensions.frustration).toBeGreaterThan(0);
    expect(result.dimensions.emotion).toBeGreaterThan(0);
  });

  it("does not count negated ordinary signals", () => {
    const result = scored("不累，没加班，并不困");
    expect(result.dimensions.fatigue).toBe(0);
    expect(result.dimensions.workload).toBe(0);
  });

  it("does not score isolated numbers or unrelated travel days", () => {
    expect(scored("七天后旅游").dimensions.urgency).toBe(0);
    expect(scored("今天看见数字8").score).toBe(22);
  });

  it("keeps Chinese and Arabic meeting counts equivalent", () => {
    const chinese = scored("开了三场会");
    const arabic = scored("开了3场会");
    expect(chinese.dimensions).toEqual(arabic.dimensions);
    expect(chinese.score).toBe(arabic.score);
  });

  it("caps repeated signals", () => {
    const result = scored("累累累累累累累累累累");
    expect(result.dimensions.fatigue).toBeLessThanOrEqual(36);
    expect(result.score).toBeGreaterThanOrEqual(8);
    expect(result.score).toBeLessThanOrEqual(96);
  });
});
