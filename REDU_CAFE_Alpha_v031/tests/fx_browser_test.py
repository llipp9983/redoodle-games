from playwright.sync_api import sync_playwright
from pathlib import Path
import os
p=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
 page=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True);page.set_default_timeout(5000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 # Prefer normal file origin; fallback for isolated browser environment.
 origin='file'
 try:
  page.goto((p/'index.html').as_uri(),timeout=3000);page.wait_for_function('typeof game!=="undefined"',timeout=3000)
 except Exception:
  origin='mock';page.close();page=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True);page.set_default_timeout(5000);page.on('pageerror',lambda e:errors.append(str(e)));page.evaluate('''()=>{const m=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)},configurable:true})}''');page.set_content((p/'index.html').read_text())
 page.locator('#audioToggle').click();page.wait_for_function('audio.ctx?.state==="running" && audio.timer!==null');assert page.evaluate('audio.music&&audio.effects');page.locator('#serve').click();page.evaluate('game.order.drink=0;game.order.dessert=null;render()');page.locator('[data-ing="0"]').click();page.wait_for_function('document.querySelector("#mascot").classList.contains("sprite")');assert page.evaluate('game.pending==="coffee"');page.screenshot(path=str(p/'cooking.png'),full_page=True);page.wait_for_function('game.pending===null');page.locator('#clear').click();
 # deterministic exact order for visual success and error.
 page.evaluate('''()=>{game.order.drink=0;game.order.dessert=null;render()}''');page.locator('#serve').click();assert page.locator('#sceneToast').inner_text()=='레시피를 확인해 줘!';page.locator('[data-ing="0"]').click();page.wait_for_function('game.pending===null');page.locator('#serve').click();assert page.locator('#sceneToast').inner_text().startswith('+');assert page.locator('#departingGuest').is_visible();assert page.evaluate('game.daily.served===1');page.screenshot(path=str(p/'success.png'),full_page=True);
 page.locator('#settings').click();page.locator('#musicVolume').fill('41');page.locator('#sound').uncheck();assert page.evaluate('audio.musicVolume===.41&&!audio.effects');page.locator('#modalClose').click();page.locator('#audioToggle').click();assert page.evaluate('!audio.music&&!audio.effects&&audio.timer===null');
 if origin=='file':
  page.locator('#pause').click();page.evaluate('persist(true)');saved=page.evaluate('game.snapshot()');page.reload();page.wait_for_function('typeof game!=="undefined"');assert page.evaluate('game.snapshot()')==saved
 assert not errors,errors;print('PASS: '+origin+' browser, real AudioContext running, BGM scheduler, audio controls, cooking sprites, error/success reaction, departing guest'+(', native reload storage' if origin=='file' else ''));b.close()
