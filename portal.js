"use strict";
/* AOBEE GAMES ポータル（C案デザイン）
   作品データは1作品1オブジェクトに統合（旧 games/details の位置対応は廃止）。
   作品追加時は GAMES に1件足すだけ。マップ掲載は AREAS の ids へ id を追加。
   わるびー主演作は hero:"warubee" を付けるだけで、わるびーコーナーと
   ライブラリの「わるびー主演」絞り込みに自動で入る（コーナーは動的生成）。 */
const GAMES=[
{id:"night-workshop", name:"わるびーの夜の工房", alias:"ワルビー わるびー 夜の工房 よるのこうぼう 潜入 ステルス WARUBEE NIGHT WORKSHOP", cat:"アクション", feat:"わるびー初主演 · 全5章30面", desc:"町の灯りが消えた夜。わるびーが、音コマとしのび足を使って、見張りロボのいる工房へ。入門から始めて、歯車を集めて脱出しよう。", controls:"スマホ：方向ボタン・音コマ / PC：矢印・Shift・E", url:"games/night-workshop/", img:"assets/title-covers/warubee-night-workshop.jpg", flag:"NEW", hero:"warubee"},
{"id":"star-rail","name":"わるびー星空鉄道","alias":"ワルビー わるびー ほしぞらてつどう スター レール 鉄道パズル 電車 WARUBEE STAR RAIL","cat":"パズル","feat":"全3章・21路線 · 1路線から遊べる","desc":"分岐を切り替え、夜行便を指定の駅へ。2面からすれ違い、4面からは発車の順番も考えよう。","controls":"スマホ・PC：分岐と運行表の「止める／発車」をタップ／クリック（PCは1・2キーでも分岐切替）","url":"games/star-rail/","img":"assets/title-covers/warubee-star-rail.svg","flag":"NEW","hero":"warubee"},
{"id":"moon-heist","name":"わるびーの月泥棒","alias":"ワルビー わるびー つきどろぼう 月どろぼう 月泥棒 潜入 ステルス WARUBEE MOON HEIST","cat":"アクション","feat":"全5面 · 光と影の潜入","desc":"月のかけらを集めて脱出。探照灯を避け、赤い警報床が消える瞬間を影で待とう。","controls":"スマホ：スティック・ダッシュ / PC：矢印・Space","url":"games/moon-heist/","img":"assets/title-covers/warubee-moon-heist.svg","flag":"NEW","hero":"warubee"},
{"id":"warubee-dash","name":"わるびーの逆走ダッシュ","alias":"ワルビー わるびー 逆走ダッシュ ぎゃくそう ダッシュ 逃走 ランナー WARUBEE DASH","cat":"アクション","feat":"75秒・逃走ランナー","desc":"星の歯車を盗んだわるびーが、あおびーから75秒逃げ切る3レーンナー。星を取るほど追手が加速する、欲張り厳禁の逃走劇。","controls":"スマホ：スワイプ・ボタン / PC：矢印キー","url":"games/warubee-dash.html","img":"assets/title-covers/warubee-dash.svg","flag":"NEW","hero":"warubee"},
{"id":"warubee-sabotage","name":"わるびーのサボタージュ","alias":"ワルビー わるびー サボタージュ 見極め タップ 不良品 WARUBEE SABOTAGE","cat":"アクション","feat":"60秒・見極めタップ","desc":"星まつりの前夜、ベルトコンベアを流れる歯車から不良品だけを弾く60秒の見極めタップ。良品を3回弾くと捕まる。","controls":"スマホ・PC：タップ / クリック","url":"games/warubee-sabotage.html","img":"assets/title-covers/warubee-sabotage.svg","flag":"NEW","hero":"warubee"},
{"id":"warubee-circuit","name":"わるびーのひみつ回路","alias":"ワルビー わるびー ひみつ回路 かいろ 歯車 パズル WARUBEE CIRCUIT","cat":"パズル","feat":"全12ステージ・歯車回路パズル","desc":"歯車を回して電源から星ランプへ回転を伝える回路パズル。全12ステージ、複数ランプと固定歯車の仕掛けあり。枝道は囮なので全部光らせる必要はない。","controls":"スマホ・PC：タップ / クリック","url":"games/warubee-circuit.html?v=genfix1","img":"assets/title-covers/warubee-circuit.svg","flag":"NEW","hero":"warubee"},
{id:"city", name:"AOBEE CITY", alias:"シティ シティー あおびーシティ", cat:"街づくり", feat:"8シナリオ · 災害・交通・観光", desc:"8つのシナリオから街を選び、道路・住宅・産業・公共施設を整備。火災や地震、沿岸都市では津波への備えも街の未来を左右する。", controls:"スマホ・PC：タップ／クリックで建設・整備", url:"games/aobee_city.html", img:"games/aobee_city_title.webp?v=211", flag:"NEW"},
{id:"adventure", name:"あおびーの冒険", cat:"アクション", feat:"迷宮探索", desc:"敵も一緒に動くターン制の迷宮探索。食料・装備を使いながら、階段を探して次のフロアへ。", controls:"スマホ：方向ボタン / PC：画面の案内", url:"games/aobee_adventure_v641_portal.html?v=recap1", img:"assets/title-covers/adventure.jpg?v=official20261030"},
{id:"farm", name:"あおびー牧場", cat:"くらし", feat:"のんびり育成", desc:"畑を耕し、種をまき、水をやって収穫。住人との交流や動物のお世話も楽しめる牧場。", controls:"スマホ：マップをタップ / PC：矢印・WASD", url:"games/aobee_farm_v48_soil_water.html?v=ui49", img:"assets/title-covers/farm.jpg?v=official20261030"},
{id:"derby", name:"あおびーダービー 〜星の血統〜", cat:"育成シミュレーション", feat:"配合×育成×9頭立てレース · エンドレス世代継承", desc:"星の馬「ホシウマ」を配合して育て、作戦と特性を読み合う9頭立てのレースへ。引退後は仔に血統を継いで、何世代でも続けられるエンドレス育成。6種のマルチエンディング収集も。", controls:"スマホ・PC：タップ／クリックで配合・調教・出走", url:"games/aobee_derby.html", img:"assets/title-covers/derby.jpg?v=derby1"},
{id:"rpg", name:"あおびー RPG", alias:"アールピージー ロールプレイング", cat:"RPG", feat:"物語と冒険", desc:"星と記憶をめぐる物語を、仲間と旅するRPG。探索・会話・戦闘を進めよう。", controls:"スマホ：タップ・スティック / PC：矢印・WASD", url:"games/rpg/index.html?v=areamap1", img:"assets/title-covers/rpg.jpg?v=official20261030"},
{id:"grand", name:"あおびーと失われた歯車", cat:"RPG", feat:"全14章 · 長編RPG", desc:"止まってしまった村の大歯車と、消えた7つの星歯を取りもどす長編RPG。釣り・レース・星集めのミニゲームや、てき＆なかま図鑑のコレクションも。", controls:"スマホ：スティック＋ボタン / PC：矢印・WASD", url:"games/grand/index.html?v=boss-forecast1", img:"assets/title-covers/grand.jpg?v=official20261030"},
{id:"gear", name:"あおびーと消えた星の歯車", alias:"アドベンチャー 消えた星の歯車", cat:"アドベンチャー", feat:"全5章 · コマンド選択式ADV", desc:"灯りの消えた港町から、歯車工房、星読みの丘、海辺の洞窟、そして星の神殿へ。消えた星の歯車を追う、レトロなコマンド選択式アドベンチャー。エンディングは3種類。", controls:"スマホ・PC：タップ／クリックでコマンド選択", url:"games/aobee_gear_adventure_portal.html?v=font1", img:"assets/title-covers/gear.jpg?v=gear1", flag:"NEW"},
{id:"srpg", name:"あおびー大戦 〜星の歯車〜", alias:"エスアールピージー 戦略シミュレーション ロボット", cat:"シミュレーション", feat:"全36面（1周27面）＋EX · 育成SLG", desc:"止まった世界をめぐる戦記。12機の仲間を育て、改造して出撃させるロボット戦略SLG。分岐ルートと合体攻撃、クリア後の後日談EXも収録。", controls:"スマホ・PC：タップ／クリックで移動と攻撃", url:"games/srpg/index.html?v=enemy-range1", img:"assets/title-covers/srpg.jpg?v=official20261030"},
{id:"race", name:"あおびー GRAND PRIX", alias:"グランプリ レーシング", cat:"レース", feat:"草原1周の練習・オンラインVS", desc:"アイテムとドリフトで競うレース。草原1周の練習や、2台でのオンライン対戦も。", controls:"スマホ：左右＋アクセル / PC：矢印", url:"games/aobee_grand_prix_v41_portal.html?v=race47e", img:"assets/title-covers/race-v2.jpg?v=official20261030"},
{id:"mix", name:"AOBEE MIX POWER", alias:"ミックスパワー ミックス パワー", cat:"バラエティ", feat:"連鎖問題71問・落ちものパズル", desc:"同じブロックを4つつなげて消す、落ちものパズル。わるびー戦のほか、連鎖問題は全71問。2手・3手詰めが14問ずつ。", controls:"スマホ：移動・回転ボタン / PC：遊び方参照", url:"games/AOBEE_MIX_POWER_v2.32_4GAUGE.html?v=font1", img:"assets/title-covers/mix.jpg?v=official20261030"},
{id:"quiz", name:"あおびーの雑学クイズ！", cat:"クイズ", feat:"知識で挑戦", desc:"9ジャンルの雑学に挑戦。問題数・難易度・制限時間を選んで、自分に合ったクイズを。", controls:"スマホ・PC：答えを選択", url:"games/aobee_quiz_v126_timer_gauge_motion_fix.html?v=review1", img:"assets/title-covers/quiz.jpg?v=official20261030"},
{id:"rhythm", name:"あおびーのリズムパーティ！", cat:"リズム", feat:"6つのリズム", desc:"星キャッチ、ホームラン、お寿司など6つのリズム遊び。好きなステージからも遊べる。", controls:"スマホ：タップ / PC：Space", url:"games/aobee_rhythm_game_v300_complete.html?v=font1", img:"assets/title-covers/rhythm.jpg?v=official20261030"},
{id:"rhythm-kobo", name:"あおびー リズム工房！", cat:"リズム", feat:"全6ステージ＋途中再開できるツアー", desc:"短いミニゲームが次々出てくるリズムゲーム。星キャッチ、ねじ巻き、郵便配達、イカ釣り、ベルのまねっこ、歌いきるLIVE！まで、遊び方の違う6ステージと、全ステージを通して遊ぶツアーモードを収録。市販クオリティを目指して磨き中の試作版。", controls:"スマホ：タップ・長押し / PC：クリック・Space", url:"games/aobee_rhythm_kobo.html?v=tour-resume1", img:"assets/title-covers/rhythm-kobo.jpg?v=rhythm-kobo1", flag:"試作"},
{id:"shooter", name:"あおびー STAR SHOOTER", alias:"スターシューター シューター シューティング", cat:"シューティング", feat:"自動ショット", desc:"自動ショットで敵を撃退。弾をかわしてゲージをため、スターラッシュで切り抜けよう。", controls:"スマホ：下のパッドをスライド / PC：遊び方参照", url:"games/aobee_shooter_v18_star_rush.html", img:"assets/title-covers/shooter.jpg?v=official20261030"},
{id:"guard", name:"あおびーの星守り", cat:"バラエティ", feat:"タワー防衛", desc:"あおびーとわるびーを道のそばに配置して星を守る防衛ゲーム。仲間と配置で作戦を立てよう。", controls:"スマホ・PC：仲間を選んで配置", url:"games/aobee_star_guard_v1_complete.html", img:"assets/title-covers/guard.jpg?v=official20261030"},
{id:"runner", name:"走れ！あおびー", cat:"アクション", feat:"ジャンプで進む", desc:"タップでジャンプ、長押しで高く跳ぶランゲーム。アイテムを集めて自己ベストに挑戦。", controls:"スマホ：タップ・長押し / PC：クリック", url:"games/hashire_aobee_v3.2.html?v=opening1", img:"assets/title-covers/runner.jpg?v=official20261030"},
{id:"fishing", name:"あおびーのピコピコフィッシング", alias:"オーシャンハント フィッシング つり", cat:"釣り", feat:"2つの操作モード", desc:"クラシックとOCEAN HUNTの2つの操作で釣りに挑戦。キャストと巻き取りを使い分け、魚の図鑑と記録を集めよう。", controls:"スマホ・PC：左右ボタン＋長押しキャスト", url:"games/aobee_pico_fishing_v68_portal.html?v=dex1", img:"assets/title-covers/fishing.jpg?v=official20261030"},
{id:"temple", name:"あおびーと星の神殿 REMASTER", alias:"リマスター 星の神殿", cat:"アクション", feat:"全5章 · 本編収録", desc:"全5章のメインストーリーを収録。村・森・港・島を旅し、仲間と星の神殿へ。エンディング後も各地を探索できる。", controls:"スマホ：縦・横対応／左スティック＋右ボタン / PC：WASD・Space", url:"games/temple-remaster/remaster.html?v=43.3-dual1", img:"assets/title-covers/temple.jpg?v=iphone1"},
{id:"puzzle", name:"押して！あおびー", cat:"パズル", feat:"一手戻す・ヒント", desc:"箱は押せるけれど引けない。すべての歯車ブロックを星へ運ぶ倉庫番。超むずには追加5面の「あおびーの挑戦状」も。", controls:"スマホ：方向ボタン・スワイプ / PC：矢印", url:"games/oshite-aobee.html?v=menu20", img:"assets/title-covers/puzzle.jpg?v=official20261030"},
{id:"yabou", name:"あおびー群星絵巻", cat:"SLG", feat:"城の発展・兵糧見込み", desc:"城ごとに発展方針を選び、兵糧の見込みを比べて前線を支える戦国戦略ゲーム。城下の市や武将たちの物語も楽しもう。", controls:"スマホ：城をタップ / PC：クリック", url:"games/yabou/index.html?v=logistics111d", img:"assets/title-covers/yabou-gunsei-v1.jpg?v=market111a", alias:"あおびーの野望 七色戦国記"},
{id:"golf", name:"あおびーゴルフ", cat:"スポーツ", feat:"18H・9H・3H / 途中再開", desc:"風・バウンド・ランとグリーンの傾斜を読むゴルフ。18H・9H・3Hを選んで、あおびーと青空カップへ。途中再開と5球練習にも対応。", controls:"スマホ：地面で狙い＋ショット3回 / PC：矢印・Space", url:"games/aobee-golf.html?v=golf12", img:"assets/title-covers/golf.jpg?v=iphone1"},
{id:"hoshi", name:"あおびーのほしあつめ", cat:"バラエティ", feat:"30秒・コンボ倍率", desc:"落ちてくる星（10点）と金の歯車（30点）をタップで集める、30秒の反射神経ゲーム。コンボで倍率アップ、見逃しとイジワル星でコンボ消滅。残り10秒はフィーバー、日替わりで全員同じパターン。", controls:"スマホ・PC：タップ / クリック", url:"games/aobee_hoshiatsume_v1.html", img:"assets/title-covers/hoshi.jpg?v=official20261030"},
{id:"star", name:"あおびー 星降る大冒険", alias:"スターアドベンチャー スター アドベンチャー", cat:"アクション", feat:"全8ワールド · 全40ステージ完結", desc:"全8ワールド・40ステージの王道横スクロール。雪山・火山・機械都市・天空を越え、星の城の最終ボス、ノクス・ギアへ。可変ジャンプ、踏みつけ、バネやコンベアの仕掛けを使い分け、星と共鳴星を集めて進もう。", controls:"スマホ：左右＋ジャンプ・ダッシュ / PC：A・D、Z、X", url:"games/aobee_star_adventure_v01.html?v=0303", img:"assets/title-covers/star-adventure-v2.jpg?v=keyart-v2", flag:"NEW"}
];
const byId={}; GAMES.forEach(g=>byId[g.id]=g);

