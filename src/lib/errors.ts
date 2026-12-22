/** An error whose message is safe and useful to show to the person using the app. */
export class AppError extends Error {}

export type FormState = { error?: string; ok?: boolean };

export function toFormState(error: unknown): FormState {
  if (error instanceof AppError) return { error: error.message };
  console.error(error);
  return { error: "Something went wrong on our side. Please try again." };
}
