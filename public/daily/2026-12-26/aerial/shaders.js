export const planetVertex=`
varying vec3 beam;
void main(){
  beam=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const atmosphere=`
uniform vec3 skyTop;
uniform vec3 blue;
uniform vec3 veil;
uniform vec3 haze;
uniform vec3 sun;
uniform vec3 ray;
uniform float twilight;
uniform float night;
uniform float clock;
uniform float phase;
float hash(vec2 v){
  vec3 x=fract(vec3(v.xyx)*vec3(.1031,.11369,.13787));
  x+=dot(x,x.yzx+19.19);
  return fract((x.x+x.y)*x.z);
}
float noise(vec2 p){
  vec2 a=floor(p),q=fract(p);
  q=q*q*(3.-2.*q);
  return mix(mix(hash(a),hash(a+vec2(1.,0.)),q.x),mix(hash(a+vec2(0.,1.)),hash(a+1.),q.x),q.y);
}
vec3 mist(vec3 n){
  float glare=pow(max(0.,dot(n,ray)),11.);
  return mix(haze,veil,.05+.31*glare+.21*smoothstep(-.35,.08,n.y));
}`;
export const planetFragment=atmosphere+`
varying vec3 beam;
uniform vec3 cloud;
uniform vec3 cloudShade;
void main(){
  vec3 n=normalize(beam);
  float y=max(0.,n.y);
  float light=max(0.,dot(n,ray));
  float rim=pow(light,6.);
  float disk=length(n-ray);
  float arc=1.-smoothstep(.041,.041+max(.001,fwidth(disk)),disk);
  vec3 air=mix(veil,blue,smoothstep(.003,.206,y));
  air=mix(air,skyTop,smoothstep(.051,.48,y));
  air=mix(mist(n),air,smoothstep(.0,.06,y));
  air=mix(air,sun,rim*(.07+twilight*.24)*(1.-night*.74)*smoothstep(0.,.07,y));
  if(y>.019){
    vec2 q=n.xz/(.052+y);
    q*=vec2(1.83,1.92);
    q+=vec2(phase+clock*.017,-phase*.45);
    float a=noise(q),b=noise(q*2.31+27.3);
    float v=a*.64+b*.25+.11*noise(q*5.16+9.8);
    float thin=noise(vec2(q.x*.67+10.,q.y*1.16+31.));
    float alpha=smoothstep(.52,.69,v)*.69+smoothstep(.60,.72,thin)*.15;
    vec3 cotton=mix(cloudShade,cloud,smoothstep(.48,.80,v+.11*rim));
    air=mix(air,cotton,alpha*smoothstep(.023,.13,y)*(1.-night*.58));
    if(night>.06){
      vec2 sphere=vec2(atan(n.x,n.z),asin(n.y));
      vec2 g=sphere*98.;
      vec2 r=floor(g);
      float rand=hash(r);
      float d=length(fract(g)-.25-rand*.5);
      float star=smoothstep(.947,1.,rand)*(1.-smoothstep(.04,.19,d));
      air+=vec3(.79,.92,1.)*star*night*(.73+.25*cos(clock*2.+rand*1850.))*smoothstep(.005,.23,y);
    }
  }
  float b=exp(-disk*17.5);
  air=mix(air,sun,b*.82);
  air+=sun*b*.23;
  air=mix(air,sun,arc);
  gl_FragColor=vec4(air,1.);
}`;
export const earthVertex=`
attribute vec3 pigment;
attribute vec3 terrain;
varying vec3 world;
varying vec3 shade;
varying vec3 layer;
void main(){
  world=position;
  shade=pigment;
  layer=terrain;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
export const earthFragment=atmosphere+`
varying vec3 world;
varying vec3 shade;
varying vec3 layer;
uniform sampler2D press;
uniform vec3 foam;
uniform vec3 gloss;
uniform vec3 rim;
uniform vec3 light;
uniform vec2 extents;
uniform float middle;
uniform vec3 plane;
float rimline(float x){
  float aa=max(fwidth(x),.0001);
  return 1.-smoothstep(aa*.32,aa*1.7,abs(x));
}
void main(){
  vec3 dir=world-cameraPosition;
  float distance_=length(dir);
  vec3 n=dir/distance_;
  float m=layer.x;
  vec3 paint=shade;
  vec3 normal=normalize(cross(dFdx(world),dFdy(world)));
  if(normal.y<0.)normal=-normal;
  float highlight=max(0.,dot(normal,ray));
  float wave=sin(world.x*1.81+world.z*.52+clock*.78+sin(world.z*.45-clock*.37));
  if(m<0.){
    vec2 p=world.xz;
    float ripple=noise(vec2(p.x*.42+clock*.079,p.y*2.16-clock*.46));
    float roll=noise(vec2(p.y*.75+phase,p.x*1.38+clock*.23));
    float crest=wave*.36+ripple-.26+roll*.23;
    vec3 sea=normalize(vec3((roll-.5)*.31,1.,(ripple-.5)*.43+wave*.059));
    float shine=pow(max(0.,dot(reflect(n,sea),ray)),108.);
    float glint=smoothstep(.99,1.18,crest+wave*.155);
    float shore=exp(m*.098);
    paint*=.89+.15*ripple+.074*roll;
    paint=mix(paint,rim,smoothstep(.58,.88,crest)*.11);
    paint=mix(paint,foam,glint*(.22+shore*.41));
    paint+=sun*(smoothstep(.43,1.,shine)*.49+max(0.,1.+m*.34)*.11);
    float reflection=pow(1.-clamp(-n.y,0.,1.),3.);
    paint=mix(paint,veil,.33*reflection);
  }else{
    float facet=.84+.22*highlight;
    float rough=noise(world.xz*.83+phase);
    float tex=.91+.16*rough;
    paint=paint*facet*tex;
    vec3 rimLight=gloss*layer.y*.044*highlight;
    paint+=rimLight;
    float sparkle=pow(max(0.,dot(reflect(n,normal),ray)),10.)*layer.y;
    paint=mix(paint,sun,sparkle*.095*layer.z);
    float frost=smoothstep(.79,.96,rough)*layer.y;
    paint+=gloss*frost*.069;
    vec2 uv=vec2(world.x,-world.z-middle)/extents*.5+.5;
    vec2 trace=texture2D(press,uv).rg;
    float ink=trace.x;
    vec3 lane=mix(paint,vec3(.91,.72,.48),.47-night*.39);
    lane+=vec3(.021,.044,.066)*night;
    paint=mix(paint,lane,clamp((trace.x-trace.y)*1.3,0.,1.));
    paint*=mix(vec3(.12,.24,.50),vec3(1.),ink);
  }
  float surf=rimline(m+.48*wave)*.47;
  paint=mix(paint,foam,surf*step(m,9.));
  vec3 under=world-plane;
  float airplane=exp(-.25*under.x*under.x-1.75*under.z*under.z)+exp(-under.x*under.x-.43*under.z*under.z);
  paint*=1.-.37*min(1.,airplane)*smoothstep(-32.,-9.,under.y);
  float fog=(1.-exp(-max(0.,distance_-18.)*.0092))*.83;
  fog+=.13*smoothstep(210.,400.,distance_);
  fog-=smoothstep(80.,220.,distance_)*smoothstep(6.,26.,world.y)*.10;
  float edge=min(extents.x-abs(world.x),extents.y-abs(world.z+middle));
  fog=mix(1.,fog,smoothstep(0.,37.,edge));
  float scatter=pow(max(0.,dot(n,ray)),9.);
  paint=mix(paint,light,.14*scatter*smoothstep(27.,104.,distance_)*(1.-night));
  paint=mix(paint,mist(n),fog);
  gl_FragColor=vec4(paint,1.);
}`;
