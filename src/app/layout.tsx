import type { Metadata, Viewport } from "next";
import { Instrument_Sans } from "next/font/google";
import "./globals.css";

const instrumentSans = Instrument_Sans({
  variable: "--font-instrument-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "SOOMOO | Everyday layers. Elevated.",
  description: "Jackets, coats and hoodies by SOOMOO. Everyday layers, elevated.",
};

export const viewport: Viewport = {
  themeColor: "#e2d5c4",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${instrumentSans.variable} antialiased`}>
      {/* Browser extensions add attributes to <body> before React loads. */}
      <body className="bg-studio text-ink" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
