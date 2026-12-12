"use strict";
/* 人気ランキングの集計データ。
   GoatCounter のイベント play/<id> を集計して、Muse が定期更新する。
   rows のキーは portal.js の GAMES の id。total=計測開始からの累計、d30=直近30日。
   updatedAt が null の間は「計測中」表示になる。 */
const RANKING_DATA={
since:"2026-12-12",
updatedAt:null,
rows:{}
};
