from playwright.sync_api import sync_playwright
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
import os
p=Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(p)))
Thread(target=server.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{server.server_port}/index.html'
def mock(page,saved=None):
 page.evaluate("""(saved)=>{const m=new Map();if(saved!==null)m.set('redoodle.cafe.alpha.v02',saved);Object.defineProperty(window,'localStorage',{value:{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)},configurable:true})}""",saved)
 page.set_content((p/'index.html').read_text())
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox']);page=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True);page.set_default_timeout(3000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));mock(page);page.wait_for_function('typeof game !== "undefined"');page.locator('#serve').click();assert page.evaluate('game.phase')=='open';page.screenshot(path=str(p/'preview.png'),full_page=True)
 page.locator('#pause').click();old=page.evaluate('game.order.remainingMs');page.wait_for_timeout(350);assert old==page.evaluate('game.order.remainingMs');page.locator('#pause').click()
 # Accelerate regular engine gameplay to earn funds for purchase tests.
 page.evaluate('''(()=>{while(game.stats.sales<12000){if(game.phase==='closed')game.start();game.clear();const o=game.order;if(o.drink!==null)for(const i of Cafe.drinks[o.drink].recipe){game.add(i);game.tick(1000)}if(o.dessert!==null)game.selectDessert(o.dessert);if(game.serve()!=='success')throw Error('order failed')}if(game.phase==='closed')game.start();render();persist(true)})()''')
 if page.locator('#modal').is_visible():page.locator('#modalClose').click()
 page.locator('[data-tab=shop]').click();before=page.evaluate('game.coins');page.locator('[data-buy=machine]').click();page.locator('[data-buy=fridge]').click();assert page.evaluate('game.coins')==before-950;assert page.evaluate('game.level')==2;assert page.evaluate('game.availableDrinks().length')==5;page.locator('[data-buy=display]').click();page.locator('[data-buy=machine]').click();page.locator('[data-buy=fridge]').click();assert page.evaluate('game.level')==3;page.screenshot(path=str(p/'shop.png'),full_page=True)
 page.locator('[data-tab=themes]').click();before=page.evaluate('game.coins');page.locator('[data-theme="1"]').click();assert page.evaluate('game.coins')==before-650;assert page.locator('#themeLabel').inner_text()=='스트로베리 카페';page.locator('[data-tab=themes]').click();page.locator('[data-theme="1"]').click();assert page.evaluate('game.coins')==before-650
 page.locator('#clear').click();page.locator('[data-ing="0"]').click();page.wait_for_function('game.pending===null');page.locator('#pause').click();page.evaluate('persist(true)');expected=page.evaluate('JSON.parse(game.snapshot()).state');saved=page.evaluate("localStorage.getItem(SAVE_KEY)");page.close();page=b.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True);page.set_default_timeout(3000);mock(page,saved);page.wait_for_function('typeof game!=="undefined"');actual=page.evaluate('JSON.parse(game.snapshot()).state');assert expected==actual,(expected,actual);assert page.locator('#pause').inner_text()=='계속하기';assert page.locator('#themeLabel').inner_text()=='스트로베리 카페';page.screenshot(path=str(p/'restored.png'),full_page=True)
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth');assert not errors,errors
 page.close();page=b.new_page(viewport={"width":390,"height":844});page.set_default_timeout(3000);mock(page,"{invalid");assert page.evaluate('game.day===1&&game.coins===0&&game.level===1');assert page.evaluate('localStorage.getItem(SAVE_KEY+".invalid")')=='{invalid';page.locator('#settings').click();page.once('dialog',lambda d:d.accept());page.locator('#resetSave').click();assert page.evaluate('game.phase==="ready"');assert page.evaluate('JSON.parse(localStorage.getItem(SAVE_KEY)).version')==2
 page2=b.new_page(viewport={'width':1280,'height':900});mock(page2);page2.locator('#serve').click();assert page2.evaluate('game.phase')=='open';assert page2.evaluate('document.documentElement.scrollWidth<=innerWidth');b.close()
 print('PASS: browser controls, pause, purchases, unlocks, theme ownership, mock storage re-open restore, corrupt save recovery, reset, 390px mobile and 1280px desktop.')
server.shutdown()
