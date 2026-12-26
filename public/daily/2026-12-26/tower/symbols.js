// A stop keeps its own symbol across missions. Within each operation every
// silhouette is distinct, including coastal stations that are close together.
const groups={
  islet:[90,115,184,295],
  city:[93,98,114,131,140,152,156,181,279],
  peak:[95,137,202,216,245,259,284],
  radio:[99,104,106,143,239,248,266,271,278],
  wind:[100,135,201],
  fir:[101,177,211,254],
  coast:[102,130,168,268],
  jetty:[105,129,162,170,294],
  Seoul:[108],
  bridge:[112,127,159,243],
  gate:[119,136,146,192,236,247,283,288],
  dome:[121,133,169,221,251,262,273,289],
  pier:[138,155,165,255],
  silo:[172,174,203,238,252,253,260,264,285],
  windSea:[185],
  sail:[188,235,277,296],
  fruit:[189,258,276,281],
  town:[212,217,226,232,244,257,261,263,272]
};
const kinds=new Map(Object.entries(groups).flatMap(([k,ids])=>ids.map(id=>[id,k])));
export const symbolFor=id=>kinds.get(id)||"town";
