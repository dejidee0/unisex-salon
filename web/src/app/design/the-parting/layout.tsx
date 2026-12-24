import { Fira_Sans, Fira_Sans_Extra_Condensed } from "next/font/google";
import { PreviewNote } from "@/design/PreviewNote";

const display = Fira_Sans_Extra_Condensed({ subsets: ["latin"], weight: "600", variable: "--face-display" });
const text = Fira_Sans({ subsets: ["latin"], weight: ["400", "500"], variable: "--face-text" });

export default function Layout({ children }: LayoutProps<"/design/the-parting">) {
  return (
    <div className={`${display.variable} ${text.variable} font-text`}>
      <PreviewNote />
      {children}
    </div>
  );
}
