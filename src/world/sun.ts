// where the sun stands, from the latitude, the day and the hour (local solar time). good to about a degree
const D = Math.PI / 180, MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], BEFORE = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
// day of the year in the modern calendar. dates before 1582 are in the old one, which had drifted
export function dayOfYear(date: string, year: number, day?: [number, number]): number { const m = day ? day[0] : MONTHS.findIndex(x => date.includes(x)) + 1 || 7, d = day ? day[1] : +(/(\d+) [A-Z]/.exec(date)?.[1] ?? 15); return BEFORE[m - 1] + d + (year < 1582 ? Math.floor(year / 100) - Math.floor(year / 400) - 2 : 0); }
// compass bearing and height, in radians
export function sunAt(lat: number, doy: number, hour: number): [number, number] { const dec = 23.44 * D * Math.sin(((doy - 80) / 365.25) * 2 * Math.PI), H = (hour - 12) * 15 * D, f = lat * D; return [Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(f) - Math.sin(f) * Math.cos(H)), Math.asin(Math.sin(f) * Math.sin(dec) + Math.cos(f) * Math.cos(dec) * Math.cos(H))]; }
