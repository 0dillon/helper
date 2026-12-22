import { fundRequest } from "../src/lib/payments";
import type { User } from "../src/lib/accounts";

const [userId, requestId, startAt] = process.argv.slice(2);
while (Date.now() < Number(startAt)); // line every process up on the same moment
let given = 0;
for (let i = 0; i < 40; i++) {
  try {
    fundRequest({ id: userId } as User, { requestId, kind: "part", amountKobo: 30_000, idempotencyKey: `race-${userId}-${i}`.slice(0, 64) });
    given++;
  } catch (error) {
    if (!/is left|funded this in full/.test((error as Error).message)) throw error;
  }
}
console.log(given);
