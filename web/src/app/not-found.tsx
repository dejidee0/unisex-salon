import { Header } from "@/ui/Header";
import { ArrowIcon } from "@/ui/icons";
import { GoldLink, Page, TextLink } from "@/ui/parts";

export default function NotFound() {
  return (
    <>
      <Header />
      <Page>
        <div className="flex min-h-[70svh] flex-col justify-center">
          <h1 className="display text-[17vw] md:text-[9vw]">That page has been cut.</h1>
          <p className="mt-5 max-w-[40ch] text-quiet">The link is old or mistyped. Your bookings are not affected.</p>
          <div className="mt-6 flex items-center gap-7"><GoldLink href="/">Go home <ArrowIcon /></GoldLink><TextLink href="/styles">See styles</TextLink></div>
        </div>
      </Page>
    </>
  );
}
