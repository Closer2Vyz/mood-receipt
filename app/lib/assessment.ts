export type DimensionId =
  | "workload"
  | "urgency"
  | "fatigue"
  | "social"
  | "frustration"
  | "emotion";

export type Evidence = {
  id: string;
  label: string;
  dimension: DimensionId;
  points: number;
};

export type ScoredAssessment = {
  input: string;
  stableText: string;
  score: number;
  dimensions: Record<DimensionId, number>;
  reasons: string[];
  evidence: Evidence[];
  recovery: number;
};

export type AnalysisResult =
  | { kind: "scored"; assessment: ScoredAssessment }
  | { kind: "support" };

export const DIMENSION_ORDER: DimensionId[] = [
  "workload",
  "urgency",
  "fatigue",
  "social",
  "frustration",
  "emotion",
];

type Rule = {
  id: string;
  dimension: DimensionId;
  patterns: string[];
  points: number;
  label: string;
  family?: "deadline" | "fatigue_state" | "sleep_debt" | "work_time";
};

type Candidate = {
  rule: Rule;
  sentenceIndex: number;
  sentence: string;
  start: number;
  end: number;
  basePoints: number;
  eventModifier: number;
  intensityWanted: number;
  intensityGranted: number;
  count?: number;
  duration?: number;
  afterTurn: boolean;
};

const RULES: Rule[] = [
  { id: "work_generic", dimension: "workload", patterns: ["工作", "上班", "任务", "作业", "论文", "复习", "学习"], points: 8, label: "任务占用", family: "work_time" },
  { id: "meeting_load", dimension: "workload", patterns: ["开会", "会议", "场会", "次会", "个会", "会开了"], points: 8, label: "会议占用" },
  { id: "overtime", dimension: "workload", patterns: ["熬夜工作", "通宵工作", "加班"], points: 12, label: "超时工作", family: "work_time" },
  { id: "backlog", dimension: "workload", patterns: ["任务堆着", "作业堆着", "一堆事", "做不完", "排满了"], points: 12, label: "任务堆积" },
  { id: "rework_load", dimension: "workload", patterns: ["反复修改", "返工", "重做"], points: 12, label: "重复任务" },
  { id: "deadline_generic", dimension: "urgency", patterns: ["交作业", "截止", "ddl", "交稿", "考试"], points: 8, label: "截止逼近", family: "deadline" },
  { id: "deadline_remaining", dimension: "urgency", patterns: [], points: 8, label: "截止逼近", family: "deadline" },
  { id: "deadline_near", dimension: "urgency", patterns: ["今天截止", "明天截止", "马上截止", "今晚要交", "明天要交"], points: 16, label: "截止贴脸", family: "deadline" },
  { id: "rush", dimension: "urgency", patterns: ["火烧眉毛", "赶ddl", "来不及", "赶工"], points: 12, label: "时间告急" },
  { id: "procrastination", dimension: "urgency", patterns: ["临时抱佛脚", "拖到最后", "还没开始"], points: 12, label: "进度落后" },
  { id: "tired", dimension: "fatigue", patterns: ["真的累", "好累", "疲惫", "乏力", "累"], points: 8, label: "身体疲惫", family: "fatigue_state" },
  { id: "sleepy", dimension: "fatigue", patterns: ["没充上电", "睁不开眼", "一直没精神", "真的困", "没精神", "好困", "困"], points: 12, label: "电量不足", family: "fatigue_state" },
  { id: "sleep_debt", dimension: "fatigue", patterns: ["熬夜", "通宵", "没睡", "睡不够"], points: 16, label: "睡眠欠款", family: "sleep_debt" },
  { id: "short_sleep", dimension: "fatigue", patterns: [], points: 8, label: "睡眠欠款", family: "sleep_debt" },
  { id: "persistent_fatigue", dimension: "fatigue", patterns: ["一直没精神", "仍然很累", "仍然很困", "还是累", "还是困", "累死了", "困死了"], points: 16, label: "休息未到账", family: "fatigue_state" },
  { id: "physical_discomfort", dimension: "fatigue", patterns: ["眼睛疼", "头疼", "头痛", "腰酸"], points: 12, label: "身体告警" },
  { id: "messages", dimension: "social", patterns: ["消息", "回复", "聊天", "已读"], points: 8, label: "消息占用" },
  { id: "reply_pressure", dimension: "social", patterns: ["不知道怎么回", "不想回", "没回", "未回"], points: 12, label: "回复压力" },
  { id: "passive_online", dimension: "social", patterns: ["被@", "老板找", "群里喊", "一直催"], points: 12, label: "被动在线" },
  { id: "meeting_social", dimension: "social", patterns: ["开会", "会议", "场会", "次会", "个会", "沟通", "对接"], points: 8, label: "沟通消耗" },
  { id: "social_load", dimension: "social", patterns: ["聚会", "应酬", "社交", "见人"], points: 8, label: "社交占用" },
  { id: "no_result", dimension: "frustration", patterns: ["什么也没决定", "没有结果", "没结果", "没进展", "白忙", "白干"], points: 16, label: "无有效结果" },
  { id: "blocked", dimension: "frustration", patterns: ["做不下去", "推进不了", "无法推进", "搞不懂", "看不懂", "卡住"], points: 12, label: "推进受阻" },
  { id: "failure", dimension: "frustration", patterns: ["没通过", "被打回", "失败", "被拒"], points: 12, label: "结果受挫" },
  { id: "rework_frustration", dimension: "frustration", patterns: ["反复改", "返工", "重做", "又改"], points: 16, label: "重复消耗" },
  { id: "unfinished", dimension: "frustration", patterns: ["还没开始", "没完成", "没搞定"], points: 12, label: "进度未到账" },
  { id: "annoyed", dimension: "emotion", patterns: ["内耗", "不爽", "郁闷", "烦"], points: 8, label: "情绪占用" },
  { id: "upset", dimension: "emotion", patterns: ["难过", "生气", "想哭", "委屈"], points: 12, label: "明显波动" },
  { id: "overwhelmed", dimension: "emotion", patterns: ["受不了了", "崩溃", "崩了", "麻了"], points: 16, label: "情绪满载" },
  { id: "numb", dimension: "emotion", patterns: ["麻木", "空白", "没感觉"], points: 12, label: "情绪离线" },
  { id: "negative_mood", dimension: "emotion", patterns: ["一点也不轻松", "心情很差", "不开心"], points: 12, label: "情绪低电量" },
];

