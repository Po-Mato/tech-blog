// NOAA NCEI ETOPO 2022 · DOI 10.25921/fd45-gt74. Display-only regional
// grid. See scripts/relief.mjs for aggregation, banding, and source details.
export const columns=1200,rows=900,west=123,north=39.5,density=120;
export const terrainLevel=n=>n>=24?(n-24)*10:-(((23-n+.5)/.37)**2);
export function decodeBands(bytes){
  if(bytes.length!==rows*columns)throw new RangeError("Wrong relief dimensions");
  for(let y=0;y<rows;y++){
    let n=0;
    const end=(y+1)*columns;
    for(let i=y*columns;i<end;i++)bytes[i]=n=(n+bytes[i])&255;
  }
  return bytes;
}
export function nearestHeight(grid,lon,lat){
  const x=Math.floor((lon-west)*density),y=Math.floor((north-lat)*density);
  if(!grid||x<0||y<0||x>=columns||y>=rows)return null;
  return terrainLevel(grid[y*columns+x]);
}
let ready;
async function load(){
  if(typeof DecompressionStream!=="function")return null;
  const source=await fetch(new URL("./art/relief.bin",import.meta.url));
  if(!source.ok||!source.body)return null;
  const decoded=source.body.pipeThrough(new DecompressionStream("deflate"));
  return decodeBands(new Uint8Array(await new Response(decoded).arrayBuffer()));
}
export function elevation(){
  ready??=load().catch(()=>null);
  return ready;
}
