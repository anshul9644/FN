// Builds every JD in jds.cjs as a 1-page A4 PDF. Usage: node jd/build.cjs [previewDir]
// Header photo: save the office picture as jd/office.jpg. Without it the header stays plain brown.
const path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright');
const jds=require('./jds.cjs');
const C='../coconut-catalogue';
const photo=process.env.JD_PHOTO||(fs.existsSync(path.join(__dirname,'office.jpg'))?'office.jpg':'');
const css=`
@font-face{font-family:Fraunces;src:url(${C}/fonts/fraunces.woff2);font-weight:300 900}
@font-face{font-family:Jakarta;src:url(${C}/fonts/jakarta.woff2);font-weight:300 800}
:root{--cocoa:#2B170B;--brown:#5E3614;--cream:#F8F2E7;--line:#E2D5BE;--leafdk:#3E6A1F;--leaf:#8AB43F;--muted:#6E5A49}
@page{size:A4;margin:0}*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Jakarta,sans-serif;color:var(--cocoa);font-size:9.8pt;line-height:1.42;-webkit-print-color-adjust:exact}
.page{width:210mm;height:297mm;overflow:hidden;background:#fff;display:flex;flex-direction:column}
header{background:var(--cocoa);color:var(--cream);height:57mm;display:flex;flex:none}
header .t{flex:1;padding:9mm 8mm 8mm 16mm;display:flex;flex-direction:column;justify-content:space-between}
header img{height:14mm;align-self:flex-start}header .ph{width:84mm;background-size:cover;background-position:center}
h1{font-family:Fraunces;font-weight:500;font-size:${photo?23:29}pt;line-height:1.06;letter-spacing:-.015em}
header p{color:#C5E08A;font-weight:700;font-size:${photo?10:11.5}pt;margin-top:2.5mm}
main{flex:1;padding:8mm 16mm;display:flex;flex-direction:column;justify-content:space-between}
.about{font-size:10.6pt}
h2{font-family:Fraunces;font-weight:600;font-size:15pt;color:var(--brown);line-height:1.1;margin-bottom:2.8mm}
.work{display:grid;grid-template-columns:1fr 1fr;gap:3mm 9mm}.work b{display:block;font-weight:800;font-size:10.2pt}
.plan{border-top:1px solid var(--line)}.plan div{display:grid;grid-template-columns:25mm 1fr;padding:1.7mm 0;border-bottom:1px solid var(--line)}.plan b{color:var(--leafdk)}
.two{display:grid;grid-template-columns:1fr 1fr;gap:9mm}
li{list-style:none;padding-left:4.5mm;position:relative;margin-bottom:1.2mm}li:before{content:"";position:absolute;left:0;top:1.75mm;width:2mm;height:2mm;border-radius:50%;background:var(--leaf)}
.det{display:grid;grid-template-columns:repeat(4,1fr);background:var(--cream);border-radius:2.5mm;padding:3.5mm 5mm;font-weight:700}
.det small{display:block;font-weight:500;font-size:8.6pt;color:var(--muted)}.tbc{color:#A85B00}
footer{background:var(--leafdk);color:#fff;padding:6mm 16mm;display:flex;justify-content:space-between;align-items:center;gap:8mm;flex:none}
footer b{font-size:12.5pt;display:block}footer .r{text-align:right;white-space:nowrap}
`;
const ul=a=>`<ul>${a.map(x=>`<li>${x}</li>`).join('')}</ul>`;
const page=j=>`<!doctype html><html lang="en"><meta charset="utf-8"><title>${j.role} – FreshNet Farms</title><style>${css}</style><div class="page">
<header><div class="t"><img src="${C}/img/logo-light.png"><div><h1>${j.role}</h1><p>${j.sub}</p></div></div>${photo?`<div class="ph" style="background-image:url('${photo}')"></div>`:''}</header>
<main><p class="about">${j.about}</p>
<section><h2>Your role</h2><div class="work">${j.work.map(w=>`<div><b>${w[0]}</b>${w[1]}</div>`).join('')}</div></section>
<section><h2>Our plans</h2><div class="plan">${j.plan.map(p=>`<div><b>${p[0]}</b><span>${p[1]}</span></div>`).join('')}</div></section>
<section class="two"><div><h2>What you will learn by doing</h2>${ul(j.gain)}</div><div><h2>Who can apply</h2>${ul(j.who)}</div></section>
<div class="det"><div><small>Location</small>${j.location}</div>${[['duration','Duration'],['stipend','Stipend'],['start','Start date']].map(([k,l])=>`<div class="${j[k]?'':'tbc'}"><small>${l}</small>${j[k]||'To confirm'}</div>`).join('')}</div></main>
<footer><div><b>Send your CV to freshnetfarms@gmail.com</b>Subject: ${j.subject}</div><div class="r">+91 98851 01870<br>www.freshnet.in</div></footer></div></html>`;
(async()=>{const b=await chromium.launch(),prev=process.argv[2];
for(const j of jds){const h=path.join(__dirname,j.slug+'.html');fs.writeFileSync(h,page(j));
const p=await b.newPage({viewport:{width:794,height:1123},deviceScaleFactor:2});await p.goto('file://'+h,{waitUntil:'networkidle'});await p.evaluate(()=>document.fonts.ready);
console.log(j.slug,'overflow px:',await p.$eval('main',m=>m.scrollHeight-m.clientHeight));
if(!process.env.JD_PHOTO)await p.pdf({path:path.join(__dirname,j.file+'.pdf'),preferCSSPageSize:true,printBackground:true});
if(prev)await (await p.$('.page')).screenshot({path:path.join(prev,j.slug+(process.env.JD_PHOTO?'-ph':'')+'.png')});
fs.unlinkSync(h)}await b.close()})();
