import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import NavBar from "./components/NavBar";

const geist = Geist({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "FishFlow — Manajemen Stok Ikan",
  description: "Sistem manajemen inventori ikan berbasis FIFO",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className={geist.className}>
      <body className="min-h-screen bg-white text-gray-900 dark:bg-gray-950 dark:text-gray-100">
        <NavBar />
        <main className="max-w-lg mx-auto px-4 py-6 pb-24">
          {children}
        </main>
      </body>
    </html>
  );
}