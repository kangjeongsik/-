import { Solar } from "lunar-typescript";

// This engine's solar-term clock uses UTC+08:00. The kiosk accepts a fixed
// Korea standard-time clock (UTC+09:00); no historical DST or solar-time correction.
function shiftClock(solar, hours) {
  const shifted = new Date(Date.parse(solar.toYmdHms().replace(" ", "T") + "Z") + hours * 3600000);
  const [date, time] = shifted.toISOString().slice(0,19).split("T");
  return Solar.fromYmdHms(...date.split("-").map(Number), ...time.split(":").map(Number));
}
export const termInKst = solar => shiftClock(solar, 1);
export const eightForKstSeason = solar => shiftClock(solar, -1).getLunar().getEightChar();
