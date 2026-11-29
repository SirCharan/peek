import type { Metadata } from "next";
import { Atkinson_Hyperlegible_Next, Gochi_Hand } from "next/font/google";
import PupScene from "@/components/PupScene";
import "./pup.css";

// Temporary route: the pup on its own, for judging the direction before the page is rebuilt.
const hand = Gochi_Hand({ weight: "400", subsets: ["latin"], variable: "--font-hand", display: "swap" });
const plain = Atkinson_Hyperlegible_Next({ subsets: ["latin"], variable: "--font-plain", display: "swap" });

export const metadata: Metadata = {
  title: "Peek: the pup",
  robots: { index: false, follow: false },
};

export default function PupPage() {
  return (
    <div className={`bp-root ${hand.variable} ${plain.variable}`}>
      <PupScene />
    </div>
  );
}
