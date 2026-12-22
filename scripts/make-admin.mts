import { makeAdmin } from "../src/lib/accounts";

const email = process.argv[2];
if (!email) {
  console.error("Usage: npm run make-admin -- name@example.com");
  process.exit(1);
}
if (!makeAdmin(email)) {
  console.error("No account uses that email. Sign up in the app first.");
  process.exit(1);
}
console.log("Done. Reload the app and open Account, then Review reports.");
