export type SampleBill = { title: string; issuer: string; lines: [string, number][]; reason: string };

/** Made-up bills. Every place they appear is labelled as a sample. */
export const SAMPLES: SampleBill[] = [
  { title: "Exam registration", issuer: "Example Secondary School", lines: [["Registration", 18_000_00], ["Practical fee", 7_500_00]], reason: "Registration closes this month and I'm the first in my family to sit it." },
  { title: "Light for the shop", issuer: "Example Electric", lines: [["Meter units", 14_000_00], ["Service charge", 1_000_00]], reason: "My tailoring machines have been off since Monday. Orders are waiting." },
  { title: "New glasses", issuer: "Example Eye Clinic", lines: [["Lenses", 22_000_00], ["Frame", 9_000_00]], reason: "I drive for a living and mine broke last week." },
  { title: "Gen repair", issuer: "Example Engine Works", lines: [["Carburettor", 16_500_00], ["Labour", 6_000_00]], reason: "Customers come to my salon at night. No gen, no customers." },
];

export const totalOf = (bill: SampleBill) => bill.lines.reduce((sum, [, kobo]) => sum + kobo, 0);
