import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BRIK'Z - 네온 벽돌깨기",
  description: "리듬 연동 + 연쇄 폭발 + 캐릭터 시스템 벽돌깨기 게임",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className="h-full">
      <body className="min-h-full flex flex-col bg-[#0A0A1A] text-white">
        {children}
      </body>
    </html>
  );
}