const RULE_ORDER = new Map(RULES.map((rule, index) => [rule.id, index]));
const RULE_BY_ID = new Map(RULES.map((rule) => [rule.id, rule]));

const intrinsicNegativePhrases = new Set([
  "没精神",
  "一直没精神",
  "没结果",
  "没有结果",
  "没进展",
  "来不及",
  "无法推进",
  "不开心",
  "一点也不轻松",
  "没完成",
  "没搞定",
  "还没开始",
  "不想回",
  "不知道怎么回",
  "没回",
  "未回",
]);

const familyPriority: Record<string, string[]> = {
  deadline: ["deadline_near", "deadline_remaining", "deadline_generic"],
  fatigue_state: ["persistent_fatigue", "sleepy", "tired"],
  sleep_debt: ["sleep_debt", "short_sleep"],
  work_time: ["overtime", "work_generic"],
};

const normalIntensifiers = ["很", "太", "又"];
const strongIntensifiers = ["连续", "一直", "反复", "根本", "完全", "彻底"];
const turnWords = ["但是", "仍然", "还是", "但", "却"];

const riskPhrases = [
  "准备伤害自己",
  "想伤害自己",
  "准备结束生命",
  "想结束生命",
  "活不下去了",
  "准备结束自己",
  "想结束自己",
  "准备自杀",
  "不想活了",
  "准备自残",
  "已经自残",
  "准备跳楼",
  "准备割腕",
  "要自杀",
  "想自杀",
  "想自残",
  "想跳楼",
  "想割腕",
].sort((a, b) => b.length - a.length);

const riskExclusions = [
  "想死你了",
  "不想死",
  "累死了",
  "困死了",
  "笑死了",
  "烦死了",
  "社死",
].sort((a, b) => b.length - a.length);

