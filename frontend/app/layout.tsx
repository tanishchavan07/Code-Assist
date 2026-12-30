import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Code Assist",
  description: "AI-powered code analysis and quality assistance",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
