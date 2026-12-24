import { Fira_Sans, Noto_Serif_Display } from "next/font/google";
import { PreviewNote } from "@/design/PreviewNote";

const display = Noto_Serif_Display({ subsets: ["latin"], axes: ["wdth"], variable: "--face-display" });
const text = Fira_Sans({ subsets: ["latin"], weight: ["400", "500"], variable: "--face-text" });

export default function Layout({ children }: LayoutProps<"/design/one-light">) {
  return (
    <div className={`${display.variable} ${text.variable} font-text`}>
      <PreviewNote />
      {children}
    </div>
  );
}
