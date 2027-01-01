/** A saved time, written for people. Older records saved words such as "Just now", which were never true later. */
export const when = (time: string) => (Number.isNaN(Date.parse(time)) ? "Earlier" : new Date(time).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }));
