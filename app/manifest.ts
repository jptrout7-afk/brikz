import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "JARVIS — 개인 AI 비서",
    short_name: "JARVIS",
    description: "폰에서 바로 부르는 나만의 AI 비서",
    start_url: "/jarvis",
    scope: "/jarvis",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0A0A1A",
    theme_color: "#0A0A1A",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
