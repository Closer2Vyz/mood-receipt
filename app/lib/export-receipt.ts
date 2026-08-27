import { toPng } from "html-to-image";

export function receiptFilename(serial: string) {
  const safeSerial = serial.replace(/[^0-9]/g, "") || "receipt";
  return `今日精神小票-${safeSerial}.png`;
}

export async function exportReceipt(
  node: HTMLElement | null,
  filename: string,
) {
  if (!node) {
    throw new Error("Receipt is not ready for export.");
  }

  const dataUrl = await toPng(node, {
    pixelRatio: 2,
    cacheBust: true,
    backgroundColor: "#fffefb",
  });
  const link = document.createElement("a");
  link.download = filename;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  link.remove();
}