const chineseDigits: Record<string, number> = {
  零: 0,
  〇: 0,
  一: 1,
  二: 2,
  两: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  七: 7,
  八: 8,
  九: 9,
};

function chineseNumber(value: string) {
  if (value === "十") return 10;
  if (value.includes("十")) {
    const [tens, ones] = value.split("十");
    return (tens ? chineseDigits[tens] : 1) * 10 + (ones ? chineseDigits[ones] : 0);
  }
  return chineseDigits[value];
}

function convertSupportedNumbers(value: string) {
  return value.replace(
    /([一二两三四五六七八九]?十[零〇一二两三四五六七八九]?|[零〇一二两三四五六七八九])(?=场|次|个|条|小时|天)/g,
    (match) => String(chineseNumber(match)),
  );
}

function normalizeSupportText(input: string) {
  return input
    .slice(0, 500)
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/[，,。.!！?？；;、：:\n\r]+/g, "|");
}

function hasSupportSignal(input: string) {
  const normalized = normalizeSupportText(input);
  const chars = [...normalized];

  for (const exclusion of riskExclusions) {
    let from = 0;
    while (from < normalized.length) {
      const index = normalized.indexOf(exclusion, from);
      if (index < 0) break;
      for (let offset = index; offset < index + exclusion.length; offset += 1) {
        chars[offset] = " ";
      }
      from = index + exclusion.length;
    }
  }

  const scan = chars.join("");
  if (riskPhrases.some((phrase) => scan.includes(phrase))) return true;

  let from = 0;
  while (from < scan.length) {
    const index = scan.indexOf("想死", from);
    if (index < 0) break;
    const before = scan[index - 1] ?? "|";
    const after = scan[index + 2] ?? "|";
    const afterLe = after === "了" ? (scan[index + 3] ?? "|") : after;
    if (!/[不别没]/.test(before) && (after === "|" || (after === "了" && afterLe === "|"))) {
      return true;
    }
    from = index + 2;
  }

  return false;
}

function normalizeForAssessment(input: string) {
  const display = input.trim().slice(0, 60) || "今天说不上来";
  const converted = convertSupportedNumbers(display.toLowerCase());
  const sentenceText = converted
    .replace(/\s+/g, "")
    .replace(/[，,。.!！?？；;、：:\n\r]+/g, "|")
    .replace(/^\|+|\|+$/g, "")
    .replace(/\|+/g, "|");

  return {
    input: display,
    sentenceText,
    stableText: sentenceText.replace(/\|/g, ""),
  };
}

function emptyDimensions(): Record<DimensionId, number> {
  return {
    workload: 0,
    urgency: 0,
    fatigue: 0,
    social: 0,
    frustration: 0,
    emotion: 0,
  };
}

function rangesOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number) {
  return aStart < bEnd && bStart < aEnd;
}

function rangeDistance(aStart: number, aEnd: number, bStart: number, bEnd: number) {
  if (rangesOverlap(aStart, aEnd, bStart, bEnd)) return 0;
  return aEnd <= bStart ? bStart - aEnd : aStart - bEnd;
}

function occurrences(text: string, phrase: string) {
  const found: number[] = [];
  let from = 0;
  while (from < text.length) {
    const index = text.indexOf(phrase, from);
    if (index < 0) break;
    found.push(index);
    from = index + Math.max(1, phrase.length);
  }
  return found;
}

function isBlockedSubstring(sentence: string, phrase: string, start: number) {
  const blockers: Record<string, string[]> = {
    累: ["积累", "累计", "累积"],
    困: ["困难", "困惑", "贫困", "围困", "困境"],
    烦: ["麻烦"],
  };
  return (blockers[phrase] ?? []).some((blocker) =>
    occurrences(sentence, blocker).some(
      (blockerStart) => start >= blockerStart && start < blockerStart + blocker.length,
    ),
  );
}

function isNegated(sentence: string, phrase: string, start: number) {
  if (intrinsicNegativePhrases.has(phrase)) return false;
  const prefix = sentence.slice(Math.max(0, start - 5), start);
  return /(?:一点也不|并不|没有|不是|不|没)$/.test(prefix);
}

