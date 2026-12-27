import {buildSet,tracks} from "./places.js";
import {passage} from "./passage.js";
import {goal} from "./exposure.js";
import {footings} from "./survey.js";
import {grow} from "./forest.js";
import {landscape} from "./land.js";
import {light} from "./season.js";
import {setup} from "./view.js";
export function build(plan,site){
  const sky=light(plan);
  const world={plan,site,light:sky,shots:setup(plan,site)};
  world.goals=world.shots.map(({index})=>goal(plan,site,world.shots,index));
  world.passage=passage(world);
  world.places=buildSet(world);
  world.illustration=footings(site,world.places);
  world.paths=tracks(world);
  world.land=landscape(world.illustration,plan,sky);
  world.forest=grow({...world,site:world.illustration},[...world.places,...world.paths.flatMap(({points,width})=>points.map(([x,z])=>({x,z,r:width})))]);
  return world;
}