const FEATURED=[
{id:"city",tag:"この街を、育てよう。",long:"8つのシナリオから街を選び、道路・住宅・産業・公共施設を整備。火災や地震、沿岸都市では津波への備えも街の未来を左右する、ポータルの看板都市開発シム。"},
{id:"srpg",tag:"世界を、回し直せ！",long:"止まった世界をめぐる戦記。12機の仲間を育て、改造して出撃させるロボット戦略SLG。全36面（1周27面）、分岐ルートと合体攻撃、クリア後の後日談EXも収録。"},
{id:"grand",tag:"歯車を、取りもどせ！",long:"止まってしまった村の大歯車と、消えた7つの星歯を取りもどす長編RPG。全14章、釣り・レース・星集めのミニゲームや、てき＆なかま図鑑のコレクションも。"}
];
/* はじめての人へ（初見向けの入口3作）。看板作品（FEATURED）とは別枠で、
   トップ最上部に表示する。並びは とし指定：走れ！／押して！／MIX POWER。 */
const FIRST=[
{id:"runner",tag:"タップひとつで、走り出せ！",long:"タップでジャンプ、長押しで高く跳ぶランゲーム。操作はそれだけ。アイテムを集めて自己ベストに挑戦する、まず最初に走ってほしい1本。"},
{id:"puzzle",tag:"押して考えて、星へ届け。",long:"箱は押せるけれど引けない倉庫番パズル。すべての歯車ブロックを星へ運ぼう。一手戻すとヒントもあるから、初めてでも詰まらずに考えられる。"},
{id:"mix",tag:"つないで消す、連鎖の快感！",long:"同じブロックを4つつなげて消す落ちものパズル。わるびー戦のほか、連鎖問題は全71問。1手から、2手・3手先を読む問題まで。つないで消す連鎖の気持ちよさが味わえる、入口の1本。"}
];
/* わるびーショーケース用のタグラインと長め説明（idキー）。
   ここに無い作品は feat / desc で代替表示する。 */
