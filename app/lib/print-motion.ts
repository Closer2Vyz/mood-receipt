export type PrintPhase =
  | "idle"
  | "warming"
  | "feeding"
  | "settling"
  | "complete";

export type PrintStep = {
  phase: PrintPhase;
  at: number;
};

const standardSequence: PrintStep[] = [
  { phase: "warming", at: 0 },
  { phase: "feeding", at: 300 },
  { phase: "settling", at: 2700 },
  { phase: "complete", at: 3050 },
  { phase: "idle", at: 3700 },
];

const reducedSequence: PrintStep[] = [
  { phase: "complete", at: 0 },
  { phase: "idle", at: 180 },
];

export function buildPrintSequence(reducedMotion: boolean) {
  return reducedMotion ? reducedSequence : standardSequence;
}

export function printPhaseLabel(phase: PrintPhase) {
  const labels: Record<PrintPhase, string> = {
    idle: "打印今日精神状态",
    warming: "机器预热中…",
    feeding: "正在打印…",
    settling: "正在出纸…",
    complete: "打印完成",
  };

  return labels[phase];
}

export function printButtonLabel(phase: PrintPhase, hasPrinted: boolean) {
  if (phase === "idle") return hasPrinted ? "再打印一次" : "开始打印";

  const labels: Record<Exclude<PrintPhase, "idle">, string> = {
    warming: "机器预热",
    feeding: "正在打印",
    settling: "正在出纸",
    complete: "打印完成",
  };

  return labels[phase];
}

export function printScrollBehavior(
  isMobile: boolean,
  reducedMotion: boolean,
): "smooth" | "auto" | null {
  if (!isMobile) return null;
  return reducedMotion ? "auto" : "smooth";
}
