/** Fills an empty database with made-up people and requests, for trying the app. */
import { randomBytes } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { createUser, makeAdmin } from "../src/lib/accounts";
import { dataDir, db } from "../src/lib/db";
import { formatNaira } from "../src/lib/money";
import { createRequest } from "../src/lib/requests";
import { saveImage } from "../src/lib/uploads";

const SAMPLES = [
  { owner: "Amaka", title: "Second-term school fees", category: "School", issuer: "Example Primary School", lines: [["Tuition", 38000], ["Books", 7000]], reason: "My daughter has been sent home twice this term. I've saved for the uniform and need help with the fees." },
  { owner: "Tunde", title: "Generator repair for my barbershop", category: "Work tools", issuer: "Example Engine Works", lines: [["Carburettor", 16500], ["Labour", 6000]], reason: "Most of my customers come in the evening. Without light I close at six and lose the best hours." },
  { owner: "Halima", title: "Blood test and scan", category: "Health", issuer: "Example Diagnostics", lines: [["Full blood count", 8500], ["Ultrasound", 15000]], reason: "The doctor asked for these before my next visit and I can't start treatment until they're done." },
  { owner: "Chidi", title: "Textbooks for first year", category: "School", issuer: "Example Campus Bookshop", lines: [["Anatomy", 21000], ["Physiology", 18500]], reason: "I got into nursing school. The library has one copy of each and there are ninety of us." },
  { owner: "Amaka", title: "Prepaid meter units", category: "Utilities", issuer: "Example Electric", lines: [["Units", 14000], ["Service charge", 1000]], reason: "We've been buying small amounts daily. A month of units would let me plan for everything else." },
  { owner: "Tunde", title: "Balance on shop rent", category: "Rent", issuer: "Example Properties", lines: [["Rent balance", 85000]], reason: "I've paid most of the year. This last part is due soon and clears me until next December." },
] as { owner: string; title: string; category: string; issuer: string; lines: [string, number][]; reason: string }[];

function drawBill(issuer: string, lines: [string, number][]) {
  const total = lines.reduce((sum, [, naira]) => sum + naira, 0);
  const rows = [...lines, ["Total", total] as [string, number]].map(([label, naira], i) => {
    const y = 330 + i * 80;
    const weight = i === lines.length ? 700 : 400;
    return `<text x="80" y="${y}" font-weight="${weight}">${label}</text><text x="820" y="${y}" text-anchor="end" font-weight="${weight}">${formatNaira(naira * 100)}</text><path d="M80 ${y + 26}H820" stroke="#d9d2cc"/>`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900" font-family="Arial, DejaVu Sans, sans-serif" font-size="34" fill="#241d1a"><rect width="900" height="900" fill="#fbf9f6"/><text x="80" y="120" font-size="46" font-weight="700">${issuer}</text><text x="80" y="180" fill="#6b615b">Sample bill, not a real document</text><path d="M80 250H820" stroke="#241d1a" stroke-width="3"/>${rows.join("")}</svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

if (db().prepare("SELECT 1 FROM users").get()) {
  console.log("The database already has accounts, so nothing was changed.");
  process.exit(0);
}

const accounts: string[] = [];
async function account(name: string, role: "sponsor" | "requester") {
  const email = `${name.toLowerCase()}@example.com`;
  const password = randomBytes(9).toString("base64url");
  accounts.push(`${name} (${role})  ${email}  ${password}`);
  return createUser({ name, email, password, role });
}

const owners = new Map((await Promise.all(["Amaka", "Tunde", "Halima", "Chidi"].map((name) => account(name, "requester")))).map((user) => [user.name, user]));
await account("Sponsor", "sponsor");
const admin = await account("Admin", "sponsor");
makeAdmin(admin.email);

for (const { owner, issuer, lines, title, category, reason } of SAMPLES) {
  const amount = String(lines.reduce((sum, [, naira]) => sum + naira, 0));
  createRequest(owners.get(owner)!, { title, category, amount, reason }, { bill: await saveImage(await drawBill(issuer, lines)), photo: null });
}

const file = path.join(dataDir(), "demo-accounts.txt");
await fs.writeFile(file, `Demo accounts for this computer only\n\n${accounts.join("\n")}\n`);
console.log(`Added ${accounts.length} demo accounts and ${SAMPLES.length} requests.\nSign-in details are in ${file}`);
