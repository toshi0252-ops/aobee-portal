const games = [
  [
    "AOBEE CITY",
    "この街を、\n育てよう。",
    "街づくり",
    "道路を引き、街を育て、災害にも備える本格都市開発シミュレーション。",
    "aobee_city.html",
    "#176f8d",
    "#9ed9df",
  ],
  [
    "あおびーの冒険",
    "冒険へ、\n出発！",
    "アクション",
    "あおびーと冒険の世界へ。",
    "aobee_adventure_v641_portal.html?v=ui49",
    "#438fe8",
    "#84d5fa",
  ],
  [
    "あおびー牧場",
    "のんびり\n牧場時間",
    "くらし",
    "あおびーの牧場で、自分のペースで遊ぼう。",
    "aobee_farm_v48_soil_water.html?v=ui49",
    "#3a967b",
    "#a2df9b",
  ],
  [
    "あおびー RPG",
    "星を忘れた\n世界へ",
    "RPG",
    "星と記憶をめぐる、あおびーたちの物語。",
    "rpg/index.html",
    "#5058a4",
    "#aba4df",
  ],
  [
    "あおびーと失われた歯車",
    "歯車を、\n取りもどせ！",
    "RPG",
    "止まった大歯車と7つの星歯をめぐる、全14章の大冒険。",
    "grand/index.html",
    "#3570a8",
    "#ffe066",
  ],
  [
    "あおびー大戦 〜星の歯車〜",
    "世界を、\n回し直せ！",
    "シミュレーション",
    "止まった世界をめぐる全24面＋EXの戦記。12機を育てて戦う、スパロボ風SLG。",
    "srpg/index.html",
    "#b3541e",
    "#ffd166",
  ],
  [
    "あおびー GRAND PRIX",
    "走り出せ、\nグランプリ！",
    "レース",
    "あおびーとレースに挑戦しよう。",
    "aobee_grand_prix_v41_portal.html",
    "#ed8451",
    "#ffd38a",
  ],
  [
    "AOBEE MIX POWER",
    "MIX\nPOWER!",
    "バラエティ",
    "あおびーのMIX POWERを楽しもう。",
    "AOBEE_MIX_POWER_v2.32_4GAUGE.html",
    "#bb65b4",
    "#f2abd5",
  ],
  [
    "あおびーの雑学クイズ！",
    "ひらめきの\n時間！",
    "クイズ",
    "雑学クイズで、知っていることも新しい発見も。",
    "aobee_quiz_v126_timer_gauge_motion_fix.html",
    "#c19333",
    "#f7d97e",
  ],
  [
    "あおびーのリズムパーティ！",
    "音にのって、\nパーティ！",
    "リズム",
    "あおびーとリズムを楽しもう。",
    "aobee_rhythm_game_v300_complete.html",
    "#bb63a8",
    "#f5a5c1",
  ],
  [
    "あおびー STAR SHOOTER",
    "STAR\nSHOOTER",
    "シューティング",
    "星の世界でシューティングに挑戦。",
    "aobee_shooter_v18_star_rush.html",
    "#3b579a",
    "#8e9fe6",
  ],
  [
    "あおびーの星守り",
    "星を守る\nあおびー",
    "バラエティ",
    "STAR GUARDの世界へ出かけよう。",
    "aobee_star_guard_v1_complete.html",
    "#437898",
    "#95cddb",
  ],
  [
    "走れ！あおびー",
    "走れ！\nあおびー",
    "アクション",
    "あおびーと一緒に、走り出そう。",
    "hashire_aobee_v3.2.html",
    "#378daa",
    "#86d9d5",
  ],
  [
    "あおびーのピコピコフィッシング",
    "海へ、\n釣りに行こう！",
    "釣り",
    "魚の動きを読んで釣り上げよう。",
    "aobee_pico_fishing_v68_portal.html",
    "#168db5",
    "#8ce6e5",
  ],
  [
    "あおびーと星の神殿 REMASTER",
    "星の神殿へ、\n冒険の旅",
    "アクション",
    "全5章＋追加冒険。探索と道具で、星の旅を広げよう。",
    "temple-remaster/remaster.html?v=43.1",
    "#3b7d78",
    "#d8c58b",
  ],
  [
    "押して！あおびー",
    "じっくり、\nひと押し。",
    "パズル",
    "考えながら遊ぶ、あおびーのパズル。",
    "oshite_aobee_superhard_reina_v15_hint.html?v=progress16",
    "#7f80b2",
    "#beb5e4",
  ],
  [
    "あおびー群星絵巻",
    "小さな星たちが、\n天下を動かす。",
    "SLG",
    "城を育て、兵糧を前線へ届ける戦国戦略シミュレーション。",
    "yabou/index.html?v=logistics111d",
    "#205152",
    "#d9bf83",
  ],
  [
    "あおびーゴルフ",
    "青空へ、\nナイスショット！",
    "スポーツ",
    "風とランを読んで18ホールへ。",
    "aobee_golf.html?v=golf10",
    "#258ca4",
    "#b6e77a",
  ],
  [
    "あおびーのほしあつめ",
    "星を、\nつかまえろ！",
    "バラエティ",
    "落ちてくる星と歯車を集める30秒勝負。",
    "aobee_hoshiatsume_v1.html",
    "#2b4c9a",
    "#ffd94d",
  ],
  [
    "あおびー 星降る大冒険",
    "星の光を、\n取り戻せ！",
    "アクション",
    "走って、跳んで、星と歯車の力で進む王道横スクロールアクション。",
    "aobee_star_adventure_v01.html?v=0100",
    "#197fc4",
    "#a8eb8a",
  ],
  [
    "あおびー STAR SHOOTER 2",
    "限界駆動、\nスターギア！",
    "シューティング",
    "3つのコアを組み替え、5つの宙域を突破するビルド型シューティング。",
    "aobee_star_shooter_2.html?v=release1",
    "#322a78",
    "#6fe8ff",
  ],
].map((g, i) => ({
  name: g[0],
  cover: g[1],
  category: g[2],
  description: g[3],
  url: "games/" + g[4],
  color: g[5],
  light: g[6],
  number: i + 1,
}));
const details = [
  [
    "8つのシナリオから街を選び、道路・住宅・産業・公共施設を整備。火災や地震、沿岸都市では津波への備えも街の未来を左右する。",
    "スマホ・PC：タップ／クリックで建設・整備",
    "8シナリオ · 災害・交通・観光",
    "city",
  ],
  [
    "敵も一緒に動くターン制の迷宮探索。食料・装備を使いながら、階段を探して次のフロアへ。",
    "スマホ：方向ボタン / PC：画面の案内",
    "迷宮探索",
    "adventure",
  ],
  [
    "畑を耕し、種をまき、水をやって収穫。住人との交流や動物のお世話も楽しめる牧場。",
    "スマホ：マップをタップ / PC：矢印・WASD",
    "のんびり育成",
    "farm",
  ],
  [
    "星と記憶をめぐる物語を、仲間と旅するRPG。探索・会話・戦闘を進めよう。",
    "スマホ：タップ・スティック / PC：矢印・WASD",
    "物語と冒険",
    "rpg",
  ],
  [
    "止まってしまった村の大歯車と、消えた7つの星歯を取りもどす長編RPG。釣り・レース・星集めのミニゲームや、てき＆なかま図鑑のコレクションも。",
    "スマホ：スティック＋ボタン / PC：矢印・WASD",
    "全14章 · 長編RPG",
    "grand",
  ],
  [
    "止まった世界をめぐる戦記。12機の仲間を育て、改造して出撃させるスパロボ風SLG。分岐ルートと合体攻撃、クリア後の後日談EXも収録。",
    "スマホ・PC：タップ／クリックで移動と攻撃",
    "全24面＋EX · 育成SLG",
    "srpg",
  ],
  [
    "アイテムとドリフトで競うレース。ひとりで走るほか、2台でのオンライン対戦にも対応。",
    "スマホ：左右＋アクセル / PC：矢印",
    "オンラインVS対応",
    "race-v2",
  ],
  [
    "同じブロックを4つつなげて消す、落ちものパズル。連鎖と4つのPOWERでわるびーに対抗。",
    "スマホ：移動・回転ボタン / PC：遊び方参照",
    "連鎖パズル",
    "mix",
  ],
  [
    "9ジャンルの雑学に挑戦。問題数・難易度・制限時間を選んで、自分に合ったクイズを。",
    "スマホ・PC：答えを選択",
    "知識で挑戦",
    "quiz",
  ],
  [
    "星キャッチ、ホームラン、お寿司など6つのリズム遊び。好きなステージからも遊べる。",
    "スマホ：タップ / PC：Space",
    "6つのリズム",
    "rhythm",
  ],
  [
    "自動ショットで敵を撃退。弾をかわしてゲージをため、スターラッシュで切り抜けよう。",
    "スマホ：下のパッドをスライド / PC：遊び方参照",
    "自動ショット",
    "shooter",
  ],
  [
    "あおびーとわるびーを道のそばに配置して星を守る防衛ゲーム。仲間と配置で作戦を立てよう。",
    "スマホ・PC：仲間を選んで配置",
    "タワー防衛",
    "guard",
  ],
  [
    "タップでジャンプ、長押しで高く跳ぶランゲーム。アイテムを集めて自己ベストに挑戦。",
    "スマホ：タップ・長押し / PC：クリック",
    "ジャンプで進む",
    "runner",
  ],
  [
    "クラシックとOCEAN HUNTの2つの操作で釣りに挑戦。キャストと巻き取りを使い分け、魚の図鑑と記録を集めよう。",
    "スマホ・PC：左右ボタン＋長押しキャスト",
    "2つの操作モード",
    "fishing",
  ],
  [
    "全5章のメインストーリーを収録。村・森・港・島を旅し、仲間と星の神殿へ。エンディング後も各地を探索できる。",
    "スマホ：横画面・左スティック＋右ボタン / PC：WASD・Space",
    "全5章 · 本編収録",
    "temple",
  ],
  [
    "箱は押せるけれど引けない。すべての歯車ブロックを星へ運ぶ、4段階の倉庫番パズル。",
    "スマホ：方向ボタン・スワイプ / PC：矢印",
    "一手戻す・ヒント",
    "puzzle",
  ],
  [
    "城ごとに発展方針を選び、兵糧の見込みを比べて前線を支える戦国戦略ゲーム。城下の市や武将たちの物語も楽しもう。",
    "スマホ：城をタップ / PC：クリック",
    "城の発展・兵糧見込み",
    "yabou-gunsei-v1",
  ],
];
details.push([
  "風・バウンド・ランとグリーンの傾斜を読むゴルフ。18H・9H・3Hを選んで、あおびーと青空カップへ。途中再開と５球練習にも対応。",
  "スマホ：地面で狙い＋ショット3回 / PC：矢印・Space",
  "18H・9H・3H / 途中再開",
  "golf",
]);
details.push([
  "落ちてくる星（10点）と金の歯車（30点）をタップで集める、30秒の反射神経ゲーム。コンボで倍率アップ、見逃しとイジワル星でコンボ消滅。残り10秒はフィーバー、日替わりで全員同じパターン。",
  "スマホ・PC：タップ / クリック",
  "30秒・コンボ倍率",
  "hoshi",
]);
details.push([
  "WORLD 1の全5ステージを収録。可変ジャンプ、踏みつけ、スターチャージ、ギアリンクを使い、草原の守護者グランモールへ挑もう。",
  "スマホ：左右＋ジャンプ・ダッシュ / PC：A・D、Z、X",
  "WORLD 1 · 全5ステージ",
  "star-adventure-v2",
]);
details.push([
  "ASSAULT・ORBIT・SUPPORTの3コアを選び、強化を重ねて5つの宙域へ。戦闘通信で進む物語と、コア別OVERDRIVE・エンディングを収録。",
  "スマホ：左スティック＋DRIVE / PC：矢印・WASD＋Space",
  "全5ステージ · 3コアビルド",
  "shooter2",
]);
games.forEach((game, i) => {
  if (game.url.includes("aobee_city")) game.newRelease = true;
  if (game.url.includes("aobee_golf")) game.development = true;
  if (game.url.includes("aobee_star_adventure")) game.newRelease = true;
  if (game.url.includes("aobee_star_shooter_2")) game.newRelease = true;
  if (game.category === "SLG") game.aliases = "あおびーの野望 七色戦国記";
  [game.description, game.controls, game.feature, game.preview] = details[i];
});
let selected = "すべて";
const filters = document.querySelector("#filters"),
  list = document.querySelector("#game-list"),
  search = document.querySelector("#search");
