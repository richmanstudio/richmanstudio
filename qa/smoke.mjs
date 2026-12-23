import { chromium } from "playwright";
import {AxeBuilder} from "@axe-core/playwright";
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { resolve, extname, sep } from "node:path";
import sharp from "sharp";
await mkdir("qa-output",{recursive:true});
const root=resolve("."), prefix="/richmanstudio/";
const types={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"application/javascript; charset=utf-8",".webp":"image/webp",".woff2":"font/woff2",".svg":"image/svg+xml",".json":"application/json"};
const server=createServer(async(req,res)=>{
 try{
  const path=decodeURIComponent(new URL(req.url,"http://localhost").pathname);
  if(!path.startsWith(prefix)){res.writeHead(404);res.end();return}
  let local=resolve(root,path.slice(prefix.length));
  if(local!==root&&!local.startsWith(root+sep)){res.writeHead(403);res.end();return}
  if((await stat(local)).isDirectory())local=resolve(local,"index.html");
  const data=await readFile(local);res.writeHead(200,{"content-type":types[extname(local)]||"application/octet-stream"});res.end(data);
 }catch{res.writeHead(404);res.end()}
});
await new Promise(r=>server.listen(8080,"127.0.0.1",r));
const base="http://127.0.0.1:8080"+prefix;
const publicBase="https://richmanstudio.github.io/richmanstudio/";
const tg="https://t.me/rchmanoffc",stage="https://roster-id-staging.vercel.app/";
const browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH,args:["--no-sandbox"]}:{});
try{
 const assets=["roster-arena-concept.webp","roster-arena-mobile.webp","roster-arena-tournament.webp","roster-arena-pass.webp","roster-stage.webp","roster-stage-en.webp","roster-tournaments.webp","roster-tournaments-en.webp","roster-event.webp","roster-event-en.webp","roster-mobile.webp","roster-mobile-en.webp"];
 for(const file of assets){const im=await sharp("assets/"+file).metadata();assert.equal(im.width,file.includes("mobile")?390:1440);assert.equal(im.height,file.includes("mobile")?844:900)}
 for(const lang of ["ru","en"])for(const viewport of [{width:1440,height:900},{width:1920,height:1080},{width:1024,height:768},{width:768,height:900},{width:390,height:844},{width:320,height:780}]){
  const key=lang+"-"+viewport.width;
  const mobile=viewport.width<700;
  const context=await browser.newContext({viewport,reducedMotion:"reduce",deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile});
  const page=await context.newPage();const errors=[];page.on("pageerror",err=>errors.push(String(err)));
  const url=base+(lang==="en"?"en/":"");
  const response=await page.goto(url);assert.equal(response.status(),200);
  assert.equal(await page.locator("html").getAttribute("lang"),lang);
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href"),publicBase+(lang==="en"?"en/":""));
  assert.equal(await page.locator('meta[name=robots]').getAttribute("content"),"index,follow");
  assert.ok((await page.locator('meta[name=description]').getAttribute("content")).length>60);
  const og=await page.locator('meta[property="og:image"]').getAttribute("content");
  assert.equal(og,publicBase+"assets/roster-arena-concept.webp");
  assert.equal((await page.request.get(og.replace(publicBase,base))).status(),200);
  await page.evaluate(()=>document.fonts.ready);
  assert.ok(await page.evaluate(()=>[...document.fonts].some(f=>f.family.includes("Onest")&&f.status==="loaded")),"Self-hosted Onest not loaded");
  const heroImage=page.locator(".hero img:visible").first();await heroImage.waitFor({state:"visible"});await heroImage.evaluate(el=>el.decode());
  assert.equal(await heroImage.evaluate(el=>el.naturalWidth),mobile?390:1440);assert.match(await heroImage.getAttribute("src"),/roster-arena-/);assert.equal(await page.locator("#arena-direction .gallery-pair figure").count(),2);assert.ok((await page.locator("#arena-direction").innerText()).includes(lang==="ru"?"концепция":"concept"));
  assert.equal(await page.locator(".hero a.showcase").getAttribute("href"),stage+lang);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),viewport.width,"Overflow "+key);
  assert.ok(await page.locator(".work-index h2").isVisible(),"Missing selected-work index "+key);
  assert.ok(await page.locator("#concepts").evaluate(el=>!!(el.compareDocumentPosition(document.querySelector("#arena-direction")) & Node.DOCUMENT_POSITION_FOLLOWING)),"Concepts must precede detailed product study "+key);
  const stageBox=await page.locator(".showcase").boundingBox();
  const proofBox=await heroImage.boundingBox();
  assert.ok(stageBox&&proofBox&&proofBox.x>=stageBox.x-1&&proofBox.y>=stageBox.y-1&&proofBox.x+proofBox.width<=stageBox.x+stageBox.width+1&&proofBox.y+proofBox.height<=stageBox.y+stageBox.height+1,"Proof cropped "+key);
  const cta=page.locator(".hero .primary");assert.equal(await cta.getAttribute("href"),tg);
  const box=await cta.boundingBox();assert.ok(box&&box.y+box.height<=viewport.height,"CTA below fold "+key);
  const visual=await heroImage.boundingBox();assert.ok(visual&&Math.min(viewport.height,visual.y+visual.height)-visual.y>=100,"Product proof below fold "+key);
  await page.screenshot({path:"qa-output/"+key+"-hero.png",animations:"disabled"});
  await page.keyboard.press("Tab");assert.equal(await page.evaluate(()=>document.activeElement?.className),"skip");
  await page.keyboard.press("Enter");assert.equal(await page.evaluate(()=>document.activeElement?.id),"main");
  // Commercial path: visible hero link to service scope/estimate, with deep links for individual offers.
  const serviceLink=page.locator(".hero-services");assert.equal(await serviceLink.getAttribute("href"),"#services");
  const serviceLinkBox=await serviceLink.boundingBox();assert.ok(serviceLinkBox&&serviceLinkBox.height>=44&&serviceLinkBox.y+serviceLinkBox.height<=viewport.height,"Services link must be visible and touch-sized "+key);
  await serviceLink.click();await page.waitForURL(/#services$/);
  const serviceHeading=await page.locator("#services h2").boundingBox();assert.ok(serviceHeading&&serviceHeading.y>=0&&serviceHeading.y+serviceHeading.height<=viewport.height,"Service heading after navigation "+key);
  assert.equal(await page.locator("#services .service-estimate").count(),3);
  const expectedPrices=lang==="ru"?["От 5 тыс. ₽","От 8 тыс. ₽","От 27 тыс. ₽","От 47 тыс. ₽","От 13 тыс. ₽"]:["From RUB 5k","From RUB 8k","From RUB 27k","From RUB 47k","From RUB 13k"];
  assert.deepEqual(await page.locator("#services .service-estimate strong").allTextContents(),expectedPrices);
  const scopes=(await page.locator("#services .service-estimate").allTextContents()).map(text=>text.replace(/\s+/g," ").trim());
  assert.match(scopes[0],lang==="ru"?/3,9 ч.*6 ч/:/3\.9 hours.*6 hours/s);assert.match(scopes[1],lang==="ru"?/20 ч.*35 ч/s:/20 hours.*35 hours/s);assert.match(scopes[2],lang==="ru"?/10 ч/:/10 hours/);
  assert.equal(await page.locator(".service-contact").getAttribute("href"),"#contact");
  for(const service of ["improvements","business-site","agency-development"])assert.equal(await page.locator("#services #"+service).count(),1);
  for(const concept of ["srez","kromka"])assert.equal(await page.locator("#concepts #"+concept).count(),1);
  assert.ok(await page.locator("#services .service-note").isVisible());
  await page.screenshot({path:"qa-output/"+key+"-services.png",animations:"disabled"});
  await page.locator(".service-contact").click();await page.waitForURL(/#contact$/);assert.equal(await page.locator(".contact .primary").getAttribute("href"),tg);
  for(const image of await page.locator(".gallery img").all()){await image.scrollIntoViewIfNeeded();await image.evaluate(el=>el.decode());assert.equal(await image.evaluate(el=>el.naturalWidth),1440)}
  const concepts=page.locator('.concept-card');assert.equal(await concepts.count(),2);
  for(const [name,href] of [["srez","https://srez-material-study.flightwice.chatgpt.site/"],["kromka","https://kromka-detailing-atelier.flightwice.chatgpt.site/"]]){
   const card=page.locator('[data-concept="'+name+'"]');
   assert.equal(await card.locator('a').count(),2);
   for(const link of await card.locator('a').all()){assert.equal(await link.getAttribute("href"),href);assert.equal(await link.getAttribute("target"),"_blank")}
   const im=card.locator('img');await im.scrollIntoViewIfNeeded();await im.evaluate(el=>el.decode());assert.equal(await im.evaluate(el=>el.naturalWidth),1440);
  }
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),viewport.width,"Concept overflow "+key);
  await page.locator(".identity").click();await page.waitForFunction(()=>scrollY<=100);
  await page.screenshot({path:"qa-output/"+key+"-full.png",animations:"disabled",fullPage:true});
  const report=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze();
  await writeFile("qa-output/axe-"+key+".json",JSON.stringify(report.violations,null,2));assert.deepEqual(report.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})),[],"Axe "+key);
  const chooser=page.locator('.showcase-controls');assert.ok(await chooser.isVisible());
  for(const [key,asset,href] of [["srez","srez-concept.webp","https://srez-material-study.flightwice.chatgpt.site/"],["kromka","kromka-concept.webp","https://kromka-detailing-atelier.flightwice.chatgpt.site/"],["roster","roster-arena-concept.webp",stage+lang]]){
   const option=chooser.locator('[data-project="'+key+'"]');await option.click();
   assert.equal(await option.getAttribute("aria-pressed"),"true");assert.equal(await chooser.locator('[aria-pressed="true"]').count(),1);
   assert.equal(await page.locator('.showcase').getAttribute('href'),href);assert.ok((await page.locator('.desktop-art').getAttribute('src')).endsWith(asset));
   const activeImage=page.locator('.showcase img:visible').first();await activeImage.evaluate(el=>el.decode());
   assert.ok(await activeImage.isVisible());assert.equal(await page.locator('[data-project-link]').getAttribute('href'),'#'+key);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),viewport.width);
  }
  await chooser.locator('[data-project="srez"]').focus();await page.keyboard.press('Enter');assert.equal(await chooser.locator('[data-project="srez"]').getAttribute('aria-pressed'),'true');
  await page.screenshot({path:"qa-output/"+key+"-interactive.png",animations:"disabled"});
  await chooser.locator('[data-project="roster"]').click();
  const versions=page.locator('.version-controls');assert.ok(await versions.isVisible());
  await versions.locator('[data-version="staging"]').click();
  assert.equal(await versions.locator('[data-version="staging"]').getAttribute('aria-pressed'),'true');
  assert.ok((await page.locator('.desktop-art').getAttribute('src')).endsWith(lang==='en'?'roster-stage-en.webp':'roster-stage.webp'));
  assert.ok((await page.locator('[data-project-note]').innerText()).includes(lang==='en'?'Not the approved redesign':'не новая концепция'));
  await page.screenshot({path:"qa-output/"+key+"-staging.png",animations:"disabled"});
  await versions.locator('[data-version="concept"]').click();
  assert.ok((await page.locator('.desktop-art').getAttribute('src')).endsWith('roster-arena-concept.webp'));
  if(mobile){
   const menu=page.locator(".mobile-menu summary");await menu.click();assert.equal(await page.locator(".mobile-menu").getAttribute("open"),"");
   const menuBox=await page.locator(".mobile-menu nav").boundingBox();assert.ok(menuBox&&menuBox.width>=viewport.width-50,"Menu width "+key);
   if(viewport.width===390)await page.screenshot({path:"qa-output/"+key+"-menu.png",animations:"disabled"});
   await menu.focus();await page.keyboard.press("Escape");assert.equal(await page.locator(".mobile-menu").getAttribute("open"),null);
   await menu.click();await page.locator(".mobile-menu nav a:last-child").click();
   await page.waitForURL(/#contact$/);assert.equal(await page.locator(".mobile-menu").getAttribute("open"),null);
  }else{await page.locator(".desktop-nav a:last-child").click();await page.waitForURL(/#contact$/)}
  assert.equal(await page.locator(".contact .primary").getAttribute("href"),tg);
  const locale=page.locator("a[hreflang="+(lang==="ru"?"en":"ru")+"]");await locale.click();
  assert.equal(await page.locator("html").getAttribute("lang"),lang==="ru"?"en":"ru");
  assert.deepEqual(errors,[]);await context.close();console.log("PASS",key);
 }
 for(const lang of ["ru","en"]){
  const context=await browser.newContext({viewport:{width:390,height:844},javaScriptEnabled:false,isMobile:true,hasTouch:true});
  const page=await context.newPage();await page.goto(base+(lang==="en"?"en/":""));
  assert.ok(await page.locator(".hero .primary").isVisible());assert.ok(await page.locator(".showcase").isVisible());assert.equal(await page.locator(".showcase-controls").isVisible(),false);await page.locator(".hero-services").click();await page.waitForURL(/#services$/);assert.equal(await page.locator("#services .service-estimate").count(),3);await page.goto(base+(lang==="en"?"en/":""));await page.locator(".mobile-menu summary").click();
  assert.ok(await page.locator(".mobile-menu nav a").first().isVisible());
  await page.locator("a[hreflang="+(lang==="ru"?"en":"ru")+"]").click();assert.equal(await page.locator("html").getAttribute("lang"),lang==="ru"?"en":"ru");
  await context.close();console.log("PASS no-JS",lang);
 }
 // Legal routes are separate from the commercial homepage and preserve real local paths.
 for(const lang of ["ru","en"])for(const kind of ["legal","privacy"])for(const viewport of [{width:1440,height:900},{width:390,height:844},{width:320,height:780}]){
  const key="legal-"+lang+"-"+kind+"-"+viewport.width;
  const mobile=viewport.width<700;
  const context=await browser.newContext({viewport,reducedMotion:"reduce",deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile});
  const page=await context.newPage();const errors=[];page.on("pageerror",err=>errors.push(String(err)));
  const home=base+(lang==="en"?"en/":"");
  const expected=home+kind+"/";
  await page.goto(home);
  assert.equal(await page.locator(".contact .primary").getAttribute("href"),tg);
  assert.equal(await page.locator(".contact a[href^='mailto:']").getAttribute("href"),"mailto:danrichevv@vk.com");
  const footer=page.locator(".footer-legal a[href='"+kind+"/']");
  assert.ok(await footer.isVisible());await footer.click();await page.waitForURL(expected);
  assert.equal(await page.locator("html").getAttribute("lang"),lang);
  assert.equal(await page.locator("link[rel=canonical]").getAttribute("href"),publicBase+(lang==="en"?"en/":"")+kind+"/");
  assert.equal(await page.locator(".document-section").count(),kind==="legal"?6:9);
  assert.match(await page.locator(".document-title").innerText(),/1\.0/);
  assert.equal(await page.locator("time[datetime='2026-12-22']").count(),1);
  assert.ok(await page.getByRole("link",{name:"danil.kapshuk123@gmail.com",exact:true}).isVisible());
  assert.equal(await page.locator("form,input,iframe,script").count(),0);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),viewport.width,"Overflow "+key);
  await page.evaluate(()=>document.fonts.ready);
  assert.ok(await page.evaluate(()=>[...document.fonts].some(f=>f.family.includes("Onest")&&f.status==="loaded")));
  await page.screenshot({path:"qa-output/"+key+"-hero.png",animations:"disabled"});
  if(viewport.width===1440||viewport.width===390)await page.screenshot({path:"qa-output/"+key+"-full.png",animations:"disabled",fullPage:true});
  const axe=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze();
  await writeFile("qa-output/axe-"+key+".json",JSON.stringify(axe.violations,null,2));
  assert.deepEqual(axe.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})),[],"Axe "+key);
  await page.keyboard.press("Tab");assert.equal(await page.evaluate(()=>document.activeElement?.className),"skip");
  await page.keyboard.press("Enter");assert.equal(await page.evaluate(()=>document.activeElement?.id),"main");
  const sibling=kind==="legal"?"privacy":"legal";
  await page.locator(".document-nav a[href='../"+sibling+"/']").click();await page.waitForURL(home+sibling+"/");
  assert.equal(await page.locator("html").getAttribute("lang"),lang);
  const targetLang=lang==="ru"?"en":"ru";
  await page.locator(".locale a[hreflang="+targetLang+"]").click();
  assert.equal(await page.locator("html").getAttribute("lang"),targetLang);
  await page.waitForURL(base+(targetLang==="en"?"en/":"")+sibling+"/");
  await page.locator(mobile?".document-back-mobile":".document-home").click();
  await page.waitForURL(base+(targetLang==="en"?"en/":""));
  assert.deepEqual(errors,[]);await context.close();console.log("PASS",key);
 }
 for(const lang of ["ru","en"])for(const kind of ["legal","privacy"]){
  const context=await browser.newContext({viewport:{width:320,height:780},javaScriptEnabled:false,isMobile:true,hasTouch:true});
  const page=await context.newPage();const home=base+(lang==="en"?"en/":"");
  await page.goto(home+kind+"/");assert.ok(await page.locator(".document-title h1").isVisible());
  assert.equal(await page.locator(".document-section").count(),kind==="legal"?6:9);
  const next=lang==="ru"?"en":"ru";await page.locator(".locale a[hreflang="+next+"]").click();assert.equal(await page.locator("html").getAttribute("lang"),next);
  await page.locator(".document-back-mobile").click();await page.waitForURL(base+(next==="en"?"en/":""));
  await context.close();console.log("PASS legal no-JS",lang,kind);
 }
 console.log("PASS: four localized legal routes, 12 viewport/locale/document combinations, 12 axe, no-JS legal navigation and preserved contact links.");
 console.log("PASS: actual project base path, 12 viewport/locale combinations, 12 axe, metadata/font/assets, keyboard, menu, no-JS, CTA.");
}finally{await browser.close();server.close()}
