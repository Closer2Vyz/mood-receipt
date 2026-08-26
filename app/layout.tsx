import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "今日精神小票",
  description: "把今天的精神状态，打印出来。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