for (const category of ["すべて", ...new Set(games.map((g) => g.category))]) {
  const button = document.createElement("button");
  button.textContent = category;
  button.type = "button";
  button.setAttribute("aria-pressed", String(category === selected));
  button.onclick = () => {
    selected = category;
    for (const b of filters.children)
      b.setAttribute("aria-pressed", String(b === button));
    render();
  };
  filters.append(button);
}
function render() {
  const term = search.value.trim().toLocaleLowerCase();
  const visible = games.filter(
    (g) =>
      (selected === "すべて" || selected === g.category) &&
      (g.name + " " + g.category + " " + (g.aliases || ""))
        .toLocaleLowerCase()
        .includes(term),
  );
  list.replaceChildren();
  for (const g of visible) {
    const card = document.createElement("a");
    card.className = "card";
    card.href = g.url;
    card.target = "_blank";
    card.rel = "noopener";
    card.setAttribute("aria-label", g.name + "を遊ぶ（別タブで開きます）");
    card.style.setProperty("--color", g.color);
    card.style.setProperty("--light", g.light);
    const coverStage = g.preview === "city"
      ? `<div class="preview-stage"><img class="game-preview" src="games/aobee_city_title.webp?v=211" alt="${g.name}のタイトルイラスト" width="1600" height="900" loading="eager"></div>`
      : g.preview === "shooter2"
      ? `<div class="preview-stage"><img class="game-preview" src="assets/title-covers/shooter2.svg?v=release1" alt="${g.name}のタイトルイラスト" width="1600" height="900" loading="eager"></div>`
      : `<div class="preview-stage"><picture><source type="image/webp" srcset="assets/title-covers/${g.preview}.webp?v=${g.preview.startsWith("star-adventure") ? "keyart-v2" : g.preview.startsWith("yabou") ? "market111a" : ["temple", "golf"].includes(g.preview) ? "iphone1" : "official20261030"}"><img class="game-preview" src="assets/title-covers/${g.preview}.jpg?v=${g.preview.startsWith("star-adventure") ? "keyart-v2" : g.preview.startsWith("yabou") ? "market111a" : ["temple", "golf"].includes(g.preview) ? "iphone1" : "official20261030"}" alt="${g.name}のタイトルイラスト" width="1672" height="941" loading="eager"></picture></div>`;
    card.innerHTML = `<div class="cover">${coverStage}<div class="preview-meta"><span class="preview-feature">${g.feature}</span><span class="number">${String(g.number).padStart(2, "0")} / AOBEE</span></div></div><div class="body"><span class="tag">${g.category}</span>${g.newRelease ? '<span class="tag development-tag">NEW</span>' : ""}${g.development ? '<span class="tag development-tag">開発中</span>' : ""}<h3>${g.name}</h3><p>${g.description}</p><p class="game-controls">${g.controls}</p><div class="play">${g.development ? "開発中版をあそぶ" : "あそぶ"} ↗</div></div>`;
    const preview = card.querySelector(".game-preview");
    if (preview)
      preview.addEventListener(
        "error",
        () => {
          const source = preview.parentElement.querySelector("source");
          if (source) source.remove();
        },
        { once: true },
      );
    list.append(card);
  }
  document.querySelector("#count").textContent =
    `${visible.length} / ${games.length} 作品`;
  document.querySelector("#empty").hidden = visible.length !== 0;
}
search.addEventListener("input", render);
render();

