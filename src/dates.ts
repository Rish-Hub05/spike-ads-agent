const DAY = 86_400_000;
const parse = (d: string) => Date.parse(`${d}T00:00:00Z`);
const format = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export const isDate = (d: string) => {
  const ms = /^\d{4}-\d{2}-\d{2}$/.test(d) ? parse(d) : NaN;
  return !Number.isNaN(ms) && format(ms) === d;
};
export const addDays = (d: string, n: number) => format(parse(d) + n * DAY);

/** The last full Monday-to-Sunday week in the data, and the week before it. */
export function defaultPeriods(dataEnd: string) {
  const sunday = addDays(dataEnd, -new Date(parse(dataEnd)).getUTCDay());
  return {
    last_week: { start: addDays(sunday, -6), end: sunday },
    previous_week: { start: addDays(sunday, -13), end: addDays(sunday, -7) },
  };
}

/** Metrics use the account's day but change events use UTC, so convert before comparing them. */
export function toLocal(utc: string, timeZone: string) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
    weekday: "long", hourCycle: "h23",
  }).formatToParts(new Date(utc)).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}`, weekday: p.weekday! };
}
