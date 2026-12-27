import{j as e}from"./index-BSQOUxx_.js";import{d as A,k as a,G as W,f as v,Z as F}from"./adventure-F4I53fbL.js";import"./DetailPanel-D0DYPIxN.js";import"./PresenceBrowser-EbUrxndD.js";const i=[{text:`日期不重要，那是24年的2月23号；
我刚刚接到报告，来新子层级做前哨。
它在不断向下环绕，深埋于Level 3的一角；
这里只能听见引擎底噪，以及我前进的步调。`},{text:`巨大的机器，嗡嗡回响；
一步步向下，越来越吵。`},{text:`无谓的尝试，不过彷徨；
汽笛声轰鸣，齿轮牢靠。`},{text:`螺旋触底，砖墙围绕；
不断深入，数里之遥。`},{text:`我问询着自己，这究竟有什么意义？
距离两个层级的交界，已经过去多少个千米。`},{text:`这么多机器，绝非人造；
它们自发行动，聚集于此。`},{text:`悄无声息，行踪难料；
在这现实糅杂，混乱的后室。`},{text:`引擎的咆哮，越发响亮；
我独自于此，心中惶惶。`},{text:`我已太过深入，迷途难返；
不觉搁浅，远离人烟。`},{text:`Level 3的地面，坚硬如初；
螺旋的回廊，唯机器不变。`},{text:`墙壁隔绝一切，只有轰鸣如素；
深入地心，一步步沦陷。`},{text:`我已经下降百里，这里别无他物；
机器永恒地运作，延伸着螺旋的路。`},{text:`我相信在更深处一定能有所发现；
但我错了，这里只有机器和我，相见两厌。`},{text:`机器出现于此，没有任何意义；
虽然它们的目的，昭然若揭。`},{text:`我们的存在，它们毫不顾忌；
它们只是在忙着，一圈圈向下排列。`},{text:`目的是脑中天生的意念；
无须深思，即可付诸实践。`},{text:`然而面对这些随意摆放的机器，你才会发现：
在这里寻找目的，不过是自我欺骗。`}];function I(s){return s<=0?"引擎底噪":s<=1?"嗡嗡回响":s<=6?"汽笛声轰鸣":s<=9?"引擎的咆哮":"轰鸣如素"}const U=3,z=2,y="在这里寻找目的，不过是自我欺骗。",o={place:"螺旋回廊",circle:"第",circleUnit:"圈",ground:"Level 3 的地面",step:"继续往下走",lastStep:"再往前走一步",done:"再往下已经没有路了。"};function Z({stamina:s,san:d,onStamina:g,onSan:L,disabled:c,cheatMode:N,onDie:S}){const x=A(c),[t,O]=a("Level36OldGame/Level36OldGame/idx",0),[G,m]=a("Level36OldGame/Level36OldGame/line",""),[p,_]=a("Level36OldGame/Level36OldGame/done",!1),E=i[t],h=t>=i.length-1,f=c||p,D="inline-flex items-center gap-1 px-2 py-1 rounded border border-wikidot-border text-xs text-wikidot-dark transition-colors hover:bg-wikidot-hover disabled:opacity-60 disabled:cursor-not-allowed",M=()=>{if(!f){if(h){_(!0),m(y),N||S(y);return}O(t+1),m(""),g(Math.max(0,s-U)),L(Math.max(0,d-z)),x.roll()}},l=i.map((r,n)=>{const w=i.length>1?n/(i.length-1):0,T=26+w*300;return{x:110+(58-w*30)*Math.cos(n*.95+.6),y:T}}),u=r=>r.x.toFixed(1)+","+r.y.toFixed(1),k=l.slice(0,t+1).map(u).join(" "),b=l.slice(t).map(u).join(" "),j=l[t];return e.jsx("div",{className:"space-y-2",children:e.jsxs(W,{scene:e.jsx(e.Fragment,{children:e.jsx("div",{className:"rounded border border-wikidot-border bg-wikidot-bg p-2",children:e.jsxs("svg",{viewBox:"0 0 220 350",className:"mx-auto block h-[280px] w-full max-w-[260px]",role:"img",children:[e.jsx("line",{x1:"14",y1:"14",x2:"206",y2:"14",stroke:"#9ca3af",strokeWidth:"1",strokeDasharray:"4 3"}),e.jsx("text",{x:"16",y:"10",fontSize:"9",fill:"#9ca3af",children:o.ground}),b&&e.jsx("polyline",{points:b,fill:"none",stroke:"#d1d5db",strokeWidth:"1.5",strokeDasharray:"3 4"}),k&&e.jsx("polyline",{points:k,fill:"none",stroke:"#3b82f6",strokeWidth:"2"}),l.map((r,n)=>e.jsx("circle",{cx:r.x,cy:r.y,r:n===t?4.5:2,fill:n===t?"#2563eb":n<t?"#93c5fd":"#e5e7eb"},n)),e.jsx("text",{x:j.x+8,y:j.y+3.5,fontSize:"9",fill:"#2563eb",fontWeight:"600",children:t+1})]})})}),children:[e.jsxs("div",{className:"rounded border border-wikidot-border bg-wikidot-hover p-3",children:[e.jsxs("div",{className:"flex items-center justify-between gap-2",children:[e.jsx("span",{className:"text-sm text-wikidot-dark",children:o.place}),e.jsxs("span",{className:"shrink-0 text-xs text-wikidot-muted tabular-nums",children:[o.circle," ",t+1," ",o.circleUnit," · 体力 ",v(s)," · San ",v(d)]})]}),e.jsx("p",{className:"mt-1 text-[11px] text-wikidot-muted",children:I(t)}),e.jsx("p",{className:"mt-2 whitespace-pre-line text-xs leading-6 text-wikidot-dark",children:G||E.text})]}),e.jsxs("div",{className:"flex flex-wrap items-center gap-2",children:[p?e.jsx("p",{className:"text-xs text-wikidot-muted",children:o.done}):e.jsxs("button",{type:"button",disabled:f,onClick:M,className:D,children:[e.jsx(F,{className:"w-3.5 h-3.5"}),h?o.lastStep:o.step]}),x.node]})]})})}export{Z as Level36OldGame};
