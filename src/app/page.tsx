import { ArrowRight, Plus } from "lucide-react";
import Link from "next/link";
import { GiveAny } from "@/components/landing/GiveAny";
import { HeroDeck } from "@/components/landing/HeroDeck";
import { Ribbon } from "@/components/landing/Ribbon";
import { Story } from "@/components/landing/Story";
import { Stretch } from "@/components/motion/Stretch";
import { currentUser } from "@/lib/auth";

const FACTS = [
  ["Is real money moving?", "Not yet. This version is a demo, and paying is pretend."],
  ["Who checks the bills?", "Requests go live straight away. Three reports hide one until an admin has looked at it."],
  ["Who sees my bill?", "Anyone signed in. Cover account numbers, addresses and phone numbers before you post."],
  ["Will they know it's me?", "Not unless you want them to. Sponsors stay anonymous until they open a chat."],
  ["What if it's only partly paid?", "It stays open with no deadline, until it's covered or you close it."],
];

export default async function LandingPage() {
  const user = await currentUser();
  return (
    <div className="on-danfo overflow-x-clip">
      <header className="container flex items-center justify-between py-4">
        <Link href="/" className="wordmark text-3xl">Helper</Link>
        <Link href={user ? "/discover" : "/sign-in"} className="btn btn--card">{user ? "Open Helper" : "Sign in"}</Link>
      </header>
      <main id="main">
        <section className="container grid items-center gap-12 pt-4 pb-20 lg:min-h-[calc(100dvh-5rem)] lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-16 lg:pt-0 lg:pb-16">
          <div>
            <Stretch
              as="h1"
              className="text-[clamp(4.4rem,22vw,8.5rem)] leading-[0.84] lg:text-[clamp(7rem,12.2vw,11.5rem)]"
              lines={[{ text: "Somebody,", stretch: 62 }, { text: "pick this", stretch: 76 }, { text: "bill, abeg.", stretch: 72 }]}
            />
            <p className="mt-6 max-w-[34ch] text-lg leading-snug font-medium sm:text-xl">Post what you need paid. A sponsor swipes, pays, and you say thank you.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/sign-up?role=requester" className="btn btn--big btn--ink">Post a bill<ArrowRight size={20} className="nudge-x" aria-hidden /></Link>
              <Link href="/sign-up?role=sponsor" className="btn btn--big btn--card">Pick a bill</Link>
            </div>
            <p className="help mt-4">Demo version: no real money moves.</p>
          </div>
          <HeroDeck />
        </section>
        <Ribbon />
        <div className="-mt-6"><Story /></div>
        <GiveAny />
        <section className="bg-paper">
          <div className="container grid gap-10 py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:py-32">
            <h2>Before you enter</h2>
            <div className="border-b-2 border-ink">
              {FACTS.map(([question, answer]) => (
                <details key={question} name="facts" className="ask">
                  <summary className="display flex items-center justify-between gap-4 py-5 text-xl [font-stretch:84%] sm:text-2xl">{question}<Plus size={28} aria-hidden /></summary>
                  <p className="pb-6 sm:text-lg">{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
        <nav aria-label="Get started" className="flex flex-col md:h-[30rem] md:flex-row">
          <Link href="/sign-up?role=requester" className="door flex min-h-64 flex-col justify-between overflow-hidden bg-danfo p-6 no-underline sm:p-10">
            <span className="display text-6xl whitespace-nowrap lg:text-8xl">I get<br />bill</span>
            <span className="flex items-center gap-2 font-semibold">Post it <ArrowRight size={20} aria-hidden /></span>
          </Link>
          <Link href="/sign-up?role=sponsor" className="door flex min-h-64 flex-col justify-between overflow-hidden bg-give p-6 text-paper no-underline sm:p-10">
            <span className="display text-6xl whitespace-nowrap lg:text-8xl">I go<br />pick am</span>
            <span className="flex items-center gap-2 font-semibold">Start swiping <ArrowRight size={20} aria-hidden /></span>
          </Link>
        </nav>
      </main>
      <footer className="overflow-hidden bg-ink text-danfo">
        <div className="container py-12">
          <Stretch className="text-[clamp(5rem,27vw,24rem)] leading-[0.8]" lines={[{ text: "Helper", stretch: 90 }]} />
        </div>
      </footer>
    </div>
  );
}