function followsTurn(sentence: string, start: number) {
  return turnWords.some((word) => {
    const index = sentence.lastIndexOf(word, start);
    return index >= 0 && index <= start;
  });
}

function extractStaticCandidates(sentences: string[]) {
  const candidates: Candidate[] = [];

  for (const rule of RULES) {
    for (const sentence of sentences) {
      const sentenceIndex = sentences.indexOf(sentence);
      for (const pattern of [...rule.patterns].sort((a, b) => b.length - a.length)) {
        for (const start of occurrences(sentence, pattern)) {
          if (isBlockedSubstring(sentence, pattern, start)) continue;
          if (isNegated(sentence, pattern, start)) continue;
          candidates.push({
            rule,
            sentenceIndex,
            sentence,
            start,
            end: start + pattern.length,
            basePoints: rule.points,
            eventModifier: 0,
            intensityWanted: 0,
            intensityGranted: 0,
            afterTurn: followsTurn(sentence, start),
          });
        }
      }
    }
  }

  return candidates;
}

function modifierForCount(count: number) {
  if (count >= 8) return 12;
  if (count >= 5) return 9;
  if (count >= 3) return 6;
  if (count === 2) return 3;
  return 0;
}

function modifierForDuration(hours: number) {
  if (hours >= 8) return 12;
  if (hours >= 4) return 7;
  if (hours >= 2) return 3;
  return 0;
}

function modifierForDeadline(days: number) {
  if (days <= 1) return 14;
  if (days <= 3) return 9;
  if (days <= 7) return 4;
  return 0;
}

function nearestCandidate(
  candidates: Candidate[],
  sentenceIndex: number,
  start: number,
  end: number,
  eligibleIds: string[],
  maxDistance: number,
) {
  return candidates
    .filter(
      (candidate) =>
        candidate.sentenceIndex === sentenceIndex && eligibleIds.includes(candidate.rule.id),
    )
    .map((candidate) => ({
      candidate,
      distance: rangeDistance(start, end, candidate.start, candidate.end),
    }))
    .filter(({ distance }) => distance <= maxDistance)
    .sort((a, b) => {
      if (a.distance !== b.distance) return a.distance - b.distance;
      const aLeft = a.candidate.start <= start ? 0 : 1;
      const bLeft = b.candidate.start <= start ? 0 : 1;
      if (aLeft !== bLeft) return aLeft - bLeft;
      return a.candidate.start - b.candidate.start;
    })[0]?.candidate;
}

function bindCountsAndDurations(candidates: Candidate[], sentences: string[]) {
  for (const [sentenceIndex, sentence] of sentences.entries()) {
    for (const match of sentence.matchAll(/(\d{1,2})(场|次|个|条)/g)) {
      const count = Number(match[1]);
      if (count < 1 || count > 99 || match.index === undefined) continue;
      const start = match.index;
      const end = start + match[0].length;
      const ids = match[2] === "条"
        ? ["messages", "work_generic"]
        : ["meeting_load", "work_generic", "messages"];
      const candidate = nearestCandidate(candidates, sentenceIndex, start, end, ids, 6);
      if (!candidate) continue;
      const modifier = modifierForCount(count);
      if (modifier >= candidate.eventModifier) {
        candidate.eventModifier = modifier;
        candidate.count = count;
      }
    }

    for (const match of sentence.matchAll(/(\d{1,2})小时/g)) {
      const hours = Number(match[1]);
      if (hours < 1 || hours > 24 || match.index === undefined) continue;
      const start = match.index;
      const end = start + match[0].length;
      const sleepMatches = [...sentence.matchAll(/睡眠|熬夜|睡/g)]
        .filter((sleep) => sleep.index !== undefined)
        .map((sleep) => ({
          start: sleep.index as number,
          end: (sleep.index as number) + sleep[0].length,
        }))
        .filter((sleep) => rangeDistance(start, end, sleep.start, sleep.end) <= 4)
        .sort((a, b) => rangeDistance(start, end, a.start, a.end) - rangeDistance(start, end, b.start, b.end));

      if (sleepMatches.length > 0) {
        if (hours <= 6) {
          const sleep = sleepMatches[0];
          const rule = RULE_BY_ID.get("short_sleep");
          if (!rule) continue;
          candidates.push({
            rule,
            sentenceIndex,
            sentence,
            start: Math.min(sleep.start, start),
            end: Math.max(sleep.end, end),
            basePoints: hours < 5 ? 14 : 8,
            eventModifier: 0,
            intensityWanted: 0,
            intensityGranted: 0,
            duration: hours,
            afterTurn: followsTurn(sentence, Math.min(sleep.start, start)),
          });
        }
        continue;
      }

      const candidate = nearestCandidate(
        candidates,
        sentenceIndex,
        start,
        end,
        ["meeting_load", "work_generic", "overtime"],
        6,
      );
      if (!candidate) continue;
      const modifier = modifierForDuration(hours);
      candidate.eventModifier = Math.max(candidate.eventModifier, modifier);
      candidate.duration = hours;

      if (["work_generic", "overtime"].includes(candidate.rule.id)) {
        for (const related of candidates) {
          if (
            related.sentenceIndex === sentenceIndex &&
            ["work_generic", "overtime"].includes(related.rule.id) &&
            rangeDistance(start, end, related.start, related.end) <= 6
          ) {
            related.eventModifier = Math.max(related.eventModifier, modifier);
            related.duration = hours;
          }
        }
      }
    }
  }
}

