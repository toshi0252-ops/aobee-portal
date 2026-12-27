"use strict";
/* 人気ランキングの集計データ。
   GoatCounter のイベント play/<id> を集計して、Muse が定期更新する。
   rows のキーは portal.js の GAMES の id。total=計測開始からの累計、d30=直近30日。
   updatedAt が null の間は「計測中」表示になる。 */
const RANKING_DATA={
since:"2026-12-12",
updatedAt:"2026-12-27",
rows:{
"runner":{total:5,d30:5},
"srpg":{total:3,d30:3},
"rhythm-kobo":{total:2,d30:2},
"city":{total:2,d30:2},
"rhythm":{total:2,d30:2},
"puzzle":{total:2,d30:2},
"adventure":{total:2,d30:2},
"star-rail":{total:2,d30:2},
"night-workshop":{total:2,d30:2},
"fishing":{total:2,d30:2},
"moon-heist":{total:2,d30:2},
"warubee-sabotage":{total:2,d30:2},
"star":{total:1,d30:1},
"yabou":{total:1,d30:1},
"temple":{total:1,d30:1},
"shooter":{total:1,d30:1},
"quiz":{total:1,d30:1},
"grand":{total:1,d30:1},
"rpg":{total:1,d30:1},
"golf":{total:1,d30:1},
"race":{total:1,d30:1},
"warubee-circuit":{total:1,d30:1},
"warubee-dash":{total:1,d30:1},
"guard":{total:1,d30:1}
}
};
