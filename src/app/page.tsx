import Link from "next/link";
import { SampleDeck } from "@/components/deck/SampleDeck";
import { currentUser } from "@/lib/auth";

const ANSWERS = [
  ["Left to skip", "It leaves your deck. You can undo it."],
  ["Up to fund part", "Give any amount from ₦100. Others can add the rest."],
  ["Right to pay in full", "Cover whatever is still left on the bill."],
];

const FACTS = [
  ["Is real money moving?", "No. This version is a demo, and paying is pretend."],
  ["Who checks the bills?", "Requests go live straight away. Three reports hide one until an admin has looked."],
  ["Who sees my bill?", "Anyone signed in. Cover account numbers, addresses and phone numbers first."],
  ["What if it's only partly funded?", "It stays open with no deadline until it's covered or you close it."],
];

export default async function LandingPage() {
  const user = await currentUser();
  return (
    <>
      <div className="desk overflow-x-clip">
        <header className="container flex items-center justify-between py-4">
          <span className="text-xl font-semibold tracking-display">Helper</span>
          <Link href={user ? "/discover" : "/sign-in"} className="btn btn--card">{user ? "Open Helper" : "Sign in"}</Link>
        </header>
        <main id="main" className="container grid items-center gap-10 pt-6 pb-20 lg:min-h-[40rem] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:pb-24">
          <div className="grid gap-5">
            <h1>Got a bill? Someone might cover it.</h1>
            <p className="lead">Post it with your reason. Sponsors swipe through and pay.</p>
            <div className="flex flex-wrap gap-3">
              <Link href="/sign-up?role=requester" className="btn btn--ink">Get sponsored</Link>
              <Link href="/sign-up?role=sponsor" className="btn btn--card">Sponsor someone</Link>
            </div>
            <p className="help">Demo version: no real money moves.</p>
          </div>
          <SampleDeck />
        </main>
      </div>

      <section className="container grid gap-10 py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <h2>Three ways to answer a card</h2>
        <dl className="rows m-0">
          {ANSWERS.map(([term, detail]) => (
            <div key={term} className="grid gap-1 py-5 first:pt-0 sm:grid-cols-2">
              <dt className="text-lg font-semibold">{term}</dt>
              <dd className="m-0">{detail}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="desk">
        <div className="container grid items-center gap-10 py-20 lg:grid-cols-2">
          <div className="grid gap-4">
            <h2>Give quietly, or say hello</h2>
            <p className="lead">You stay anonymous. If you&apos;d like to be thanked, open a chat after you give.</p>
          </div>
          <figure className="stock m-0 max-w-md rotate-2 p-7">
            <blockquote className="m-0 text-xl leading-snug">The machines are running again. I finished Mama Tobi&apos;s order last night. Thank you.</blockquote>
            <figcaption className="help mt-5">A sample thank-you message</figcaption>
          </figure>
        </div>
      </section>

      <section className="container grid gap-10 py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <h2>Before you join</h2>
        <dl className="rows m-0">
          {FACTS.map(([question, answer]) => (
            <div key={question} className="grid gap-1 py-5 first:pt-0 sm:grid-cols-2">
              <dt className="font-semibold">{question}</dt>
              <dd className="m-0">{answer}</dd>
            </div>
          ))}
        </dl>
      </section>

      <footer className="container flex flex-wrap items-center justify-between gap-4 border-t border-rule py-8">
        <span className="font-semibold">Helper</span>
        <Link href="/sign-up" className="link">Create an account</Link>
      </footer>
    </>
  );
}
