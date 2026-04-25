import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { themeScript } from "@/lib/theme";
import { Navbar } from "@/components/Navbar";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PontoCego",
  description: "Rede anonima para profissionais compartilharem bastidores, inteligencia de mercado e sinais do setor.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{ __html: themeScript }}
          suppressHydrationWarning
        />
      </head>
      <body className="min-h-full flex flex-col text-text-primary">
        <Navbar />
        <div className="app-canvas relative flex-1 px-3 pb-8 pt-4 sm:px-4 sm:pb-10 sm:pt-5">
          <div className="mx-auto w-full max-w-[720px]">
            {children}
          </div>
        </div>
      </body>
    </html>
  );
}
