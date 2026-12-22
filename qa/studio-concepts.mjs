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
 // Only fresh, fully loaded public guest captures. No account data, no synthetic assets.
 const provenance=[];
 const captured=async (page,file,url,loaded)=>{
   const response=await page.goto(url,{waitUntil:"domcontentloaded",timeout:60000});
   assert.equal(response.status(),200);
   assert.equal(new URL(page.url()).hostname,"roster-id-staging.vercel.app");
   const main=page.locator("main");await main.waitFor({state:"visible",timeout:25000});
   assert.match(await page.title(),/ROSTER/i);
   await main.getByText(/^(?:Загрузка|Loading)(?:…|\.{2,3})?$/i).first().waitFor({state:"hidden",timeout:35000});
   assert.doesNotMatch(await main.innerText(),/Загрузка(?:…|\.{2,3})|Loading(?:…|\.{2,3})/i);
   assert.doesNotMatch(await main.innerText(),/не удалось загрузить|ошибка загрузки|failed to load|something went wrong/i);
   if(loaded)await loaded(page);
   await main.getByText(/^(?:Загрузка(?: турниров)?|Loading(?: tournaments)?)(?:…|\.{2,3})?$/i).first().waitFor({state:"hidden",timeout:35000});
   assert.doesNotMatch(await main.innerText(),/Загрузка|\bLoading\b/i);
   await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(el=>el.loading!=="lazy").map(el=>el.decode().catch(()=>{})))});
   await sharp(await page.screenshot({animations:"disabled",type:"png"})).webp({quality:86}).toFile(file);
   provenance.push({file,url:page.url(),title:await page.title(),viewport:page.viewportSize(),status:response.status(),date:new Date().toISOString()});
 };
 for(const lang of ["ru","en"]){
  const suffix=lang==="en"?"-en":"",home="https://roster-id-staging.vercel.app/"+lang;
  const context=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1});
  const page=await context.newPage();
  const names=lang==="ru"?["Турниры","Команды"]:["Tournaments","Teams"];
  const desktop="preview/media/roster-stage"+suffix+".webp";
  if(lang==="en"&&!existsSync(desktop))await captured(page,desktop,home);
  for(let i=0;i<1;i++){
   const file="preview/media/roster-"+(i===0?"tournaments":"teams")+suffix+".webp";
   if(existsSync(file))continue;
   await page.goto(home,{waitUntil:"domcontentloaded",timeout:60000});
   const target=page.getByRole("link",{name:names[i],exact:true}).first();
   await target.waitFor({state:"visible",timeout:20000});
   const href=await target.getAttribute("href");assert.ok(href);
   const url=new URL(href,home);assert.equal(url.hostname,new URL(home).hostname);
   await captured(page,file,url.href,async p=>{
    if(i===0)await p.getByText("Test CUP",{exact:false}).first().waitFor({state:"visible",timeout:25000});
    assert.match(await p.locator("main").innerText(),i===0?(/турнир|tournament/i):(/команд|team/i));
   });
   if(i===0){
    const detail=page.getByRole("link",{name:/Test CUP/i}).first();
    if(await detail.count()){
     const href=await detail.getAttribute("href");const url=new URL(href||"",page.url());
     if(href&&url.hostname===new URL(home).hostname){
      await captured(page,"preview/media/roster-event"+suffix+".webp",url.href, p=>p.locator("main").getByText("Test CUP",{exact:false}).first().waitFor({state:"visible",timeout:25000}));
     }
    }
   }
  }
  await context.close();
  const mobileFile="preview/media/roster-mobile"+suffix+".webp";
  if(!existsSync(mobileFile)){
   const mobileContext=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
   const mobile=await mobileContext.newPage();
   await captured(mobile,mobileFile,home,p=>p.getByText("Test CUP",{exact:false}).first().waitFor({state:"visible",timeout:25000}));
   await mobileContext.close();
  }
 }
 if(provenance.length)await writeFile("studio-qa/capture-provenance.json",JSON.stringify(provenance,null,2));
 for(const file of ["assets/roster-stage.webp","preview/media/roster-stage-en.webp","preview/media/roster-tournaments.webp","preview/media/roster-tournaments-en.webp","preview/media/roster-event.webp","preview/media/roster-event-en.webp","preview/media/roster-mobile.webp","preview/media/roster-mobile-en.webp"]){
  const img=await sharp(file).metadata();assert.equal(img.width,file.includes("mobile")?390:1440);assert.equal(img.height,file.includes("mobile")?844:900);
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
  const heroImage=page.locator(".hero img:visible").first();await heroImage.waitFor({state:"visible"});
  await heroImage.evaluate(el=>el.decode());
  assert.ok([390,1440].includes(await heroImage.evaluate(el=>el.naturalWidth)));
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),viewport.width,"Overflow "+key);
  const cta=page.locator(".hero .primary");
  assert.equal(await cta.getAttribute("href"),tg);
  const box=await cta.boundingBox();assert.ok(box&&box.y+box.height<=viewport.height,"CTA below fold "+key);
  const visual=await heroImage.boundingBox();assert.ok(visual&&Math.min(viewport.height,visual.y+visual.height)-visual.y>=100,"Real product not visible above fold "+key);
  await page.screenshot({path:"studio-qa/"+key+"-hero.png",animations:"disabled"});
  await page.keyboard.press("Tab");assert.equal(await page.evaluate(()=>document.activeElement?.className),"skip","Keyboard skip access "+key);
  await page.keyboard.press("Enter");assert.equal(await page.evaluate(()=>document.activeElement?.id),"main","Keyboard path to main "+key);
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
   assert.equal(await page.locator(".mobile-menu").getAttribute("open"),null,"Progressive menu closes after anchor "+key);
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