const WARUBEE_SHOWCASE={
"night-workshop":{tag:"夜の工房に、しのび足。",long:"町の灯りが消えた夜、わるびーが音コマとしのび足を使って、見張りロボのいる工房へ潜り込む。全5章30面、歯車を集めて脱出する、わるびー初主演のステルスアクション。"},
"star-rail":{tag:"星空ゆきの、夜行便。",long:"分岐を切り替え、夜行便を指定の駅へ導く鉄道パズル。全3章・21路線、2面からすれ違い、4面からは発車の順番まで考える、星空の下の小さな頭脳戦。1路線から気軽に遊べる。"},
"moon-heist":{tag:"月のかけらを、いただく。",long:"月のかけらを集めて脱出する、光と影の潜入アクション。全5面、探照灯を避け、赤い警報床が消える瞬間を影で待つ。わるびーの怪盗仕事、始まる。"}
};
const AREAS=[
{name:"はぐるまタウン",sub:"街づくりと、のんびり暮らしの中心地",ac:"#3a967b",ids:["city","farm","derby"]},
{name:"森と星の神殿",sub:"探索と冒険の森、その奥の神殿",ac:"#3b7d78",ids:["temple","adventure","gear"]},
{name:"うみかぜ港",sub:"釣りとレースの港町",ac:"#168db5",ids:["fishing","race"]},
{name:"歯車工房と戦場",sub:"作って、育てて、戦う場所",ac:"#b3541e",ids:["night-workshop","srpg","yabou","mix","shooter","warubee-sabotage","warubee-circuit"]},
{name:"星空の高原",sub:"星をめぐる物語の丘",ac:"#5058a4",ids:["rpg","grand","guard","hoshi","moon-heist"]},
{name:"あそび広場",sub:"サクッと遊べる、みんなの広場",ac:"#c19333",ids:["runner","quiz","rhythm","rhythm-kobo","puzzle","golf","star","star-rail","warubee-dash"]}
];

