export const CATEGORIES = ["School", "Health", "Rent", "Utilities", "Food", "Work tools", "Family", "Other"] as const;
export type Category = (typeof CATEGORIES)[number];

export const MIN_REQUEST_KOBO = 500_00;
export const MAX_REQUEST_KOBO = 5_000_000_00;
export const MIN_PART_KOBO = 100_00;
export const REPORTS_TO_HIDE = 3;
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const MAX_MESSAGE_LENGTH = 1000;

export const REPORT_REASONS = ["The bill looks fake", "Asking for money outside the app", "Offensive or unsafe", "Something else"] as const;
