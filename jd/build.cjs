// Builds every JD in jds.cjs as a 2-page A4 PDF. Usage: node jd/build.cjs [previewDir]
const path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright');
const jds=require('./jds.cjs');
const C='../coconut-catalogue';
const css=`
@font-face{font-family:Fraunces;src:url(${C}/fonts/fraunces.woff2);font-weight:300 900}
@font-face{font-family:Fraunces;src:url(${C}/fonts/fraunces-italic.woff2);font-weight:300 900;font-style:italic}
@font-face{font-family:Jakarta;src:url(${C}/fonts/jakarta.woff2);font-weight:300 800}
:root{--cocoa:#2B170B;--brown:#5E3614;--cream:#F8F2E7;--sand:#EFE5D3;--line:#E2D5BE;--leaf:#8AB43F;--leafdk:#3E6A1F;--gold:#E2A42B;--muted:#6E5A49}
@page{size:A4;margin:0}*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Jakarta,sans-serif;color:var(--cocoa);font-size:10pt;line-height:1.5;-webkit-print-color-adjust:exact}
.page{width:210mm;height:297mm;position:relative;overflow:hidden;background:#fff;break-after:page;display:flex;flex-direction:column}
h1,h2,h3,.n{font-family:Fraunces,serif;font-weight:600;letter-spacing:-.01em;line-height:1.08}
.hero{height:142mm;position:relative;color:var(--cream);background-size:cover;flex:none}
.hero:before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(43,23,11,.62) 0%,rgba(43,23,11,.25) 32%,rgba(43,23,11,.93) 88%)}
.hero>*{position:absolute}.hero .logo{top:12mm;left:16mm;height:17mm}
.pill{top:16mm;right:16mm;background:var(--gold);color:var(--cocoa);font-weight:800;font-size:9.5pt;padding:2mm 5mm;border-radius:9mm}
.ht{left:16mm;right:16mm;bottom:10mm}.ht h1{font-size:39pt;font-weight:500;letter-spacing:-.02em;line-height:1;max-width:165mm}
.ht p{font-size:13pt;font-weight:700;color:#C5E08A;margin-top:4mm}
.body{padding:9mm 16mm 0;flex:1;display:flex;flex-direction:column;gap:7mm}
.lead{font-size:11.5pt;line-height:1.5}
.facts{display:grid;grid-template-columns:repeat(4,1fr);border-top:1px solid var(--line);border-bottom:1px solid var(--line);padding:4mm 0}
.facts .n{font-size:23pt;color:var(--brown)}.facts span{font-size:8.8pt;color:var(--muted)}
h2{font-size:18pt;color:var(--brown);margin-bottom:3.5mm}
.road{display:grid;grid-template-columns:repeat(4,1fr);gap:3.5mm}
.road div{background:var(--cream);border-radius:2.5mm;padding:4mm 3.6mm;font-size:8.8pt;line-height:1.42}
.road b{font-family:Fraunces;font-size:13pt;display:block;color:var(--leafdk);margin-bottom:1.5mm}
.road i{display:block;font-style:normal;font-weight:700;color:var(--brown);border-top:1px solid var(--line);margin-top:2.2mm;padding-top:2.2mm}
.foot{background:var(--cocoa);color:var(--cream);padding:5.5mm 16mm;display:flex;justify-content:space-between;align-items:center;font-size:9.5pt;flex:none}
.foot strong{font-family:Fraunces;font-size:14pt;font-weight:600}
.top{padding:11mm 16mm 5mm;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--line);margin:0 0 -1mm}
.top img{height:13mm}.top span{font-weight:700;color:var(--leafdk)}
.work{display:grid;grid-template-columns:1fr 1fr;gap:4.2mm 9mm}
.work h3{font-family:Jakarta;font-weight:800;font-size:10.5pt;letter-spacing:0;line-height:1.3}.work p{font-size:9.5pt;color:#4b382a;margin-top:.6mm}
.two{display:grid;grid-template-columns:1fr 1fr;gap:9mm}
li{list-style:none;padding-left:5mm;position:relative;font-size:9.5pt;margin-bottom:1.6mm;line-height:1.42}
li:before{content:"";position:absolute;left:0;top:1.7mm;width:2.2mm;height:2.2mm;border-radius:50%;background:var(--leaf)}
.det{display:grid;grid-template-columns:1.7fr 1fr 1fr 1fr;gap:3mm}
.det div{background:var(--cream);border-radius:2.5mm;padding:3mm 3.6mm;font-size:9.5pt;font-weight:700;line-height:1.35}
.det small{display:block;font-size:8.4pt;font-weight:500;color:var(--muted)}
.det .tbc{background:#FFF6DF;border:1.2px dashed var(--gold);color:#8a5a00}
.apply{background:var(--leafdk);color:#fff;border-radius:3mm;padding:6mm 7mm;display:grid;grid-template-columns:1.25fr 1fr;gap:8mm}
.apply h2{color:#fff;margin-bottom:2mm}.apply p{font-size:9.7pt}.apply .c b{display:block;font-size:11.5pt}.apply .c{border-left:1px solid rgba(255,255,255,.3);padding-left:7mm;line-height:1.65}
.p2 .body{justify-content:space-between;gap:0;padding-top:10mm}
.p2 .work p,.p2 li,.p2 .apply p{font-size:10.4pt}.p2 .work h3{font-size:11.5pt}.p2 .work{gap:5.5mm 9mm}.p2 li{margin-bottom:2mm}
`;
const ul=a=>`<ul>${a.map(x=>`<li>${x}</li>`).join('')}</ul>`;
const page=j=>`<!doctype html><html lang="en"><meta charset="utf-8"><title>${j.role} – FreshNet Farms</title><style>${css}</style>
<section class="page"><div class="hero" style="background-image:url(${C}/img/${j.photo});background-position:${j.pos}"><img class="logo" src="${C}/img/logo-light.png"><div class="pill">Internship</div><div class="ht"><h1>${j.headline}</h1><p>${j.role}</p></div></div>
<div class="body"><p class="lead">${j.lead}</p>
<div class="facts"><div><div class="n">5,000+</div><span>farmers and families</span></div><div><div class="n">10+</div><span>countries served</span></div><div><div class="n">8</div><span>certifications and<br>registrations</span></div><div><div class="n">2</div><span>APEDA-accredited<br>pack houses</span></div></div>
<div><h2>Where we plan to go, and what you will prepare</h2><div class="road">${j.road.map(r=>`<div><b>${r[0]}</b>${r[1]}<i>${r[2]}</i></div>`).join('')}</div></div></div>
<div class="foot"><strong>Apply: freshnetfarms@gmail.com</strong><span>www.freshnet.in &nbsp;·&nbsp; +91 98851 01870</span></div></section>
<section class="page p2"><div class="top"><img src="${C}/img/logo.png"><span>${j.role}</span></div><div class="body">
<div><h2>What you will work on</h2><div class="work">${j.work.map(w=>`<div><h3>${w[0]}</h3><p>${w[1]}</p></div>`).join('')}</div></div>
<div class="two"><div><h2>What you will finish with</h2>${ul(j.gain)}</div><div><h2>Who should apply</h2>${ul(j.who)}</div></div>
<div class="det"><div><small>Location</small>${j.location}</div>${['duration','stipend','start'].map(k=>`<div class="${j[k]?'':'tbc'}"><small>${{duration:'Duration',stipend:'Stipend',start:'Start date'}[k]}</small>${j[k]||'To confirm'}</div>`).join('')}</div>
<div class="apply"><div><h2>How to apply</h2><p>Email your CV with the subject <b>“${j.subject}”</b>, and answer this in five lines:</p><p style="margin-top:2mm;font-family:Fraunces;font-style:italic;font-size:12pt;line-height:1.35">${j.challenge}</p></div><div class="c"><b>freshnetfarms@gmail.com</b>+91 98851 01870<br>www.freshnet.in<br>FreshNet Farms Private Limited<br>Pollachi, Tamil Nadu</div></div>
</div><div style="height:12mm;flex:none"></div></section></html>`;
(async()=>{const b=await chromium.launch();
for(const j of jds){const h=path.join(__dirname,j.slug+'.html');fs.writeFileSync(h,page(j));
const p=await b.newPage({viewport:{width:794,height:1123},deviceScaleFactor:2});await p.goto('file://'+h,{waitUntil:'networkidle'});await p.evaluate(()=>document.fonts.ready);
console.log(j.slug,await p.$$eval('.page',s=>s.map(x=>{const b=x.querySelector('.body'),l=b.lastElementChild;return Math.round(b.getBoundingClientRect().bottom-l.getBoundingClientRect().bottom)})),await p.$$eval('.page',s=>s.map(x=>x.scrollHeight-x.clientHeight)));
await p.pdf({path:path.join(__dirname,j.file+'.pdf'),preferCSSPageSize:true,printBackground:true});
if(process.argv[2]){let i=0;for(const s of await p.$$('.page'))await s.screenshot({path:path.join(process.argv[2],`${j.slug}-${++i}.png`)})}
fs.unlinkSync(h)}await b.close()})();
