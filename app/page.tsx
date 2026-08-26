"use client";

import { useRef, useState } from "react";
import {
  exportReceipt,
  receiptFilename,
} from "./lib/export-receipt";
import { generateReceipt, type ReceiptData } from "./lib/receipt";

const initialInput = "开了三场会，什么也没决定";

const examples = [
  initialInput,
  "论文还剩两天，我决定先整理桌面",
  "消息看见了，但真的不知道怎么回",
  "睡了八小时，醒来还是像没充上电",
];

function ReceiptCard({
  data,
  printing,
  receiptRef,
}: {
  data: ReceiptData;
  printing: boolean;
  receiptRef: React.RefObject<HTMLDivElement | null>;
}) {
  return (
    <div className="printer" aria-live="polite">
      <div className="printer-top" aria-hidden="true">
        <span className="printer-mark">MR–01</span>
        <span className="printer-light" />
      </div>
      <div className="printer-slot" aria-hidden="true" />
      <div className={`receipt-stage${printing ? " is-printing" : ""}`}>
        <div className="receipt" ref={receiptRef}>
          <div className="receipt-kicker">
            <span>MOOD RECEIPT</span>
            <span>{data.serial}</span>
          </div>

          <div className="receipt-title">
            <span className="receipt-star">✦</span>
            <div>
              <strong>今日精神小票</strong>
              <span>仅限本人查收</span>
            </div>
          </div>

          <div className="receipt-meta">
            <span>{data.dateLabel}</span>
            <span>{data.timeLabel}</span>
          </div>

          <blockquote>“{data.input}”</blockquote>

          <div className="receipt-items">
            <div className="receipt-items-head">
              <span>ITEM</span>
              <span>STATUS</span>
            </div>
            {data.items.map((item) => (
              <div className="receipt-item" key={item.label}>
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </div>
            ))}
          </div>

          <div className="receipt-total">
            <span>今日精神损耗</span>
            <strong>{data.score}%</strong>
          </div>

          <p className="settlement">{data.settlement}</p>

          <div className="barcode" aria-hidden="true" />
          <p className="receipt-footer">{data.footer}</p>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const [input, setInput] = useState(initialInput);
  const [receipt, setReceipt] = useState(() => generateReceipt(initialInput));
  const [printing, setPrinting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState("");
  const receiptRef = useRef<HTMLDivElement>(null);

  function printReceipt() {
    if (printing) return;
    setSaveStatus("");
    setPrinting(true);
    setReceipt(generateReceipt(input));
    window.setTimeout(() => setPrinting(false), 900);
  }

  async function saveReceipt() {
    if (saving) return;
    setSaving(true);
    setSaveStatus("");
    try {
      await exportReceipt(
        receiptRef.current,
        receiptFilename(receipt.serial),
      );
      setSaveStatus("已保存到下载文件夹");
    } catch {
      setSaveStatus("保存失败，请直接截图保存");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="site-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="今日精神小票首页">
          <span className="brand-glyph">M</span>
          <span>
            今日精神小票
            <small>MOOD RECEIPT</small>
          </span>
        </a>
        <span className="privacy-badge">
          <i /> 本地生成 · 不上传
        </span>
      </header>

      <section className="hero" id="top">
        <div className="intro">
          <p className="eyebrow">A TINY IDEA / 001</p>
          <h1>
            把今天的
            <br />
            精神状态，
            <br />
            <em>打印出来。</em>
          </h1>
          <p className="lede">
            有些疲惫很难解释。
            <br />
            那就让它先拥有一张正式凭证。
          </p>

          <div className="composer">
            <label htmlFor="mood-input">今天发生了什么？</label>
            <textarea
              id="mood-input"
              maxLength={60}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  printReceipt();
                }
              }}
              placeholder="例如：开了三场会，什么也没决定"
              rows={3}
            />
            <div className="composer-meta">
              <span>一句话就够了</span>
              <span>{input.length}/60</span>
            </div>
            <button
              className="print-button"
              type="button"
              onClick={printReceipt}
              disabled={printing}
            >
              <span>{printing ? "正在打印…" : "打印今日精神状态"}</span>
              <b aria-hidden="true">↗</b>
            </button>
          </div>

          <div className="example-list" aria-label="试试这些例子">
            <span className="example-label">不知道写什么？</span>
            {examples.map((example) => (
              <button
                type="button"
                key={example}
                onClick={() => setInput(example)}
              >
                {example}
              </button>
            ))}
          </div>
        </div>

        <div className="product-view">
          <div className="product-caption">
            <span>你的今日凭证</span>
            <span>LIVE PREVIEW</span>
          </div>
          <ReceiptCard
            data={receipt}
            printing={printing}
            receiptRef={receiptRef}
          />
          <div className="product-actions">
            <button
              className="save-button"
              type="button"
              onClick={saveReceipt}
              disabled={saving || printing}
            >
              {saving ? "正在保存…" : "保存这张小票"}
            </button>
            <button
              className="again-button"
              type="button"
              onClick={printReceipt}
              disabled={printing}
            >
              再打印一次
            </button>
          </div>
          <p className="save-status" role="status" aria-live="polite">
            {saveStatus}
          </p>
          <p className="product-note">
            不分析你，只负责把今天打印得像回事。
          </p>
        </div>
      </section>

      <footer className="footer">
        <span>NO LOGIN</span>
        <span>NO CLOUD</span>
        <span>NO THERAPY</span>
        <span>JUST A RECEIPT</span>
      </footer>
    </main>
  );
}