function bindDeadlineDays(candidates: Candidate[], sentences: string[]) {
  const remainderWords = ["还剩", "还有", "距离", "剩"];
  const eventWords = ["交作业", "开考", "截止", "ddl", "交稿", "考试", "论文", "作业"];

  for (const [sentenceIndex, sentence] of sentences.entries()) {
    for (const match of sentence.matchAll(/(\d{1,2})天/g)) {
      const days = Number(match[1]);
      if (days > 99 || match.index === undefined) continue;
      const start = match.index;
      const end = start + match[0].length;
      const remainder = remainderWords
        .flatMap((word) => occurrences(sentence, word).map((index) => ({ word, index })))
        .find(({ word, index }) => rangeDistance(start, end, index, index + word.length) <= 8);
      const event = eventWords
        .flatMap((word) => occurrences(sentence, word).map((index) => ({ word, index })))
        .sort((a, b) =>
          rangeDistance(start, end, a.index, a.index + a.word.length) -
          rangeDistance(start, end, b.index, b.index + b.word.length),
        )
        .find(({ word, index }) => rangeDistance(start, end, index, index + word.length) <= 8);
      if (!remainder || !event) continue;

      const modifier = modifierForDeadline(days);
      const rule = RULE_BY_ID.get("deadline_remaining");
      if (!rule) continue;
      const rangeStart = Math.min(start, remainder.index, event.index);
      const rangeEnd = Math.max(end, remainder.index + remainder.word.length, event.index + event.word.length);
      candidates.push({
        rule,
        sentenceIndex,
        sentence,
        start: rangeStart,
        end: rangeEnd,
        basePoints: rule.points,
        eventModifier: modifier,
        intensityWanted: 0,
        intensityGranted: 0,
        afterTurn: followsTurn(sentence, rangeStart),
      });

      for (const candidate of candidates) {
        if (
          candidate.sentenceIndex === sentenceIndex &&
          candidate.rule.family === "deadline" &&
          candidate.rule.id !== "deadline_remaining" &&
          rangeDistance(rangeStart, rangeEnd, candidate.start, candidate.end) <= 8
        ) {
          candidate.eventModifier = Math.max(candidate.eventModifier, modifier);
        }
      }
    }
  }
}

