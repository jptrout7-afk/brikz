import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "JARVIS — 개인 AI 비서",
  description: "폰에서 바로 부르는 나만의 AI 비서. 검색·메모·시간 확인을 도와줍니다.",
  appleWebApp: {
    capable: true,
    title: "JARVIS",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  themeColor: "#0A0A1A",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function JarvisLayout({ children }: { children: React.ReactNode }) {
  return children;
}
