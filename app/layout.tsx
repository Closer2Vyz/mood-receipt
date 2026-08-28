import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "今日精神小票",
  description: "把今天发生的事，打成一张精神小票。",
  openGraph: {
    title: "今日精神小票",
    description: "输入一句今天发生的事，把今天打成一张可以保存的小票。",
    type: "website",
    locale: "zh_CN",
  },
  twitter: {
    card: "summary",
    title: "今日精神小票",
    description: "输入一句今天发生的事，把今天打成一张可以保存的小票。",
  },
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