// portal polish 20261107: きょうのあおびー（日替わり一言）＋フッター作品数
(() => {
  const lines = [
    "あおびーに任せてよ！",
    "……仕様です。",
    "失敗したって、もういっかい！",
    "きょうも、あそび日和。",
    "おもしろそうなこと、やってみたい！",
    "星は逃げないよ。たぶん。",
    "ひと遊びしてから、考えよう。",
  ];
  const quote = document.querySelector("#dailyQuote");
  if (quote) {
    const now = new Date();
    const day = Math.floor(
      (now - new Date(now.getFullYear(), 0, 0)) / 86400000,
    );
    let idx = day % lines.length;
    quote.textContent = "きょうのあおびー「" + lines[idx] + "」";
    const art = document.querySelector(".hero-art img");
    if (art) {
      art.title = "あおびーをタップ！";
      art.addEventListener("click", () => {
        let next = idx;
        while (next === idx) next = Math.floor(Math.random() * lines.length);
        idx = next;
        quote.textContent = "きょうのあおびー「" + lines[idx] + "」";
        if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          art.classList.remove("hop");
          void art.offsetWidth;
          art.classList.add("hop");
        }
      });
    }
  }
  const fc = document.querySelector("#footCount");
  if (fc) fc.textContent = String(games.length);
})();
