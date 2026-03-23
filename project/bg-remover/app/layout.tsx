import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "图片去背景工具",
  description: "简单、快速、高质量的在线图片去背景服务",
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