function bindIntensifiers(candidates: Candidate[]) {
  const options = [
    ...strongIntensifiers.map((word) => ({ word, points: 6 })),
    ...normalIntensifiers.map((word) => ({ word, points: 3 })),
  ];
  const sentenceIndexes = [...new Set(candidates.map(({ sentenceIndex }) => sentenceIndex))];

  for (const sentenceIndex of sentenceIndexes) {
    const sentenceCandidates = candidates.filter(
      (candidate) => candidate.sentenceIndex === sentenceIndex,
    );
    const sentence = sentenceCandidates[0]?.sentence ?? "";
    for (const option of options) {
      for (const start of occurrences(sentence, option.word)) {
        const end = start + option.word.length;
        const target = sentenceCandidates
          .filter(
            (candidate) =>
              !rangesOverlap(start, end, candidate.start, candidate.end) &&
              rangeDistance(start, end, candidate.start, candidate.end) <= 4,
          )
          .sort((a, b) => {
            const distanceDifference =
              rangeDistance(start, end, a.start, a.end) -
              rangeDistance(start, end, b.start, b.end);
            if (distanceDifference !== 0) return distanceDifference;
            if (a.basePoints !== b.basePoints) return b.basePoints - a.basePoints;
            return (RULE_ORDER.get(a.rule.id) ?? 0) - (RULE_ORDER.get(b.rule.id) ?? 0);
          })[0];
        if (target) {
          target.intensityWanted = Math.max(target.intensityWanted, option.points);
        }
      }
    }
  }
}

function previewPoints(candidate: Candidate) {
  const subtotal = candidate.basePoints + candidate.eventModifier + candidate.intensityWanted;
  return candidate.afterTurn ? Math.round(subtotal * 1.25) : subtotal;
}

function finalPoints(candidate: Candidate) {
  const subtotal = candidate.basePoints + candidate.eventModifier + candidate.intensityGranted;
  return candidate.afterTurn ? Math.round(subtotal * 1.25) : subtotal;
}

function familyRank(candidate: Candidate) {
  const family = candidate.rule.family;
  if (!family) return Number.MAX_SAFE_INTEGER;
  return familyPriority[family].indexOf(candidate.rule.id);
}

function familyConflict(a: Candidate, b: Candidate) {
  if (!a.rule.family || a.rule.family !== b.rule.family) return false;
  if (a.sentenceIndex !== b.sentenceIndex) return false;
  if (["deadline", "sleep_debt"].includes(a.rule.family)) return true;
  if (a.rule.family === "work_time" && (a.duration || b.duration)) return true;
  return rangesOverlap(a.start, a.end, b.start, b.end);
}

function isBetterCandidate(a: Candidate, b: Candidate) {
  const pointsDifference = previewPoints(a) - previewPoints(b);
  if (pointsDifference !== 0) return pointsDifference > 0;
  const rankDifference = familyRank(a) - familyRank(b);
  if (rankDifference !== 0) return rankDifference < 0;
  const orderDifference = (RULE_ORDER.get(a.rule.id) ?? 0) - (RULE_ORDER.get(b.rule.id) ?? 0);
  if (orderDifference !== 0) return orderDifference < 0;
  return a.start < b.start;
}

function selectCandidates(candidates: Candidate[]) {
  const familyWinners = candidates.filter(
    (candidate) =>
      !candidates.some(
        (other) =>
          other !== candidate &&
          familyConflict(candidate, other) &&
          isBetterCandidate(other, candidate),
      ),
  );

  const byRule = new Map<string, Candidate>();
  for (const candidate of familyWinners) {
    const existing = byRule.get(candidate.rule.id);
    if (!existing || isBetterCandidate(candidate, existing)) {
      byRule.set(candidate.rule.id, candidate);
    }
  }

  const selected = [...byRule.values()].sort(
    (a, b) =>
      (RULE_ORDER.get(a.rule.id) ?? 0) - (RULE_ORDER.get(b.rule.id) ?? 0) ||
      a.sentenceIndex - b.sentenceIndex ||
      a.start - b.start,
  );

  const intensityUsed = emptyDimensions();
  for (const candidate of selected) {
    const remaining = Math.max(0, 8 - intensityUsed[candidate.rule.dimension]);
    candidate.intensityGranted = Math.min(candidate.intensityWanted, remaining);
    intensityUsed[candidate.rule.dimension] += candidate.intensityGranted;
  }

  return selected;
}

function evidenceLabel(candidate: Candidate) {
  if (candidate.rule.id === "meeting_load") {
    if ((candidate.duration ?? 0) >= 4) return "长时会议";
    if ((candidate.count ?? 0) >= 2) return "重复会议";
  }
  if (candidate.rule.id === "work_generic") {
    if ((candidate.duration ?? 0) >= 4) return "长时任务";
    if ((candidate.count ?? 0) >= 2) return "重复任务";
  }
  if (candidate.rule.id === "messages" && (candidate.count ?? 0) >= 2) {
    return "消息堆积";
  }
  return candidate.rule.label;
}

