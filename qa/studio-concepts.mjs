import { chromium } from "playwright";
import {AxeBuilder} from "@axe-core/playwright";
import { mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import sharp from "sharp";
await mkdir("preview/media",{recursive:true});await mkdir("studio-qa",{recursive:true});
const browser=await chromium.launch();
const server=spawn("python3",["-m","http.server","8080"],{stdio:"ignore"});
const origin="http://127.0.0.1:8080";
const stage="https://roster-id-staging.vercel.app/ru";
const tg="https://t.me/rchmanoffc";
try{
 // Only fresh public guest captures; no authentication and no fabricated assets.
 const provenance=[];
 const guestContext=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1});
 const guest=await guestContext.newPage();
 for(const [label,file,pattern] of [["Турниры","roster-tournaments.webp",/турнир/i],["Команды","roster-teams.webp",/команд/i]]){
  const dest="preview/media/"+file;
  if(!existsSync(dest)){
   const r=await guest.goto(stage,{waitUntil:"domcontentloaded",timeout:60000});
   assert.equal(r.status(),200);
   const target=guest.getByRole("link",{name:label,exact:true}).first();
   await target.waitFor({state:"visible",timeout:15000});
   const href=await target.getAttribute("href");
   assert.ok(href);
   const resolved=new URL(href,stage);
   assert.equal(resolved.hostname,new URL(stage).hostname);
   const response=await guest.goto(resolved.href,{waitUntil:"domcontentloaded",timeout:60000});
   assert.equal(response.status(),200);
   assert.equal(new URL(guest.url()).hostname,new URL(stage).hostname);
   await guest.locator("main").waitFor({state:"visible",timeout:20000});
   assert.match(await guest.title(),/ROSTER/i);
   assert.match(await guest.locator("main").innerText(),pattern);
   await guest.evaluate(()=>document.fonts.ready);
   await sharp(await guest.screenshot({animations:"disabled",type:"png"})).webp({quality:85}).toFile(dest);
   provenance.push({file,url:guest.url(),title:await guest.title(),viewport:"1440x900",status:response.status(),date:new Date().toISOString()});
  }
 }
 await guestContext.close();
 if(provenance.length)await writeFile("studio-qa/capture-provenance.json",JSON.stringify(provenance,null,2));
 for(const file of ["assets/roster-stage.webp","preview/media/roster-tournaments.webp","preview/media/roster-teams.webp"]){
  const img=await sharp(file).metadata();assert.equal(img.width,1440);assert.equal(img.height,900);
 }
 await new Promise(r=>setTimeout(r,700));
 for(const concept of ["editorial","gallery"])for(const lang of ["ru","en"])for(const viewport of [{width:1440,height:900},{width:1920,height:1080},{width:390,height:844},{width:320,height:780}]){
  const key=concept+"-"+lang+"-"+viewport.width;
  const context=await browser.newContext({viewport,reducedMotion:"reduce",deviceScaleFactor:1});
  const page=await context.newPage(); const errors=[];
  page.on("pageerror",err=>errors.push(String(err)));
  const url=origin+"/preview/"+concept+"/"+(lang==="en"?"en/":"");
  const response=await page.goto(url);assert.equal(response.status(),200);
  assert.equal(await page.locator("html").getAttribute("lang"),lang);
  await page.evaluate(()=>document.fonts.ready);
  await page.locator(".hero img").waitFor({state:"visible"});
  await page.waitForFunction(()=>document.querySelector(".hero img").naturalWidth===1440);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),viewport.width,"Overflow "+key);
  const cta=page.locator(".hero .primary");
  assert.equal(await cta.getAttribute("href"),tg);
  const box=await cta.boundingBox();assert.ok(box&&box.y+box.height<=viewport.height,"CTA below fold "+key);
  const visual=await page.locator(".hero img").boundingBox();assert.ok(visual&&Math.min(viewport.height,visual.y+visual.height)-visual.y>=100,"Real product not visible above fold "+key);
  await page.screenshot({path:"studio-qa/"+key+"-hero.png",animations:"disabled"});
  for(const image of await page.locator(".gallery img").all()){
   await image.scrollIntoViewIfNeeded();
   await image.evaluate(el=>el.decode());
   assert.equal(await image.evaluate(el=>el.naturalWidth),1440);
  }
  await page.locator(".identity").click();
  await page.waitForFunction(()=>scrollY<=100);
  if(viewport.width===1440||viewport.width===390){
   await page.screenshot({path:"studio-qa/"+key+"-full.png",animations:"disabled",fullPage:true});
   const report=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze();
   await writeFile("studio-qa/axe-"+key+".json",JSON.stringify(report.violations,null,2));
   assert.deepEqual(report.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})),[],"Axe "+key);
  }
  if(viewport.width<700){
   const menu=page.locator(".mobile-menu summary");
   await menu.click();assert.equal(await page.locator(".mobile-menu").getAttribute("open"),"");
   if(viewport.width===390&&lang==="ru")await page.screenshot({path:"studio-qa/"+key+"-menu.png",animations:"disabled"});
   await page.locator(".mobile-menu nav a:last-child").click();
   await page.waitForURL(/#contact$/);
  }else{
   await page.locator(".desktop-nav a:last-child").click();
   await page.waitForURL(/#contact$/);
  }
  assert.equal(await page.locator(".contact .primary").getAttribute("href"),tg);
  const locale=page.locator("a[hreflang="+(lang==="ru"?"en":"ru")+"]");
  await locale.click();assert.equal(await page.locator("html").getAttribute("lang"),lang==="ru"?"en":"ru");
  assert.deepEqual(errors,[]);
  await context.close();
  console.log("PASS",key);
 }
 for(const concept of ["editorial","gallery"]){
  const context=await browser.newContext({viewport:{width:390,height:844},javaScriptEnabled:false});
  const page=await context.newPage();await page.goto(origin+"/preview/"+concept+"/");
  assert.ok(await page.locator(".hero .primary").isVisible());
  await page.locator(".mobile-menu summary").click();
  assert.ok(await page.locator(".mobile-menu nav a").first().isVisible());
  await page.locator("a[hreflang=en]").click();
  assert.equal(await page.locator("html").getAttribute("lang"),"en");
  await context.close();console.log("PASS no-JS",concept);
 }
 console.log("PASS both preview concepts: 16 viewport/locale combinations, 8 axe, mobile menu, no-JS, CTA, staging evidence.");
}finally{server.kill();await browser.close();}
