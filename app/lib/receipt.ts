import {
  DIMENSION_ORDER,
  type DimensionId,
  type ScoredAssessment,
} from "./assessment";

export type ReceiptItem = {
  label: string;
  value: string;
};

export type ReceiptData = {
  serial: string;
  dateLabel: string;
  timeLabel: string;
  input: string;
  items: ReceiptItem[];
  score: number;
  status: string;
  summary: string;
  reasons: string[];
  settlement: string;
  footer: string;
};

const dimensionLabels: Record<DimensionId, string> = {
  workload: "任务负荷",
  urgency: "时间压力",
  fatigue: "身体电量",
  social: "社交余额",
  frustration: "有效进度",
  emotion: "情绪负荷",
};

const statusPools: Record<DimensionId, Array<[string, string]>> = {
  workload: [
    ["轻量运行", "少量占用"],
    ["持续占用", "队列增加"],
    ["队列堆积", "多线程超载"],
    ["接近满载", "拒绝追加"],
  ],
  urgency: [
    ["尚有余量", "时钟正常"],
    ["正在靠近", "开始催促"],
    ["贴脸提醒", "倒计时加速"],
    ["红线预警", "现在就要"],
  ],
  fatigue: [
    ["尚可开机", "电量平稳"],
    ["低功耗模式", "需要充电"],
    ["电量告急", "勉强在线"],
    ["仅剩应急电量", "接近停机"],
  ],
  social: [
    ["库存充足", "正常接收"],
    ["缓慢扣款", "回复降速"],
    ["库存不足", "等待静音"],
    ["账户透支", "拒绝新消息"],
  ],
  frustration: [
    ["仍在推进", "损耗可控"],
    ["推进缓慢", "部分空转"],
    ["大面积空转", "结果待到账"],
    ["本轮近乎白做", "产出读取失败"],
  ],
  emotion: [
    ["基本平稳", "轻微波动"],
    ["后台占用", "偶尔弹窗"],
    ["持续占用", "难以忽略"],
    ["接近满载", "请勿追加刺激"],
  ],
};

const settlementPools: Record<DimensionId | "neutral", [string, string]> = {
  workload: ["应报销：一段不被安排的时间", "建议补偿：今晚停止接收新任务"],
  urgency: ["应报销：一次不看倒计时的休息", "建议补偿：给今天留一点缓冲"],
  fatigue: ["应报销：一觉睡到自然醒", "建议补偿：今晚早点结束营业"],
  social: ["应报销：两个小时的绝对安静", "建议补偿：今晚不用解释"],
  frustration: ["应报销：一次真正有结果的努力", "建议补偿：暂停无效返工"],
  emotion: ["应报销：一件不用解释的小事", "建议补偿：给今天留一点空白"],
  neutral: ["建议补偿：今晚对自己好一点", "应报销：一段无安排时间"],
};

function stableHash(text: string) {
  let hash = 2166136261;
  for (const character of text) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function scoreStatus(score: number) {
  if (score <= 24) return "轻量运行";
  if (score <= 44) return "低功耗";
  if (score <= 69) return "勉强在线";
  return "请勿追加任务";
}

function severityBand(points: number) {
  if (points <= 9) return 0;
  if (points <= 18) return 1;
  if (points <= 27) return 2;
  return 3;
}

function activeDimensions(assessment: ScoredAssessment) {
  return DIMENSION_ORDER
    .map((dimension, index) => ({
      dimension,
      index,
      points: assessment.dimensions[dimension],
    }))
    .filter(({ points }) => points > 0);
}

function receiptItems(assessment: ScoredAssessment, hash: number) {
  const active = activeDimensions(assessment);
  const selected = [...active]
    .sort((a, b) => b.points - a.points || a.index - b.index)
    .slice(0, 3)
    .sort((a, b) => a.index - b.index);
  const items: ReceiptItem[] = selected.map(({ dimension, index, points }) => {
    const band = severityBand(points);
    const options = statusPools[dimension][band];
    return {
      label: dimensionLabels[dimension],
      value: options[(hash + index * 17 + band * 7) % 2],
    };
  });
  const status = scoreStatus(assessment.score);

  if (selected.length === 0) {
    return [
      {
        label: "正常营业",
        value: assessment.recovery > 0 ? "状态在线" : "信息有限",
      },
      { label: "恢复余额", value: `${Math.max(4, 100 - assessment.score)}%` },
      { label: "今日模式", value: status },
    ];
  }
  if (selected.length === 1) {
    items.push(
      { label: "恢复余额", value: `${Math.max(4, 100 - assessment.score)}%` },
      { label: "今日模式", value: status },
    );
  } else if (selected.length === 2) {
    items.push({ label: "今日模式", value: status });
  }
  return items;
}

export function buildReceipt(
  assessment: ScoredAssessment,
  date = new Date(),
): ReceiptData {
  const hash = stableHash(assessment.stableText);
  const active = activeDimensions(assessment).sort(
    (a, b) => b.points - a.points || a.index - b.index,
  );
  const settlementKey = active[0]?.dimension ?? "neutral";

  return {
    serial: `NO.${String(hash % 1_000_000).padStart(6, "0")}`,
    dateLabel: new Intl.DateTimeFormat("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      timeZone: "Asia/Shanghai",
    }).format(date),
    timeLabel: new Intl.DateTimeFormat("zh-CN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "Asia/Shanghai",
    }).format(date),
    input: assessment.input,
    items: receiptItems(assessment, hash),
    score: assessment.score,
    status: scoreStatus(assessment.score),
    summary: `主要损耗：${assessment.reasons.join(" + ")}`,
    reasons: [...assessment.reasons],
    settlement: settlementPools[settlementKey][(hash + 29) % 2],
    footer: "本小票不具备报销效力，但你的疲惫有效。",
  };
}
