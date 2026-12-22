import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import ThemeToggle from "@/components/common/ThemeToggle";
import DataFreshness from "@/components/common/DataFreshness";
import Navigation from "@/components/common/Navigation";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "HJKS 停止情報ビューア",
  description: "発電所の停止情報を閲覧するためのビューア",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ja"
      className={`${geistSans.variable} h-full`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('theme');if(t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme:dark)').matches)){document.documentElement.classList.add('dark')}}catch(e){}})()`,
          }}
        />
      </head>
      <body className="flex min-h-full flex-col bg-canvas font-sans text-ink antialiased">
        <header className="sticky top-0 z-30 border-b border-line bg-surface">
          <div className="mx-auto flex h-14 max-w-[1400px] items-center gap-3 px-4 sm:gap-6 sm:px-6">
            <Link href="/" className="flex shrink-0 items-baseline gap-1.5 whitespace-nowrap">
              <span className="text-base font-bold tracking-tight">HJKS</span>
              <span className="hidden text-sm sm:inline">停止情報ビューア</span>
            </Link>
            <Navigation />
            <div className="ml-auto flex items-center gap-3">
              <DataFreshness className="hidden md:block" />
              <ThemeToggle />
            </div>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="border-t border-line">
          <div className="mx-auto max-w-[1400px] space-y-1 px-4 py-6 text-xs leading-relaxed text-muted sm:px-6">
            <DataFreshness className="md:hidden" />
            <p>
              出典:{" "}
              <a
                href="https://hjks.jepx.or.jp/hjks/outages"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 hover:text-ink"
              >
                発電情報公開システム（HJKS）
              </a>
            </p>
            <p className="max-w-4xl">
              本サイトの情報は参考目的で提供しており、正確性・完全性を保証するものではありません。
              データの取得・加工過程で誤りが生じる可能性があります。本サイトの情報に基づく判断・行動について、作成者は一切の責任を負いません。
            </p>
            <p>&copy; {new Date().getFullYear()} hama-jp</p>
          </div>
        </footer>
      </body>
    </html>
  );
}