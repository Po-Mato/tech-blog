import {routeFor,fromStation} from "../flight/missions.js";
import {makeCourse} from "../flight/course.js";
import {TRACE_SPACING} from "../flight/simulation.js?v=5";
import {fromFields,games,portable} from "./ledger.js";

export const fileLimit=512*1024,format="coldmap.2026-12-26",version=1;
const encoder=new TextEncoder();
export const notices={
  size:"512KB 이하인 한파 지도 기록 파일을 선택하세요.",
  edition:"12월 26일 한파 지도에서 저장한 기록 파일을 선택하세요.",
  version:"이 버전에서는 열 수 없는 파일이에요. 원래 기기에서 새로 저장해 주세요.",
  file:"파일을 읽지 못했어요. 이 기기에 저장된 파일을 다시 골라 주세요.",
  damaged:"기록 일부가 바뀌었거나 파일이 손상됐어요. 원래 기기에서 다시 저장해 주세요.",
  data:"확인할 수 없는 게임 기록이 있어요. 원래 기기에서 다시 저장해 주세요.",
  support:"이 브라우저는 파일 확인 기능이 없어요. 최신 브라우저에서 https 주소로 열어 주세요.",
  newer:"미리보기 뒤에 기록이 달라졌어요. 파일을 다시 선택해 새 기록까지 확인하세요.",
  write:"기기에 저장할 공간이 부족하거나 쓰기가 차단됐어요. 공간을 확인하고 다시 시도하세요.",
  partial:"다른 탭 또는 브라우저의 저장 제한으로 일부 기록을 되돌리지 못했어요. 기기 기록을 먼저 파일로 저장해 두세요.",
  save:"기록 파일을 만들 수 없어요. 브라우저의 파일 저장 설정을 확인하세요."
};
export function fail(code){throw Object.assign(new Error(notices[code]),{code})}
export const message=(err,fallback="file")=>Object.hasOwn(notices,err?.code)?notices[err.code]:notices[fallback];
const ownObject=v=>!!v&&typeof v==="object"&&!Array.isArray(v);
function exact(obj,fields){
  if(!ownObject(obj)||Object.keys(obj).length!==fields.length||fields.some(f=>!Object.hasOwn(obj,f)))fail("data");
}
function small(obj,limit){
  if(!ownObject(obj)||Object.keys(obj).length>limit)fail("data");
}
function shape(data){
  exact(data,games);
  const {flight,tower,hearth,aerial}=data;
  exact(flight,["flights","records","stamps","recent"]);
  small(flight.records,52);small(flight.stamps,97);
  if(!Array.isArray(flight.recent)||flight.recent.length>40)fail("data");
  exact(tower,["best","last","plans"]);small(tower.best,48);small(tower.plans,48);
  exact(aerial,["version","rows"]);
  if(!Array.isArray(aerial.rows)||aerial.rows.length>48)fail("data");
  if(!Array.isArray(hearth)||hearth.length>44)fail("data");
}
function equal(a,b){
  if(a===b)return true;
  if(!a||!b||typeof a!=="object"||typeof b!=="object"||Array.isArray(a)!==Array.isArray(b))return false;
  const left=Object.keys(a);
  return left.length===Object.keys(b).length&&left.every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k]));
}
export function courseFor(key,stations){
  if(key.startsWith("m."))return makeCourse(stations,routeFor(+key.slice(2)));
  const [,id,d,hour]=key.split(".").map(Number);
  return makeCourse(stations,fromStation({id,day:d===26?"now":"prev",hour}));
}
function possible(key,r,stations){
  // Prior flights retained a quantised path, not every input and timer.
  // Check its bounds and the rules' score envelope. The number of stars
  // may come from a different run on the same course.
  const course=courseFor(key,stations);
  const {caught,center,chain,hits,score,stars,energy,trace}=r;
  if(!course.weather||stars<1||caught<course.need||caught>course.rings.length)return false;
  if(chain<1||chain>caught||center>caught||hits>course.hazards.length)return false;
  // The last movement can cross the finish and the next path sample
  // in one step. advance() records that pair before clamping distance.
  const pairs=Math.floor(course.length/TRACE_SPACING)+1;
  if(trace&&(![pairs,pairs+1].includes(trace.length/2)||!trace.startsWith("}}")))return false;
  const base=caught*125+center*105+chain*24+energy*5;
  const heat=course.rings.filter(g=>g.heat).length;
  return score>=base+300&&score<=base+5+900+75*Math.min(heat,caught)+216*caught;
}
export function unpack(data,shelf){
  try{
    shape(data);
    const clean=fromFields(data,shelf);
    // All score / key / photo validation happens in the games themselves.
    // Require a lossless round-trip so a bad row can't be silently skipped.
    if(!equal(portable(clean),data))fail("data");
    for(const [key,r] of Object.entries(clean.flight.records)){
      if(!possible(key,r,shelf.stations))fail("data");
    }
    return clean;
  }catch{fail("data")}
}
async function checksum(bytes){
  if(!globalThis.crypto?.subtle)fail("support");
  const hash=await crypto.subtle.digest("SHA-256",bytes);
  return Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,"0")).join("");
}
export const filename=iso=>"coldmap-20261226-"+iso.slice(0,19).replace(/[-:T]/g,"")+"Z.json";
export async function pack(books,shelf,at=new Date()){
  const records=portable(books);
  // Encode synchronously so a later click cannot change the file while
  // its checksum is being calculated. No cookies, settings or user names.
  const clean=unpack(records,shelf);
  const body={format,version,created:at.toISOString(),records:portable(clean)};
  const bytes=encoder.encode(JSON.stringify(body));
  const encoded=JSON.stringify({...body,sha256:await checksum(bytes)});
  if(encoder.encode(encoded).length>fileLimit)fail("size");
  return {name:filename(body.created),encoded};
}
export async function inspect(value,shelf){
  if(typeof value!=="string"||!value.length||value.length>fileLimit||encoder.encode(value).length>fileLimit)fail("size");
  let raw;
  try{raw=JSON.parse(value)}catch{fail("edition")}
  if(raw?.format!==format)fail("edition");
  if(raw.version!==version)fail("version");
  exact(raw,["format","version","created","records","sha256"]);
  const {created,records,sha256}=raw;
  if(typeof created!=="string"||created.length!==24||!Number.isFinite(Date.parse(created))||new Date(created).toISOString()!==created)fail("data");
  if(typeof sha256!=="string"||!/^[a-f0-9]{64}$/.test(sha256))fail("damaged");
  let body;
  try{body=JSON.stringify({format,version,created,records})}catch{fail("data")}
  // The checksum detects damaged files. It does not identify a player.
  if(await checksum(encoder.encode(body))!==sha256)fail("damaged");
  return {created,books:unpack(records,shelf)};
}
export async function loadFile(file,shelf){
  if(!file||!file.size||file.size>fileLimit)fail("size");
  let value;
  try{value=await file.text()}catch{fail("file")}
  return inspect(value,shelf);
}
