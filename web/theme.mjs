// 依 NOAA 太陽位置公式估算台北日出及日落。
const latitude = 25.033 * Math.PI / 180;
const longitude = 121.5654;
const offset = 8 * 60 * 60 * 1000;
const dayLength = 24 * 60 * 60 * 1000;
const zenith = 90.833 * Math.PI / 180;

function sunTimes(day) {
  const year = new Date(day).getUTCFullYear();
  const start = Date.UTC(year, 0, 1);
  const angle = 2 * Math.PI * (day - start) / (Date.UTC(year + 1, 0, 1) - start);
  const equation = 229.18 * (.000075 + .001868 * Math.cos(angle) - .032077 * Math.sin(angle)
    - .014615 * Math.cos(2 * angle) - .040849 * Math.sin(2 * angle));
  const declination = .006918 - .399912 * Math.cos(angle) + .070257 * Math.sin(angle)
    - .006758 * Math.cos(2 * angle) + .000907 * Math.sin(2 * angle)
    - .002697 * Math.cos(3 * angle) + .00148 * Math.sin(3 * angle);
  const hourAngle = Math.acos((Math.cos(zenith) - Math.sin(latitude) * Math.sin(declination)) /
    (Math.cos(latitude) * Math.cos(declination))) * 180 / Math.PI;
  const noon = 720 - 4 * longitude - equation;
  return {
    sunrise: Math.round(day + (noon - 4 * hourAngle) * 60000),
    sunset: Math.round(day + (noon + 4 * hourAngle) * 60000),
  };
}

export function solarTheme(now = Date.now()) {
  const day = Math.floor((now + offset) / dayLength) * dayLength;
  const { sunrise, sunset } = sunTimes(day);
  if (now < sunrise) return { theme: 'dark', next: sunrise };
  if (now < sunset) return { theme: 'light', next: sunset };
  return { theme: 'dark', next: sunTimes(day + dayLength).sunrise };
}
