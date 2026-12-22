import { chromium } from "playwright";
import {AxeBuilder} from "@axe-core/playwright";
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { spawn } from "node:child_process";
import sharp from "sharp";
await mkdir("qa-output",{recursive:true});
const browser=await chromium.launch();
const base="http://127.0.0.1:8080";
const server=spawn("python3",["-m","http.server","8080"],{stdio:"ignore"});
try{
 if(!existsSync("assets/roster-stage.webp")){
  const guest=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
  const response=await guest.goto("https://roster-id-staging.vercel.app/ru",{waitUntil:"domcontentloaded",timeout:60000});
  assert.equal(response.status(),200);
  assert.match(new URL(guest.url()).hostname,/^roster-id-staging\.vercel\.app$/);
  await guest.locator("main").waitFor({state:"visible",timeout:30000});
  assert.match(await guest.title(),/ROSTER/i);
  assert.match(await guest.locator("body").innerText(),/ROSTER/i);
  assert.doesNotMatch(await guest.title(),/authentication|login|sign in|vercel/i);
  await guest.evaluate(()=>document.fonts.ready);
  await sharp(await guest.screenshot({animations:"disabled",type:"png"})).webp({quality:82}).toFile("assets/roster-stage.webp");
  await guest.close();
 } 
 const img=await sharp("assets/roster-stage.webp").metadata();
 assert.equal(img.width,1440);assert.equal(img.height,900);
 await new Promise(r=>setTimeout(r,850));
 for(const language of ["ru","en"])for(const size of [{width:1440,height:900},{width:390,height:844}]){
  const page=await browser.newPage({viewport:size,reducedMotion:"reduce",javaScriptEnabled:true});
  const errors=[];page.on("pageerror",e=>errors.push(String(e)));
  const url=language==="ru"?base+"/":base+"/en/";
  const resp=await page.goto(url);assert.equal(resp.status(),200);
  assert.equal(await page.locator("html").getAttribute("lang"),language);
  const primary=page.locator(".hero .button.primary");
  assert.equal(await primary.getAttribute("href"),"https://t.me/rchmanoffc");
  const box=await primary.boundingBox(); assert.ok(box && box.y+box.height<=size.height,"Hero CTA below viewport "+language+" "+size.width+" "+JSON.stringify(box));
  assert.equal(await page.locator(".case a.button").getAttribute("href"),"https://roster-id-staging.vercel.app/ru");
  await page.locator(".case img").scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>document.querySelector(".case img").naturalWidth===1440);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),size.width);
  await page.locator(".brand").click();
  await page.waitForFunction(()=>scrollY<=100);
  await page.screenshot({path:"qa-output/"+language+"-"+size.width+"-hero.png",animations:"disabled"});
  await page.screenshot({path:"qa-output/"+language+"-"+size.width+"-full.png",animations:"disabled",fullPage:true});
  const report=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze();
  await writeFile("qa-output/axe-"+language+"-"+size.width+".json",JSON.stringify(report.violations,null,2));
  assert.deepEqual(report.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})),[]);
  await page.locator('.language a[hreflang="'+(language==="ru"?"en":"ru")+'"]').click();
  assert.equal(await page.locator("html").getAttribute("lang"),language==="ru"?"en":"ru");
  await page.locator(".nav a:last-child").click();
  await page.waitForURL(/#contact$/);
  assert.equal(await page.locator(".contact .button.primary").getAttribute("href"),"https://t.me/rchmanoffc");
  assert.deepEqual(errors,[]);
  await page.close();
 }
 for(const language of ["ru","en"])for(const size of [{width:320,height:780},{width:768,height:900}]){
  const page=await browser.newPage({viewport:size,javaScriptEnabled:false});
  await page.goto(language==="ru"?base+"/":base+"/en/");
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),size.width);
  await page.close();
 }
 for(const language of ["ru","en"]){
  const page=await browser.newPage({viewport:{width:390,height:844},javaScriptEnabled:false});
  await page.goto(language==="ru"?base+"/":base+"/en/");
  await page.locator(".contact").scrollIntoViewIfNeeded();
  assert.ok(await page.locator(".contact .button.primary").isVisible());
  assert.equal(await page.locator("html").getAttribute("lang"),language);
  await page.locator('.language a[hreflang="'+(language==="ru"?"en":"ru")+'"]').click();
  assert.equal(await page.locator("html").getAttribute("lang"),language==="ru"?"en":"ru");
  await page.close();
 }
 console.log("PASS: RU/EN desktop/mobile, CTA destination, staging image, horizontal overflow, WCAG axe, locale navigation, contact, no-JS.");
}finally{server.kill();await browser.close();}
