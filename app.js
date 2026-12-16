const Q = window.QUESTIONS || [];
const CATS = [
  ["vocab","語彙・コロケーション・熟語","単語の意味や決まった結びつき"],
  ["verb","動詞の形","時制・受動態・分詞・不定詞など"],
  ["count","冠詞・可算不可算・単複","a / the、数えられるかどうか"],
  ["adv","品詞（副詞）","動詞や分詞を修飾する形"],
  ["adj","品詞（形容詞）","名詞を修飾する形"],
  ["prep","前置詞","responsible for など"],
  ["noun","品詞（名詞）","名詞の形を選ぶ問題"],
  ["compound","複合名詞","名詞の塊の作り方"],
  ["pron","代名詞・関係詞","who / which / whose など"],
  ["conj","接続詞","although / because など"],
  ["comp","比較","than や as 〜 as など"],
];
const KEY = "toeic-part5-1800-v1";
let store = load();
let session = null;

function load(){
  try{
    const s = JSON.parse(localStorage.getItem(KEY)) || {wrong:[],best:null,answered:0,correct:0};
    if(!s.done) s.done = {};
    const valid = new Set(Q.map(q=>q.id));
    s.wrong = (s.wrong||[]).filter(id=>valid.has(id));
    Object.keys(s.done).forEach(id=>{ if(!valid.has(id)) delete s.done[id]; });
    return s;
  }catch(e){ return {wrong:[],best:null,answered:0,correct:0,done:{}}; }
}
function save(){ localStorage.setItem(KEY, JSON.stringify(store)); }
function shuffle(a){ a=[...a]; for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; }
function esc(s){ return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function show(id){ ["home","quiz","result"].forEach(x=>document.getElementById(x).hidden = x!==id); window.scrollTo(0,0); }

function renderHome(){
  document.getElementById("stats").innerHTML =
    `<div><b>${Q.length.toLocaleString()}</b>問題</div>`+
    `<div><b>${Object.keys(store.done).length.toLocaleString()}</b>やった問題</div>`+
    `<div><b>${store.wrong.length.toLocaleString()}</b>復習待ち</div>`;
  document.getElementById("reviewCount").textContent =
    store.wrong.length ? `${store.wrong.length}問たまっています` : "間違えた問題がここにたまります";
  document.getElementById("cats").innerHTML = CATS.map(([key,name,desc])=>{
    const qs = Q.filter(q=>q.cat===key);
    const n = qs.length;
    const done = qs.filter(q=>store.done[q.id]).length;
    const pct = n ? Math.round(done/n*100) : 0;
    return `<button class="mode catMode" data-cat="${key}">`+
      `<span class="catHead"><span class="catName">${name}（${n}問）</span>`+
      `<span class="catBarWrap"><span class="catBar" style="width:${pct}%"></span></span>`+
      `<span class="catProgress">${done}/${n}（${pct}%）</span></span>`+
      `<span class="catDesc">${desc}</span></button>`;
  }).join("");
  document.querySelectorAll("[data-cat]").forEach(b=>b.onclick=()=>start("cat",b.dataset.cat));
  const ua = navigator.userAgent;
  const note = document.getElementById("installNote");
  if(/iPhone|iPad/.test(ua)) note.textContent = "ホーム画面に追加するには、Safariの共有ボタンから「ホーム画面に追加」を選んでください。";
  else if(/Android/.test(ua)) note.textContent = "ホーム画面に追加するには、Chromeのメニューから「アプリをインストール」を選んでください。";
  show("home");
}

function start(mode, cat){
  let pool;
  if(mode==="random30") pool = shuffle(Q).slice(0,30);
  else if(mode==="endless") pool = shuffle(Q);
  else if(mode==="cat") pool = shuffle(Q.filter(q=>q.cat===cat)).slice(0,30);
  else if(mode==="review"){
    const ids = new Set(store.wrong);
    pool = shuffle(Q.filter(q=>ids.has(q.id)));
    if(!pool.length){ alert("復習待ちの問題はまだありません。まずはランダム30問からどうぞ🐾"); return; }
  }
  session = {mode, cat, pool, i:0, correct:0, answered:false};
  show("quiz"); renderQuestion();
}

function renderQuestion(){
  const q = session.pool[session.i];
  session.answered = false;
  const total = session.mode==="endless" ? "∞" : session.pool.length;
  document.getElementById("progressText").textContent = `${session.i+1} / ${total} 問目`;
  document.getElementById("scoreText").textContent = `正解 ${session.correct} 問`;
  document.getElementById("progressBar").style.width =
    session.mode==="endless" ? "100%" : `${(session.i/session.pool.length)*100}%`;
  document.getElementById("targetText").textContent = q.grammar;
  document.getElementById("questionText").textContent = q.q;
  document.getElementById("feedback").hidden = true;
  document.getElementById("nextBtn").hidden = true;
  const box = document.getElementById("choices");
  box.innerHTML = q.choices.map((c,i)=>
    `<button class="choice" data-i="${i}">(${"ABCD"[i]}) ${esc(c)}</button>`).join("");
  box.querySelectorAll(".choice").forEach(b=>b.onclick=()=>answer(Number(b.dataset.i)));
}

function answer(i){
  if(session.answered) return;
  session.answered = true;
  const q = session.pool[session.i];
  const ok = i === q.answer;
  if(ok) session.correct++;
  store.answered++; if(ok) store.correct++;
  store.done[q.id] = true;
  const wi = store.wrong.indexOf(q.id);
  if(!ok && wi<0) store.wrong.push(q.id);
  if(ok && wi>=0) store.wrong.splice(wi,1);
  save();
  document.querySelectorAll(".choice").forEach((b,j)=>{
    b.disabled = true;
    if(j===q.answer) b.classList.add("correct");
    else if(j===i) b.classList.add("wrong");
  });
  document.getElementById("scoreText").textContent = `正解 ${session.correct} 問`;
  const fb = document.getElementById("feedback");
  fb.innerHTML =
    `<div class="verdict ${ok?"ok":"ng"}">${ok?"⭕ 正解！":"❌ ざんねん"}</div>`+
    `<dl><dt>正解</dt><dd>(${"ABCD"[q.answer]}) ${esc(q.choices[q.answer])}</dd>`+
    `<dt>解説</dt><dd>${esc(q.exp)}</dd>`+
    `<dt>訳</dt><dd>${esc(q.trans)}</dd>`+
    `<dt>文法事項</dt><dd>${esc(q.grammar)}</dd></dl>`;
  fb.hidden = false;
  const next = document.getElementById("nextBtn");
  next.textContent = (session.mode!=="endless" && session.i===session.pool.length-1) ? "結果を見る" : "次の問題へ";
  next.hidden = false;
  next.scrollIntoView({behavior:"smooth",block:"nearest"});
}

function next(){
  session.i++;
  if(session.mode==="endless" && session.i>=session.pool.length){
    session.pool = shuffle(Q); session.i = 0;
  }
  if(session.mode!=="endless" && session.i>=session.pool.length) return finish();
  renderQuestion();
}

function finish(){
  const total = session.pool.length, c = session.correct;
  if(session.mode==="random30"){
    if(!store.best || c>store.best.correct){ store.best={correct:c,total}; save(); }
  }
  document.getElementById("resultTitle").textContent = `${total}問中 ${c}問 正解！`;
  document.getElementById("resultText").textContent =
    c===total ? "全部正解です。すごいです💮" :
    c>=total*0.8 ? "よくできました。この調子です💮" :
    c>=total*0.5 ? "半分以上できました。間違えた問題は復習に入れてあります💮" :
    "最後まで解ききりました。それが一番大事です💮 間違えた問題は復習で少しずつどうぞ。";
  document.getElementById("bestText").textContent =
    store.best ? `ランダム30問の最高記録：${store.best.correct} / ${store.best.total} 問` : "";
  show("result");
}

document.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>start(b.dataset.mode));
document.getElementById("nextBtn").onclick = next;
document.getElementById("quitBtn").onclick = renderHome;
document.getElementById("homeBtn").onclick = renderHome;
document.getElementById("againBtn").onclick = ()=>start(session.mode, session.cat);
renderHome();

if("serviceWorker" in navigator){
  window.addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));
}
