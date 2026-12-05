(function(){
const IND=["Business services","Engineering & A/E services","Industrial services","Manufacturing","Healthcare services","Logistics","Distribution","Construction trades","Software / SaaS","Consumer"];
const REG=["Northeast","Mid-Atlantic","Southeast","Midwest","Southwest","West"];
const SAMPLE={eqAvail:3,bbMult:4.5,pack:"sba",rate:10.25,term:10,minDscr:1.25,eqMin:10,cap:5,snPct:10,snRate:6,snTerm:5,capex:10,
 inds:["Business services","Engineering & A/E services","Industrial services","Healthcare services"],regs:["Northeast","Mid-Atlantic"],
 minEmp:10,maxConc:20,marginCeil:35,growthFlag:30,hold:5,growth:5,exitMult:6,stake:25,tgtIrr:20,tax:25,
 dName:"Sample — Northeast energy engineering firm (illustrative)",dInd:"Engineering & A/E services",dReg:"Northeast",r0:1.2,r1:"",r2:4.6,basis:"ebitda",e1:2.2,e0:"",ask:"",dMult:6,salary:0.15,emp:12,conc:"",
 qBid:true,qStrat:true,qLic:true,qReg:true,qSba:true};
const PACKS={sba:{rate:10.25,term:10,minDscr:1.25,eqMin:10,cap:5,capLbl:"Loan cap ($M)",note:"SBA 7(a): coverage tested on last fiscal year or two-year average, projections not accepted; $5M loan cap."},
 conv:{rate:9,term:7,minDscr:1.35,eqMin:20,cap:3,capLbl:"Max leverage (x EBITDA)",note:"Conventional: cap is senior debt as a multiple of EBITDA. Lenders vary; 2.5–3.5x is a common range."}};
const $=id=>document.getElementById(id);
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
IND.forEach(i=>{$("indChips").insertAdjacentHTML("beforeend",`<label class="chip"><input type="checkbox" name="ind" value="${i}">${i}</label>`);$("dInd").insertAdjacentHTML("beforeend",`<option>${i}</option>`)});
REG.forEach(r=>{$("regChips").insertAdjacentHTML("beforeend",`<label class="chip"><input type="checkbox" name="reg" value="${r}">${r}</label>`);$("dReg").insertAdjacentHTML("beforeend",`<option>${r}</option>`)});
const NUMS=["eqAvail","invEq","bbMult","rate","term","minDscr","eqMin","cap","snPct","snRate","snTerm","capex","living","salary","minEmp","maxConc","marginCeil","growthFlag","hold","growth","exitMult","stake","tgtIrr","tax","r0","r1","r2","e1","e0","ask","offer","liab","dMult","emp","conc"];
const BOOLS=["qBid","qStrat","qLic","qReg","qSba"];
const EXTRA=["fy","src","t4","t5","t6","callNotes","bb","aSec","aDiff","thesis","thFit","thNote","abJson","sTax","t4n","t5n","t6n","t4s","t5s","t6s"];const SRCN={cim:"the memorandum",broker:"the broker",owner:"the owner",lender:"the lender",own:"my own estimate"};const THL={strong:"Strong",partial:"Partial",weak:"Weak"};
const myTh=d=>store.get("bsim-thesis-v1")||d||"";
const thMap=()=>{try{return JSON.parse(store.get("bsim-thfit-v1")||"{}")||{}}catch(e){return {}}};const SRCL={teaser:"Teaser",cim:"CIM",verified:"Verified"};
let mode=store.get("bsim-dl-mode");
function load(s){
  NUMS.forEach(k=>$(k).value=s[k]??"");$("dName").value=s.dName;$("dInd").value=s.dInd;$("dReg").value=s.dReg;
  (s.pack==="conv"?$("packConv"):$("packSba")).checked=true;(s.basis==="sde"?$("bSde"):$("bEbitda")).checked=true;
  document.querySelectorAll("input[name=ind]").forEach(c=>c.checked=s.inds.includes(c.value));
  document.querySelectorAll("input[name=reg]").forEach(c=>c.checked=s.regs.includes(c.value));
  BOOLS.forEach(k=>$(k).checked=!!s[k]);
  EXTRA.forEach(k=>$(k).value=s[k]??"");if(!$("src").value)$("src").value="teaser";
  if(!$("bb").value&&(s.dName||"").includes("(simulation)"))$("bb").value="marjorie";
  if($("bbSel")&&$("bb").value)$("bbSel").value=$("bb").value;
  abDraw();
  if(!$("thesis").value&&(!$("bbSel")||$("bbSel").value!=="dion"))$("thesis").value=myTh("");
}
function read(){
  const s={};NUMS.forEach(k=>s[k]=$(k).value);s.dName=$("dName").value;s.dInd=$("dInd").value;s.dReg=$("dReg").value;
  s.pack=$("packConv").checked?"conv":"sba";s.basis=$("bSde").checked?"sde":"ebitda";
  s.inds=[...document.querySelectorAll("input[name=ind]:checked")].map(c=>c.value);
  s.regs=[...document.querySelectorAll("input[name=reg]:checked")].map(c=>c.value);
  BOOLS.forEach(k=>s[k]=$(k).checked);EXTRA.forEach(k=>s[k]=$(k).value);return s;
}
const n=v=>{const x=parseFloat(v);return isFinite(x)?x:null};
const money=v=>v==null||!isFinite(v)?"—":(v<0?"−":"")+"$"+(Math.abs(v)>=10?Math.abs(v).toFixed(1):Math.abs(v).toFixed(2))+"M";
const x2=v=>v==null||!isFinite(v)?"—":v.toFixed(2)+"x";
const x1=v=>v==null||!isFinite(v)?"—":v.toFixed(1)+"x";
const pct=v=>v==null||!isFinite(v)?"—":(v*100).toFixed(0)+"%";
const lab=c=>c==="pass"?"Pass":c==="review"?"Review":c==="na"?"Not needed":c==="gap"?"Small gap":"Fail";
function af(rate,yrs){const r=rate/12,m=yrs*12;return r===0?1/yrs:r/(1-Math.pow(1+r,-m))*12}
function bal(L,rate,yrs,heldYrs){if(L<=0)return 0;const r=rate/12,m=yrs*12,p=Math.min(heldYrs*12,m);if(p>=m)return 0;if(r===0)return L*(1-p/m);return L*(Math.pow(1+r,m)-Math.pow(1+r,p))/(Math.pow(1+r,m)-1)}
function esc(t){return String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))}

function model(s){
  const P={eqOwn:n(s.eqAvail)||0,eqAvail:(n(s.eqAvail)||0)+(n(s.invEq)||0),mult:n(s.bbMult)||5,pack:s.pack,rate:(n(s.rate)||0)/100,term:n(s.term)||10,minDscr:n(s.minDscr)||1.25,
    eqMin:(n(s.eqMin)||0)/100,cap:n(s.cap)||0,sn:(n(s.snPct)||0)/100,snRate:(n(s.snRate)||0)/100,snTerm:n(s.snTerm)||5,capex:(n(s.capex)||0)/100,
    living:n(s.living)||0,sal:n(s.salary)||0,sde:s.basis==="sde",tax:(n(s.tax)??25)/100};
  function structure(price,E){
    const sn=P.sn*price,target=Math.max(0,price*(1-P.eqMin-P.sn));
    const cap=P.pack==="sba"?P.cap:P.cap*Math.max(0,cash(E));
    let senior=Math.min(target,cap),sized=false;
    if(E!=null&&E>0){const room=cash(E)/(P.minDscr+0.002)-sn*af(P.snRate,P.snTerm),mx=Math.max(0,room/af(P.rate,P.term));if(mx<senior-1e-9){senior=mx;sized=true}}
    const equity=price-sn-senior;
    const ds=senior*af(P.rate,P.term)+sn*af(P.snRate,P.snTerm);
    return {sn,senior,equity,ds,capped:target>cap,sized,want:Math.min(target,cap)};
  }
  // lender's cash: earnings after a market CEO salary (if SDE) and capex
  const cash=E=>E*(1-P.capex)-(P.sde?P.sal:0)-P.living;
  const dscr=(E,st)=>st.ds>0?cash(E)/st.ds:Infinity;
  function returns(st,E,H,g,xm){
    let fcf=0;
    for(let y=1;y<=H;y++){
      const Ey=E*Math.pow(1+g,y),c=cash(Ey);
      const p1=bal(st.senior,P.rate,P.term,y-1)-bal(st.senior,P.rate,P.term,y),p2=bal(st.sn,P.snRate,P.snTerm,y-1)-bal(st.sn,P.snRate,P.snTerm,y);
      const ds=(y<=P.term?st.senior*af(P.rate,P.term):0)+(y<=P.snTerm?st.sn*af(P.snRate,P.snTerm):0);
      const interest=Math.max(0,ds-p1-p2);
      fcf+=c-ds-Math.max(0,P.tax*(c-interest));
    }
    const exitEV=E*Math.pow(1+g,H)*xm,debt=bal(st.senior,P.rate,P.term,H)+bal(st.sn,P.snRate,P.snTerm,H);
    const eq=exitEV-debt+fcf;
    return {eq,exitEV,debt,fcf,paid:st.senior+st.sn-debt};
  }
  return {P,structure,cash,dscr,returns};
}


function renderCmp(s){
  const keys=Object.keys(GS);if(!keys.length){$("cmpBox").hidden=true;return}
  const hasTh=true,TM=thMap(),mx=n(s.maxConc)||20;
  const rows=keys.map(k=>{const g=GS[k],d=Object.assign({},s,{basis:g[3],salary:0.15}),M=model(d),P=M.P,e=g[4],ask=g[5];
    const ea=P.sde?e-P.sal:e,pm=ea>0?ask/ea:null,st=M.structure(ask,e),cov=M.dscr(e,st);
    let maxP=null;for(let p=0.25;p<=60;p+=0.05){const t=M.structure(p,e);if(t.equity<=P.eqAvail+1e-9&&M.dscr(e,t)>=P.minDscr)maxP=p;else if(maxP!==null)break}
    const uc=/under contract/i.test(g[0]);
    const T=[["Sector",s.inds.includes(g[1])?"pass":"fail",s.inds.includes(g[1])?g[1]:g[1]+" is outside the buy box"],
      ["Size",ea>=0.6-1e-9&&ea<=2+1e-9?"pass":"fail",money(ea)+" after a manager (range $0.6M to $2M)"],
      (()=>{const lim=Math.min(maxP==null?0:maxP,5*ea),ok=maxP!=null&&maxP>=ask-0.03&&pm!=null&&pm<=5.05;return ["Price",ok?"pass":"review",ok?"Asking price is affordable and about 5x or less":maxP==null?"No price works with this buy box":"Offer about "+money(lim)+" ("+x1(lim/ea)+"): asking is "+(pm>5.05?"above about 5x":"above what your equity can carry")]})(),
      ["Customers",g[7]===""?"review":g[7]<=mx?"pass":"fail",g[7]===""?"Not disclosed":"Top customer "+g[7]+"%"],
      ["Available",uc?"fail":"pass",uc?"Under contract to another buyer":"Open"]];
    const hard=T.some(t=>t[1]==="fail"),pass=T.filter(t=>t[1]==="pass").length,th=TM[k]?TM[k][0]:TH[k]?TH[k][0]:"";
    return {k,g,ea,pm,cov,maxP,T,hard,pass,th,score:(hard?-100:0)+pass*10+(th==="strong"?2:th==="partial"?1:0)+Math.min(ea,2)/4}});
  rows.sort((a,b)=>b.score-a.score);
  const thL={strong:["pass","Strong"],partial:["review","Partial"],weak:["fail","Weak"]};
  $("cmpBox").innerHTML=`<div class="eyebrow">All listings · teaser stage</div>
    <h2>Compare listings on what a teaser can show</h2>
    <p class="note" style="font-size:13px">Ownable, sturdy and a real seller need the CIM or a call, so every teaser scores about the same on those. This table ranks only on what a teaser does show: sector, size, price, customers and whether the business is still available. A price above what you can pay is not a dead end: it tells you where to offer.</p>
    <div class="tscroll"><table><thead><tr><th>Listing</th><th>Earnings after a manager</th><th>Asking ÷ earnings</th><th>Coverage at asking</th><th>Most you can pay</th>${rows[0].T.map(t=>`<th>${t[0]}</th>`).join("")}${hasTh?"<th>Your thesis</th>":""}<th></th></tr></thead><tbody>${rows.map(r=>`<tr${r.hard?' style="opacity:.55"':""}><td>${r.k}<div class="note">${esc(r.g[0])}</div></td><td class="num">${money(r.ea)}</td><td class="num">${r.pm==null?"—":x1(r.pm)}</td><td class="num">${x2(r.cov)}</td><td class="num">${money(r.maxP)}</td>${r.T.map(t=>`<td title="${esc(t[2])}"><span class="pill ${t[1]}">${t[1]==="pass"?"Pass":t[1]==="review"?"Check":"No"}</span></td>`).join("")}${hasTh?`<td>${r.th?`<span class="pill ${thL[r.th][0]}">${thL[r.th][1]}</span>`:"—"}</td>`:""}<td><button type="button" class="cmpOpen" data-k="${r.k}">Open</button></td></tr>`).join("")}</tbody></table></div>
    <p class="note">Faded rows fail on sector, size, customers or availability. Hover a result for the reason. "Your thesis" shows the fit you set on each deal; open a listing to set it. "Check" on price shows where to offer; on customers, the teaser doesn't say.</p>`;
  document.querySelectorAll(".cmpOpen").forEach(b=>b.onclick=()=>{const sel=$("dealSel");sel.value=b.dataset.k;sel.dispatchEvent(new Event("change"))});
}