function recoveryPoints(sentences: string[]) {
  const categories = [
    { points: 10, patterns: ["完成了", "搞定了", "交完了"] },
    { points: 12, patterns: ["休息好了", "睡够了", "睡得很好"] },
    { points: 12, patterns: ["解决了", "顺利结束", "终于弄完"] },
    { points: 8, patterns: ["状态很好", "很开心", "轻松"] },
  ];
  let total = 0;

  for (const category of categories) {
    let found = false;
    for (const sentence of sentences) {
      for (const pattern of [...category.patterns].sort((a, b) => b.length - a.length)) {
        const start = sentence.indexOf(pattern);
        if (start >= 0 && !isNegated(sentence, pattern, start)) {
          found = true;
          break;
        }
      }
      if (found) break;
    }
    if (found) total += category.points;
  }

  return Math.min(28, total);
}

function scoreAssessment(
  normalized: ReturnType<typeof normalizeForAssessment>,
): ScoredAssessment {
  const sentences = normalized.sentenceText.split("|").filter(Boolean);
  const candidates = extractStaticCandidates(sentences);
  bindCountsAndDurations(candidates, sentences);
  bindDeadlineDays(candidates, sentences);
  bindIntensifiers(candidates);
  const selected = selectCandidates(candidates);
  const dimensions = emptyDimensions();
  const evidence: Evidence[] = [];

  for (const candidate of selected) {
    const remaining = Math.max(0, 36 - dimensions[candidate.rule.dimension]);
    const points = Math.min(finalPoints(candidate), remaining);
    if (points <= 0) continue;
    dimensions[candidate.rule.dimension] += points;
    evidence.push({
      id: candidate.rule.id,
      label: evidenceLabel(candidate),
      dimension: candidate.rule.dimension,
      points,
    });
  }

  const recovery = recoveryPoints(sentences);
  const active = DIMENSION_ORDER
    .map((dimension, index) => ({ dimension, index, points: dimensions[dimension] }))
    .filter(({ points }) => points > 0)
    .sort((a, b) => b.points - a.points || a.index - b.index);

  let score: number;
  if (active.length === 0) {
    score = recovery > 0 ? 8 : 22;
  } else {
    const d1 = active[0]?.points ?? 0;
    const d2 = active[1]?.points ?? 0;
    const d3 = active[2]?.points ?? 0;
    const breadth = active.length >= 3 ? 8 : active.length === 2 ? 4 : 0;
    const raw =
      12 +
      Math.floor(1.5 * d1) +
      Math.floor(0.75 * d2) +
      Math.floor(0.4 * d3) +
      breadth -
      recovery;
    score = Math.max(8, Math.min(96, raw));
  }

  const bestByLabel = new Map<string, Evidence>();
  for (const item of evidence) {
    const existing = bestByLabel.get(item.label);
    if (
      !existing ||
      item.points > existing.points ||
      (item.points === existing.points &&
        (RULE_ORDER.get(item.id) ?? 0) < (RULE_ORDER.get(existing.id) ?? 0))
    ) {
      bestByLabel.set(item.label, item);
    }
  }
  const reasons = [...bestByLabel.values()]
    .sort(
      (a, b) =>
        b.points - a.points ||
        (RULE_ORDER.get(a.id) ?? 0) - (RULE_ORDER.get(b.id) ?? 0),
    )
    .slice(0, 2)
    .map(({ label }) => label);

  return {
    input: normalized.input,
    stableText: normalized.stableText,
    score,
    dimensions,
    reasons:
      reasons.length > 0
        ? reasons
        : [recovery > 0 ? "未识别到明显压力" : "信息较少"],
    evidence,
    recovery,
  };
}

export function analyzeInput(input: string): AnalysisResult {
  if (hasSupportSignal(input)) return { kind: "support" };

  const normalized = normalizeForAssessment(input);
  return {
    kind: "scored",
    assessment: scoreAssessment(normalized),
  };
}
