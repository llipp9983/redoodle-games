from playwright.sync_api import sync_playwright
from pathlib import Path
p=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']); page=b.new_page(viewport={'width':390,'height':900},device_scale_factor=2,is_mobile=True,has_touch=True); errors=[]; page.on('pageerror',lambda e:errors.append(str(e)));page.evaluate('''()=>{const m=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)},configurable:true})}''');page.set_content((p/'index.html').read_text());page.wait_for_function('typeof game!=="undefined"');page.locator('#serve').click();page.evaluate('game.equipment.fridge=2;game.equipment.display=2;render()')
 for i in range(6):
  page.evaluate('(i)=>{game.clear();game.order.drink=i;game.order.dessert=null;render()}',i)
  assert page.evaluate('document.querySelector("#orderIcon").src===ASSETS["menu_"+Cafe.drinks[game.order.drink].id]')
  page.wait_for_function('document.querySelector("#orderIcon").naturalWidth>0')
 for i in range(4):
  page.evaluate('(i)=>{game.order.drink=null;game.order.dessert=i;render()}',i)
  assert page.evaluate('document.querySelector("#orderIcon").src===ASSETS["menu_"+Cafe.desserts[game.order.dessert].id]')
 page.evaluate('game.order.drink=3;game.order.dessert=0;game.theme=1;render()');assert page.evaluate('document.querySelector("#background").src===ASSETS.theme_strawberry&&document.querySelector("#orderIcon").src===ASSETS.menu_strawberry&&ASSETS.theme_strawberry!==ASSETS.menu_strawberry');assert page.locator('#orderDessertIcon').is_visible();page.wait_for_function('document.querySelector("#orderDessertIcon").naturalWidth>0');page.screenshot(path=str(p/'strawberry_order.png'),full_page=True)
 page.locator('[data-tab=recipes]').click() if page.locator('[data-tab=recipes]').count() else page.locator('[data-tab=recipe]').click();assert page.evaluate('Array.from(document.querySelectorAll("#menuList img")).every((im,i)=>im.src===ASSETS["menu_"+[...Cafe.drinks,...Cafe.desserts][i].id])');page.locator('[data-tab=cafe]').click()
 for i in range(6):
  page.evaluate('game.clear();render()');page.locator(f'[data-ing="{i}"]').click();page.wait_for_function('game.pending!==null');assert page.evaluate('document.querySelector("#mascot").src===ASSETS["action_"+game.pending]');page.wait_for_function('document.querySelector("#mascot").naturalWidth===512');
  if i==1:page.screenshot(path=str(p/'water_action.png'),full_page=True)
  if i==0:page.screenshot(path=str(p/'coffee_action.png'),full_page=True)
  page.wait_for_function('game.pending===null')
 for k,key in [('success','love'),('wrong','worried'),('miss','sad'),('unlock','excited')]:
  page.evaluate('([k])=>{sceneEffect(k,"테스트");render()}',[k]);assert page.evaluate('(k)=>document.querySelector("#faceFx").src===ASSETS["reaction_"+k]',key)
 page.evaluate('game.clear();game.order.drink=3;game.order.dessert=null;game.sequence=["strawberry_base","milk"];render()');page.locator('#serve').click();assert page.evaluate('document.querySelector("#mascot").src===ASSETS.reaction_happy');page.screenshot(path=str(p/'success_hd.png'),full_page=True);assert page.evaluate('document.documentElement.scrollWidth<=innerWidth');assert not errors,errors;print('PASS: all 10 menu icons, 6 action stickers, combined order, independent theme asset, recipe list, reactions, mobile layout');b.close()
