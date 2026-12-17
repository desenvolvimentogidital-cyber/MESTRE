import assert from "node:assert/strict";
import {mkdir,writeFile} from "node:fs/promises";
import {chromium} from "playwright";

const base=process.env.TEST_BASE_URL||"http://127.0.0.1:3000";
const screenshots="homologacao-evidencias";
await mkdir(screenshots,{recursive:true});
const measurements=[];
const browser=await chromium.launch({headless:true});
try{
 for(const viewport of [{width:390,height:844},{width:1440,height:900}]){
  const label=viewport.width<500?"mobile":"desktop";
  const context=await browser.newContext({viewport,locale:"pt-BR",serviceWorkers:"block"});
  // No real Supabase browser calls or writes during this test.
  await context.route("https://*.supabase.co/**",route=>route.abort());
  let privacyPayload=null;
  await context.route("https://homologacao.invalid/rest/v1/rpc/submit_support_ticket",async route=>{
   const headers={"access-control-allow-origin":"*","access-control-allow-methods":"POST, OPTIONS","access-control-allow-headers":"*"};
   if(route.request().method()==="OPTIONS"){await route.fulfill({status:204,headers});return;}
   privacyPayload=route.request().postDataJSON();
   await route.fulfill({status:200,headers,contentType:"application/json",body:JSON.stringify("12345678-abcd-4000-8000-123456789abc")});
  });
  const page=await context.newPage();
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  for(const [path,marker] of [
   ["/","MandaFazer"],["/inicio","MandaFazer"],["/profissionais","MandaFazer"],
   ["/oportunidades","MandaFazer"],["/instalar","MandaFazer"],
   ["/termos","Termos de Uso"],["/privacidade","Política de Privacidade"],
   ["/suporte","Fale com o MandaFazer"],["/excluir-conta","Solicitar exclusão da conta MandaFazer"]
  ]){
   const response=await page.goto(base+path,{waitUntil:"domcontentloaded"});
   assert.equal(response?.status(),200,path);
   await page.getByText(marker,{exact:false}).first().waitFor({state:"attached"});
   const metric=await page.evaluate(()=>{const n=performance.getEntriesByType("navigation")[0];return {domContentLoadedMs:Math.round(n.domContentLoadedEventEnd),responseMs:Math.round(n.responseStart),viewportWidth:innerWidth,documentWidth:document.documentElement.scrollWidth};});
   measurements.push({viewport:label,path,...metric});
  }
  await page.screenshot({path:screenshots+"/"+label+"-exclusao.png",fullPage:true});
  const submit=page.getByRole("button",{name:"Solicitar exclusão e receber protocolo"});
  const confirmation=page.getByRole("checkbox",{name:/Confirmo que desejo/});
  assert.equal(await submit.isDisabled(),true);
  await confirmation.check();
  assert.equal(await submit.isEnabled(),true);
  await confirmation.uncheck();
  assert.equal(await submit.isDisabled(),true);
  await page.getByRole("textbox",{name:"Seu nome"}).fill("Pessoa de homologação");
  await page.getByRole("textbox",{name:"E-mail para retorno"}).fill("teste@example.invalid");
  await confirmation.check();
  await submit.click();
  await page.getByText("MF-12345678-ABCD",{exact:true}).waitFor();
  assert.equal(privacyPayload?.p_topic,"privacy");
  assert.match(privacyPayload?.p_message||"",/^\[EXCLUSÃO DE CONTA\]/);
  assert.equal(privacyPayload?.p_email,"teste@example.invalid");
  await page.screenshot({path:screenshots+"/"+label+"-protocolo.png",fullPage:true});
  const privacy=await page.goto(base+"/privacidade");
  assert.equal(privacy?.status(),200);
  await page.getByRole("link",{name:"Solicitar exclusão da conta MandaFazer"}).click();
  await page.waitForURL("**/excluir-conta");
  await page.goto(base+"/acesso");
  await page.getByRole("button",{name:"Cadastre-se",exact:true}).click();
  await page.getByRole("heading",{name:"Crie sua conta"}).waitFor();
  await page.getByRole("button",{name:"Sou profissional"}).click();
  assert.equal(await page.locator("#cs-pass").getAttribute("minlength"),"10");
  await page.getByRole("button",{name:"Mostrar",exact:true}).click();
  assert.equal(await page.locator("#cs-pass").getAttribute("type"),"text");
  await page.getByRole("button",{name:"Ocultar",exact:true}).click();
  assert.equal(await page.locator("#cs-pass").getAttribute("type"),"password");
  await page.screenshot({path:screenshots+"/"+label+"-cadastro.png",fullPage:true});
  await page.goto(base+"/");
  const theme=page.getByRole("button",{name:"Ativar tema escuro"}).first();
  await theme.click();
  await page.waitForFunction(()=>document.documentElement.dataset.theme==="dark");
  await page.reload();
  await page.waitForFunction(()=>document.documentElement.dataset.theme==="dark");
  await page.screenshot({path:screenshots+"/"+label+"-inicio-escuro.png",fullPage:true});
  await page.getByRole("button",{name:"Ativar tema claro"}).first().click();
  await page.waitForFunction(()=>document.documentElement.dataset.theme==="light");
  await page.screenshot({path:screenshots+"/"+label+"-inicio-claro.png",fullPage:true});
  for(const path of ["/perfil","/cliente","/prestador","/conversas","/propostas"]){
   await page.goto(base+path,{waitUntil:"domcontentloaded"});
   assert.equal(new URL(page.url()).pathname,"/acesso",path);
  }
  const admin=await page.goto(base+"/admin");
  assert.equal(admin?.status(),404);
  assert.deepEqual(errors,[],label+" browser errors");
  await context.close();
  console.log(label+": public navigation, deletion confirmation, registration controls, theme and guest protection passed");
 }
}finally{await writeFile(screenshots+"/medicoes-navegacao.json",JSON.stringify(measurements,null,2));await browser.close();}