/* あおびーの日替わりひとこと（21日ローテーション）。
   日付は閲覧者の暦日（日本ではJSTの0時）で切り替える。 */
const DAILY_LINES=[
"ぼくが街や村を守ってるから、安心して遊んでね。",
"今日はどんな冒険にでかけよう？",
"釣りもレースも、ぼくに任せてよ！",
"星がきれいな日は、高原でぼーっとするのもいいよね。",
"工房の歯車は今日も元気に回ってるよ。",
"広場のベンチでのんびりするのも、立派な冒険だよ。",
"港の風は気持ちいいよ。釣り竿、持った？",
"朝の見回りは終わったよ。次はどの街へ行こうかな。",
"小さな星を見つけたら、ポケットに入れておくんだ。",
"歯車がかみ合う音がすると、なんだか元気が出るよね。",
"わるびーが何かたくらんでいても、今日は見逃してあげる。",
"雨の日は工房でお茶を飲みながら、作戦を考える日にしよう。",
"迷子になったら、星の光を目印に帰ってくるんだよ。",
"今日の港は波が穏やかだね。釣れるかどうかは……仕様です。",
"神殿の入口まで見回りしてきたよ。異常なし！",
"走る前に、靴ひもと蝶ネクタイをチェックするのがぼくの流儀だよ。",
"星集めは焦らなくて大丈夫。一つずつでいいんだよ。",
"おいしいものを食べた日は、いつもより速く走れる気がするよ。",
"牧場の野菜が育っているか、のぞきに行ってみよう。",
"夜空を見上げる時間も、大事な冒険の準備だよ。",
"うまくいかない日があっても大丈夫。明日はあおびーに任せてよ！"
];

