import {album} from "./album.js";

// Keep the current tab usable where Web Storage is disabled or full.
// The gallery and the menu must both see the photos taken in that tab.
const shelves=new WeakMap();
export function collection(stations){
  if(!shelves.has(stations))shelves.set(stations,album(stations));
  return shelves.get(stations);
}
