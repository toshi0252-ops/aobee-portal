/* 『あおびーのピコピコフィッシング』用フォント注入（ポータル入口ラッパーから読込）
 * 本体（iframe内の単一HTML）は無変更のまま、読込完了時に
 * assets/fishing-font.css を本体ドキュメントへ注入する。
 * 注入先: 題字・見出し=Yuji Boku / 本文・UI・図鑑=Yomogi（詳細は fishing-font.css）。 */
(function () {
  var frame = document.getElementById("gameFrame");
  if (!frame) return;
  function inject() {
    var d;
    try { d = frame.contentDocument; } catch (e) { return; }
    if (!d || !d.head || d.getElementById("fishingFontCss")) return;
    var link = d.createElement("link");
    link.id = "fishingFontCss";
    link.rel = "stylesheet";
    link.href = "../assets/fishing-font.css?v=1";
    d.head.appendChild(link);
  }
  frame.addEventListener("load", inject);
  inject();
  /* 読込タイミング差・head再構築に備えた冪等な再試行（注入済みなら何もしない） */
  var n = 0;
  var timer = setInterval(function () {
    inject();
    if (++n >= 20) clearInterval(timer);
  }, 500);
})();
