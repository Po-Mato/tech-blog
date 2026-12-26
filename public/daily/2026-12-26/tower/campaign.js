// Numbers identify KMA stations. The first one is the home base.
// Allowances above each date's optimum are set from the distributions
// of playable paths. Each chapter starts with an introduction to its rule.
// Each operation has a direct link and a fixed place in its chapter.
export const sections=["항로 개척","방한막을 싣고","정시 교신","전국 연결망"];
export const operations=[
  {
    number:1,name:"첫 무전",start:6,ids:[108,100,98],margin:{now:4,prev:2},
    watch:[100,7],
    tip:"대관령과 동두천에 들러 서울로 돌아오세요. 다음 지점에 도착할 때마다 한 시간이 지나가요."
  },
  {
    number:2,name:"항구의 이른 아침",start:5,ids:[159,294,155,253],margin:{now:6,prev:4},
    watch:[253,8],
    tip:"거제와 내륙을 잇는 항로예요. 다음 목적지뿐 아니라 부산으로 돌아올 때의 바람도 살펴보세요."
  },
  {
    number:3,name:"섬의 네 바람",start:3,ids:[184,188,189,185],margin:{now:19,prev:16},
    watch:[185,4],
    tip:"제주를 한 바퀴 도세요. 같은 섬을 돌아도 바람을 타는 방향에 따라 비용이 크게 달라져요."
  },
  {
    number:4,name:"충청의 한낮",start:10,ids:[133,239,181,226,238],margin:{now:5,prev:6},
    watch:[181,12],
    tip:"대전에서 출발해요. 관측표에서 낮 동안 기온이 가장 높았던 시각을 찾아보세요."
  },
  {
    number:5,name:"태백의 밤",start:17,ids:[216,121,217,271,130],margin:{now:5,prev:6},
    watch:[216,22],
    tip:"태백에서 해안까지 다녀오세요. 기지에 도착하는 밤 10시의 기온도 계산에 들어가요."
  },
  {
    number:6,name:"서해 일주",start:3,ids:[140,243,245,235,236],margin:{now:10,prev:9},
    watch:[140,8],
    tip:"군산으로 돌아오는 아침 8시까지 바다와 내륙을 잇는 짧은 길을 찾아보세요."
  },
  {
    number:7,name:"산맥 너머",start:4,ids:[104,90,211,212,100],margin:{now:9,prev:8},
    watch:[100,8],packs:1,
    tip:"한 구간의 추위와 맞바람 비용을 없애는 방한막이 생겼어요. 순풍의 이득은 그대로예요."
  },
  {
    number:8,name:"남도의 해풍",start:13,ids:[261,268,170,259,260,258],margin:{now:11,prev:14},
    watch:[170,14],packs:1,
    tip:"남쪽 바다를 따라 완도와 내륙을 이어요. 방한막을 쓸 구간은 출발 직전까지 바꿀 수 있어요."
  },
  {
    number:9,name:"자정의 동남권",start:0,ids:[152,283,138,281,143,257],margin:{now:14,prev:6},
    watch:[138,3],packs:1,
    tip:"자정의 울산에서 출발해요. 돌아오는 길에 순풍을 타려면 어느 곳을 마지막에 들러야 할까요?"
  },
  {
    number:10,name:"강변의 오후",start:14,ids:[114,203,202,127,221,101],margin:{now:10,prev:8},
    watch:[101,16],packs:1,
    tip:"원주로 돌아오는 마지막 구간에서도 방한막을 쓸 수 있어요. 먼 곳을 먼저 들르는 방법도 살펴보세요."
  },
  {
    number:11,name:"산을 넘는 바람",start:8,ids:[247,254,244,248,264,289],margin:{now:9,prev:10},
    watch:[248,13],packs:2,
    tip:"방한막 두 장을 실었어요. 장수와 인근 산지의 아침 추위를 피해 어느 순서로 갈까요?"
  },
  {
    number:12,name:"서해의 등대",start:0,ids:[165,169,245,172,156,243],margin:{now:15,prev:5},
    watch:[169,5],packs:2,
    tip:"강한 바람이 부는 흑산도에 들러야 해요. 바람이 도와주면 긴 거리도 가볍게 건널 수 있어요."
  },
  {
    number:13,name:"대관령 07시",start:5,ids:[211,93,95,100,212,106],margin:{now:7,prev:7},
    watch:[100,7],packs:1,calls:[[100,7]],
    tip:"대관령에서 아침 7시에 교신하세요. 지정된 시간에는 약속한 곳으로만 갈 수 있어요."
  },
  {
    number:14,name:"정오의 서울",start:8,ids:[201,112,108,119,232,129,177],margin:{now:15,prev:14},
    watch:[108,12],packs:1,calls:[[108,12]],
    tip:"강화에서 출발해 정오에 서울로 들어오세요. 서울 전후의 지점 선택이 중요해요."
  },
  {
    number:15,name:"아침 체감 급락",start:4,ids:[136,278,276,277,272,273,137],margin:{now:13,prev:7},
    watch:[273,7],packs:1,calls:[[273,7]],
    tip:"오전 7시, 문경과 교신합니다. 영주와 영덕을 문경 앞뒤로 배치해 거리를 비교해 보세요."
  },
  {
    number:16,name:"바다를 돌아",start:14,ids:[162,295,168,266,174,262,192],margin:{now:9,prev:10},
    watch:[168,16],packs:1,calls:[[168,16]],
    tip:"오후 4시에 여수로 들어오세요. 북쪽에서 접근할 때와 남쪽에서 접근할 때의 바람을 비교해 보세요."
  },
  {
    number:17,name:"강을 따라",start:5,ids:[135,279,285,284,263,255,143],margin:{now:15,prev:8},
    watch:[279,7],packs:2,calls:[[279,7]],
    tip:"오전 7시 구미 교신을 준비하세요. 남쪽에서 추풍령으로 돌아오려면 어떤 방향이 유리할까요?"
  },
  {
    number:18,name:"눈 쌓인 들판",start:16,ids:[251,146,243,245,252,165,156],margin:{now:7,prev:10},
    watch:[252,22],packs:2,calls:[[252,22]],
    tip:"영광군에 밤 10시에 도착한 뒤 고창군으로 돌아오세요. 두 날짜의 바람과 체감온도를 눈여겨보세요."
  },
  {
    number:19,name:"파주의 밤",start:16,ids:[108,98,99,95,201,112,102],margin:{now:9,prev:13},
    watch:[99,22],packs:1,calls:[[99,22]],charge:201,
    tip:"강화에서는 방한막 한 장을 다시 실을 수 있어요. 한 장만 보관되니 도착하기 전이나 들어가는 길에 써 보세요."
  },
  {
    number:20,name:"낙동강 교신",start:3,ids:[159,296,152,263,288,155,294],margin:{now:8,prev:6},
    watch:[155,8],packs:1,calls:[[155,8]],charge:152,
    tip:"울산에서 방한막을 다시 받고 아침 8시에 창원에 도착하세요. 창원 다음에는 딱 한 곳만 들를 수 있어요."
  },
  {
    number:21,name:"울릉도 17시",start:13,ids:[105,115,106,216,130,138,277,100],margin:{now:21,prev:16},
    watch:[115,17],packs:1,calls:[[115,17]],charge:216,
    tip:"태백에서 방한막을 보충할 수 있어요. 오후 5시에는 울릉도와 교신하고 강릉으로 돌아옵니다."
  },
  {
    number:22,name:"충청 순환선",start:4,ids:[133,131,127,232,177,235,236,238],margin:{now:12,prev:10},
    watch:[131,9],packs:1,calls:[[131,9]],charge:177,
    tip:"오전 9시 청주에 도착하세요. 홍성을 언제 들러야 방한막을 두 번 모두 쓸 수 있을까요?"
  },
  {
    number:23,name:"바람길 따라",start:13,ids:[165,169,185,188,184,170,168,159],margin:{now:22,prev:27},
    watch:[185,15],packs:1,calls:[[185,15]],charge:184,
    tip:"오후 3시에는 고산과 교신해요. 제주에서 방한막을 보충하고 섬 사이의 바람을 길잡이로 삼으세요."
  },
  {
    number:24,name:"전국 최종 교신",start:3,ids:[108,100,115,138,159,185,156,133,102],margin:{now:31,prev:22},
    watch:[100,7],packs:1,calls:[[100,7],[159,10]],charge:159,
    tip:"오전 7시 대관령, 오전 10시 부산에서 교신합니다. 백령도와 고산을 포함해 여덟 곳을 연결하고 서울로 귀환하세요."
  }
];
export const chapterOf=number=>Math.floor((number-1)/6);
