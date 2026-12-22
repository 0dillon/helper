const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Lagos time is always UTC+1. Done by hand so the server and every browser print the same text. */
const lagos = (at: number) => new Date(at + 60 * 60 * 1000);

export const formatDay = (at: number) => `${lagos(at).getUTCDate()} ${MONTHS[lagos(at).getUTCMonth()]}`;
export const formatTime = (at: number) => lagos(at).toISOString().slice(11, 16);
