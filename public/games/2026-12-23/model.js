import {cities, step} from './sky-data.js';
export {cities};
export const days = [23, 24, 25];
export const photos = {23:'art/moon.8557.jpg',24:'art/moon.8581.jpg',25:'art/moon.8605.jpg'};
export const zooms = [1, 1.2, 1.5];
export const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi));
export const pad = n => String(n).padStart(2, '0');
export function clock(min) {
  return pad(Math.floor(min/60)%24) + ':' + pad(min%60);
}
export function timestamp(day, min) {
  return '12.' + (day + Math.floor(min/1440)) + ' ' + clock(min);
}
export function direction(degrees) {
  return ['북','북북동','북동','동북동','동','동남동','남동','남남동','남','남남서','남서','서남서','서','서북서','북서','북북서'][Math.round(degrees / 22.5) % 16];
}
export function locate({city, day, minute}) {
  const night = cities[city][day];
  const {rise, set, samples} = night;
  const point = (clamp(minute, rise, set) - rise)/step;
  const i = Math.min(Math.floor(point), samples.length / 3 - 2);
  // Near the zenith azimuth can change very quickly. Use four adjacent
  // samples in the interior and a linear segment at each horizon.
  const value = j => {
    const pos=3*i+j, t=point-i;
    const a=samples[pos-3], b=samples[pos], c=samples[pos+3], d=samples[pos+6];
    if (a===undefined || d===undefined) return (b+t*(c-b))/100;
    return (2*b + t*(c-a+t*(2*a-5*b+4*c-d+t*(3*b-3*c+d-a)))) / 200;
  };
  const az = value(1);
  return { ...night, az, alt:value(0), sun:value(2), direction:direction(az) };
}
export function initial(city='seoul',day=23) {
  const {sunset,rise} = cities[city][day];
  // The early evening still has a little twilight on the 23rd.
  const minute = Math.round(Math.max(sunset + 42,rise + 36) / 5) * 5;
  return {city,day,minute,lens:0};
}
// The moving plane is a fictional timing cue. Distance is measured in lunar radii.
export function flight(phase, viewport) {
  const loop = ((phase % 12) + 12) % 12;
  const sign=loop<6?1:-1;
  const t=(loop<6?loop-3:9-loop)/3;
  if (!viewport) return {offset:t*6,sign};
  // Spend the same six seconds on one crossing at every zoom. Turn
  // around only just outside the frame, even on a narrow phone.
  const travel=(t<0 ? viewport.X : viewport.W-viewport.X)/viewport.R+.72;
  const centerSpeed=Math.min(4.95,travel*1.22);
  return {offset:t*(centerSpeed+(travel-centerSpeed)*t*t),sign};
}
export function rating(offset) {
  const delta = Math.abs(offset);
  const score = Math.max(0, Math.min(100, Math.round(100 - 95 * Math.max(0, delta - 0.045))));
  return {score, title:score===100 ? '완벽한 순간!' : score>=85 ? '절묘한 타이밍!' :
    score>=55 ? '멋진 한 컷!' : score > 0 ? '달에 걸쳤어요' : '아깝게 스쳤어요'};
}
export function advice({offset,sign}) {
  if (rating(offset).score===100) return '달과 비행기의 중심이 만났어요.';
  return offset * sign < 0 ? '조금만 더 기다렸다가 찍어 보세요.' : '다음엔 셔터를 조금 더 일찍 눌러 보세요.';
}
// Only bounded scene coordinates travel with a shared picture. Recompute all scores locally.
export function encodeShot(s) {
  return [s.city,s.day,s.minute,s.lens,Math.round(s.offset*1000),s.sign,Math.round(s.aspect*1000)].join('.');
}
export function decodeShot(str) {
  if (typeof str !== 'string' || str.length>70 || !/^[a-z]+(?:\.-?\d{1,5}){6}$/.test(str)) return null;
  const [city,...p] = str.split('.');
  const [day,minute,lens,milli,sign,a] = p.map(Number);
  if (!Object.hasOwn(cities,city) || !days.includes(day)) return null;
  const {rise,set}=cities[city][day];
  if (minute<rise || minute>set || !zooms[lens] || Math.abs(milli)>12000 || Math.abs(sign)!==1 || a<400 || a>4000) return null;
  return {city,day,minute,lens,offset:milli/1000,sign,aspect:a/1000};
}
export function shareUrl(shot, origin) {
  const url=new URL(origin);
  url.hash='';
  url.search='';
  url.searchParams.set('shot',encodeShot(shot));
  return url.href;
}
export function remember(list, shot) {
  const val=encodeShot(shot);
  return [val,...list.filter(s=>s!==val && decodeShot(s))].slice(0,9);
}
export function changeNight(prev,city,day) {
  const {rise,set} = cities[city][day];
  return {...prev,city,day,minute:clamp(prev.minute,rise,set)};
}
