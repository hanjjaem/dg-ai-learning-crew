import type { Metadata, Viewport } from "next";
import "./globals.css";

const SITE_URL = "https://dg-ai-challenge.vercel.app";
const SITE_NAME = "AI 러닝크루 2기 프롬프트 허브";
const DESCRIPTION =
  "부산 동구 AI 러닝크루 2기의 프롬프트 지식 허브. 매일 하나의 프롬프트를 나누고, 출석과 연속 참여 기록을 한눈에 확인합니다.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "AI 러닝크루 2기 · 프롬프트 허브",
    template: "%s · AI 러닝크루 2기",
  },
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    "AI 러닝크루",
    "부산 동구",
    "프롬프트",
    "ChatGPT",
    "Claude",
    "업무 자동화",
    "지식 허브",
  ],
  authors: [{ name: "부산 동구 AI 러닝크루 2기" }],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: "AI 러닝크루 2기 · 프롬프트 허브",
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary",
    title: "AI 러닝크루 2기 · 프롬프트 허브",
    description: DESCRIPTION,
  },
  robots: { index: true, follow: true },
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#fafafa",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className="h-full antialiased">
      <head>
        {/* Pretendard 한국어 웹폰트 (jsDelivr) */}
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          crossOrigin="anonymous"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css"
        />
      </head>
      <body className="min-h-full bg-canvas text-ink font-sans">{children}</body>
    </html>
  );
}
