import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Staff Feedback and Complaint Management",
  description: "Transparent internal platform for staff complaints, polls, and impact tracking"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-body min-h-screen">{children}</body>
    </html>
  );
}