/* 文字サイズ切替（ふつう／大きく／特大）。選択は localStorage に保持し、
   CSS変数 --fscale 経由で全要素の font-size に効く。 */
(function(){
const KEY="aobee-fontsize";
function applyFs(v){
  if(v==="large"||v==="xlarge"){document.documentElement.dataset.fontsize=v;}
  else{document.documentElement.removeAttribute("data-fontsize");v="normal";}
  document.querySelectorAll("[data-fs]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.fs===v)));
}
let saved="normal";
try{saved=localStorage.getItem(KEY)||"normal";}catch(e){}
applyFs(saved);
document.querySelectorAll("[data-fs]").forEach(b=>b.addEventListener("click",()=>{applyFs(b.dataset.fs);try{localStorage.setItem(KEY,b.dataset.fs);}catch(e){}}));
})();

const dailyQuote=document.getElementById("dailyQuote");
if(dailyQuote){
const dailyNow=new Date();
const dayNumber=Math.floor(Date.UTC(dailyNow.getFullYear(),dailyNow.getMonth(),dailyNow.getDate())/86400000);
dailyQuote.textContent="今日のひとこと："+DAILY_LINES[dayNumber%DAILY_LINES.length];
}

let featIdx=0,featTimer=null;
const featTabs=document.getElementById("featTabs");
FEATURED.forEach((f,i)=>{const g=byId[f.id];const b=document.createElement("button");b.className="ftab";b.type="button";b.setAttribute("role","tab");b.innerHTML=`<b>${g.name}</b><span>${g.feat}</span>`;b.onclick=()=>{showFeat(i);restartFeat()};featTabs.append(b)});
function showFeat(i){featIdx=i;const f=FEATURED[i],g=byId[f.id];const img=document.getElementById("featImg");img.src=g.img;img.alt=g.name+"のタイトルイラスト";document.getElementById("featName").textContent=g.name;document.getElementById("featTag").textContent=f.tag;document.getElementById("featBadge").textContent=g.feat;document.getElementById("featDesc").textContent=f.long;const p=document.getElementById("featPlay");p.href=g.url;p.firstChild.textContent="あそぶ ";[...featTabs.children].forEach((b,j)=>{b.setAttribute("aria-selected",String(j===i));b.classList.toggle("ftab-on",j===i)})}
function restartFeat(){if(featTimer)clearInterval(featTimer);featTimer=setInterval(()=>showFeat((featIdx+1)%FEATURED.length),7000)}
showFeat(0);restartFeat();

let firstIdx=0,firstTimer=null;
const firstTabs=document.getElementById("firstTabs");
if(firstTabs){FIRST.forEach((f,i)=>{const g=byId[f.id];const b=document.createElement("button");b.className="ftab";b.type="button";b.setAttribute("role","tab");b.innerHTML=`<b>${g.name}</b><span>${g.feat}</span>`;b.onclick=()=>{showFirst(i);restartFirst()};firstTabs.append(b)});
function showFirst(i){firstIdx=i;const f=FIRST[i],g=byId[f.id];const img=document.getElementById("firstImg");img.src=g.img;img.alt=g.name+"のタイトルイラスト";document.getElementById("firstName").textContent=g.name;document.getElementById("firstTag").textContent=f.tag;document.getElementById("firstBadge").textContent=g.feat;document.getElementById("firstDesc").textContent=f.long;const p=document.getElementById("firstPlay");p.href=g.url;p.firstChild.textContent="あそぶ ";[...firstTabs.children].forEach((b,j)=>{b.setAttribute("aria-selected",String(j===i));b.classList.toggle("ftab-on",j===i)})}
function restartFirst(){if(firstTimer)clearInterval(firstTimer);firstTimer=setInterval(()=>showFirst((firstIdx+1)%FIRST.length),7000)}
showFirst(0);restartFirst();}

function placeHTML(g){const flag=g.flag?`<span class="place-flag">${g.flag}</span>`:"";return `<a class="place" href="${g.url}" target="_blank" rel="noopener" aria-label="${g.name}を遊ぶ（別タブで開きます）"><img src="${g.img}" alt="${g.name}のタイトルイラスト" loading="lazy"><span class="place-txt"><span class="place-name">${g.name}</span>${flag}<br><span class="place-feat">${g.feat}</span><br><span class="place-desc">${g.desc}</span></span></a>`}
/* あそびの星マップ：エリアごとのタブ切り替え（自動ローテーションなし。
   ユーザーが場所を選ぶためのUIなので、作法は看板作品パネルに合わせつつ
   表示は選択中エリアのみ）。AREAS の ids の作品は全てタブ経由で辿れる。 */
function areaHTML(a,i){return `<section class="area" style="--ac:${a.ac}"><div class="area-head"><span class="area-pin"><span>${i+1}</span></span><h3 class="area-name">${a.name}</h3></div><p class="area-sub">${a.sub}</p>${a.ids.map(id=>placeHTML(byId[id])).join("")}</section>`}
let mapIdx=0;
const mapTabs=document.getElementById("mapTabs"),mapBoard=document.getElementById("mapBoard");
AREAS.forEach((a,i)=>{const b=document.createElement("button");b.className="mtab";b.type="button";b.setAttribute("role","tab");b.innerHTML=`<b>${i+1}. ${a.name}</b><span>${a.ids.length}作品</span>`;b.onclick=()=>showArea(i);mapTabs.append(b)});
function showArea(i){mapIdx=i;mapBoard.innerHTML=areaHTML(AREAS[i],i);[...mapTabs.children].forEach((b,j)=>{b.setAttribute("aria-selected",String(j===i));b.classList.toggle("mtab-on",j===i)})}
showArea(0);

function libCardHTML(g){const flag=g.flag?`<span class="lib-flag">${g.flag}</span>`:"";return `<a class="lib-card" href="${g.url}" target="_blank" rel="noopener" aria-label="${g.name}を遊ぶ（別タブで開きます）"><div class="lib-cover"><img src="${g.img}" alt="${g.name}のタイトルイラスト" loading="lazy"></div><div class="lib-body"><span class="lib-cat">${g.cat}</span>${flag}<span class="lib-name">${g.name}</span><p class="lib-feat">${g.feat}</p><p class="lib-desc">${g.desc}</p><span class="lib-ctrl">${g.controls}</span><span class="lib-go">あそぶ ↗</span></div></a>`}
const grid=document.getElementById("grid"),search=document.getElementById("search");
/* わるびーコーナー: hero:"warubee" の作品を看板作品と同じショーケース形式で
   動的に描画する（タブ切替＋7秒自動ローテーション、作法は showFeat に合わせる）。
   作品が増えたら hero を付けるだけでタブが自動で増える。件数もここから出す。 */
const warubeeGames=GAMES.filter(g=>g.hero==="warubee");
let waruIdx=0,waruTimer=null;
const waruTabs=document.getElementById("waruTabs");
if(waruTabs)warubeeGames.forEach((g,i)=>{const b=document.createElement("button");b.className="wtab";b.type="button";b.setAttribute("role","tab");b.innerHTML=`<b>${g.name}</b><span>${g.feat}</span>`;b.onclick=()=>{showWaru(i);restartWaru()};waruTabs.append(b)});
function showWaru(i){if(!warubeeGames.length)return;waruIdx=i;const g=warubeeGames[i],s=WARUBEE_SHOWCASE[g.id]||{};const img=document.getElementById("waruImg");img.src=g.img;img.alt=g.name+"のタイトルイラスト";document.getElementById("waruName").textContent=g.name;document.getElementById("waruTag").textContent=s.tag||g.feat;document.getElementById("waruBadge").textContent=g.feat;document.getElementById("waruDesc").textContent=s.long||g.desc;const p=document.getElementById("waruPlay");p.href=g.url;p.firstChild.textContent="あそぶ ";[...waruTabs.children].forEach((b,j)=>{b.setAttribute("aria-selected",String(j===i));b.classList.toggle("wtab-on",j===i)})}
function restartWaru(){if(waruTimer)clearInterval(waruTimer);if(warubeeGames.length>1)waruTimer=setInterval(()=>showWaru((waruIdx+1)%warubeeGames.length),7000)}
if(waruTabs){showWaru(0);restartWaru()}
const warubeeCount=document.getElementById("warubeeCount");
if(warubeeCount)warubeeCount.textContent=`わるびー主演、全${warubeeGames.length}作品`;
/* ライブラリ絞り込み（主演チップ）。検索語と併用できる。 */
let heroFilter="all";
document.querySelectorAll("[data-hero]").forEach(b=>{
  if(b.dataset.hero==="warubee")b.textContent=`わるびー主演（${warubeeGames.length}）`;
  b.addEventListener("click",()=>{heroFilter=b.dataset.hero;document.querySelectorAll("[data-hero]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));renderGrid();});
});
function renderGrid(){const term=search.value.trim().toLocaleLowerCase();const vis=GAMES.filter(g=>(heroFilter==="all"||g.hero===heroFilter)&&(!term||(g.name+" "+g.cat+" "+g.feat+" "+g.desc+" "+g.controls+" "+(g.alias||"")).toLocaleLowerCase().includes(term)));grid.innerHTML=vis.map(libCardHTML).join("");document.getElementById("count").textContent=`${vis.length} / ${GAMES.length} 作品`;document.getElementById("empty").hidden=vis.length!==0}
search.addEventListener("input",renderGrid);renderGrid();

document.getElementById("footCount").textContent=`© 2026 AOBEE GAMES · 全${GAMES.length}作品`;
/* マップ見出しの作品数も GAMES 件数から出す（静的表記のズレ再発防止） */
const mapCount=document.getElementById("mapCount");
if(mapCount)mapCount.textContent=`場所から選ぶ、全${GAMES.length}作品`;

/* 人気ランキング用：ポータルからの「あそぶ」クリックを作品ごとに計測する。
   GoatCounter のイベント `play/<id>` として送り、ダッシュボードで集計する。
   ヒーロー（featPlay/firstPlay/waruPlay）・マップの場所カード・ライブラリ
   カードはすべて href=g.url のアンカーなので、委譲リスナー1つで全部拾える。
   ヒーローの「ゲームであそぶ」ボタンは href="#first" で作品URLではないため対象外。
   GAMES の url には `?v=...` 付きのものがあるので、比較時はクエリとハッシュを除く。
   計測はベストエフォート：goatcounter 未ロード時もエラーにせず、計測失敗が
   遷移を絶対に妨げない。ranking.html はデータが数週間溜まってから別PRで作る。 */
(function(){
const byUrl={};
GAMES.forEach(g=>{byUrl[g.url.split("?")[0].split("#")[0]]=g.id;});
document.addEventListener("click",function(ev){
  const a=ev.target&&ev.target.closest?ev.target.closest("a"):null;
  if(!a)return;
  const href=(a.getAttribute("href")||"").split("?")[0].split("#")[0];
  const id=byUrl[href];
  if(!id)return;
  try{
    if(typeof window!=="undefined"&&window.goatcounter&&typeof window.goatcounter.count==="function"){
      window.goatcounter.count({event:true,path:"play/"+id});
    }
  }catch(e){/* 計測失敗は無視し、遷移を妨げない */}
});
})();

