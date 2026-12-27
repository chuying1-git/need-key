<!DOCTYPE html>
<!--
  ⚠️ 这里**故意没有** `translate="no"` / `<meta name="google" content="notranslate">`：
     那两个标记能让浏览器内置翻译彻底不碰本页（也就绝不会崩），但代价是**页内再也翻不了**。
     2026-10-22 牢趋报了「用内置翻译器游戏会崩溃」，选择的是**保住翻译功能** ⇒
     防崩补丁放在 `src/utils/translateGuard.ts`（两个入口的 createRoot 之前调用），
     DOM 层兜住翻译器把文本包进 `<font>` 之后 React 摘节点抛的 NotFoundError。
     哪天不想要翻译了，把上面两个标记加回来是更彻底的做法。
-->
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="light dark" />
    <script>
      // 首屏防闪烁：在样式生效前应用已保存的主题
      (function () {
        try {
          var t = localStorage.getItem('backrooms-map-theme');
          if (t !== 'light' && t !== 'dark') {
            t = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
          }
          if (t === 'dark') document.documentElement.classList.add('dark');
          document.documentElement.style.colorScheme = t;
        } catch (e) {}
      })();
    </script>
    <script>
      // 缓存自愈：打开页面时问一句「线上是不是新版本」，不是就带着新版本号重进一次。
      // 为什么要：HTML 只有 Last-Modified、没有 Cache-Control / ETag → 浏览器按启发式缓存留旧副本，
      //   外面还挂着一层 CDN 按路径缓存；而旧 HTML 指向的 /assets/<hash>.js 已随发布被替换
      //   → 结果就是「必须手动清缓存才能看到新版」。
      // 怎么绕：实测带查询串的 URL 两层缓存都不命中、必回源 —— 探针用 ?t=，跳转用 ?b=。
      // 版本号由构建注入（vite.config.ts 的 mxbokxjr），对不上就换版本号重进。
      (function () {
        var BUILD = 'mxbokxjr';
        if (!BUILD || BUILD.charAt(0) === '_') return; // 本地 dev 没被替换 → 不探
        var m = location.search.match(/[?&]b=([^&]*)/);
        if (m && decodeURIComponent(m[1]) === BUILD) return; // 已经在最新版上，省一次请求
        try {
          var x = new XMLHttpRequest();
          x.open('GET', '/build.json?t=' + Date.now(), true);
          x.timeout = 5000;
          x.onload = function () {
            if (x.status !== 200) return;
            var remote = '';
            try {
              remote = JSON.parse(x.responseText).build || '';
            } catch (e) {
              return;
            }
            if (remote && remote !== BUILD) {
              location.replace(location.pathname + '?b=' + encodeURIComponent(remote));
            }
          };
          x.send();
        } catch (e) {}
      })();
    </script>
    <title>后室地图 - Backrooms Map</title>
    <script type="module" crossorigin src="/assets/main-ClMuIA8r.js"></script>
    <link rel="modulepreload" crossorigin href="/assets/index-BSQOUxx_.js">
    <link rel="modulepreload" crossorigin href="/assets/rotate-cw-BsaGNmVz.js">
    <link rel="modulepreload" crossorigin href="/assets/tree-deciduous-CMr7CwYp.js">
    <link rel="modulepreload" crossorigin href="/assets/chevron-up-CytUE3uf.js">
    <link rel="modulepreload" crossorigin href="/assets/zoom-out-_UHse4DF.js">
    <link rel="stylesheet" crossorigin href="/assets/index-Bn1c5D3Y.css">
    <link rel="stylesheet" crossorigin href="/assets/main-BnuhLJ6X.css">
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>