let LAST=null;
const BRIEF_CSS=`*{box-sizing:border-box}body{margin:0;background:#fff}
.brief{--ink:#18221f;--muted:#5d6b66;--line:#d9dfdb;--accent:#006644;--soft:#e0efe9;--deep:#006644;--pass:#2f7d4f;--passbg:#e3f2e8;--review:#9a6a00;--reviewbg:#fbf0d5;--fail:#b23a2e;--failbg:#f8e1dd;
 max-width:820px;margin:0 auto;background:#fff;color:var(--ink);font:11.5px/1.36 "IBM Plex Sans","Segoe UI",system-ui,-apple-system,Roboto,Arial,sans-serif;border:1px solid var(--line);-webkit-print-color-adjust:exact;print-color-adjust:exact}
.brief .band{background:var(--deep);color:#fff;padding:9px 28px;display:flex;justify-content:space-between;align-items:center;gap:16px}
.brief .wm{font:700 20px/1 "Bricolage Grotesque","Segoe UI",system-ui,sans-serif;letter-spacing:-.01em}.brief .wm i{font-style:normal;color:#a9e6cd}
.brief .btag{font-size:11px;color:#d3ece2;margin-top:5px}.brief .meta{text-align:right;font-size:10.5px;color:#d3ece2;letter-spacing:.05em;text-transform:uppercase;line-height:1.6}.brief .meta b{color:#fff;font-weight:600}
.brief .sheet{background:#fff}.brief .band.slim{padding:6px 28px}.brief .band.slim .wm{font-size:14px}.brief .sheet+.sheet{border-top:1px solid var(--line)}
.brief .body{padding:11px 28px 10px}
.brief h1{font:700 21px/1.2 "Bricolage Grotesque","Segoe UI",system-ui,sans-serif;margin:0 0 2px}.brief .sub{color:var(--muted);margin:0 0 9px}
.brief h2{font-size:10.5px;letter-spacing:.09em;text-transform:uppercase;color:var(--accent);margin:13px 0 6px;display:flex;align-items:center;gap:8px}.brief h2:after{content:"";flex:1;height:1px;background:var(--line)}
.verd{border-radius:7px;padding:9px 14px;border-left:6px solid var(--review);background:var(--reviewbg)}
.verd.pass{border-color:var(--pass);background:var(--passbg)}.verd.fail{border-color:var(--fail);background:var(--failbg)}
.verd .row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.verd .t{font:700 16px/1.25 "Bricolage Grotesque","Segoe UI",system-ui,sans-serif}
.verd ul{margin:6px 0 0 18px;padding:0}.verd li{margin:2px 0}
.tally{display:flex;gap:6px}.tally span{font-size:10.5px;font-weight:650;padding:3px 9px;border-radius:999px;color:#fff;white-space:nowrap}
.tally .p{background:var(--pass)}.tally .o{background:var(--review)}.tally .f{background:var(--fail)}
.bp{display:inline-block;font-size:10.5px;font-weight:650;padding:2px 9px;border-radius:999px;white-space:nowrap;color:#fff;background:var(--muted)}
.bp.pass{background:var(--pass)}.bp.review,.bp.gap{background:var(--review)}.bp.fail{background:var(--fail)}.bp.na{background:#8b9792}
.kp{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-top:8px}.kp div{background:#f3f5f2;border-radius:6px;padding:5px 10px}
.kp span{display:block;font-size:10px;color:var(--muted);text-transform:uppercase;letter-spacing:.04em}.kp b{font:600 14px/1.35 "IBM Plex Mono",ui-monospace,Menlo,monospace}
.views{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;break-inside:avoid;margin-bottom:9px}
.view{border:1px solid var(--line);border-top:5px solid var(--muted);border-radius:6px;padding:7px 11px;break-inside:avoid}
.view.pass{border-top-color:var(--pass)}.view.review,.view.gap{border-top-color:var(--review)}.view.fail{border-top-color:var(--fail)}.view.fail{background:#fdf6f5}
.view h3{display:flex;justify-content:space-between;align-items:center;font:700 13.5px/1.2 "Bricolage Grotesque","Segoe UI",system-ui,sans-serif;margin:0 0 2px}.view .q{color:var(--muted);font-size:11px;margin:0 0 6px;font-style:italic}
.view dl{display:grid;grid-template-columns:1fr auto;gap:1px 10px;margin:0 0 5px;font-size:11px;line-height:1.3}.view dt{color:var(--muted)}.view dd{margin:0;text-align:right;font-family:"IBM Plex Mono",ui-monospace,Menlo,monospace;font-size:11px}
.view p.r{font-size:10.5px;line-height:1.32;margin:0;padding-top:4px;border-top:1px dashed var(--line)}
.brief table{width:100%;border-collapse:collapse;font-size:11.5px}.brief th{text-align:left;font-size:9.5px;letter-spacing:.07em;text-transform:uppercase;color:var(--muted);padding:4px 8px;border-bottom:1.5px solid var(--ink)}
.brief td{padding:4px 8px;border-bottom:1px solid #eceeed;vertical-align:top}.brief td.n{text-align:right;font-family:"IBM Plex Mono",ui-monospace,Menlo,monospace;white-space:nowrap}
.brief tr td:first-child{border-left:4px solid transparent;font-weight:600}.brief tr.pass td:first-child{border-left-color:var(--pass)}.brief tr.review td:first-child{border-left-color:var(--review)}.brief tr.fail td:first-child{border-left-color:var(--fail)}
.brief tr.review td{background:#fffaf0}.brief tr.fail td{background:#fdf3f1}
.brief .th{background:var(--soft);border-left:4px solid var(--accent);border-radius:0 6px 6px 0;padding:8px 12px;margin:0;font-size:12.5px}
.brief .sum{margin:6px 0 0;font-size:11.5px;color:var(--muted)}
.brief .foot{padding:10px 28px 12px;border-top:1px solid var(--line);font-size:9.5px;color:var(--muted)}
.brief .mark{background:var(--deep);color:#d3ece2;padding:7px 28px;display:flex;justify-content:space-between;font-size:10px}.brief .mark b{color:#fff}
@media print{.brief{border:0;max-width:none}.brief .sheet+.sheet{break-before:page;border-top:0}@page{margin:8mm}}
@media (max-width:640px){.kp,.views{grid-template-columns:minmax(0,1fr)}.brief .band{flex-direction:column;align-items:flex-start}.brief .meta{text-align:left}}`;
// ---- tearsheet (page 1 of the deal brief)
const TS_CSS=`.brief .ts{padding:10px 26px 8px;font-size:11px;color:#1c1f1d}
.brief .ts .tshead{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2.5px solid var(--deep);padding-bottom:4px}
.brief .ts .tsk{font-size:9.5px;font-weight:700;letter-spacing:.08em;color:var(--deep);text-transform:uppercase}
.brief .ts h1{font-size:19px;margin:2px 0 0;color:var(--deep)}
.brief .ts .tsm{font-size:10px;color:#555;text-align:right}
.brief .ts .tssub{font-size:10.5px;color:#444;margin:4px 0 5px}
.brief .ts .tl{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin:5px 0}
.brief .ts .tl>div{border:1px solid #cfcac0;border-left:4px solid #bbb;padding:4px 7px;font-size:10px;line-height:1.3}
.brief .ts .tl>div.pass{border-left-color:var(--pass)}.brief .ts .tl>div.review,.brief .ts .tl>div.gap{border-left-color:#c27a1e}.brief .ts .tl>div.fail{border-left-color:var(--fail)}
.brief .ts .tl b{display:block;font-size:9px;letter-spacing:.06em;text-transform:uppercase;color:#555}
.brief .ts .tl strong{display:block;font-size:11.5px;letter-spacing:.03em;text-transform:uppercase}
.brief .ts .tl .pass strong{color:var(--pass)}.brief .ts .tl .review strong,.brief .ts .tl .gap strong{color:#b8670f}.brief .ts .tl .fail strong{color:var(--fail)}.brief .ts .tl .na strong{color:#777}
.brief .ts h2{font-size:10.5px;letter-spacing:.04em;text-transform:uppercase;background:var(--deep);color:#fff;margin:7px 0 3px;padding:3px 6px;display:block}
.brief .ts h2:after{display:none}.brief .ts h2 span{font-weight:400;text-transform:none;letter-spacing:0}
.brief .ts table{font-size:10.5px}.brief .ts th{font-size:9px;padding:2px 4px;text-align:right;border-bottom:1.5px solid var(--deep);color:#333}
.brief .ts td{padding:2px 4px;text-align:right;white-space:nowrap;border-bottom:1px solid #e6e2da;font-family:inherit}
.brief .ts tr td:first-child{border-left:0;font-weight:400;text-align:left;white-space:normal}.brief .ts th:first-child{text-align:left}
.brief .ts td.l,.brief .ts th.l{text-align:left;white-space:normal}
.brief .ts .m{background:#fbefdf}.brief .ts th.m{background:#f3d9b6}.brief .ts .t{background:#eef1f4;color:#667}.brief .ts th.t{background:#dde3ea}
.brief .ts tr.tot td{font-weight:700;border-top:1px solid #999}.brief .ts tr.up td{color:var(--pass)}.brief .ts tr.dn td{color:var(--fail)}
.brief .ts .cg{background:#dcefdc!important;color:#1f5a2c;font-weight:700}.brief .ts .ca{background:#fbe7c6!important;color:#8a5212;font-weight:700}.brief .ts .cr{background:#f6d4cc!important;color:#a8321c;font-weight:700}
.brief .ts .src{color:#8a8a8a;font-size:8.5px}
.brief .ts .nt{font-size:9px;color:#666;margin:3px 0 0;line-height:1.35}
.brief .ts .g2{display:grid;grid-template-columns:1fr 1fr;gap:11px}
.brief .ts .bar{display:inline-block;height:8px;background:#b8670f;vertical-align:middle;margin-right:4px}
.brief .ts .tf{border-top:1px solid #cfcac0;margin-top:6px;padding-top:3px;font-size:9px;color:#666;display:flex;justify-content:space-between}`;
function tsScen(B,gr,dm,loss){
  const P=B.P,st=B.st,M=B.M,H=B.tsH,r2=B.r2,mg=B.r2?B.e1/B.r2:0,conc=(B.conc||0)/100;
  const rows=[];let fcf=0;
  for(let y=1;y<=H;y++){
    const rev=r2*Math.pow(1+gr,y);let E=rev*Math.max(0,mg+dm*y);
    if(loss)E-=r2*conc*0.2*(y===1?0.5:1);
    E=Math.max(0,E);
    const c=M.cash(E);
    const ds=(y<=P.term?st.senior*af(P.rate,P.term):0)+(y<=P.snTerm?st.sn*af(P.snRate,P.snTerm):0);
    const p1=bal(st.senior,P.rate,P.term,y-1)-bal(st.senior,P.rate,P.term,y),p2=bal(st.sn,P.snRate,P.snTerm,y-1)-bal(st.sn,P.snRate,P.snTerm,y);
    const tax=Math.max(0,P.tax*(c-Math.max(0,ds-p1-p2)));
    fcf+=c-ds-tax;
    rows.push({rev,E,c,ds,after:c-ds,cov:ds>0?c/ds:Infinity});
  }
  const EH=rows.length?rows[rows.length-1].E:0,ev=EH*B.xm,debt=bal(st.senior,P.rate,P.term,H)+bal(st.sn,P.snRate,P.snTerm,H);
  return {rows,ev,debt,fcf,mult:st.equity>0?(ev-debt+fcf)/st.equity:null};
}
function tsPage1(B,name,dt,by,stage){
  const s=B.s,P=B.P,st=B.st,H=B.tsH,g=B.g||0,mn=P.minDscr;
  const k=v=>v==null||!isFinite(v)?"":(v<0?"(":"")+Math.round(Math.abs(v)*1000).toLocaleString("en-US")+(v<0?")":"");
  const pc=v=>v==null||!isFinite(v)?"":(v*100).toFixed(1)+"%";
  const cv=v=>!isFinite(v)?"n/a":v.toFixed(2)+"x";
  const cc=v=>!isFinite(v)||v>=mn?"cg":v>=1?"ca":"cr";
  const hasConc=(B.conc||0)>0;
  const up=tsScen(B,g+0.02,0.0025,false),ba=tsScen(B,g,0,false),dn=hasConc?tsScen(B,g,0,true):tsScen(B,g-0.02,-0.0025,false);
  const yrs=[];for(let y=1;y<=H;y++)yrs.push(y);const FY=Math.round(n(s.fy)||(new Date().getFullYear()-1));
  const dsrc=SRCL[s.src||"teaser"]||"Deal inputs";
  const hist=[B.r0,B.r1,B.r2],ehist=[null,B.e0,B.e1],mg=B.r2?B.e1/B.r2:null;
  const gr=i=>hist[i]!=null&&hist[i-1]!=null&&hist[i-1]>0?hist[i]/hist[i-1]-1:null;
  const M5=a=>a.map(v=>`<td class="m">${v}</td>`).join("");
  const blank=`<td></td><td></td><td></td><td class="t"></td>`;
  const lab={pass:"Pass",review:"Open",fail:"Fail",gap:"Small gap",na:"Not needed"};
  const first=t=>{const x=(t||"").split(/(?<=[.])\s+/)[0]||"";return x.length>150?x.slice(0,147)+"…":x};
  const lens=B.L.map(l=>`<div class="${l.c}"><b>${l.k}</b><strong>${esc(l.lb||lab[l.c]||l.c)}</strong>${first(l.r)}</div>`).join("");
  // coverage chart
  const all=[...up.rows,...ba.rows,...dn.rows].map(r=>r.cov).filter(isFinite);
  const hi=Math.max(mn+0.5,...all,1.5),lo=Math.min(0.8,...all);
  const X=i=>52+i*(236/Math.max(1,H-1)),Y=v=>6+(hi-Math.min(hi,Math.max(lo,v)))/(hi-lo)*88;
  const line=(sc,col,w)=>`<polyline points="${sc.rows.map((r,i)=>X(i)+","+Y(isFinite(r.cov)?r.cov:hi).toFixed(1)).join(" ")}" fill="none" stroke="${col}" stroke-width="${w}"/>`;
  const tag=(sc,col,t)=>{const r=sc.rows[sc.rows.length-1];return `<text x="${X(H-1)+6}" y="${(Y(isFinite(r.cov)?r.cov:hi)+3).toFixed(1)}" font-size="9" fill="${col}">${t}</text>`};
  const chart=`<svg viewBox="0 0 360 112" style="width:100%;height:auto;font-family:Arial,Helvetica,sans-serif"><rect x="46" y="${Y(mn).toFixed(1)}" width="246" height="${(Y(lo)-Y(mn)).toFixed(1)}" fill="#f9e3dd"/><line x1="46" x2="292" y1="${Y(mn).toFixed(1)}" y2="${Y(mn).toFixed(1)}" stroke="#a8321c" stroke-dasharray="4 3"/>${yrs.map((y,i)=>`<text x="${X(i)}" y="109" font-size="9" text-anchor="middle" fill="#555">${FY+y}</text>`).join("")}${[1,mn,hi>2.2?2:1.5].map(v=>`<text x="42" y="${(Y(v)+3).toFixed(1)}" font-size="8" text-anchor="end" fill="#888">${v.toFixed(2)}x</text>`).join("")}${line(up,"#6fae7a",2.2)}${line(ba,"#1d3a2a",2.4)}${line(dn,"#a8321c",2.2)}${tag(up,"#2e6b3a","Upside")}${tag(ba,"#1d3a2a","Base")}${tag(dn,"#a8321c","Downside")}</svg>`;
  const nP=B.C.filter(c=>c.status==="pass").length,nO=B.C.filter(c=>c.status==="review").length,nF=B.C.filter(c=>c.status==="fail").length;
  const open=B.C.filter(c=>c.status!=="pass").slice(0,4);
  const priceT=B.offer!=null?"My offer":B.ask!=null?"Asking":"Assumed price";
  const eqN=B.inv>0?"Buyer + investor equity":"Buyer equity";
  const downTxt=hasConc?`largest customer (${B.conc}% of revenue) lost from year 2, losing ~20% contribution on its sales`:`growth ${((g-0.02)*100).toFixed(1)}% a year and margin −0.25 pt a year`;
  return `<div class="sheet"><div class="ts">
  <div class="tshead"><div><div class="tsk">DealLens · deal tearsheet · page 1 of 2</div><h1>${esc(name)}</h1></div><div class="tsm">${dt}${by?" · "+esc(by):""}${stage?"<br>Numbers from "+stage:""}</div></div>
  <div class="tssub">${esc(s.dInd||"")}${s.dReg?" · "+esc(s.dReg):""}${n(s.emp)?" · "+n(s.emp)+" employees":""}${B.ask!=null?" · <b>Asking "+money(B.ask)+"</b>":""}${B.offer!=null?" · <b>My offer "+money(B.offer)+"</b>":""}</div>
  <div class="tl">${lens}</div>
  <h2>Key statistics ($000) <span>· shaded orange = modelled by DealLens · grey = not provided yet</span></h2>
  <table><thead><tr><th>Fiscal year</th><th>${FY-2}A</th><th>${FY-1}A</th><th>${FY}A</th><th class="t">TTM</th>${yrs.map(y=>`<th class="m">${FY+y}E</th>`).join("")}<th class="l">Source</th></tr></thead><tbody>
  <tr><td>Revenue</td>${hist.map(v=>`<td>${k(v)}</td>`).join("")}<td class="t">request</td>${M5(ba.rows.map(r=>k(r.rev)))}<td class="l src">${dsrc} · A</td></tr>
  <tr><td>&nbsp;&nbsp;Growth</td><td>–</td><td>${pc(gr(1))}</td><td>${pc(gr(2))}</td><td class="t"></td>${M5(yrs.map(()=>pc(g)))}<td class="l src">C · A</td></tr>
  <tr><td>Seller's adjusted earnings</td><td></td><td></td><td>${k(B.eS)}</td><td class="t"></td>${M5(yrs.map(()=>""))}<td class="l src">${dsrc}</td></tr>
  <tr class="tot"><td>My earnings (after add-backs)</td>${ehist.map(v=>`<td>${k(v)}</td>`).join("")}<td class="t"></td>${M5(ba.rows.map(r=>k(r.E)))}<td class="l src">C</td></tr>
  <tr><td>&nbsp;&nbsp;Margin</td><td></td><td></td><td>${pc(mg)}</td><td class="t"></td>${M5(yrs.map(()=>pc(mg)))}<td class="l src">A</td></tr>
  <tr><td>Cash for debt (after capex${P.sde?", manager":""}${P.living?", living":""})</td>${blank}${M5(ba.rows.map(r=>k(r.c)))}<td class="l src">A</td></tr>
  <tr><td>Debt service</td>${blank}${M5(ba.rows.map(r=>k(-r.ds)))}<td class="l src">A</td></tr>
  <tr class="tot"><td>Cash after debt service</td>${blank}${M5(ba.rows.map(r=>k(r.after)))}<td class="l src">C</td></tr>
  <tr class="up"><td>Coverage · upside</td>${blank}${up.rows.map(r=>`<td class="${cc(r.cov)}">${cv(r.cov)}</td>`).join("")}<td class="l src">A</td></tr>
  <tr class="tot"><td>Coverage (min ${mn.toFixed(2)}x) · base</td>${blank}${ba.rows.map(r=>`<td class="${cc(r.cov)}">${cv(r.cov)}</td>`).join("")}<td class="l src">C</td></tr>
  <tr class="dn"><td>Coverage · downside</td>${blank}${dn.rows.map(r=>`<td class="${cc(r.cov)}">${cv(r.cov)}</td>`).join("")}<td class="l src">A</td></tr>
  <tr class="up"><td>Cash after debt service · upside</td>${blank}${M5(up.rows.map(r=>k(r.after)))}<td class="l src">A</td></tr>
  <tr class="dn"><td>Cash after debt service · downside</td>${blank}${M5(dn.rows.map(r=>k(r.after)))}<td class="l src">A</td></tr>
  </tbody></table>
  <p class="nt"><b>Scenarios (defaults):</b> <b>Upside</b> growth +2 pts on my case, margin +0.25 pt a year. <b>Base</b> my growth case (${(g*100).toFixed(1)}% a year), margin held. <b>Downside</b> ${downTxt}. Coverage: green ≥${mn.toFixed(2)}x, amber 1.0–${mn.toFixed(2)}x, red &lt;1.0x. Source: ${dsrc} = deal inputs, C = calculation, A = assumption (page 2). Years count from the latest fiscal year in the deal inputs (${FY}${n(s.fy)?"":", assumed"}). TTM is not in the deal inputs: request it, since the quality-of-earnings review will start from it.</p>
  <div class="g2"><div>
   <h2>Sources and uses at ${money(B.price)}</h2>
   <table><thead><tr><th class="l">Uses</th><th>$000</th><th class="l">Sources</th><th>$000</th><th>%</th></tr></thead><tbody>
   <tr><td>${priceT}</td><td>${k(B.price)}</td><td class="m l">Bank loan, ${P.term} yrs, ${(P.rate*100).toFixed(2)}%</td><td class="m">${k(st.senior)}</td><td class="m">${B.price?Math.round(st.senior/B.price*100)+"%":""}</td></tr>
   <tr><td>${B.liab>0?"Liabilities taken on":""}</td><td>${B.liab>0?k(B.liab):""}</td><td class="m l">Seller note, ${(P.snRate*100).toFixed(0)}%, ${P.snTerm} yrs</td><td class="m">${k(st.sn)}</td><td class="m">${B.price?Math.round(st.sn/B.price*100)+"%":""}</td></tr>
   <tr><td></td><td></td><td class="m l">${eqN}</td><td class="m">${k(st.equity)}</td><td class="m">${B.price?Math.round(st.equity/B.price*100)+"%":""}</td></tr>
   <tr class="tot"><td>Total uses</td><td>${k(B.price+(B.liab||0))}</td><td class="l">Total sources</td><td>${k(st.senior+st.sn+st.equity)}</td><td></td></tr></tbody></table>
   <h2>Valuation</h2>
   <table><thead><tr><th class="l">Price ÷ earnings</th><th>${B.ask!=null?"Asking "+money(B.ask):""}</th><th>${money(B.price)}</th></tr></thead><tbody>
   <tr><td>Seller's earnings ${money(B.eS)}</td><td>${B.ask!=null&&B.eS?x1(B.ask/B.eS):""}</td><td>${B.eS?x1(B.price/B.eS):""}</td></tr>
   <tr><td>My earnings ${money(B.e1)}</td><td>${B.ask!=null&&B.e1?x1(B.ask/B.e1):""}</td><td>${B.e1?x1(B.price/B.e1):""}</td></tr>
   <tr><td>Financing ceiling</td><td colspan="2" style="text-align:center">${money(B.maxP)}</td></tr>
   <tr><td>Industry benchmark</td><td colspan="2" style="text-align:center;color:#888">not yet connected</td></tr></tbody></table>
   <h2>Exit at year ${H} (${FY+H}) <span>· exit multiple ${x1(B.xm)}</span></h2>
   <table><thead><tr><th class="l"></th><th class="m">Upside</th><th class="m">Base</th><th class="m">Downside</th></tr></thead><tbody>
   <tr><td>Enterprise value</td><td class="m">${k(up.ev)}</td><td class="m">${k(ba.ev)}</td><td class="m">${k(dn.ev)}</td></tr>
   <tr><td>Less debt left</td><td class="m">${k(-up.debt)}</td><td class="m">${k(-ba.debt)}</td><td class="m">${k(-dn.debt)}</td></tr>
   <tr><td>Cash returned, after tax</td><td class="m">${k(up.fcf)}</td><td class="m">${k(ba.fcf)}</td><td class="m">${k(dn.fcf)}</td></tr>
   <tr class="tot"><td>Equity multiple on ${money(st.equity)}</td>${[up,ba,dn].map(x=>`<td class="${x.mult==null?"":x.mult>=2?"cg":x.mult>=1?"ca":"cr"}">${x.mult==null?"—":x1(x.mult)}</td>`).join("")}</tr></tbody></table>
  </div><div>
   <h2>Coverage by scenario <span>· minimum ${mn.toFixed(2)}x</span></h2>${chart}
   <h2>Earnings bridge</h2>
   <table><tbody><tr><td>Seller's adjusted earnings</td><td>${money(B.eS)}</td></tr>
   <tr><td>Add-backs not accepted</td><td>${money(-(B.eS-B.e1))}</td></tr>
   <tr class="tot"><td>My earnings</td><td>${money(B.e1)}</td></tr></tbody></table>
   ${hasConc?`<h2>Concentration</h2><table><tbody><tr><td>Largest customer</td><td class="l"><span class="bar" style="width:${Math.min(120,B.conc*2)}px"></span>${B.conc}%</td></tr></tbody></table>`:""}
   <h2>Checks <span>· ${nP} pass · ${nO} open · ${nF} fail</span></h2>
   <table><tbody>${open.length?open.map(c=>`<tr><td>${esc(c.name)}</td><td class="l" style="color:${c.status==="fail"?"var(--fail)":"#b8670f"};font-weight:700">${c.status==="fail"?"Fail":"Open"}</td></tr>`).join(""):`<tr><td>Every check passes.</td><td></td></tr>`}</tbody></table>
  </div></div>
  <div class="tf"><span>Details by party, add-backs and assumptions on page 2. Figures come from the seller's materials and have not been verified.</span><span>DealLens · one deal, four lenses</span></div>
  </div></div>`;
}
function briefInner(){
  const B=LAST;if(!B)return "";const s=B.s,P=B.P,st=B.st,by=($("briefBy").value||"").trim();
  const bl=c=>c==="pass"?"Pass":c==="review"?"Open":c==="fail"?"Fail":c==="gap"?"Small gap":c==="na"?"Not needed":c;
  const name=(s.dName||"Deal").replace(" (simulation)",""),stage=B.isSim?(SRCL[s.src||"teaser"]||"Teaser"):"";
  const d=new Date(),dt=d.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"});
  const cov=P.pack==="sba"&&B.dAvg!=null?`${x2(B.dLFY)} latest year · ${x2(B.dAvg)} two-year average`:x2(B.dLFY);
  const tests=B.C.filter(c=>c.name.startsWith("Investor test ")),thc=B.C.find(c=>c.name.startsWith("Your thesis"));
  const open=B.C.filter(c=>c.status!=="pass"&&!c.name.startsWith("Investor test ")&&!c.name.startsWith("Your thesis"));
  const abr=B.ABR.filter(r=>parseFloat(r.amt)>0),thesis=(s.thesis||"").trim(),notes=(s.callNotes||"").trim();
  const TAG="Pre-LOI deal screening for searchers. One deal, four lenses: lender, investor, buyer, seller.";
  const nP=B.C.filter(c=>c.status==="pass").length,nO=B.C.filter(c=>c.status==="review").length,nF=B.C.filter(c=>c.status==="fail").length;
  const row=(c,a,b)=>`<tr class="${c}">${a}<td><span class="bp ${c}">${b}</span></td>`;
  return `<div class="brief">${tsPage1(B,name,dt,by,stage)}<div class="sheet"><div class="band slim"><div class="wm">Deal<i>Lens</i></div><div class="meta"><b>${esc(name)}</b> · page 2</div></div><div class="body">
  <h2>One deal, four lenses</h2>
  ${[B.L.slice(0,2),B.L.slice(2)].filter(g=>g.length).map(g=>`<div class="views">${g.map(l=>`<div class="view ${l.c}"><h3>${l.k}<span class="bp ${l.c}">${l.lb||bl(l.c)}</span></h3><p class="q">${l.q}</p><dl>${l.d.map(r=>`<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join("")}</dl><p class="r">${l.r.split(/(?<=[.])\s+/).filter((x,i)=>l.k==="Investor"?i!==1&&i<4:i<2).join(" ")}</p></div>`).join("")}</div>`).join("")}
  
  ${tests.length?`<h2>The investor's tests</h2><table><thead><tr><th>Test</th><th>Result</th><th>Evidence</th></tr></thead><tbody>${tests.map(c=>row(c.status,`<td style="white-space:nowrap">${esc(c.name.replace("Investor test ",""))}</td>`,bl(c.status))+`<td>${esc(c.why)}</td></tr>`).join("")}</tbody></table>`:""}
  ${thesis||thc?`<h2>Why me: the thesis</h2>${thesis?`<p class="th">${esc(thesis)}</p>`:""}${thc?`<p style="margin:7px 0 0"><span class="bp ${thc.status}">${s.thFit?THL[s.thFit]+" fit":"Not judged yet"}</span> ${esc(s.thNote||"")}</p>`:""}`:""}
  ${abr.length?`<h2>Add-backs: from the seller's earnings to mine</h2><table><thead><tr><th>Add-back</th><th>Amount</th><th>My call</th><th>Question for the owner</th></tr></thead><tbody>${abr.map(r=>{const a=(parseFloat(r.amt)||0)/1000,c=r.st==="accept"?"pass":r.st==="reject"?"fail":"review";return `<tr class="${c}"><td>${esc(r.d||ABT[r.t][0])}</td><td class="n">${money(a)}</td><td><span class="bp ${c}">${ABS[r.st]}</span></td><td>${r.st==="accept"?"Accepted; evidence kept for the lender.":ABT[r.t][1]}</td></tr>`}).join("")}</tbody></table><p class="sum">Seller's adjusted earnings ${money(B.eS)}; add-backs accepted ${money(B.AB.acc)} of ${money(B.AB.tot)}; my earnings ${money(B.e1)}.</p>`:""}
  ${open.length?`<h2>Open points and next steps</h2><table><thead><tr><th>Check</th><th>Status</th><th>Why it matters</th></tr></thead><tbody>${open.map(c=>row(c.status,`<td>${esc(c.name)}</td>`,bl(c.status))+`<td>${esc(c.why)}</td></tr>`).join("")}</tbody></table>`:""}
  <h2>Learned from people, not in the memorandum</h2><p style="margin:0;white-space:pre-wrap">${notes?esc(notes):"Nothing yet. Everything in this brief comes from the seller's memorandum and my own analysis of it; no broker, owner or lender has confirmed it."}</p>
  </div>
  <div class="foot">Assumptions: ${P.pack==="sba"?"SBA 7(a) loan":"conventional bank loan"} at ${(P.rate*100).toFixed(2)}% over ${P.term} years, minimum coverage ${P.minDscr.toFixed(2)}x${P.pack==="sba"?", loan cap "+money(P.cap):""}; seller note ${(P.sn*100).toFixed(0)}% of price at ${(P.snRate*100).toFixed(0)}% over ${P.snTerm} years; equipment spending ${(P.capex*100).toFixed(0)}% of earnings${P.living?"; buyer's living needs "+money(P.living)+" a year":""}. Base case assumes no growth and the same price multiple at exit. Investor equity is an assumption for testing, not a commitment. Figures come from the seller's materials and have not been verified. Analysis support only, not lending or investment advice.</div>
  <div class="mark"><span><b>DealLens</b> · ${TAG}</span><span>${dt}</span></div></div></div>`;
}
function briefDraw(){$("briefDoc").innerHTML=`<style>${BRIEF_CSS.replace("body{margin:0;background:#fff}","")}${TS_CSS}</style>`+briefInner()}
function briefFile(){const nm=((LAST&&LAST.s.dName)||"deal").replace(" (simulation)","");return {fn:"DealLens-brief-"+nm.replace(/[^A-Za-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,40)+".html",html:`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Deal brief · ${esc(nm)}</title><style>${BRIEF_CSS}${TS_CSS}body{padding:18px 10px}</style></head><body>${briefInner()}</body></html>`}}
document.addEventListener("click",e=>{if(e.target&&e.target.id==="briefBtn"){try{$("briefBy").value=store.get("bsim-brief-by")||""}catch(x){}briefDraw();$("briefMsg").textContent="";$("briefWrap").hidden=false;$("briefWrap").scrollTop=0}});
$("briefBy").addEventListener("input",()=>{store.set("bsim-brief-by",$("briefBy").value);briefDraw()});
const briefHide=()=>{$("briefWrap").hidden=true;document.querySelectorAll(".html2canvas-container").forEach(e=>e.remove());const v=$("verdict");if(v&&v.scrollIntoView)v.scrollIntoView({block:"start"})};
document.querySelectorAll(".briefBack").forEach(b=>b.addEventListener("click",briefHide));
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("briefWrap").hidden)briefHide()});
$("briefWrap").addEventListener("click",e=>{if(e.target===$("briefWrap"))briefHide()});
async function briefOut(fn,data,type){let dl=null;try{dl=window.claude&&window.claude.use?await window.claude.use("downloads"):null}catch(e){}
  if(dl){try{await dl.save({filename:fn,data});return "Saved."}catch(e){return e&&e.code==="declined"?"Not saved.":"Saving isn't available here."}}
  try{const a=document.createElement("a");a.href=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type}));a.download=fn;document.body.appendChild(a);a.click();a.remove();return "Saved."}catch(e){return "Saving is blocked here."}}
$("briefPdf").addEventListener("click",async()=>{const msg=$("briefMsg"),btn=$("briefPdf");if(!window.jspdf||!window.html2canvas){msg.textContent="PDF isn't available here: use Save as web page.";return}
  btn.disabled=true;msg.textContent="Building the PDF…";
  try{const a4=!/-US$|-CA$/i.test(navigator.language||"en-US"),pdf=new window.jspdf.jsPDF({unit:"pt",format:a4?"a4":"letter",compress:true}),W=pdf.internal.pageSize.getWidth(),H=pdf.internal.pageSize.getHeight(),m=26;
    const sheets=[...document.querySelectorAll("#briefDoc .sheet")];
    for(let i=0;i<sheets.length;i++){const cv=await window.html2canvas(sheets[i],{scale:2,backgroundColor:"#ffffff",logging:false,useCORS:true});
      const k=Math.min((W-2*m)/cv.width,(H-2*m)/cv.height);if(i)pdf.addPage();pdf.addImage(cv.toDataURL("image/jpeg",0.95),"JPEG",(W-cv.width*k)/2,m,cv.width*k,cv.height*k,undefined,"FAST")}
    document.querySelectorAll(".html2canvas-container").forEach(e=>e.remove());
    msg.textContent=await briefOut(briefFile().fn.replace(/\.html$/,".pdf"),pdf.output("blob"),"application/pdf");
  }catch(e){msg.textContent="Couldn't build the PDF: use Save as web page."}
  btn.disabled=false});
$("briefSave").addEventListener("click",async()=>{const f=briefFile();$("briefMsg").textContent=await briefOut(f.fn,f.html,"text/html")});

// ---- fill the deal form from text (pasted, or extracted from a file)
const IMPL={dName:"deal name",dInd:"industry",dReg:"region",r0:"revenue two years ago",r1:"revenue last year",r2:"latest revenue",e1:"latest earnings",e0:"prior-year earnings",ask:"asking price",emp:"employees",conc:"top customer %",liab:"liabilities taken on",basis:"earnings basis",ab:"add-backs"};
function impClear(){["fy","r0","r1","r2","e1","e0","ask","offer","liab","emp","conc","thFit","thNote","t4","t5","t6","t4n","t5n","t6n","t4s","t5s","t6s","callNotes"].forEach(k=>{const el=$(k);if(el){el.value="";el.classList.remove("fromFile")}});$("abJson").value="";abDraw();$("src").value="teaser";["qBid","qStrat","qLic","qReg","qSba"].forEach(k=>$(k).checked=false)}
function impApply(d,src){const got=[];
  const cur=$("dName").value.trim(),isNew=!!d.dName&&d.dName.trim().toLowerCase()!==cur.toLowerCase();
  if(isNew)impClear();const set=(id,v)=>{if(v==null||v===""||(typeof v==="number"&&!isFinite(v)))return;const el=$(id);if(!el)return;if(el.tagName==="SELECT"&&![...el.options].some(o=>o.value===String(v)))return;el.value=typeof v==="number"?String(Math.round(v*1000)/1000):v;el.classList.add("fromFile");got.push(IMPL[id])};
  ["dName","dInd","dReg","r0","r1","r2","e1","e0","ask","emp","conc","liab"].forEach(k=>set(k,d[k]));
  if(d.basis==="sde"||d.basis==="ebitda"){(d.basis==="sde"?$("bSde"):$("bEbitda")).checked=true;got.push(IMPL.basis)}
  if(Array.isArray(d.ab)&&d.ab.length){$("abJson").value=JSON.stringify(d.ab.map(a=>({t:ABT[a.t]?a.t:"other",st:"evidence",d:String(a.d||"").slice(0,120),amt:String(Math.round(parseFloat(a.amt)||0)),ok:""})).filter(a=>+a.amt>0));abDraw();got.push(IMPL.ab)}
  if(d.licensed===true){$("qLic").checked=true}
  if(d.sba===true)$("qSba").checked=true;
  render();
  const miss=[["r2","latest revenue"],["e1","latest earnings"],["ask","asking price"]].filter(([k])=>!$(k).value).map(x=>x[1]);
  const tail=(isNew?" This looks like a new deal, so the earlier deal's figures were cleared.":" Fields the text does not mention keep what was already in the form: if this is a different deal, use \"Start a new deal\" first.")+(miss.length?` Not found, type them in: ${miss.join(", ")}.${miss.includes("latest earnings")?" Without earnings the screen cannot judge the deal.":""}`:"")+(src!=="your text"&&isNew&&(!d.dInd||!d.dReg)?` The ${!d.dInd&&!d.dReg?"industry and region were":!d.dInd?"industry was":"region was"} not recognised and still show the previous deal's: set ${!d.dInd&&!d.dReg?"them":"it"} by hand.`:"")+(d.sba===false?" The text says the business is not SBA-eligible: switch your buy box to Conventional bank.":"");
  return (got.length?`Filled from ${src}: ${got.join(", ")}. Check each highlighted field against the document.`:`Nothing recognised in ${src}.`)+tail}
$("f").addEventListener("input",e=>{if(e.target&&e.target.classList)e.target.classList.remove("fromFile")});
function impParse(txt){const T=" "+txt.replace(/\u00a0/g," ").replace(/[–—]/g,"-")+" ",low=T.toLowerCase(),d={};
  const thousands=/in thousands|\(\$?000s?\)|\$000|\$ ?thousands|000s omitted/.test(low);
  const nums=seg=>{const out=[];const re=/\(?\$?\s*(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)\s*(million|mm|m|k|thousand)?\b\)?/gi;let m;
    while((m=re.exec(seg))){const raw=m[1],u=(m[2]||"").toLowerCase(),v=parseFloat(raw.replace(/,/g,""));if(!isFinite(v))continue;
      const dollar=/\$/.test(m[0]);if(!u&&!dollar&&!raw.includes(",")&&v>=1990&&v<=2035&&Number.isInteger(v))continue; // a year
      if(/%/.test(seg.slice(m.index+m[0].length,m.index+m[0].length+2)))continue;
      let x;if(u==="million"||u==="mm"||u==="m")x=v;else if(u==="k"||u==="thousand")x=v/1000;else if(v>=100000)x=v/1e6;else if(thousands||raw.includes(",")||v>=1000)x=v/1000;else if(v<100&&/\./.test(raw))x=v;else continue;
      out.push(x)}return out};
  const row=re0=>{const re=new RegExp(re0.source,"gi");let m,best=[],colon=null;while((m=re.exec(T))){const got=row1(m);if(!got.length)continue;if(colon===null&&/^\s*:/.test(T.slice(m.index+m[0].length-1).replace(/^[^:\n\d]{0,3}/,"")||"")&&/:\s*$/.test(m[0]))colon=got;if(got.length>best.length)best=got}return best.length>=3?best:(colon||best)};
  const row1=m=>{const ls=T.slice(m.index+m[0].length,m.index+m[0].length+110).split(/\n/);let seg=ls[0];if(!/\d/.test(seg)&&ls[1]!=null)seg=ls[1];const cut=seg.search(/\b(?:revenues?|sales|ebitda|sde|seller'?s discretionary|asking|price|employees|customers?|gross|net income|margin)\b|\.\s|;/i);if(cut>0)seg=seg.slice(0,cut);
    const mm=/^([^\d$(]{0,40})((?:[\s|,$()\-]*\d[\d,.]*\s*(?:million|mm|m|k|thousand)?\b\)?)+)/i.exec(seg);return mm?nums(mm[2]):[]};
  const rv=row(/\b(?:total |net )?(?:revenues?|net sales|sales)\b[^\n\d$]{0,25}/i);
  if(rv.length>=3){[d.r0,d.r1,d.r2]=rv.slice(-3)}else if(rv.length===2){[d.r1,d.r2]=rv}else if(rv.length===1)d.r2=rv[0];
  const sde=/\bsde\b|seller'?s discretionary/i.test(T),hasE=/ebitda/i.test(T);
  const ev=row(/\badjusted ebitda\b[^\n\d$]{0,25}/i);const ev2=ev.length?ev:row(sde&&!hasE?/(?:\bsde\b|seller'?s discretionary (?:earnings|cash flow))[^\n\d$]{0,25}/i:/\bebitda\b[^\n\d$]{0,25}/i);
  const ev3=ev2.length?ev2:row(/(?:\bsde\b|seller'?s discretionary (?:earnings|cash flow))[^\n\d$]{0,25}/i);
  if(ev3.length>=2){d.e0=ev3[ev3.length-2];d.e1=ev3[ev3.length-1]}else if(ev3.length===1)d.e1=ev3[0];
  if(ev3.length)d.basis=sde&&!hasE?"sde":hasE?"ebitda":"sde";
  const ak=row(/\b(?:asking price|list(?:ing)? price|purchase price|sale price|asking)\b[^\n\d$]{0,20}/i);if(ak.length)d.ask=ak[0];
  let m=/(\d{1,4})\s+(?:full[- ]time\s+|total\s+)?employees/i.exec(T)||/employees[^\n\d]{0,12}(\d{1,4})\b/i.exec(T);if(m)d.emp=+m[1];
  m=/(?:largest|top|biggest)\s+(?:single\s+)?customer[^\n%]{0,70}?(\d{1,2}(?:\.\d)?)\s*%/i.exec(T)||/no\s+(?:single\s+)?customer[^\n%]{0,40}?(\d{1,2}(?:\.\d)?)\s*%/i.exec(T)||/(\d{1,2}(?:\.\d)?)\s*%[^\n.]{0,40}(?:largest|top) customer/i.exec(T);if(m)d.conc=+m[1];
  const pick=id=>{const o=[...$(id).options].map(o=>o.value).filter(Boolean).sort((a,b)=>b.length-a.length);const wb=w=>new RegExp("(^|[^a-z])"+w.toLowerCase().replace(/[.*+?^${}()|[\]\\\/]/g,"\\$&")+"([^a-z]|$)").test(low);return o.find(v=>wb(v))||o.find(v=>v.split(/[ &/]/)[0].length>5&&wb(v.split(/[ &/]/)[0]))};
  d.dInd=pick("dInd");d.dReg=/washington,?\s*d\.?\s*c\b|\bd\.c\./.test(low)?"Mid-Atlantic":pick("dReg");
  const has=id=>v=>[...$(id).options].some(o=>o.value===v)?v:undefined;
  if(!d.dInd){const syn=[[/\bsaas\b|software|technology|\bapp\b|platform/,"Software / SaaS"],[/manufactur|fabricat|machin/,"Manufacturing"],[/distribut|wholesale/,"Distribution"],[/hvac|plumb|electrical contractor|roofing|construction/,"Construction trades"],[/dental|medical|clinic|healthcare|home care/,"Healthcare services"],[/trucking|freight|logistics|3pl/,"Logistics"],[/engineering|architect/,"Engineering & A/E services"],[/e-?commerce|retail|restaurant|consumer/,"Consumer"],[/staffing|marketing agency|accounting|consulting|janitorial|landscap/,"Business services"]];
    const hit=syn.find(([re])=>re.test(low));if(hit)d.dInd=has("dInd")(hit[1])}
  if(!d.dReg){const st=[["Northeast",/\b(maine|new hampshire|vermont|massachusetts|rhode island|connecticut|new england|boston)\b/],["Mid-Atlantic",/\b(new york|new jersey|pennsylvania|delaware|maryland|washington,? d\.?c\.?|virginia)\b/],["Southeast",/\b(florida|georgia|alabama|mississippi|tennessee|kentucky|north carolina|south carolina|louisiana|arkansas|carolinas)\b/],["Midwest",/\b(ohio|michigan|indiana|illinois|wisconsin|minnesota|iowa|missouri|kansas|nebraska|north dakota|south dakota|chicago)\b/],["Southwest",/\b(texas|oklahoma|new mexico|arizona)\b/],["West",/\b(california|oregon|washington state|nevada|utah|colorado|idaho|montana|wyoming|alaska|hawaii|seattle)\b/]];
    const hit=st.find(([,re])=>re.test(low));if(hit)d.dReg=has("dReg")(hit[0])}
  {const m=/sba[- ]elig\w*\s*:?\s*\n?\s*(not\s+)?(?:sba[- ])?(eligible|yes|no)\b/i.exec(T);
   if(m)d.sba=!(m[1]||/no/i.test(m[2]));else if(/not\s+sba[- ]eligible/i.test(T))d.sba=false;else if(/sba[- ]eligible|sba pre-?qualified/i.test(T))d.sba=true}
  const lines=txt.split(/\n/).map(l=>l.trim()).filter(Boolean),first=lines[0]||"";
  const tag=/\b[A-Z]{1,5}-\d{2,6}\b[^\n.]{0,70}/.exec(txt);
  if(tag)d.dName=tag[0].trim().replace(/[.;,:]+$/,"");
  else{let nm=first;const ci=nm.indexOf(":");if(ci>3&&/\d/.test(nm.slice(ci)))nm=nm.slice(0,ci);nm=nm.replace(/[.;,:\s]+$/,"");
    if(nm.length>=4&&nm.length<=90&&/[A-Za-z]{3}/.test(nm)&&!/\d{1,3}(,\d{3})+\s+\d/.test(nm)&&!/^(revenue|sales|financial|adjusted|ebitda|sde|asking|net sales)/i.test(nm))d.dName=nm}
  return d}
$("impClr").addEventListener("click",()=>{impClear();$("dName").value="";$("impTxt").value="";render();$("impMsg").textContent="Form cleared. Paste text or type the new deal's figures."});
$("impGo").addEventListener("click",()=>{const t=$("impTxt").value.trim();if(!t){$("impMsg").textContent="Paste some text first.";return}const d=impParse(t);["emp","conc","dInd","dReg","sba"].forEach(k=>delete d[k]);$("impMsg").textContent=impApply(d,"your text")+" The paste box reads only the name, revenue, earnings and asking price: set industry, region, employees and top customer by hand."});

function noEarn(){const has=parseFloat($("e1").value)>0;document.body.classList.toggle("noearn",!has);if(has)return;
  $("verdict").innerHTML='<div class="eyebrow">Not enough to judge yet</div><div class="vhead"><h2 class="vtitle">Enter the latest earnings to screen this deal</h2></div><p class="note" style="font-size:13px">A listing that gives revenue but no earnings (or a placeholder such as $1) cannot be screened. Ask the broker for adjusted EBITDA or SDE for the last two or three years, then enter it under "Earnings latest" in the deal form. The lender, investor, buyer and seller views, the checks and the stress test appear once it is in.</p>';
  ["mkBox","abQ","cmpBox"].forEach(k=>{if($(k))$(k).hidden=true})}
function render(){try{render0()}finally{try{noEarn()}catch(e){}}}
function render0(){
  document.body.dataset.mode=mode||"";
  $("start").hidden=!!mode;$("main").hidden=!(mode==="yes"||mode==="no");$("offerMain").hidden=mode!=="offer";$("journalMain").hidden=mode!=="journal";
  $("modebar").innerHTML=mode?(mode==="yes"?`Using your buy box · <button type="button" id="swNo">Switch to first look</button> <button type="button" id="swOf">Test an offer</button>`:mode==="no"?`First look, no buy box yet · <button type="button" id="swYes">I have a buy box</button> <button type="button" id="swOf">Test an offer</button>`:mode==="offer"?`Offer test · <button type="button" id="swNo">Screen a deal instead</button>`:`Journal · <button type="button" id="swNo">Screen a deal</button> <button type="button" id="swOf">Test an offer</button>`):"";
  if($("swNo"))$("swNo").onclick=()=>setMode("no");if($("swYes"))$("swYes").onclick=()=>setMode("yes");if($("swOf"))$("swOf").onclick=()=>setMode("offer");
  if(!mode)return;
  if(mode==="offer"){renderOffer();return}
  if(mode==="journal"){renderJournal();return}
  const s=read();if(!$("bbSel")||$("bbSel").value==="mine")store.set("bsim-buybox-v02",JSON.stringify(s));
  store.set("bsim-work-v1",JSON.stringify({s,sel:$("bbSel")?$("bbSel").value:"mine"}));
  if(!$("bbSel")||$("bbSel").value!=="dion")store.set("bsim-thesis-v1",s.thesis||"");
  const M=model(s),P=M.P;
  const pk=PACKS[P.pack];$("packNote").textContent=pk.note;$("capLbl").firstChild.textContent=pk.capLbl;
  $("salary").closest("label").firstChild.textContent=P.sde?"Market CEO salary, deducted ($M)":"Market CEO salary, already in EBITDA ($M)";

  // ---- deal basics
  const r0=n(s.r0),r1=n(s.r1),r2=n(s.r2),eS=n(s.e1)||0,ABR=abGet(s.abJson),AB=abCalc(ABR),e1=Math.max(0,eS-AB.out),emp=n(s.emp),conc=n(s.conc);
  const margin=r2?e1/r2:null;
  let e0=n(s.e0),e0Est=false;
  const revPrior=r1!=null?r1:(r0!=null&&r2!=null?Math.sqrt(r0*r2):null);
  if(e0==null&&revPrior!=null&&margin!=null){e0=revPrior*margin;e0Est=true}
  const cagr=(r0!=null&&r2!=null&&r0>0)?Math.pow(r2/r0,1/2)-1:(r1!=null&&r2!=null&&r1>0?r2/r1-1:null);
  const dMult=n(s.dMult)||P.mult;const ask=n(s.ask),offer=n(s.offer);
  const price=offer!=null?offer:ask!=null?ask:dMult*e1,pLab=offer!=null?"your offer":ask!=null?"asking":"assumed";const impliedMult=e1?price/e1:null,liab=Math.max(0,n(s.liab)||0),realP=price+liab,realMult=e1?realP/e1:null;
  const st=M.structure(price,e1);
  const dLFY=M.dscr(e1,st);const avgE=e0!=null?(e1+e0)/2:null;const dAvg=avgE!=null?M.dscr(avgE,st):null;
  const eqGap=st.equity-P.eqAvail;
  let maxP=null;for(let p=0.25;p<=60;p+=0.05){const t=M.structure(p,e1);const d=P.pack==="sba"?Math.max(M.dscr(e1,t),avgE!=null?M.dscr(avgE,t):-Infinity):M.dscr(e1,t);
    if(t.equity<=P.eqAvail+1e-9&&d>=P.minDscr)maxP=p;else if(maxP!==null)break;}

  // ---- three views
  const H=n(s.hold)||5,g=(n(s.growth)||0)/100,xm=n(s.exitMult)||impliedMult||dMult;
  const stake=Math.min(0.9,Math.max(0,(n(s.stake)??25)/100)),tgt=(n(s.tgtIrr)??20)/100;
  const own=Math.max(0,Math.min(P.eqOwn,st.equity)),hasInv=P.eqAvail>P.eqOwn+1e-9,inv=Math.max(0,st.equity-own);
  const invShare=inv>0&&st.equity>0?(1-stake)*inv/st.equity:0,youShare=1-invShare;
  const base=M.returns(st,e1,H,0,impliedMult),base7=M.returns(st,e1,H+2,0,impliedMult),mine=M.returns(st,e1,H,g,xm);
  const mo=(v,c)=>c>0?v/c:null,ir=(m,h)=>m&&m>0?Math.pow(m,1/h)-1:null;
  const invM=mo(base.eq*invShare,inv),invI=ir(invM,H),invM7=mo(base7.eq*invShare,inv),invI7=ir(invM7,H+2),invMm=mo(mine.eq*invShare,inv),invIm=ir(invMm,H);
  const wholeM=mo(base.eq,st.equity),wholeI=ir(wholeM,H);
  const lender0=(P.pack==="sba"?Math.max(dLFY,dAvg??-Infinity):dLFY)<P.minDscr?"fail":(dAvg!=null&&dAvg<P.minDscr?"review":"pass");
  const thin=st.sized&&st.want>0&&st.senior<0.5*st.want,lenderS=thin?"fail":st.sized&&lender0==="pass"?"review":lender0;
  const smallGap=inv>0&&!hasInv&&maxP!=null&&inv<=Math.max(0.25,0.12*st.equity);
  const needsG=invI!=null&&invI<tgt&&invIm!=null&&invIm>=tgt&&g>0;
  const invS=inv<=0?"na":smallGap?"gap":needsG?"review":invI==null||invI<tgt-0.05?"fail":invI<tgt?"review":"pass";
  const buyS=lenderS==="fail"||eqGap>1e-9?"review":"pass";
  const L=[];
  L.push({k:"Lender",c:lenderS,q:"Can this business pay its debt if next year is worse?",d:[
    ["Earnings the lender counts",money(M.cash(e1))],["Debt they would lend",money(st.senior)+(st.sized?" (sized to coverage)":st.capped?" (capped)":"")],["Debt service a year",money(st.ds)],
    ["Coverage, latest year",x2(dLFY)],["Coverage, 2-year average",x2(dAvg)],["Minimum",x2(P.minDscr)]],
    r:`The lender starts from what the business has already earned${P.sde?", after paying a market salary to whoever runs it":""}, minus equipment spending${P.living?" and your living needs":""}. ${st.sized?`At this price the loan is sized down to ${money(st.senior)} so coverage holds at the minimum; the rest of the price must come from equity or the seller. `:""}${thin?`That is only ${pct(st.senior/st.want)} of the ${money(st.want)} a deal this size would normally borrow, so debt barely helps: the earnings are too small for this price once a manager and your living needs are paid.`:lenderS==="pass"?"Coverage clears the minimum.":lender0==="review"?"It passes only on the latest year, so it rests on one strong year.":lenderS==="review"?"Coverage holds only because the loan was cut.":"Coverage falls short at this price."}${st.capped&&!st.sized?` The ${P.pack==="sba"?"$"+P.cap+"M SBA cap":"leverage cap"} limits the loan, so the rest of the price must come from equity.`:""}`});
  L.push({k:"Investor",c:invS,lb:needsG&&invS==="review"?"Needs growth":undefined,q:"How much will my cash grow, and how fast?",d:inv<=0?[["Outside equity needed","None"]]:[
    ["Investor equity needed",money(inv)],["Their share of the company",pct(invShare)],[`Base case, year ${H}`,`${x1(invM)} · ${pct(invI)}`],[`Same deal, year ${H+2}`,`${x1(invM7)} · ${pct(invI7)}`],[`Your growth case, year ${H}`,`${x1(invMm)} · ${pct(invIm)}`],["Their target",pct(tgt)+" a year"]],
    r:inv<=0?"Your own equity covers the price, so no outside investor is needed at this price.":invS==="gap"?`Your equity covers all but ${money(inv)} of the price. A return worked out on a top-up this small says little about the deal itself, so it is not a verdict on the business. Offer at or below ${money(maxP)} and no outside money is needed, or ask the seller to carry ${money(inv)} more as a note.`:`Most of the base-case gain comes from debt paid down (${money(base.paid)}) and cash left after debt service (${money(base.fcf)}), not from a higher price. Waiting two more years raises the multiple but ${invI7!=null&&invI!=null&&invI7<invI?"lowers":"changes"} the yearly return. ${invS==="pass"?"The base case clears their target.":needsG?`The base case is below their target and your growth case clears it, so the deal rests on delivering ${(g*100).toFixed(0)}% growth a year. Expect them to test that number.`:"The base case is below their target, so expect them to push on price."}`});
  L.push({k:"You (buyer)",c:buyS,q:"Can I build something worth owning on this?",d:[
    ["Your cash in",money(own)],["Your share of the company",pct(youShare)],["Your salary as CEO",money(P.sal)],[`Your stake, base case, year ${H}`,money(base.eq*youShare)],[`Your stake, year ${H+2}`,money(base7.eq*youShare)],["Equity gap to raise",eqGap>0?money(eqGap):"None"]],
    r:inv>0?`You put in ${money(own)}, so investors would need to fund ${money(inv)} and would own ${pct(invShare)}. Your stake is the ${pct(stake)} you earn through work plus your own cash. ${eqGap>1e-9?`That is ${money(eqGap)} more than the equity you have lined up. `:""}${maxP!=null?`With ${hasInv?"your cash and the investor equity available":"your own equity alone"}, the most you could pay is ${money(maxP)}.`:""}`:(lenderS==="fail"?"You can cover the equity yourself, but at this price the lender won't lend enough, so the deal can't close as structured.":"You can fund the equity yourself at this price, so you keep the whole company.")});

  {const sal=P.sde?P.sal:0,eY=Math.max(0,e1-sal),ms=eS>0?(ask!=null?ask/eS:dMult):null,my=mode==="yes"?P.mult:dMult;
   const Vs=ask!=null?ask:dMult*eS,Vy=my*eY,mine=offer!=null?offer:Vy,gap=Vs-mine,gA=(ms||0)*AB.out,gS=(ms||0)*sal,gM=((ms||0)-my)*eY;
   const sTax=Math.min(0.6,Math.max(0,(n(s.sTax)??20)/100)),cashC=price-st.sn;
   const c=gap<=0.03*Vs?"pass":gap<=0.2*Vs?"review":"fail",lb=c==="pass"?"Close":c==="review"?"Gap to bridge":"Far apart";
   const big=Math.max(gA,gS,gM),open=ABR.filter(r=>parseFloat(r.amt)>0&&r.st!=="accept").map(r=>r.d||ABT[r.t][0]).slice(0,3).join(", ");
   const tp=gap<=0.03*Vs?(offer!=null?"Your offer is at their asking price, so the talk is about terms, not price.":"Your number already meets theirs, so the talk is about terms, not price."):
     big===gA&&gA>0?`The largest part of the gap is add-backs you have not accepted. Ask for evidence${open?` on: ${esc(open)}`:""}. Each one the owner proves moves your price up.`:
     big===gS&&gS>0?`The largest part of the gap is the manager's salary: the seller counts their own pay as profit, but the business must pay someone ${money(sal)} to do that job.`:
     `The largest part of the gap is the multiple: the price is ${x1(ms)} the seller's earnings and you plan to pay ${x1(my)}. Ask what supports the higher multiple: growth, contracts, comparable sales.`;
   const d=[["Their number (asking)",`${money(Vs)} · ${x1(ms)} on ${money(eS)}`],["Your number",`${money(Vy)} · ${x1(my)} on ${money(eY)}`]];if(offer!=null)d.push(["Your offer",`${money(offer)} · ${x1(eY>0?offer/eY:null)} on ${money(eY)}`]);d.push([offer!=null?"Gap, asking to your offer":"Gap",gap>0.005?money(gap):"None"]);
   if(Vs-Vy>0.005){if(offer!=null&&Math.abs(offer-Vy)>0.005)d.push(["Gap, asking to your number",money(Vs-Vy)]);if(gA>0.005)d.push(["of which add-backs not accepted",money(gA)]);if(gS>0.005)d.push(["of which a manager's salary",money(gS)]);if(gM>0.005)d.push(["of which the multiple",money(gM)]);else if(gM<-0.005)d.push(["offset by your higher multiple",money(gM)])}
   d.push([offer!=null?"Cash at closing, at your offer":"Cash at closing, at the price shown",money(cashC)],["Seller note",st.sn>0?`${money(st.sn)} over ${P.snTerm} yrs`:"None"],[`Cash after tax, rough (${pct(sTax)})`,money(cashC*(1-sTax))]);
   L.push({k:"Seller",c,lb,q:"Am I paid what I believe it is worth, and how sure is the money?",d,
    r:`${tp} Beyond price, an owner often cares about a fast and certain closing, the staff, and their own role after the sale. A larger note gives them more in total, later and with interest.`});}
  {const rows=ABR.filter(r=>parseFloat(r.amt)>0);$("abQ").hidden=!rows.length;
   if(rows.length)$("abQ").innerHTML=`<div class="eyebrow">Add-backs · seller's earnings to yours</div><h2>What to ask the owner before you accept each one</h2>
    <div class="kpis"><div class="kpi"><span class="k">Seller's adjusted earnings</span><span class="v">${money(eS)}</span></div><div class="kpi"><span class="k">Add-backs you accept</span><span class="v">${money(AB.acc)} of ${money(AB.tot)}</span></div><div class="kpi"><span class="k">Left out for now</span><span class="v">${money(AB.out)}</span></div><div class="kpi"><span class="k">Your earnings</span><span class="v">${money(e1)}</span></div></div>
    <div class="tscroll"><table><thead><tr><th>Add-back</th><th>Amount</th><th>Your call</th><th>Question for the owner</th></tr></thead><tbody>${rows.map(r=>{const a=(parseFloat(r.amt)||0)/1000,k=r.st==="part"?Math.min(a,Math.max(0,(parseFloat(r.ok)||0)/1000)):null;
      return `<tr><td>${esc(r.d||ABT[r.t][0])}<div class="note">${ABT[r.t][0]}</div></td><td class="num">${money(a)}</td><td><span class="pill ${r.st==="accept"?"pass":r.st==="reject"?"fail":"review"}">${ABS[r.st]}</span>${k!=null?`<div class="note">${money(k)} accepted</div>`:""}</td><td>${r.st==="accept"?"Accepted. Keep the evidence for the lender.":ABT[r.t][1]}</td></tr>`}).join("")}</tbody></table></div>
    <p class="note">At the price shown, each ${money(0.1)} of add-backs is worth about ${money(0.1*(eS>0?price/eS:0))} of price to the seller. That is why this list is where most of the negotiation happens.</p>`;}
  $("lenses").innerHTML=L.map(l=>`<div class="lens ${l.c}"><h3>${l.k}<span class="pill ${l.c}">${l.lb||lab(l.c)}</span></h3><p class="q">${l.q}</p><dl>${l.d.map(r=>`<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join("")}</dl><p class="read">${l.r}</p></div>`).join("");

  // ---- flags
  const C=[];const add=(grp,name,status,why)=>C.push({grp,name,status,why});
  let lo=null,hi=null,topBind="",sim=null;const isSim=s.bb==="marjorie";
  const thCode=(s.dName||"").slice(0,7),thV=s.thFit||"";
  if(GS[thCode]){const m=thMap();if(thV)m[thCode]=[thV,s.thNote||""];else delete m[thCode];store.set("bsim-thfit-v1",JSON.stringify(m))}
  $("simSec").hidden=!isSim;$("mkBox").hidden=true;$("cmpBox").hidden=!(isSim&&mode==="yes");if(isSim&&mode==="yes")renderCmp(s);const isPart=s.bb==="partner";$("partSec").hidden=!isPart;
  if(mode==="yes"){
    const step=0.025;
    for(let E=0.1;E<=12;E+=step){const t=M.structure(P.mult*E,E);const ok=t.equity<=P.eqAvail+1e-9&&M.dscr(E,t)>=P.minDscr;if(ok){if(lo===null)lo=E;hi=E}else if(lo!==null&&M.dscr(E,t)>=P.minDscr)break;}
    if(hi!==null){const E=hi+step,t=M.structure(P.mult*E,E);topBind=t.equity>P.eqAvail?"your equity":"coverage";}
    const inBox=lo!==null&&e1>=lo-1e-9&&e1<=hi+1e-9;
    add("Fit","Size inside your range",lo===null?"fail":inBox?"pass":"fail",lo===null?"No deal size works with your settings.":`${money(e1)} of earnings vs your ceiling of ${money(hi)} at ${P.mult.toFixed(1)}x.`);
    add("Fit","Industry in your buy box",s.inds.includes(s.dInd)?"pass":"review",s.inds.includes(s.dInd)?s.dInd:`${s.dInd} is new for you. Add it to your buy box if you want to look at more deals like this.`);
    add("Fit","Region in your buy box",s.regs.includes(s.dReg)?"pass":"review",s.regs.includes(s.dReg)?s.dReg:`${s.dReg} is outside your regions.`);
    if(liab>0)add("Financing","Liabilities you take on","review",`You take on ${money(liab)} on top of the ${money(price)} price, so the real price is ${money(realP)}: ${x1(realMult)} your earnings, against ${x1(impliedMult)} on the cash price alone. An investor will judge the deal on the higher figure. Ask what cash the liability needs at closing (a bond or escrow) and when it could fall due.`);
    if(isSim){const ea=P.sde?e1-P.sal:e1,pm=ea>0?realP/ea:null;
      const tq=(v,yes,plan,no,unk)=>v==="yes"?["pass",yes]:v==="plan"?["pass",plan]:v==="no"?["fail",no]:["review",unk];
      add("Fit","Investor test 1: place",s.dReg==="Northeast"?"pass":"fail","New England, a drive from Boston.");
      add("Fit","Investor test 2: size",ea>=0.6-1e-9&&ea<=2+1e-9?"pass":"fail",`${money(ea)} of earnings after paying someone to run it; Marjorie backs $0.6M to $2M.`);
      add("Fit","Investor test 3: price",pm!=null&&pm<=5.05?(dLFY>=P.minDscr?"pass":"fail"):(pm!=null&&pm<=5.5?"review":"fail"),`${pm==null?"—":x1(pm)} those earnings at this price${liab>0?`, counting the ${money(liab)} of liabilities you take on`:""} (her limit is about 5x); bank coverage ${x2(dLFY)} against a ${P.minDscr.toFixed(2)}x minimum.`);
      const a4=tq(s.t4,"You can own and run it without holding a trade license yourself.","A licensed manager or employee holds the license and is staying.","The business depends on a license you do not hold.",`Not known yet${s.qLic?"; the trade is licensed":""}. Ask the broker who holds the licenses and whether that person stays.`);
      const a5=tq(s.t5,"It does not hang on one customer or one person.","It leans on one customer or person, and there is a plan for it.","It hangs on one customer or one person, with no plan.",`Not known yet${conc!=null?`; top customer is ${conc}%`:""}. Ask how the work gets done without the owner, and for revenue by customer.`);
      const a6=tq(s.t6,"Available, with a reason to sell, selling control, and reasonable on price.","A real seller, with one point still open.","Not a real seller: no clear reason, not selling control, or fixed on price.","Not known yet. Ask why the owner is selling now and what they want after the sale.");
      [[a4,s.t4n,s.t4s],[a5,s.t5n,s.t5s],[a6,s.t6n,s.t6s]].forEach(([a,nt,sr])=>{if(nt&&nt.trim())a[1]=(a[0]==="review"?"":a[1]+" ")+nt.trim();if(SRCN[sr])a[1]+=` [Source: ${SRCN[sr]}]`});
      add("Fit","Investor test 4: ownable",a4[0],a4[1]);add("Fit","Investor test 5: sturdy",a5[0],a5[1]);add("Fit","Investor test 6: a real seller",a6[0],a6[1]);
      sim={ea,pm};}
    if(isSim||thV||(s.thesis||"").trim())add("Fit","Your thesis",thV==="strong"?"pass":"review",thV?`${THL[thV]} fit.${s.thNote?" "+s.thNote:""}`:(s.thesis||"").trim()?"Not judged yet. Set \"Thesis fit for this deal\": would this business do better under you, for the reason your thesis gives?":"No thesis yet. Add one to your buy box: why would a business do better under you?");
        if(emp!=null){const mn=n(s.minEmp)||0;add("Fit","Team depth",emp>=mn?"pass":"review",`${emp} employees (your minimum ${mn}). A thin team means the business leans on the owner.`)}
  }
  add("Financing","Equity needed vs what you have",eqGap<=1e-9?"pass":"review",`Need ${money(st.equity)} (${pct(price?st.equity/price:null)} of price); you have ${hasInv?`${money(P.eqOwn)} of your own and ${money(P.eqAvail-P.eqOwn)} of investor equity available`:money(P.eqAvail)}. ${hasInv&&inv>0&&eqGap<=1e-9?`Investors would fund ${money(inv)}. `:""}${eqGap>0?`Outside investors would fund ${money(eqGap)}, and own part of the company.`:""}`);
  if(P.pack==="sba")add("Financing","Loan vs SBA cap",st.capped&&!st.sized?"review":"pass",st.sized?`Coverage, not the cap, sets the loan here: ${money(st.senior)} against a $${P.cap}M cap.`:st.capped?`The deal needs more than the $${P.cap}M SBA loan cap; everything above it must come from equity or a seller note.`:`${money(st.senior)} within the cap.`);
  add("Financing","Coverage on latest year",dLFY>=P.minDscr?"pass":"fail",`${x2(dLFY)} vs ${P.minDscr.toFixed(2)}x minimum. Below it, lenders say no.`);
  if(dAvg!=null)add("Financing","Coverage on two-year average",dAvg>=P.minDscr?"pass":(dLFY>=P.minDscr?"review":"fail"),`${x2(dAvg)}${e0Est?" (prior year estimated)":""} vs ${P.minDscr.toFixed(2)}x. ${P.pack==="sba"?"Under the SBA rules a lender can test the two-year average, so one strong year may not be enough.":"Banks often look at the average as well as the latest year, so one strong year may not be enough."}`);
  if(AB.tot>0)add("Earnings quality","Add-backs",AB.out>0?"review":"pass",`The seller's adjusted ${money(eS)} includes ${money(AB.tot)} of add-backs. You accept ${money(AB.acc)}${AB.ev>0?`; ${money(AB.ev)} needs evidence`:""}${AB.rej>0?`; ${money(AB.rej)} rejected`:""}. Every check here runs on your figure, ${money(e1)}.`);
  if(P.sde)add("Earnings quality","SDE vs EBITDA",P.sal>0?"pass":"review",P.sal>0?`SDE includes the owner's pay, so ${money(P.sal)} is deducted for a CEO the business must pay.`:"SDE includes the owner's pay. Lenders deduct a market salary; enter one, or coverage looks better than it is.");
  if(cagr!=null){const gf=(n(s.growthFlag)||30)/100;add("Earnings quality","Growth rate",cagr>gf?"review":"pass",`Revenue ${cagr>gf?"grew":"grows"} ${pct(cagr)} a year${r0!=null&&r2!=null?` (${money(r0)} to ${money(r2)})`:""}. ${cagr>gf?"Fast growth can be one big contract or one-off work. Lenders price the past, so ask what drove it.":""}`)}
  if(margin!=null){const mc=(n(s.marginCeil)||35)/100;add("Earnings quality","Margin",margin>mc?"review":"pass",`${pct(margin)} margin vs ${pct(mc)} ceiling. ${margin>mc?"A margin this high often hides add-backs or owner pay below market. Ask for the add-back list and the evidence for each.":""}`)}
  if(e0Est)add("Earnings quality","Only one year of earnings","review","Prior-year earnings not given; estimated at the latest margin. One year can't show a trend. Ask for three years of tax returns.");
  if(conc==null)add("Earnings quality","Customer concentration","review","Not disclosed. If one customer is a large share, losing it can break coverage. Ask for revenue by customer.");
  else{const mx=n(s.maxConc)||20;add("Earnings quality","Customer concentration",conc>mx?"fail":"pass",`Top customer ${conc}% (max ${mx}%).`)}
  if(s.qBid||s.qStrat)add("Process","Competition for the deal","review",[s.qBid?"An open bid sets the price by auction.":"",s.qStrat?"A strategic buyer can pay for synergies you don't have.":""].join(" "));
  if(s.qLic)add("Process","Ownership rules","review","Some states require licensed firms to be owned or controlled by licensed professionals. Check before the LOI.");
  if(s.qReg)add("Process","Demand driver","review","Demand tied to codes, mandates or public budgets can shift with policy.");
  if(P.pack==="sba"&&!s.qSba)add("Financing","SBA eligibility","review","Listing does not state SBA eligibility.");
  $("checks").querySelector("tbody").innerHTML=C.map(c=>`<tr><td>${c.name}<div class="note">${c.grp}</div></td><td class="st"><span class="pill ${c.status}">${lab(c.status)}</span></td><td>${c.why}</td></tr>`).join("");

  // ---- verdict
  if(sim){const T=[1,2,3,4,5,6].map(i=>C.find(c=>c.name.startsWith("Investor test "+i+":"))),thc=C.find(c=>c.name.startsWith("Your thesis"));
    const w={pass:"Pass",review:"Open",fail:"Fail"},passN=T.filter(c=>c.status==="pass").length,open=T.filter(c=>c.status==="review");
    const nm=(s.dName||"").replace(" (simulation)","");
    sim.tests=T.map(c=>c.status);sim.th=thc.status;sim.thFit=thV;sim.cov=dLFY;sim.src=s.src||"teaser";
    const txt=[nm,`Numbers from: ${SRCL[sim.src]}. Price ${money(price)}; earnings after a manager ${money(sim.ea)}; ${sim.pm==null?"—":x1(sim.pm)} those earnings; bank coverage ${x2(dLFY)} (minimum ${P.minDscr.toFixed(2)}x).`,"",
      ...T.map(c=>`${c.name.replace("Investor test ","Test ")}: ${w[c.status]}. ${c.why}`),"",...(AB.tot>0?[`Add-backs: the seller's ${money(eS)} includes ${money(AB.tot)}; I accept ${money(AB.acc)}, so my figure is ${money(e1)}.`]:[]),...((s.thesis||"").trim()?[`My thesis: ${s.thesis.trim()}`]:[]),`Thesis fit: ${thc.why}`,
      ...(s.callNotes?["",`What I learned on calls: ${s.callNotes}`]:[]),
      ...(open.length?["",`Still to find out: ${open.map(c=>c.name.replace(/Investor test \d: /,"")).join(", ")}.`]:[])].join("\n");
    $("mkBox").hidden=false;
    $("mkBox").innerHTML=`<div class="eyebrow">For your investor · numbers from ${SRCL[sim.src]}</div>
      <h2>Test by test: ${passN} of 6 pass${open.length?`, ${open.length} still open`:""}</h2>${sim.src==="teaser"&&open.some(c=>/test [456]:/.test(c.name))?`<p class="note">Tests 4 to 6 can't be answered from a teaser: they need the CIM or a call. To compare listings at this stage, use the table below.</p>`:""}
      <div class="tscroll"><table><thead><tr><th>Marjorie's test</th><th>Result</th><th>How you know</th></tr></thead><tbody>${T.map(c=>`<tr><td>${c.name.replace("Investor test ","")}</td><td class="st"><span class="pill ${c.status}">${w[c.status]}</span></td><td>${esc(c.why)}</td></tr>`).join("")}
      <tr><td>Your thesis</td><td class="st"><span class="pill ${thc.status}">${thV?THL[thV]:"Open"}</span></td><td>${(s.thesis||"").trim()?`<div class="note">${esc(s.thesis.trim())}</div>`:""}${esc(thc.why)}</td></tr></tbody></table></div>
      <label style="margin-top:10px">One-page summary to send or read from<textarea id="mkTxt" rows="9" readonly>${esc(txt)}</textarea></label>
      <div class="btns"><button type="button" id="mkCopy">Copy summary</button><span class="note" id="mkMsg"></span></div>`;
    $("mkCopy").onclick=()=>{const t=$("mkTxt");t.select();let ok=false;try{ok=document.execCommand("copy")}catch(e){}
      if(navigator.clipboard)navigator.clipboard.writeText(t.value).then(()=>{$("mkMsg").textContent="Copied."},()=>{$("mkMsg").textContent=ok?"Copied.":"Select the text and copy it."});else $("mkMsg").textContent=ok?"Copied.":"Select the text and copy it."};
  }
  const sb=esc(s.dName||"Deal");
  const kp=`<div class="kpis">
     <div class="kpi"><span class="k">Price (${pLab})${offer!=null&&ask!=null?` · asking ${money(ask)}`:""}</span><span class="v">${money(price)}</span></div>
     <div class="kpi"><span class="k">${liab>0?"Multiple, with liabilities":"Multiple"}</span><span class="v">${x2(realMult)}</span></div>
     <div class="kpi"><span class="k">Equity needed</span><span class="v">${money(st.equity)}</span></div>
     <div class="kpi"><span class="k">Most you can pay with ${hasInv?"your cash and investor equity":"your equity"}</span><span class="v">${money(maxP)}</span></div></div>`;
  const fixes=[];
  if(maxP!=null&&maxP<price-0.03)fixes.push(`Pay no more than ${money(maxP)} (${x2(maxP/e1)}) with the equity you have, against ${money(price)}.`);
  if(maxP==null)fixes.push("No price works with your equity and coverage settings.");
  if(eqGap>0)fixes.push(`Or raise ${money(eqGap)} from investors, or ask the seller to carry a larger note.`);
  if(mode==="yes"){
    const groups=["Fit","Financing","Earnings quality","Process"];const gStat={};
    groups.forEach(gp=>{const xs=C.filter(c=>c.grp===gp);gStat[gp]=xs.some(c=>c.status==="fail")?"fail":xs.some(c=>c.status==="review")?"review":"pass"});
    const hard=gStat.Fit==="fail"||gStat.Financing==="fail";
    const ov=hard?{c:"fail",t:"Doesn't fit your buy box as structured"}:(Object.values(gStat).includes("review")?{c:"review",t:"Fits, with questions to answer first"}:{c:"pass",t:"Fits your buy box"});
    if(lo!==null&&e1>hi)fixes.push(`At your planned ${P.mult.toFixed(1)}x, deals above ${money(hi)} of earnings are out of reach; ${topBind} is the limit.`);
    $("verdict").innerHTML=`<div class="eyebrow">Against your buy box · ${sb}</div>
     <div class="vhead"><h2 class="vtitle">${ov.t}</h2><span class="pill ${ov.c}">${lab(ov.c)}</span></div>
     <div class="cards">${groups.map(gp=>`<div class="card ${gStat[gp]}"><span class="k">${gp}</span><span class="v">${lab(gStat[gp])}</span></div>`).join("")}</div>${kp}
     ${fixes.length?`<div class="fix"><strong>What would make it work</strong><ul>${fixes.map(f=>`<li>${f}</li>`).join("")}</ul></div>`:""}`;
    $("bbNote").textContent=lo===null?"No size passes both your equity and coverage limits. Lower the multiple, raise equity or add a seller note.":
      `At ${P.mult.toFixed(1)}x with ${money(P.eqAvail)} of equity: earnings up to ${money(hi)}, so prices up to ${money(hi*P.mult)}. The ceiling is set by ${topBind}.`;
    $("bbKpis").innerHTML=`<div class="kpi"><span class="k">Earnings range</span><span class="v">${lo===null?"None":(lo>0.11?money(lo)+"–":"Up to ")+money(hi)}</span></div>
      <div class="kpi"><span class="k">Price range</span><span class="v">${lo===null?"—":(lo>0.11?money(lo*P.mult)+"–":"Up to ")+money(hi*P.mult)}</span></div>`;
    drawBar(lo,hi,e1);
  }else{
    const ov=lenderS==="fail"?{c:"fail",t:"A lender would say no at this price"}:invS==="fail"?{c:"review",t:"Financeable, but investor returns are thin at this price"}:(lenderS==="review"||invS==="review"||invS==="gap"||buyS==="review")?{c:"review",t:"Worth a closer look, with questions first"}:{c:"pass",t:"Works for all three sides at this price"};
    $("verdict").innerHTML=`<div class="eyebrow">First look · ${sb}</div>
     <div class="vhead"><h2 class="vtitle">${ov.t}</h2><span class="pill ${ov.c}">${lab(ov.c)}</span></div>
     <div class="cards" style="grid-template-columns:repeat(4,minmax(0,1fr))">${L.map(l=>`<div class="card ${l.c}"><span class="k">${l.k}</span><span class="v">${l.lb||lab(l.c)}</span></div>`).join("")}</div>${kp}
     ${fixes.length?`<div class="fix"><strong>What would make it work</strong><ul>${fixes.map(f=>`<li>${f}</li>`).join("")}</ul></div>`:""}`;
    const bm=maxP!=null&&e1?Math.min(impliedMult,maxP/e1):impliedMult;
    $("saveBox").innerHTML=`<div class="eyebrow">Turn this into your buy box</div>
      <h2>What this deal says about what you can buy</h2>
      <p class="note" style="font-size:13px">With ${money(P.eqAvail)} of your own equity and ${P.pack==="sba"?"SBA":"conventional"} financing, a business earning ${money(e1)} is affordable up to about ${money(maxP)}, or ${x1(bm)} earnings. Saving starts your buy box with your equity, these financing rules, ${esc(s.dInd)} in ${esc(s.dReg)}, and a planned entry multiple of ${x1(bm)}. You can change any of it.</p>
      <div class="btns"><button class="primary" type="button" id="saveBB">Save as my buy box</button></div>`;
    $("saveBB").onclick=()=>{
      $("bbMult").value=(Math.round((bm||5)*10)/10).toFixed(1);
      document.querySelectorAll("input[name=ind]").forEach(c=>c.checked=c.value===s.dInd);
      document.querySelectorAll("input[name=reg]").forEach(c=>c.checked=c.value===s.dReg);
      setMode("yes");window.scrollTo({top:0,behavior:"smooth"});
    };
  }

  LAST={r0,r1,r2,e0,conc,M,g,xm,tsH:Math.min(7,Math.max(3,Math.round(H))),s,C,L,sim,AB,ABR,eS,e1,price,ask,offer,liab,realP,impliedMult:realMult,st,maxP,P,own,inv,fixes,eqGap,dLFY,dAvg,isSim,vt:($("verdict").querySelector(".vtitle")||{}).textContent||"",vp:($("verdict").querySelector(".vhead .pill")||{}).textContent||"",vc:(($("verdict").querySelector(".vhead .pill")||{}).className||"").replace("pill","").trim()};
  $("verdict").insertAdjacentHTML("beforeend",`<div class="savebar"><button type="button" id="saveJ">Save to journal</button><button type="button" id="briefBtn" style="background:var(--accent);border-color:var(--accent);color:#fff;font-weight:600;padding:8px 16px">Export deal tearsheet (PDF)</button><a href="../sample-tearsheet.html" target="_blank" rel="noopener" style="display:inline-block;padding:8px 14px;border:1.5px solid #e8a33d;border-radius:6px;color:#e8a33d;font-weight:600;text-decoration:none">See a finished sample &rarr;</a><a href="../sample-seller-view.html" target="_blank" rel="noopener" style="display:inline-block;padding:8px 14px;border:1.5px solid #3d6ea3;border-radius:6px;color:#3d6ea3;font-weight:600;text-decoration:none">Sample seller view &rarr;</a><span class="note">A two-page report to send to your investor, lender or partner.</span><span class="note" id="saveJm"></span></div>`);
  $("saveJ").onclick=()=>{const fl=C.filter(c=>c.status==="fail"),rv=C.filter(c=>c.status==="review");
    const v=jUpsert({date:new Date().toISOString().slice(0,10),name:s.dName||"Deal",ind:s.dInd,reg:s.dReg,price,basis:offer!=null?"Offer":ask!=null?"Asking":"Assumed",earn:e1,etype:P.sde?"SDE":"EBITDA",bank:maxP,lender:lenderS,investor:invS==="na"?"":invS,
      reason:`Coverage ${x2(dLFY)} vs ${P.minDscr.toFixed(2)}x. ${(fl.length?fl:rv).slice(0,2).map(c=>c.name).join("; ")||"No open flags"}`,src:"Deal screen",kind:"screen",mode,inputs:s,th:thV,sim:sim?{ea:sim.ea,pm:sim.pm,cov:sim.cov,src:sim.src,tests:sim.tests,th:sim.th}:null});
    $("saveJm").textContent=`Saved${v>1?" as version "+v:""}. Open the journal to set its stage.`};
  // ---- sensitivity
  const mults=[4,5,6,7,8],cuts=[0,0.15,0.30];
  let h=`<thead><tr><th>Price multiple</th>${cuts.map(c=>`<th>Earnings ${c?"−"+(c*100)+"%":"as stated"}</th>`).join("")}</tr></thead><tbody>`;
  mults.forEach(m=>{const pr=m*e1;const t=M.structure(pr,e1);
    h+=`<tr><td>${m.toFixed(1)}x · ${money(pr)}</td>`+cuts.map(c=>{const d=M.dscr(e1*(1-c),t);const eqOk=t.equity<=P.eqAvail+1e-9;
      const cl=d>=P.minDscr&&eqOk?"pass":(d>=P.minDscr?"review":"fail");
      return `<td><span class="cell ${cl}">${x2(d)}${eqOk?"":" · eq "+money(t.equity)}</span></td>`}).join("")+`</tr>`});
  $("sens").innerHTML=h+`</tbody>`;
}
function drawBar(lo,hi,e){
  const L=24,R=616,max=Math.max(5,Math.ceil(Math.max(e||0,hi||0)+1));const X=v=>L+(R-L)*Math.min(v,max)/max;
  let g=`<line x1="${L}" y1="40" x2="${R}" y2="40" stroke="var(--line)" stroke-width="10" stroke-linecap="round"/>`;
  if(lo!==null)g+=`<line x1="${X(lo)}" y1="40" x2="${X(hi)}" y2="40" stroke="var(--accent)" stroke-width="10" stroke-linecap="round"/>`;
  for(let t=0;t<=max;t++)g+=`<text x="${X(t)}" y="72" text-anchor="middle">$${t}M</text>`;
  if(e){const inside=lo!==null&&e>=lo&&e<=hi;g+=`<line x1="${X(e)}" y1="24" x2="${X(e)}" y2="56" stroke="${inside?"var(--pass)":"var(--fail)"}" stroke-width="2.5"/><text x="${X(e)}" y="16" text-anchor="middle" style="fill:${inside?"var(--pass)":"var(--fail)"}">Deal $${e.toFixed(1)}M</text>`}
  $("bar").innerHTML=g;
}
function setMode(m){mode=m;if(m)store.set("bsim-dl-mode",m);$("finD").open=m==="yes";$("retD").open=true;render()}
document.querySelectorAll("input[name=pack]").forEach(r=>r.addEventListener("change",()=>{const p=PACKS[r.value];["rate","term","minDscr","eqMin","cap"].forEach(k=>$(k).value=p[k]);render()}));
$("f").addEventListener("input",render);
const ABT={owner:["Owner pay above market","What would a manager doing the owner's job cost? Only the excess over that is a real add-back."],
 personal:["Owner's personal expenses","Ask for the receipts or ledger lines. Without evidence a lender will not count it, so neither should you."],
 once:["One-time cost","Did a similar cost appear in earlier years? If it comes back, it is a cost of doing business."],
 family:["Family on payroll","Does the work still need doing? If yes, someone must be paid for it."],
 rent:["Rent to the owner's property","What is market rent for the site, and what will the new lease say?"],
 other:["Other","What is the evidence, and would a new owner really not bear this cost?"]};
const ABS={evidence:"Need evidence",accept:"Accept",part:"Accept part",reject:"Reject"};
function abGet(v){try{const a=JSON.parse(v||"[]");return Array.isArray(a)?a:[]}catch(e){return []}}
function abCalc(rows){let tot=0,acc=0,ev=0,rej=0;rows.forEach(r=>{const a=(parseFloat(r.amt)||0)/1000;if(a<=0)return;tot+=a;
  if(r.st==="accept")acc+=a;else if(r.st==="part"){const k=Math.min(a,Math.max(0,(parseFloat(r.ok)||0)/1000));acc+=k;rej+=a-k}else if(r.st==="reject")rej+=a;else ev+=a});return {tot,acc,ev,rej,out:ev+rej}}
function abDraw(){const rows=abGet($("abJson").value),o=(m,v)=>Object.keys(m).map(k=>`<option value="${k}"${k===v?" selected":""}>${Array.isArray(m[k])?m[k][0]:m[k]}</option>`).join("");
  $("abRows").innerHTML=rows.map((r,i)=>`<div class="abRow" data-i="${i}">
    <select class="abT" aria-label="Type of add-back">${o(ABT,r.t)}</select><select class="abS" aria-label="Your call">${o(ABS,r.st)}</select>
    <input type="text" class="abD wide" aria-label="Description" placeholder="What it is, in the seller's words" value="${esc(r.d||"")}">
    <input type="number" class="abA" aria-label="Amount in thousands" placeholder="Amount, thousands" step="1" min="0" value="${esc(r.amt??"")}">
    ${r.st==="part"?`<input type="number" class="abK" aria-label="Amount you accept, in thousands" placeholder="You accept, thousands" step="1" min="0" value="${esc(r.ok??"")}">`:`<span></span>`}
    <p class="note wide">Ask: ${ABT[r.t]?ABT[r.t][1]:ABT.other[1]}</p><button type="button" class="abX">Remove</button></div>`).join("")}
function abSync(){$("abJson").value=JSON.stringify([...document.querySelectorAll("#abRows .abRow")].map(el=>({t:el.querySelector(".abT").value,st:el.querySelector(".abS").value,d:el.querySelector(".abD").value,amt:el.querySelector(".abA").value,ok:el.querySelector(".abK")?el.querySelector(".abK").value:""})))}
$("abRows").addEventListener("input",abSync);
$("abRows").addEventListener("change",e=>{if(e.target.matches("select")){abSync();abDraw();render()}});
$("abRows").addEventListener("click",e=>{if(e.target.matches(".abX")){e.target.closest(".abRow").remove();abSync();abDraw();render()}});
$("abAdd").addEventListener("click",()=>{abSync();const a=abGet($("abJson").value);a.push({t:"owner",st:"evidence",d:"",amt:"",ok:""});$("abJson").value=JSON.stringify(a);abDraw();render();const l=document.querySelectorAll("#abRows .abD");l[l.length-1].focus()});

let thTm=null;$("thesis").addEventListener("input",()=>{$("thSaved").textContent="Saved ✓";clearTimeout(thTm);thTm=setTimeout(()=>{$("thSaved").textContent=$("thesis").value.trim()?"Saved ✓":""},1500)});
$("f").addEventListener("submit",e=>e.preventDefault());

const DIONBB={eqAvail:1.5,bbMult:5,pack:"conv",rate:10,term:10,minDscr:1.5,eqMin:25,cap:3,snPct:22,snRate:6,snTerm:7,capex:7,
 inds:["Distribution","Industrial services","Business services"],regs:["Northeast"],minEmp:10,maxConc:20,marginCeil:15,growthFlag:15,hold:5,growth:3,exitMult:5,stake:25,tgtIrr:25,tax:30,
 dName:"Dion Distributors — class simulation",dInd:"Distribution",dReg:"Northeast",r0:15.172,r1:16.397,r2:17.603,basis:"ebitda",e1:1.094,e0:0.991,ask:5.5,dMult:5,salary:0.2,emp:49,conc:16,
 qBid:true,qStrat:false,qLic:false,qReg:false,qSba:false};

const PARTBB={eqAvail:1.0,bbMult:5,pack:"sba",rate:10.5,term:10,minDscr:1.25,eqMin:10,cap:5,snPct:10,snRate:6,snTerm:10,capex:5,
 inds:["Manufacturing","Industrial services","Engineering & A/E services"],regs:["Northeast"],minEmp:10,maxConc:25,marginCeil:25,growthFlag:20,hold:7,growth:3,exitMult:5,stake:100,tgtIrr:20,tax:30,
 dName:"Example: Northeast precision machining job shop",dInd:"Manufacturing",dReg:"Northeast",r0:5.2,r1:5.5,r2:5.8,basis:"ebitda",e1:0.8,e0:0.72,ask:4.0,dMult:5,salary:0,emp:28,conc:"",
 qBid:false,qStrat:false,qLic:false,qReg:false,qSba:false,src:"teaser",t4:"",t5:"",t6:"",callNotes:"",bb:"partner",aSec:"4",aDiff:"",thFit:"",thNote:"",abJson:""};

// ---------- Babson live search simulation (fictional) ----------
const MKBB={eqAvail:0.6,invEq:1.5,bbMult:5,pack:"sba",rate:9.75,term:10,minDscr:1.25,eqMin:10,cap:5,snPct:10,snRate:6,snTerm:5,capex:5,living:0.15,
 inds:["Business services","Industrial services","Distribution"],regs:["Northeast"],minEmp:10,maxConc:20,marginCeil:30,growthFlag:20,hold:5,growth:3,exitMult:5,stake:25,tgtIrr:25,tax:30,
 r0:"",r1:"",e0:"",dMult:5,qBid:false,qStrat:false,qLic:false,qReg:false,qSba:false,
 thesis:""};
const GS={
 "GS-2231":["Commercial HVAC service & installation","Construction trades",4.2,"sde",1.1,4.4,14,"",{qLic:true,qSba:true}],
 "GS-2251":["Commercial grounds & snow management","Business services",11.2,"ebitda",1.62,7.4,42,16,{}],
 "GS-2252":["Precision CNC machine shop","Manufacturing",5.6,"ebitda",1.05,5.25,22,"",{}],
 "GS-2257":["Plumbing & HVAC contractor","Construction trades",8.4,"ebitda",1.18,6.2,46,"",{qLic:true}],
 "GS-2260":["Elevator service & modernization","Industrial services",10.4,"ebitda",1.56,8.2,33,9,{qLic:true}],
 "GS-2238":["Auto service & inspection, 3 locations (under contract)","Consumer",4.2,"sde",0.76,2.75,"","",{}],
 "GS-2253":["Packaging distributor, managed inventory","Distribution",13.2,"ebitda",1.42,7.1,41,15,{}],
 "GS-2256":["Fleet maintenance & mobile repair","Industrial services",6.1,"ebitda",0.82,4.75,44,"",{}],
 "GS-2244":["Industrial fastener & MRO distributor (plus inventory at cost)","Distribution",6.9,"ebitda",0.89,4.1,11,9,{}],
 "GS-2255":["Commercial janitorial & facilities","Business services",4.9,"ebitda",0.72,3.1,140,18,{}],
 "GS-2247":["Dental practice, two locations","Healthcare services",2.3,"sde",0.64,2.4,"","",{qLic:true}],
 "GS-2254":["Commercial overhead door & dock service","Industrial services",4.2,"sde",0.76,2.95,21,8,{}],
 "GS-2258":["Standby generator service & installation","Construction trades",3.6,"sde",0.69,2.6,13,"",{qLic:true}],
 "GS-2235":["Commercial landscaping & snow","Business services",4.3,"sde",0.76,2.65,30,"",{}],
 "GS-2259":["Tree care & plant health care","Business services",3.4,"sde",0.69,2.6,20,"",{qReg:true}],
 "GS-2250":["Marina & boat storage (incl. real estate)","Consumer",1.15,"sde",0.215,3.4,"","",{}]};
const TH={};
if($("gsGroup"))Object.keys(GS).sort().forEach(k=>$("gsGroup").insertAdjacentHTML("beforeend",`<option value="${k}">${k} · ${GS[k][0]}</option>`));
// ---------- v0.6 buy box and deal pickers ----------
const BBKEYS=["eqAvail","invEq","bbMult","pack","rate","term","minDscr","eqMin","cap","snPct","snRate","snTerm","capex","living","inds","regs","minEmp","maxConc","marginCeil","growthFlag","hold","growth","exitMult","stake","tgtIrr","tax"];
const pick=(o,ks)=>{const r={};ks.forEach(k=>{if(o[k]!==undefined)r[k]=o[k]});return r};
const BOXES={dion:Object.assign(pick(DIONBB,BBKEYS),{bb:""}),partner:Object.assign(pick(PARTBB,BBKEYS),{bb:"partner"}),marjorie:Object.assign(pick(MKBB,BBKEYS),{bb:"marjorie"})};
const myBox=()=>{let sv=null;try{sv=JSON.parse(store.get("bsim-buybox-v02")||"null")}catch(e){}return Object.assign(pick(SAMPLE,BBKEYS),sv&&sv.inds?pick(sv,BBKEYS):{},{bb:""})};
const BLANKX={fy:"",src:"teaser",t4:"",t5:"",t6:"",callNotes:"",aSec:"",aDiff:"",thFit:"",thNote:"",abJson:"",t4n:"",t5n:"",t6n:"",offer:"",liab:"",t4s:"",t5s:"",t6s:""};
const thPre=k=>{const m=thMap()[k]||TH[k];return m?{thFit:m[0],thNote:m[1]}:{}};
$("bbSel").addEventListener("change",e=>{const v=e.target.value,box=v==="mine"?myBox():BOXES[v];load(Object.assign(read(),{living:"",invEq:""},box,{thesis:v==="dion"?(DIONBB.thesis||""):myTh(v==="marjorie"?MKBB.thesis:"")}));setMode("yes")});
$("dealSel").addEventListener("change",e=>{const k=e.target.value;if(!k)return;e.target.value="";
  if(k==="dionOffer"){oLoad(DION);setMode("offer")}
  else if(k==="setpoint"){load(Object.assign({},SAMPLE,BLANKX,pick(read(),BBKEYS),{bb:read().bb}));setMode(mode==="yes"?"yes":"no")}
  else if(k==="partEx"){const d=Object.assign({},PARTBB);BBKEYS.forEach(x=>delete d[x]);delete d.bb;load(Object.assign(read(),d));setMode("yes")}
  else{const g=GS[k],cur=read(),box=cur.bb?{}:Object.assign({},BOXES.marjorie);if(!cur.bb)$("bbSel").value="marjorie";
    load(Object.assign(cur,box,BLANKX,{dName:`${k} — ${g[0]} (simulation)`,dInd:g[1],dReg:"Northeast",r0:"",r1:"",r2:g[2],e0:"",basis:g[3],e1:g[4],ask:g[5],dMult:5,salary:0.15,emp:g[6],conc:g[7],qBid:false,qStrat:false,qLic:false,qReg:false,qSba:false},g[8],thPre(k),cur.bb?{}:{thesis:myTh(MKBB.thesis)}));setMode("yes")}
  window.scrollTo({top:0})});
$("goYes").onclick=()=>setMode("yes");$("goNo").onclick=()=>setMode("no");$("goOffer").onclick=()=>setMode("offer");
// ---------- v0.3 offer test ----------
const DION={oName:"Dion Distributors — class simulation",oRev:17.603,oGm:23.11,oSell:4.573,oGa:2.233,oOth:0.25,oCeo:0.2,oSellerE:1.294,oProj:1.741,
 oGaG:2.5,oCeoG:3,oCapex:0.075,oNwc:12.41,oTax:30,oStep:15,
 oPrice:5.5,oEoMax:1.0,oSr:3.3,oEq:1.5,oFees:0.25,oCash:0.25,
 oR:10,oAm:10,oDscr:1.5,oNr:6,oNio:3,oNam:4,oEoLo:1.2,oEoHi:1.5,oEoLin:false,
 oHold:5,oExit:5,oTgt:25,oStake:25,oPool:5,oPref:true,oG:3,oM:0.2,oRev0:15.172,oGm0:22.01,oSyn:0,oTest:6.5};
const ONUM=Object.keys(DION).filter(k=>typeof DION[k]==="number");
const OBOOL=["oEoLin","oPref"];
function oLoad(d){ONUM.forEach(k=>$(k).value=d[k]??"");OBOOL.forEach(k=>$(k).checked=!!d[k]);$("oName").value=d.oName||""}
function oRead(){const d={};ONUM.forEach(k=>d[k]=n($(k).value));OBOOL.forEach(k=>d[k]=$(k).checked);d.oName=$("oName").value;return d}
const pmtA=(r,yrs,pv)=>pv<=0?0:(r===0?pv/yrs:pv*r/(1-Math.pow(1+r,-yrs)));
function oRun(I,price,senior,g,mg,syn=1){
  const H=Math.max(1,Math.round(I.oHold||5)),r=(I.oR||0)/100,nr=(I.oNr||0)/100,tax=(I.oTax||0)/100;
  const note=price+I.oFees+I.oCash-senior-I.oEq;
  const srPay=pmtA(r,I.oAm||10,senior),ntPay=pmtA(nr,I.oNam||4,Math.max(0,note));
  let sales=I.oRev,prevN=I.oRev*I.oNwc/100,sb=senior,nb=Math.max(0,note),cash=I.oCash;const step=price/(I.oStep||15);
  const rows=[];let E1=null,eo=0;
  for(let t=1;t<=H;t++){
    sales*=1+g;const gm=I.oGm/100+mg*Math.min(t,3);
    const e=sales*gm-sales*I.oSell/100-I.oGa*Math.pow(1+I.oGaG/100,t)-I.oCeo*Math.pow(1+I.oCeoG/100,t-1)+I.oOth+(t>=2?(I.oSyn||0)*syn:0);
    if(t===1){E1=e;const lo=I.oEoLo,hi=I.oEoHi,mx=I.oEoMax||0;eo=I.oEoLin?mx*Math.min(1,Math.max(0,(e-lo)/Math.max(1e-9,hi-lo))):(e>=hi-1e-9?mx:0)}
    const si=sb*r,sp=Math.min(sb,srPay-si),ni=nb*nr,np=t>(I.oNio||0)?Math.min(nb,Math.max(0,ntPay-ni)):0;
    const taxes=Math.max(0,(e-I.oCapex-step-si-ni)*tax),cfads=e-I.oCapex-taxes;
    const nw=sales*I.oNwc/100,dn=nw-prevN;prevN=nw;
    const dsS=si+sp,dsA=dsS+ni+np,eoPay=(t===2||t===3)?eo/2:0;
    sb-=sp;nb-=np;cash+=cfads-dn-dsA-eoPay;
    rows.push({t,e,cfads,dsS,dsA,dS:cfads/dsS,dA:cfads/dsA,cash});
  }
  const eqV=rows[H-1].e*(I.oExit||5)-sb-nb+cash,E=I.oEq,keep=1-(I.oStake+I.oPool)/100;
  const inv=I.oPref?(eqV>E?E+(eqV-E)*keep:eqV):eqV*keep;
  const you=I.oPref?(eqV>E?(eqV-E)*I.oStake/100:0):eqV*I.oStake/100;
  const irr=m=>m>0?Math.pow(m,1/H)-1:null;
  const m3=rows.slice(0,Math.min(3,H));
  return {price,senior,note,cashClose:price-note,rows,E1,eo,eqV,moic:eqV/E,irr:irr(eqV/E),invM:inv/E,invI:irr(inv/E),you,
    minS:Math.min(...m3.map(x=>x.dS)),minA:Math.min(...m3.map(x=>x.dA)),minCash:Math.min(...rows.map(x=>x.cash)),yrN:rows[H-1].e};
}
function oSolve(f,lo,hi){let a=lo,b=hi,fa=f(a),fb=f(b);if(fa*fb>0)return null;for(let i=0;i<60;i++){const m=(a+b)/2,fm=f(m);if(fa*fm<=0){b=m;fb=fm}else{a=m;fa=fm}}return (a+b)/2}
function renderOffer(){
  const I=oRead();store.set("bsim-offer-v04",JSON.stringify(I));
  if(!(I.oRev>0&&I.oPrice>0&&I.oEq>=0&&I.oSr>=0))return;
  const g=(I.oG||0)/100,mg=(I.oM||0)/100,tgt=(I.oTgt||0)/100,minD=I.oDscr||1.5;
  const CASES={you:[g,mg,1],down:[0.015,0,0],stress:[0,0,0],up:[g+0.02,mg+0.001,1]};
  const R=(p,s,c)=>oRun(I,p,s,...CASES[c]);
  const P=I.oPrice,S=I.oSr,y=R(P,S,"you"),d=R(P,S,"down"),st=R(P,S,"stress"),u=R(P,S,"up");
  const normE=I.oSellerE-I.oCeo,projN=I.oProj!=null?I.oProj-I.oCeo:null;
  $("oNote").value=money(y.note)+(y.note<0?" (over-funded)":"");
  $("oNorm").textContent=`The seller's ${money(I.oSellerE)} has no CEO cost. After a ${money(I.oCeo)} market salary it is ${money(normE)}: the number to price on.${projN!=null?` His projection of ${money(I.oProj)} is ${money(projN)} on the same basis.`:""}`;
  // ---- walk-away tests (bank loan and equity fixed; note absorbs price)
  const T=[
    {k:"Investors' own target",t:`Investor IRR falls below ${pct(tgt)} in your case`,p:oSolve(p=>R(p,S,"you").invI-tgt,1,30),core:"comfort"},
    {k:"Investors' capital",t:"Flat sales: investors no longer get their money back",p:oSolve(p=>R(p,S,"stress").invM-1,1,30),core:"walk"},
    {k:"Search-fund return bar",t:"Total equity IRR falls below 30% in your case",p:oSolve(p=>R(p,S,"you").irr-0.30,1,30),core:"walk"},
    {k:"Lender, incl. seller note",t:`Coverage incl. seller-note interest falls below ${x2(minD)} in your case`,p:oSolve(p=>R(p,S,"you").minA-minD,1,30),core:"walk"},
    {k:"Seller's appetite",t:"Seller note passes 30% of the price",p:oSolve(p=>R(p,S,"you").note/p-0.30,1,30),core:"walk"},
    {k:"Downside doubling",t:"Downside: investors no longer double their money",p:oSolve(p=>R(p,S,"down").invM-2,1,30),core:"info"}];
  const valid=T.filter(x=>x.p!=null);
  const comfort=(T[0].p),walk=Math.min(...valid.filter(x=>x.core==="walk").map(x=>x.p));
  const walkBy=valid.find(x=>x.core==="walk"&&Math.abs(x.p-walk)<1e-6);
  // ---- lenses
  const hTax=Math.max(0,(normE-I.oCapex-P/(I.oStep||15)-S*(I.oR||0)/100-Math.max(0,y.note)*(I.oNr||0)/100)*(I.oTax||0)/100),hCf=normE-I.oCapex-hTax;
  const histS=hCf/y.rows[0].dsS,histA=hCf/y.rows[0].dsA;
  const lenS=(histS<minD||y.minS<minD)?"fail":(d.minS<minD||y.minA<minD||histA<minD?"review":"pass");
  const invS=y.invI==null||y.invI<tgt-0.05?"fail":(y.invI<tgt||d.invM<1.5?"review":"pass");
  const buyS=lenS==="fail"?"fail":(d.minA<minD||st.minS<minD||y.minCash<0?"review":"pass");
  const notePct=y.note/P,eoTooHigh=projN!=null&&I.oEoMax>0&&I.oEoHi>projN+0.02;
  const selS=notePct>0.30?"fail":(notePct>0.20||eoTooHigh?"review":"pass");
  const L=[
   {k:"Lender",c:lenS,q:"Can this business pay its debt if next year is worse?",d:[
     ["Senior loan",`${money(S)} · ${x1(S/normE)} EBITDA`],["Senior debt service / yr",money(y.rows[0].dsS)],["Coverage on last year's earnings",x2(histS)],["Same, incl. seller note",x2(histA)],
     ["Your forecast, yrs 1–3",x2(y.minS)],["Downside",x2(d.minS)],["Your forecast, incl. seller note",x2(y.minA)],["Minimum",x2(minD)]],
    r:lenS==="pass"?`The bank judges last year's earnings after a CEO salary, not your forecast, and that clears. The senior test also clears in your case and in the downside; with the seller note's interest added, it still clears in your case${d.minA<minD?` but not in the downside (${x2(d.minA)}), so tie note payments to coverage`:""}.`:lenS==="review"?`The senior test clears, but ${d.minS<minD?"the downside falls below it":"coverage including the seller note's interest is below the minimum"}. Ask for the covenant to test senior debt only, with note payments allowed only above it.`:"Coverage falls short even in your case: the bank won't lend this much."},
   {k:"Investor",c:invS,q:"How much will my cash grow, and how fast?",d:[
     ["Their cash in",money(I.oEq)],["Your case, year "+(I.oHold||5),`${x1(y.invM)} · ${pct(y.invI)}`],["Downside",`${x1(d.invM)} · ${pct(d.invI)}`],["Flat sales",`${x1(st.invM)} · ${pct(st.invI)}`],["Their target",pct(tgt)+" a year"]],
    r:`After your ${I.oStake}% and the ${I.oPool}% pool${I.oPref?", with their capital returned first":""}. ${invS==="pass"?"Your case clears their target and the downside still pays back well.":invS==="review"?"Right at their target, with little room: expect them to resist a higher price.":"Below their target at this price."} Most of the gain is debt paid down and cash built, not a higher exit price.`},
   {k:"You (buyer)",c:buyS,q:"Can I run this and live with the risk?",d:[
     ["Your salary as CEO",money(I.oCeo)],["Your stake at exit, your case",money(y.you)],["Your stake, downside",money(d.you)],["Lowest cash balance (your case)",money(y.minCash)],["Coverage incl. note, downside",x2(d.minA)]],
    r:buyS==="pass"?"The structure survives the downside with cash to spare.":buyS==="review"?"Survivable, but the downside leaves little headroom: growth matters more than price. Keep the seller note's payments tied to coverage.":"The lender test fails, so the deal can't close as structured."},
   {k:"Seller",c:selS,q:"What does he actually take home, and when?",d:[
     ["Cash at closing",`${money(y.cashClose)} · ${pct(y.cashClose/P)}`],["Seller note",`${money(y.note)} · ${pct(notePct)}`],["Earnout, maximum",money(I.oEoMax)],
     ["Earnout needs yr-1 EBITDA of",money(I.oEoHi)+(projN!=null?` (his plan: ${money(projN)})`:"")],["Headline",money(P+(I.oEoMax||0))],["Earnout paid: your case / upside",`${money(y.eo)} / ${money(u.eo)}`]],
    r:`${notePct>0.2?"A large share rides on a note he'll be paid only if the business performs. ":""}${eoTooHigh?"The earnout target is above his own projection on the same basis, so he'll value it near zero. ":projN!=null&&I.oEoMax>0?"The earnout target matches his own projection on a like-for-like basis, so he is paid in full only if his plan comes true. ":""}Expect him to compare offers on cash at closing.`}];
  $("oLenses").innerHTML=L.map(l=>`<div class="lens ${l.c}"><h3>${l.k}<span class="pill ${l.c}">${l.lb||lab(l.c)}</span></h3><p class="q">${l.q}</p><dl>${l.d.map(r=>`<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join("")}</dl><p class="read">${l.r}</p></div>`).join("");
  // ---- verdict
  const worst=[lenS,invS,buyS,selS].includes("fail")?"fail":[lenS,invS,buyS,selS].includes("review")?"review":"pass";
  const title=lenS==="fail"?"The bank won't finance this offer":P>walk?`Above your walk-away price of ${money(walk)}`:P>comfort?`Financeable, but past what investors want at ${money(comfort)}`:`Financeable at ${money(P)}; walk away above ${money(walk)}`;
  $("oVerdict").innerHTML=`<div class="eyebrow">Offer test · ${esc(I.oName||"Deal")}</div>
    <div class="vhead"><h2 class="vtitle">${title}</h2><span class="pill ${worst}">${lab(worst)}</span></div>
    <div class="cards">${L.map(l=>`<div class="card ${l.c}"><span class="k">${l.k}</span><span class="v">${lab(l.c)}</span></div>`).join("")}</div>
    <div class="kpis">
      <div class="kpi"><span class="k">Headline (with earnout)</span><span class="v">${money(P+(I.oEoMax||0))}</span></div>
      <div class="kpi"><span class="k">Price at closing</span><span class="v">${money(P)} · ${x1(P/normE)}</span></div>
      <div class="kpi"><span class="k">Cash to seller at closing</span><span class="v">${money(y.cashClose)}</span></div>
      <div class="kpi"><span class="k">Investors' comfort ceiling</span><span class="v">${money(comfort)}</span></div>
      <div class="kpi"><span class="k">Walk-away price</span><span class="v">${money(walk)}</span></div></div>`;
  $("oVerdict").insertAdjacentHTML("beforeend",`<div class="savebar"><button type="button" id="saveJo">Save to journal</button><span class="note" id="saveJom"></span></div>`);
  $("saveJo").onclick=()=>{const v=jUpsert({date:new Date().toISOString().slice(0,10),name:I.oName||"Deal",ind:"",reg:"",price:P,basis:"Offer",earn:normE,etype:"EBITDA",bank:walk,lender:lenS,investor:invS,stage:"LOI",
      reason:`Offer: ${money(P)} at closing${I.oEoMax?` plus ${money(I.oEoMax)} earnout`:""}. Walk away above ${money(walk)}; coverage incl. seller note ${x2(y.minA)}`,src:"Offer test",kind:"offer",inputs:I});
    $("saveJom").textContent=`Saved${v>1?" as version "+v:""}. Open the journal to see it.`};
  // ---- ladder
  $("oLadderNote").textContent=`Holding the ${money(S)} bank loan and ${money(I.oEq)} of equity, each price below is where one side stops saying yes. Walk-away is the first hard limit${walkBy?`: ${walkBy.k.toLowerCase()}`:""}.`;
  $("oLadder").innerHTML=`<thead><tr><th>Price</th><th>Who</th><th>What breaks</th></tr></thead><tbody>`+
    valid.slice().sort((a,b)=>a.p-b.p).map(x=>`<tr class="${walkBy&&x===walkBy?"walk":""}"><td>${money(x.p)}</td><td>${x.k}${x===walkBy?' <span class="tag">walk-away</span>':x.core==="comfort"?' <span class="tag">comfort ceiling</span>':""}</td><td>${x.t}</td></tr>`).join("")+`</tbody>`;
  // ---- forecast summary and history hints
  const hist=I.oRev0>0?Math.pow(I.oRev/I.oRev0,0.5)-1:null,histM=I.oGm0!=null?(I.oGm-I.oGm0)/2:null,entry=P/normE;
  $("oFcSum").textContent=`${(g*100).toFixed(1)}% growth · ${mg>=0?"+":""}${(mg*100).toFixed(2)} pts margin a year · exit ${x1(I.oExit||5)} in year ${I.oHold||5}${I.oSyn?` · ${money(I.oSyn)} synergies`:""}`;
  const setH=(id,t,w)=>{$(id).textContent=t;$(id).className="hint"+(w?" warn":"")};
  setH("hG",hist!=null?`Last 2 yrs: ${(hist*100).toFixed(1)}% a year${g>hist?" · above history":""}`:"",hist!=null&&g>hist);
  setH("hM",histM!=null?`Last 2 yrs: ${histM>=0?"+":""}${histM.toFixed(2)} pts a year${mg*100>histM?" · above history":""}`:"",histM!=null&&mg*100>histM);
  setH("hX",`Your entry: ${x1(entry)}${(I.oExit||5)>entry+0.05?" · returns then lean on a higher exit price":""}`,(I.oExit||5)>entry+0.05);
  const cl=(v,ok,warn)=>v>=ok?"pass":v>=warn?"review":"fail";
  // ---- what must be true
  const mult=I.oExit||5,sellerView=I.oProj!=null?I.oProj*mult:null,pT=n($("oTest").value);
  const need=p=>{const iv=(a,b)=>(oRun(I,p,S,a,b).invI??-1)-tgt;return {g:oSolve(a=>iv(a,mg),-0.2,0.6),m:oSolve(b=>iv(g,b),-0.03,0.08),r:oRun(I,p,S,g,mg)}};
  const rowsM=[["Your offer",P]];if(pT!=null&&pT>0&&Math.abs(pT-P)>0.005)rowsM.push(["Price to test",pT]);if(sellerView)rowsM.push(["Seller's view",sellerView]);
  const gc=v=>v==null?"fail":v<=g+1e-4?"pass":(hist!=null&&v<=hist?"review":"fail");
  const mc=v=>v==null?"fail":v<=mg+1e-5?"pass":(histM!=null&&v*100<=histM?"review":"fail");
  $("oHist").textContent=hist!=null?`History, last 2 yrs: sales ${(hist*100).toFixed(1)}% a year${histM!=null?`, gross margin ${histM>=0?"+":""}${histM.toFixed(2)} pts a year`:""}. Your forecast: ${(g*100).toFixed(1)}% and ${mg>=0?"+":""}${(mg*100).toFixed(2)} pts.`:"";
  $("oMust").innerHTML=`<thead><tr><th>Price at closing</th><th>Seller note needed</th><th>Growth needed, 5 yrs</th><th>or margin gain needed</th><th>Coverage incl. note</th></tr></thead><tbody>`+
    rowsM.map(([nm,p])=>{const q=need(p);return `<tr><td>${money(p)}<div class="note">${nm}</div></td><td><span class="cell ${q.r.note/p>0.30?"fail":q.r.note/p>0.20?"review":"pass"}">${money(q.r.note)} · ${pct(q.r.note/p)}</span></td><td><span class="cell ${gc(q.g)}">${q.g==null?"out of reach":(q.g*100).toFixed(1)+"% a year"}</span></td><td><span class="cell ${mc(q.m)}">${q.m==null?"out of reach":(q.m>=0?"+":"")+(q.m*100).toFixed(2)+" pts a year"}</span></td><td><span class="cell ${cl(q.r.minA,minD,minD-0.15)}">${x2(q.r.minA)}</span></td></tr>`}).join("")+`</tbody>`;
  $("oMustNote").textContent=`Each cell answers: what must happen for investors to earn ${pct(tgt)} a year at this price, with the other driver left at your forecast? Green is within your forecast, amber is within what the business has done before, red is beyond both. A price can look reachable on growth and still fail on structure: watch the size of the seller note (over 30% is hard for a seller to accept) and coverage against the ${x2(minD)} minimum.`;
  // ---- price bridge
  const B=[["History, after a CEO salary",0,normE*mult,"","what the lender counts"],["+ No CEO salary",normE*mult,I.oSellerE*mult,"add","the seller's adjusted EBITDA"]];
  if(sellerView){B.push(["+ The seller's projected jump",I.oSellerE*mult,sellerView,"add","next year, as he forecasts it"]);B.push(["= Seller's view",0,sellerView,"","tot"])}
  else B.push(["= Seller's view",0,I.oSellerE*mult,"","tot"]);
  const refs=[[`Your forecast: year-1 EBITDA × ${x1(mult)}`,y.E1*mult],["Your offer at closing",P],["Your walk-away",walk],["Your headline with earnout",P+(I.oEoMax||0)]];
  const mx=Math.max(...B.map(b=>b[2]),...refs.map(r=>r[1]))*1.02,w=v=>(100*v/mx).toFixed(2);
  $("oBridgeNote").textContent=`Every bar uses the same ${x1(mult)} multiple. The gap between ${money(normE*mult)} and ${money(B[B.length-1][2])} comes only from which earnings each side believes.`;
  $("oBridge").innerHTML=B.map(b=>`<div class="${b[4]==="tot"?"tot":""}">${b[0]}${b[4]&&b[4]!=="tot"?`<div class="hint">${b[4]}</div>`:""}</div><div class="trk"><div class="seg ${b[3]}" style="left:${w(b[1])}%;width:${w(b[2]-b[1])}%"></div></div><div class="val ${b[4]==="tot"?"tot":""}">${b[1]>0?"+"+money(b[2]-b[1]):money(b[2])}</div>`).join("")+
    `<div class="sep"></div>`+refs.filter(r=>r[1]!=null&&isFinite(r[1])).map(r=>`<div>${r[0]}</div><div class="trk"><div class="seg ref" style="left:0;width:${w(r[1])}%"></div></div><div class="val">${money(r[1])}</div>`).join("");
  // ---- moves
  const sMax=oSolve(s=>R(P,s,"down").minS-minD,0.1,20);
  const mv=sMax&&sMax>S?R(P,sMax,"you"):null;
  const moves=[];
  if(I.oEoMax>0)moves.push(`<li><strong>Make the earnout easier to believe.</strong> It pays only if year-1 EBITDA reaches ${money(I.oEoHi)}${projN!=null?`, his own projection (${money(I.oProj)}) after a CEO salary`:""}. ${I.oEoLin?"It already scales from "+money(I.oEoLo)+".":`Scaling it from ${money(I.oEoLo)} avoids a cliff a dollar short.`} It costs nothing in the downside.</li>`);
  const sMaxA=oSolve(s=>R(P,s,"down").minA-minD,0.1,20),sMaxAy=oSolve(s=>R(P,s,"you").minA-minD,0.1,20);
  if(mv)moves.push(`<li><strong>Swap seller note for bank debt at the same price, only if the bank tests its own loan.</strong> If the covenant counts senior debt only, the bank can lend up to ${money(sMax)} and still pass ${x2(minD)} in the downside: cash at closing rises from ${money(y.cashClose)} to ${money(mv.cashClose)}, the note falls to ${money(mv.note)}, and investor IRR moves from ${(y.invI*100).toFixed(1)}% to ${(mv.invI*100).toFixed(1)}%. <span class="note">But if the covenant also counts seller-note payments, coverage incl. the note drops from ${x2(y.minA)} to ${x2(mv.minA)} in your case and to ${x2(R(P,sMax,"down").minA)} in the downside. ${sMaxA&&sMaxA>S?`Under that strict test the most the bank can lend is ${money(sMaxA)} (downside).`:`Under that strict test there is no room in the downside${sMaxAy&&sMaxAy>S?`; in your case the limit is ${money(sMaxAy)}`:""}.`} Confirm which test the bank uses before offering this.</span></li>`);
  moves.push(`<li><strong>Then raise the price, in small steps,</strong> up to ${money(walk)}. Beyond that, add only earnout.</li>`);
  $("oMoves").innerHTML=`<ol class="small" style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:6px">${moves.join("")}</ol><p class="note" style="margin-top:8px">Comparing rival bids: with the same equity cap and bank, cash at closing tops out near ${money((sMax||S)+I.oEq-I.oFees-I.oCash)}. A much higher headline means a large seller note, or earnings counted without a CEO salary.</p>`;
  // ---- scenarios
  const C=[["Your case",y,`${(g*100).toFixed(1)}% growth, +${(mg*100).toFixed(2)} pts`],["Upside",u,"+2 pts growth"],["Downside",d,"1.5% growth, no margin gain"],["Stress",st,"flat sales"]];
  $("oScen").innerHTML=`<thead><tr><th>Case</th><th>Yr-1 EBITDA</th><th>Senior DSCR</th><th>DSCR incl. note</th><th>Earnout paid</th><th>Investors</th><th>Total equity</th></tr></thead><tbody>`+
    C.map(([nm,v,ds])=>`<tr><td>${nm}<div class="note">${ds}</div></td><td>${money(v.E1)}</td><td><span class="cell ${cl(v.minS,minD,minD-0.15)}">${x2(v.minS)}</span></td><td><span class="cell ${cl(v.minA,minD,minD-0.15)}">${x2(v.minA)}</span></td><td>${money(v.eo)}</td><td><span class="cell ${cl(v.invI??-1,tgt,0)}">${x1(v.invM)} · ${pct(v.invI)}</span></td><td>${x1(v.moic)} · ${pct(v.irr)}</td></tr>`).join("")+`</tbody>`;
  // ---- price ladder
  const start=Math.max(0.25,Math.floor((Math.min(P,comfort||P)-0.5)*4)/4),end=Math.ceil(((walk||P)+0.5)*4)/4;
  let h=`<thead><tr><th>Price</th><th>Seller note</th><th>Cash at close</th><th>DSCR incl. note</th><th>Investor IRR</th><th>Flat-sales MOIC</th></tr></thead><tbody>`;
  for(let p=start;p<=end+1e-9;p+=0.25){const a=R(p,S,"you"),b=R(p,S,"stress");
    h+=`<tr><td>${money(p)}${Math.abs(p-P)<0.01?' <span class="tag">your offer</span>':""}</td><td>${money(a.note)} · ${pct(a.note/p)}</td><td>${money(a.cashClose)}</td><td><span class="cell ${cl(a.minA,minD,minD-0.15)}">${x2(a.minA)}</span></td><td><span class="cell ${cl(a.invI??-1,tgt,tgt-0.05)}">${pct(a.invI)}</span></td><td><span class="cell ${cl(b.invM,1.2,1)}">${x2(b.invM)}</span></td></tr>`}
  $("oPrices").innerHTML=h+`</tbody>`;
}
$("oTest").addEventListener("input",renderOffer);$("of").addEventListener("input",renderOffer);$("of").addEventListener("submit",e=>e.preventDefault());

{let so=null;try{so=JSON.parse(store.get("bsim-offer-v04")||"null")}catch(e){}oLoad(so&&so.oRev?Object.assign({},DION,so):DION)}

// ---------- v0.4 journal ----------
const STAGES=["Screened","Digging deeper","NDA","IOI","LOI","Closed","Passed"];
const EX2253={"date": "2026-11-28", "name": "GS-2253 — Packaging distributor, managed inventory (class simulation)", "ind": "Distribution", "reg": "Northeast", "price": 5.7, "basis": "Offer", "earn": 1.361, "etype": "EBITDA", "bank": 7.55, "lender": "pass", "investor": "", "reason": "Indication sent: $5.7M at closing plus up to $0.8M if the converters' rebates are documented. My earnings $1.36M: officer salary accepted, personal expenses held for receipts, recurring 'one-time' items rejected.", "src": "Class simulation", "kind": "screen", "mode": "yes", "inputs": {"eqAvail": "0.6", "invEq": "1.5", "bbMult": "5", "rate": "9.75", "term": "10", "minDscr": "1.25", "eqMin": "10", "cap": "5", "snPct": "10", "snRate": "6", "snTerm": "5", "capex": "5", "living": "0.15", "salary": "0.15", "minEmp": "10", "maxConc": "20", "marginCeil": "30", "growthFlag": "20", "hold": "5", "growth": "3", "exitMult": "5", "stake": "25", "tgtIrr": "25", "tax": "30", "r0": "12.45", "r1": "12.85", "r2": "13.2", "e1": "1.42", "e0": "1.24", "ask": "7.1", "offer": "5.7", "liab": "", "dMult": "5", "emp": "41", "conc": "15", "dName": "GS-2253 — Packaging distributor, managed inventory (class simulation)", "dInd": "Distribution", "dReg": "Northeast", "pack": "sba", "basis": "ebitda", "inds": ["Business services", "Industrial services", "Distribution"], "regs": ["Northeast"], "qBid": false, "qStrat": false, "qLic": false, "qReg": false, "qSba": false, "fy": "2025", "src": "cim", "t4": "", "t5": "", "t6": "", "callNotes": "", "bb": "marjorie", "aSec": "", "aDiff": "", "thesis": "", "thFit": "strong", "thNote": "Managed inventory and buying discipline: small purchasing decisions move the margin, close to my portfolio work.", "abJson": "[{\"t\":\"owner\",\"st\":\"accept\",\"d\":\"Officer salary above a $175K president (memo section 9)\",\"amt\":\"80\",\"ok\":\"\"},{\"t\":\"personal\",\"st\":\"evidence\",\"d\":\"Owner's personal expenses: ask for receipts or ledger lines\",\"amt\":\"41\",\"ok\":\"\"},{\"t\":\"once\",\"st\":\"reject\",\"d\":\"\\\"One-time\\\" items appear every year (24, 31, 18): a cost of business\",\"amt\":\"18\",\"ok\":\"\"}]", "sTax": "", "t4n": "", "t5n": "", "t6n": "", "t4s": "", "t5s": "", "t6s": ""}, "th": "strong", "sim": {"ea": 1.361, "pm": 4.1880969875091845, "cov": 1.348118658194786, "src": "cim", "tests": ["pass", "pass", "pass", "review", "review", "review"], "th": "pass"}, "v": 1, "stage": "IOI", "ex": "gs2253", "userNote": true};
const JSEED=[
 EX2253,
 {date:"2026-11-17",name:"Dion Distributors — class simulation",ind:"Distribution",reg:"Northeast",price:5.5,basis:"Offer",earn:1.094,etype:"EBITDA",bank:5.72,lender:"pass",investor:"pass",stage:"LOI",reason:"Offer: $5.5M at closing plus $1M earnout. Walk away above $5.72M; coverage incl. seller note 1.62x",src:"Class simulation",kind:"offer",v:2,inputs:DION},
 {date:"2026-11-12",name:"Sample — Northeast energy engineering firm (illustrative)",ind:"Engineering & A/E services",reg:"Northeast",price:13.2,basis:"Assumed",earn:2.2,etype:"EBITDA",bank:8.85,lender:"pass",investor:"fail",stage:"Screened",reason:"Coverage is fine, but the $5M SBA cap leaves too much equity to fund; investor returns are thin at this price",src:"Sample",kind:"screen",mode:"no",v:1,inputs:SAMPLE},
 {date:"2026-11-12",name:"Sample — trucking insurance book (illustrative)",ind:"Insurance",reg:"Southeast",price:0.55,basis:"Asking",earn:0.127,etype:"SDE",bank:0.35,lender:"fail",investor:"",stage:"Passed",reason:"Too small to pay a manager and the debt; passed",src:"Sample",kind:"screen",v:1}];
let J=null;try{J=JSON.parse(store.get("bsim-journal-v04")||"null")}catch(e){}
if(!Array.isArray(J))J=JSON.parse(JSON.stringify(JSEED));
if(!store.get("bsim-ex2253")){if(!J.some(x=>x.ex==="gs2253"))J.push(JSON.parse(JSON.stringify(EX2253)));store.set("bsim-ex2253","1");store.set("bsim-journal-v04",JSON.stringify(J))}
const jSave=()=>{store.set("bsim-journal-v04",JSON.stringify(J));$("jBtn").textContent=`Journal (${J.length})`};
function jUpsert(e){
  const i=J.findIndex(x=>x.name===e.name&&x.kind===e.kind);
  if(i>=0){if(J[i].price!==e.price||J[i].earn!==e.earn)e.prev={price:J[i].price,earn:J[i].earn,src:J[i].sim?J[i].sim.src:null};else if(J[i].prev)e.prev=J[i].prev;
    e.stage=J[i].stage;e.v=(J[i].v||1)+1;e.reason=J[i].reason&&J[i].userNote?J[i].reason:e.reason;e.userNote=J[i].userNote;J.splice(i,1)}else{e.v=1;e.stage=e.stage||"Screened"}
  J.unshift(e);jSave();return e.v;
}
function renderJournal(){
  const gap=e=>e.bank>0?e.price/e.bank-1:null,gs=J.map(gap).filter(v=>v!=null).sort((a,b)=>a-b);
  const med=gs.length?(gs.length%2?gs[(gs.length-1)/2]:(gs[gs.length/2-1]+gs[gs.length/2])/2):null;
  const pass=J.filter(e=>e.lender==="pass").length,active=J.filter(e=>!["Passed","Closed"].includes(e.stage)).length;
  $("jKpis").innerHTML=`<div class="kpi"><span class="k">Deals in your journal</span><span class="v">${J.length}</span></div>
    <div class="kpi"><span class="k">Pass the lender at the listed price</span><span class="v">${J.length?pct(pass/J.length):"—"}</span></div>
    <div class="kpi"><span class="k">Median gap, price vs what you can pay</span><span class="v">${med==null?"—":pct(med)}</span></div>
    <div class="kpi"><span class="k">Still active</span><span class="v">${active}</span></div>`;
  $("jFunnel").innerHTML=STAGES.map(st=>{const c=J.filter(e=>e.stage===st).length;return `<span class="chip" style="cursor:default;${c?"":"opacity:.5"}">${st} <strong class="num">${c}</strong></span>`}).join("");
  const reasons=J.filter(e=>e.stage==="Passed").length;
  $("jRead").textContent=J.length?`${J.length-pass} of ${J.length} deals did not pass the lender at the listed price${med!=null?`, and the typical price is ${med==null?"—":pct(Math.abs(med))} ${med!=null&&med<0?"below":"above"} what your buy box can pay`:""}. ${reasons?`${reasons} passed on, each with its reason kept.`:""} This is the record an investor or coach would see, with your consent.`:"Nothing saved yet. Screen a deal or test an offer, then save it here.";
  const pill=c=>c?`<span class="pill ${c}">${lab(c)}</span>`:`<span class="note">—</span>`;
  {const S=J.filter(e=>e.sim&&e.sim.tests),w={pass:"Pass",review:"Open",fail:"Fail"},sc=e=>e.sim.tests.filter(t=>t==="pass").length-10*e.sim.tests.filter(t=>t==="fail").length;
   $("jCmpBox").hidden=!S.length;
   if(S.length){S.sort((a,b)=>sc(b)-sc(a));const TN=["Place","Size","Price","Ownable","Sturdy","Real seller"];
    $("jCmp").innerHTML=`<thead><tr><th>Deal</th><th>Numbers</th><th>Earnings after a manager</th><th>Price ÷ earnings</th><th>Coverage</th>${TN.map((t,i)=>`<th>${i+1}. ${t}</th>`).join("")}<th>Thesis</th><th>Passes</th><th>Stage</th></tr></thead><tbody>`+
     S.map(e=>`<tr><td>${e.inputs?`<button type="button" class="jOpen" data-i="${J.indexOf(e)}" style="margin-right:8px">Open</button>`:""}${esc(e.name.replace(" (simulation)",""))}</td><td>${SRCL[e.sim.src]}</td><td class="num">${money(e.sim.ea)}</td><td class="num">${e.sim.pm==null?"—":x1(e.sim.pm)}</td><td class="num">${x2(e.sim.cov)}</td>${e.sim.tests.map(t=>`<td><span class="pill ${t}">${w[t]}</span></td>`).join("")}<td><span class="pill ${e.sim.th}">${e.sim.thFit?THL[e.sim.thFit]:e.sim.th==="pass"?"Strong":"Open"}</span></td><td class="num" style="white-space:nowrap">${e.sim.tests.filter(t=>t==="pass").length} of 6</td><td>${esc(e.stage)}</td></tr>`).join("")+`</tbody>`;}}
  $("jTable").innerHTML=`<thead><tr><th>Date</th><th>Deal</th><th>Price</th><th>You can pay</th><th>Lender</th><th>Investor</th><th>Stage</th><th>Reason and notes</th><th></th></tr></thead><tbody>`+
    J.map((e,i)=>`<tr><td class="num" style="white-space:nowrap">${esc(e.date)}${e.v>1?`<div class="note">version ${e.v}</div>`:""}</td>
      <td>${esc(e.name)}<div class="note">${esc(e.ind)} · ${esc(e.reg)}${e.kind==="offer"?" · offer test":""}${e.th?" · thesis fit: "+THL[e.th]:""}</div></td>
      <td class="num">${money(e.price)}<div class="note">${e.earn?x1(e.price/e.earn)+" "+esc(e.etype):""} · ${esc(e.basis)}${e.sim?" · "+SRCL[e.sim.src]:""}</div>${e.prev?`<div class="note">was ${money(e.prev.price)} on ${money(e.prev.earn)}${e.prev.src?" ("+SRCL[e.prev.src]+")":""}</div>`:""}</td>
      <td class="num">${money(e.bank)}<div class="note">${gap(e)==null?"":(gap(e)>0.005?"price "+pct(gap(e))+" above":"within reach")}</div></td>
      <td>${pill(e.lender)}</td><td>${pill(e.investor)}</td>
      <td><select data-i="${i}" class="jStage" aria-label="Stage">${STAGES.map(st=>`<option${st===e.stage?" selected":""}>${st}</option>`).join("")}</select></td>
      <td style="min-width:220px"><textarea data-i="${i}" class="jNote" rows="3" aria-label="Reason and notes">${esc(e.reason||"")}</textarea></td>
      <td style="white-space:nowrap">${e.inputs?`<button type="button" class="jOpen" data-i="${i}">Open</button> `:""}<button type="button" class="jDel" data-i="${i}" aria-label="Remove ${esc(e.name)}">Remove</button></td></tr>`).join("")+`</tbody>`;
  document.querySelectorAll(".jStage").forEach(el=>el.onchange=()=>{J[+el.dataset.i].stage=el.value;jSave();renderJournal()});
  document.querySelectorAll(".jNote").forEach(el=>el.onchange=()=>{const e=J[+el.dataset.i];e.reason=el.value;e.userNote=true;jSave()});
  document.querySelectorAll(".jDel").forEach(el=>el.onclick=()=>{J.splice(+el.dataset.i,1);jSave();renderJournal()});
  document.querySelectorAll(".jOpen").forEach(el=>el.onclick=()=>{const e=J[+el.dataset.i];if(e.kind==="offer"){oLoad(Object.assign({},DION,e.inputs));setMode("offer")}else{load(Object.assign({},SAMPLE,{src:"teaser",t4:"",t5:"",t6:"",callNotes:"",bb:"",aSec:"",aDiff:""},e.inputs));setMode(e.mode||"no")}window.scrollTo({top:0})});
}
$("jBtn").addEventListener("click",()=>setMode("journal"));$("goJ").onclick=()=>setMode("journal");
$("jReset").addEventListener("click",()=>{J=JSON.parse(JSON.stringify(JSEED));jSave();renderJournal()});


const copyT=(t,ok,bad)=>{const done=()=>$("fbMsg").textContent=ok;const fall=()=>{const ta=$("fbTxt"),v=ta.value;ta.value=t;ta.select();let r=false;try{r=document.execCommand("copy")}catch(e){}ta.value=v;$("fbMsg").textContent=r?ok:bad};if(navigator.clipboard)navigator.clipboard.writeText(t).then(done,fall);else fall()};
document.querySelectorAll(".fbOpen").forEach(b=>b.addEventListener("click",()=>{$("fbBox").hidden=false;window.scrollTo({top:0});$("fbTxt").focus()}));
$("fbClose").addEventListener("click",()=>{$("fbBox").hidden=true});
$("fbCopy").addEventListener("click",()=>{const t=$("fbTxt");copyT(t.value,"Copied. Paste it into an email to yhuang7@babson.edu.","Select the text above and copy it.")});
$("fbMail").addEventListener("click",()=>copyT("yhuang7@babson.edu","Email address copied.","The address is yhuang7@babson.edu."));
const jText=()=>["Date\tDeal\tSector\tRegion\tPrice ($M)\tEarnings ($M)\tYou can pay ($M)\tLender\tInvestor\tStage\tNotes",...J.map(e=>[e.date,e.name,e.ind||"",e.reg||"",e.price,e.earn,e.bank,e.lender||"",e.investor||"",e.stage||"",(e.reason||"").replace(/\s+/g," ")].join("\t"))].join("\n");
$("jExp").addEventListener("click",async()=>{const fn="deallens-journal-"+new Date().toISOString().slice(0,10)+".json",data=JSON.stringify({exported:new Date().toISOString(),journal:J},null,1);
  let dl=null;try{dl=window.claude&&window.claude.use?await window.claude.use("downloads"):null}catch(e){}
  if(dl){try{await dl.save({filename:fn,data});$("jMsg").textContent="Saved. Attach the file to your feedback email."}catch(e){$("jMsg").textContent=e&&e.code==="declined"?"Not saved.":"Saving isn't available here: use Copy journal as text."}return}
  try{const b=new Blob([JSON.stringify({exported:new Date().toISOString(),journal:J},null,1)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="deallens-journal-"+new Date().toISOString().slice(0,10)+".json";document.body.appendChild(a);a.click();a.remove();$("jMsg").textContent="Saved. Attach the file to your feedback email."}catch(e){$("jMsg").textContent="Download blocked here: use Copy journal as text."}});
$("jCopy").addEventListener("click",()=>{const t=jText();const done=()=>$("jMsg").textContent="Copied. Paste it into your feedback email.";if(navigator.clipboard)navigator.clipboard.writeText(t).then(done,()=>{$("jMsg").textContent="Copy blocked: use Export journal instead."});else $("jMsg").textContent="Copy blocked: use Export journal instead."});
jSave();

let saved=null;try{saved=JSON.parse(store.get("bsim-buybox-v02")||"null")}catch(e){}
let work=null;try{work=JSON.parse(store.get("bsim-work-v1")||"null")}catch(e){}
if(work&&work.s&&work.s.inds){load(Object.assign({},SAMPLE,work.s));if($("bbSel")&&work.sel&&[...$("bbSel").options].some(o=>o.value===work.sel))$("bbSel").value=work.sel}
else load(saved&&saved.inds?Object.assign({},SAMPLE,saved):SAMPLE);
$("finD").open=mode==="yes";
render();
})();
