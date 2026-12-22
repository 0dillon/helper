import { createUser, type User } from "../src/lib/accounts";
import { createRequest } from "../src/lib/requests";

let count = 0;
export const newUser = (name = "Test Person", role = "sponsor"): Promise<User> =>
  createUser({ name, role, email: `user${++count}@example.com`, password: "correct horse" });

export const requestInput = { title: "Exam fees", category: "School", amount: "10,000", reason: "My exam registration closes soon and I am short." };
export const newRequest = (owner: User, amount = requestInput.amount) =>
  createRequest(owner, { ...requestInput, amount }, { bill: "bill.webp", photo: null });

export const newKey = () => `key-${String(++count).padStart(20, "0")}`;
