import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
await mkdir('test-results',{recursive:true});
const browser=await chromium.launch({headless:true});
let failed=0,passed=0;
const pages=['Dashboard','Create Bill','Sales History','Sales Returns','Customers','Products','Inventory','Purchases','Suppliers','Expenses','Reports','Backup & Google Drive','Settings'];
async function test(name,fn,mobile=false){
 const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:900},acceptDownloads:true});
 const page=await context.newPage(); const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('dialog',async d=>{errors.push(d.message());await d.dismiss()});
 page.on('requestfailed',r=>errors.push(r.url()+': '+r.failure()?.errorText));
 page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
 const click=a=>page.locator(`[data-action="${a}"]`).click();
 const go=async n=>{if(mobile)await page.locator('#menu').click();await page.locator(`#nav [data-action="nav:${n}"]`).click();await page.locator('#content h1').waitFor();};
 const db=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('laxmi-v1')));
 const save=()=>page.locator('#dialogform button').click();
 try{await page.goto('http://localhost:5173');await page.locator('#nav button').first().waitFor({state:'attached'});await fn({page,click,go,db,save});assert.deepEqual(errors,[]);passed++;console.log('PASS '+name)}catch(e){failed++;console.error('FAIL '+name+': '+e.message)}finally{await page.screenshot({path:'test-results/'+name.replace(/[^a-z0-9]+/gi,'-')+'.png',fullPage:true}).catch(()=>{});await context.close()}
}
for(const n of pages)await test(n,async({page,go})=>{await go(n);assert.equal(await page.locator('#content h1').innerText(),n)});
await test('Billing stock and invoice',async({page,go,click,db})=>{await go('Create Bill');await page.locator('#filter').fill('89010001');await page.locator('#filter').press('Enter');await click('layout:table');await click('layout:pos');assert.match(await page.locator('.total').innerText(),/150\.00/);await click('savebill');await page.locator('#invoicepreview').waitFor();assert.equal((await db()).products.find(p=>p.id==='1').stock,23);assert.equal((await db()).bills[0].total,150);for(const t of ['professional','traditional','minimal'])await page.locator('#invtemplate').selectOption(t);for(const p of ['58 mm','80 mm','A4'])await page.locator('#invpaper').selectOption(p);await click('close');await go('Sales History');assert.match(await page.locator('#content').innerText(),/150\.00/)});
await test('Add product',async({page,go,click,db,save})=>{await go('Products');await click('product:new');await page.locator('[name=name]').fill('Test Soap');await page.locator('[name=price]').fill('40');await save();assert.ok((await db()).products.some(p=>p.name==='Test Soap'))});
await test('Purchase stock',async({page,go,click,db,save})=>{await go('Purchases');await click('purchase');await page.locator('[name=qty]').fill('5');await page.locator('[name=cost]').fill('120');await save();assert.equal((await db()).products[0].stock,29)});
await test('Customer and supplier',async({page,go,click,db,save})=>{for(const [n,k] of [['Customers','customers'],['Suppliers','suppliers']]){await go(n);await click('person:'+k);await page.locator('[name=name]').fill('Test '+n);await save();assert.ok((await db())[k].some(p=>p.name==='Test '+n))}});
await test('Expense',async({page,go,click,db,save})=>{await go('Expenses');await click('expense');await page.locator('[name=name]').fill('Test transport');await page.locator('[name=amount]').fill('100');await save();assert.ok((await db()).expenses.some(e=>e.amount===100))});
await test('Credit payment and return',async({page,go,click,db,save})=>{await go('Create Bill');await click('add:1');await page.locator('[data-draft=customer]').selectOption('c1');await page.locator('[data-draft=method]').selectOption('Credit');await click('savebill');let b=(await db()).bills[0];assert.equal(b.paid,0);await click('return:'+b.id);await save();assert.equal((await db()).products[0].stock,24);assert.equal((await db()).bills[0].refunded,150);await go('Create Bill');await click('add:1');await page.locator('[data-draft=customer]').selectOption('c1');await page.locator('[data-draft=method]').selectOption('Partial');await page.locator('[data-draft=paid]').fill('50');await page.locator('[data-draft=paid]').press('Tab');await click('savebill');b=(await db()).bills[1];assert.equal(b.paid,50);await click('payment:'+b.id);await save();assert.equal((await db()).bills[1].paid,150)});
await test('Theme and language',async({page})=>{await page.locator('#theme').click();assert.ok(await page.locator('body.dark').count());await page.locator('#lang').click();assert.equal(await page.locator('#crumb').innerText(),'डैशबोर्ड')});
await test('Backup and CSV',async({page,go,click})=>{for(const [n,a] of [['Backup & Google Drive','backup'],['Reports','csv']]){await go(n);const [d]=await Promise.all([page.waitForEvent('download'),click(a)]);await d.saveAs('test-results/'+d.suggestedFilename())}});
await test('Mobile navigation',async({go})=>{for(const n of pages)await go(n)},true);
await browser.close();console.log(`\n${passed} passed, ${failed} failed. Screenshots: test-results/`);process.exitCode=failed?1:0;
