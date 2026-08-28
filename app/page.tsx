"use client";

import { useEffect, useRef, useState } from "react";
import { analyzeInput } from "./lib/assessment";
import { exportReceipt, receiptFilename } from "./lib/export-receipt";
import {
  buildPrintSequence,
  printButtonLabel,
  printPhaseLabel,
  printScrollBehavior,
  type PrintPhase,
} from "./lib/print-motion";
import { buildReceipt, type ReceiptData } from "./lib/receipt";

const initialInput = "今天出来看了场雨";

const examples = [
  initialInput,
  "论文明天截止，还没开始",
  "睡了八小时，醒来还是累",
];

function initialReceipt() {
  const result = analyzeInput(initialInput);
  if (result.kind !== "scored") throw new Error("initial input must be printable");
  return buildReceipt(result.assessment);
}

function ReceiptCard({
  data,
  printPhase,
  hasPrinted,
  receiptRef,
}: {
  data: ReceiptData;
  printPhase: PrintPhase;
  hasPrinted: boolean;
  receiptRef: React.RefObject<HTMLElement | null>;
}) {
  const printing = printPhase !== "idle";

  return (
    <div
      className={`printer is-${printPhase}${printing ? " is-active" : ""}`}
      aria-live="polite"
      aria-busy={printing}
      aria-label={hasPrinted ? `精神小票，损耗 ${data.score} 分` : "精神小票打印机待机中"}
    >
      <div className="machine-face" aria-hidden="true" />
      <div className="machine-top" aria-hidden="true">
        <div className="machine-detail">
          <span>THERMAL RECEIPT PRINTER</span>
          <span className="ready-light">
            {printing ? printPhaseLabel(printPhase) : "READY"}
          </span>
        </div>
        <div className="printer-slot" />
      </div>

      {hasPrinted ? (
        <div className={`receipt-wrap is-${printPhase}`}>
          <div className="paper-window">
            <article className="receipt" ref={receiptRef}>
              <header className="receipt-head">
                <strong>今日精神小票</strong>
                <span>{data.dateLabel}</span>
              </header>

              <div className="receipt-status">
                <div className="status-copy">
                  <small>今日状态</small>
                  <strong>{data.status}</strong>
                </div>
                <div className="score">
                  {data.score}
                  <small>/100</small>
                </div>
              </div>

              <blockquote className="receipt-summary">“{data.input}”</blockquote>

              <div className="line-items">
                {data.items.map((item) => (
                  <div className="line-item" key={item.label}>
                    <span>{item.label}</span>
                    <span className="dots" aria-hidden="true">
                      ................................
                    </span>
                    <strong>{item.value}</strong>
                  </div>
                ))}
              </div>

              <p className="receipt-reasons">
                <span>主要损耗</span>
                <strong>{data.reasons.join(" + ")}</strong>
              </p>
              <p className="settlement">{data.settlement}</p>

              <footer className="receipt-footer">
                <span>{data.serial}</span>
                <span>{data.timeLabel}</span>
                <small>{data.footer}</small>
              </footer>
            </article>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function SupportCard({ onReturn }: { onReturn: () => void }) {
  return (
    <section className="support-card" role="alert">
      <span className="support-kicker">先暂停一下</span>
      <h2>这句话先不打印</h2>
      <p>
        如果你现在可能伤害自己，请不要独处，先远离可能伤害你的物品，立即联系能陪着你的人或当地紧急服务。
      </p>
      <p>你也可以拨打全国统一心理援助热线 12356。</p>
      <div className="support-actions">
        <a href="tel:12356">拨打 12356</a>
        <button type="button" onClick={onReturn}>
          返回修改
        </button>
      </div>
      <small>判断只在当前浏览器内完成，不记录、不上传。</small>
    </section>
  );
}

export default function Home() {
  const [input, setInput] = useState(initialInput);
  const [receipt, setReceipt] = useState<ReceiptData>(initialReceipt);
  const [analysisKind, setAnalysisKind] = useState<"scored" | "support">("scored");
  const [hasPrinted, setHasPrinted] = useState(false);
  const [printPhase, setPrintPhase] = useState<PrintPhase>("idle");
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const receiptRef = useRef<HTMLElement>(null);
  const outputRef = useRef<HTMLDivElement>(null);
  const printTimersRef = useRef<number[]>([]);
  const printing = printPhase !== "idle";
  const showActions = analysisKind === "scored" && hasPrinted && !printing;

  useEffect(() => {
    return () => {
      printTimersRef.current.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  function clearPrintTimers() {
    printTimersRef.current.forEach((timer) => window.clearTimeout(timer));
    printTimersRef.current = [];
  }

  function handleInputChange(value: string) {
    setInput(value);
    setSaveStatus("");
    if (analysisKind === "support") {
      setAnalysisKind("scored");
      setHasPrinted(false);
    }
  }

  function printReceipt() {
    if (printing) return;
    clearPrintTimers();
    setSaveStatus("");

    const result = analyzeInput(input);
    if (result.kind === "support") {
      setAnalysisKind("support");
      setHasPrinted(false);
      setPrintPhase("idle");
      return;
    }

    setAnalysisKind("scored");
    setReceipt(buildReceipt(result.assessment));
    setHasPrinted(true);

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const scrollBehavior = printScrollBehavior(
      window.matchMedia("(max-width: 880px)").matches,
      reducedMotion,
    );

    if (scrollBehavior) {
      inputRef.current?.blur();
      window.requestAnimationFrame(() => {
        outputRef.current?.scrollIntoView({
          behavior: scrollBehavior,
          block: "start",
        });
      });
    }
    for (const step of buildPrintSequence(reducedMotion)) {
      if (step.at === 0) {
        setPrintPhase(step.phase);
        continue;
      }
      const timer = window.setTimeout(() => setPrintPhase(step.phase), step.at);
      printTimersRef.current.push(timer);
    }
  }

  function returnToEdit() {
    setAnalysisKind("scored");
    setHasPrinted(false);
    window.requestAnimationFrame(() => inputRef.current?.focus());
  }

  async function saveReceipt() {
    if (saving || !hasPrinted) return;
    setSaving(true);
    setSaveStatus("");
    try {
      await exportReceipt(receiptRef.current, receiptFilename(receipt.serial));
      setSaveStatus("已保存到下载文件夹");
    } catch {
      setSaveStatus("保存失败，请直接截图保存");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#main" aria-label="今日精神小票首页">
          <span className="brand-mark" aria-hidden="true" />
          今日精神小票
        </a>
        <span className="privacy">内容只在本机处理</span>
      </header>

      <section className="workspace" id="main">
        <div className="intro">
          <h1>
            把今天，
            <br />
            打成一张票。
          </h1>
          <p className="lede">写下今天发生的事，看看它最后会被结算成什么状态。</p>

          <label className="field-label" htmlFor="today-input">
            <span>今天怎么了？</span>
            <span className="count">{input.length} / 60</span>
          </label>
          <div className="input-wrap">
            <textarea
              ref={inputRef}
              id="today-input"
              aria-describedby="local-hint"
              maxLength={60}
              rows={4}
              value={input}
              onChange={(event) => handleInputChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  printReceipt();
                }
              }}
              placeholder="一句话写下今天发生的事"
            />
          </div>

          <div className="suggestions" aria-label="输入示例">
            {examples.map((example) => (
              <button
                className="suggestion"
                type="button"
                key={example}
                onClick={() => handleInputChange(example)}
              >
                {example}
              </button>
            ))}
          </div>

          <button
            className={`primary is-${printPhase}`}
            type="button"
            onClick={printReceipt}
            disabled={printing}
          >
            <span>{printButtonLabel(printPhase, hasPrinted)}</span>
            <i aria-hidden="true">{printing ? "•••" : "↗"}</i>
          </button>
          <p className="hint" id="local-hint">
            约 4 秒出纸。结果仅供娱乐，不做心理诊断。
          </p>
        </div>

        <div className="object-stage" ref={outputRef}>
          {analysisKind === "support" ? (
            <SupportCard onReturn={returnToEdit} />
          ) : (
            <>
              <div className="object-shadow" aria-hidden="true" />
              <ReceiptCard
                data={receipt}
                printPhase={printPhase}
                hasPrinted={hasPrinted}
                receiptRef={receiptRef}
              />
              {showActions ? (
                <div className="result-actions">
                  <button
                    className="result-action save"
                    type="button"
                    onClick={saveReceipt}
                    disabled={saving}
                  >
                    {saving ? "正在保存" : "保存小票"}
                  </button>
                  <button
                    className="result-action"
                    type="button"
                    onClick={printReceipt}
                  >
                    重新打印
                  </button>
                </div>
              ) : null}
              <p className="save-status" role="status" aria-live="polite">
                {saveStatus}
              </p>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
