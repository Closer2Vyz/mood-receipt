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
  settlement: string;
  footer: string;
};

type Scenario = {
  keywords: string[];
  items: Array<[string, string[]]>;
  settlements: string[];
};

const scenarios: Scenario[] = [
  {
    keywords: ["会", "加班", "老板", "工作", "上班", "班味"],
    items: [
      ["无效开会", ["3 次", "循环播放", "占用 2.5h"]],
      ["强装镇定", ["8 小时", "持续在线", "熟练度 99%"]],
      ["剩余电量", ["12%", "勉强开机", "请勿打扰"]],
    ],
    settlements: ["应报销：一个不被 @ 的晚上"],
  },
  {
    keywords: ["考试", "作业", "论文", "学习", "ddl", "截止"],
    items: [
      ["知识入账", ["0.7 页", "正在加载", "稍后到账"]],
      ["截止日期", ["正在靠近", "贴脸提醒", "拒绝查看"]],
      ["自我安慰", ["先睡再说", "明天一定", "还能抢救"]],
    ],
    settlements: ["应报销：一次无负担的早睡", "建议补偿：半天合法发呆"],
  },
  {
    keywords: ["消息", "回复", "社交", "聊天", "已读"],
    items: [
      ["消息未回", ["7 条", "稍后处理", "精神离线"]],
      ["礼貌微笑", ["已透支", "自动续费", "库存不足"]],
      ["独处余额", ["急需充值", "剩余 5%", "等待到账"]],
    ],
    settlements: ["应报销：两个小时的绝对安静", "建议补偿：今晚不用解释"],
  },
  {
    keywords: ["累", "困", "睡", "疲惫", "没精神", "充电"],
    items: [
      ["清醒时长", ["勉强维持", "已超预算", "读取失败"]],
      ["灵魂在线", ["2%", "偶尔闪烁", "暂无响应"]],
      ["休息欠款", ["严重逾期", "待补 8h", "利息上涨"]],
    ],
    settlements: ["应报销：一觉睡到自然醒", "建议补偿：关闭所有闹钟"],
  },
];

const fallbackScenario: Scenario = {
  keywords: [],
  items: [
    ["今日情绪", ["成分复杂", "暂未命名", "轻微超载"]],
    ["正常营业", ["表面上", "低功耗模式", "间歇在线"]],
    ["快乐余额", ["等待到账", "库存盘点中", "仍有一点"]],
  ],
  settlements: ["应报销：一件不用解释的小事", "建议补偿：今晚对自己好一点"],
};

function hashText(text: string) {
  return [...text].reduce(
    (value, character) =>
      (value * 31 + character.charCodeAt(0)) >>> 0,
    17,
  );
}

function pick<T>(values: T[], hash: number, offset: number) {
  return values[(hash + offset) % values.length];
}

export function generateReceipt(
  input: string,
  date = new Date(),
): ReceiptData {
  const clean = input.trim().slice(0, 60) || "今天说不上来";
  const normalized = clean.toLowerCase();
  const hash = hashText(clean);
  const scenario =
    scenarios.find((entry) =>
      entry.keywords.some((word) => normalized.includes(word)),
    ) ?? fallbackScenario;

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
    input: clean,
    items: scenario.items.map(([label, values], index) => ({
      label,
      value: pick(values, hash, index * 13),
    })),
    score: 40 + (hash % 60),
    settlement: pick(scenario.settlements, hash, 29),
    footer: "本小票不具备报销效力，但你的疲惫有效。",
  };
}
