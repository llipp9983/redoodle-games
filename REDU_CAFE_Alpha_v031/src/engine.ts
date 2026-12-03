namespace Cafe {
  export type Ingredient = 'coffee'|'water'|'milk'|'strawberry_base'|'chocolate'|'matcha_powder';
  export interface Menu {id:string;name:string;price:number;recipe:Ingredient[]}
  export const ingredients: {id:Ingredient;name:string;color:string;asset:string}[]=[
    {id:'coffee',name:'커피 추출',color:'#784229',asset:'beans'}, {id:'water',name:'물',color:'#9ed4e1',asset:'water'}, {id:'milk',name:'우유',color:'#fffdf4',asset:'milk'}, {id:'strawberry_base',name:'딸기',color:'#ef7895',asset:'strawberry_base'}, {id:'chocolate',name:'초콜릿',color:'#854a38',asset:'chocolate'}, {id:'matcha_powder',name:'말차',color:'#87b76f',asset:'matcha_powder'}];
  export const drinks:Menu[]=[{id:'espresso',name:'에스프레소',price:100,recipe:['coffee']},{id:'americano',name:'아메리카노',price:150,recipe:['coffee','water']},{id:'latte',name:'카페라테',price:200,recipe:['coffee','milk']},{id:'strawberry',name:'딸기라테',price:250,recipe:['strawberry_base','milk']},{id:'choco',name:'초코라테',price:250,recipe:['chocolate','milk']},{id:'matcha',name:'말차라테',price:300,recipe:['matcha_powder','milk']}];
  export const desserts:Menu[]=[{id:'cookie',name:'쿠키',price:80,recipe:[]},{id:'croissant',name:'크루아상',price:120,recipe:[]},{id:'cake',name:'딸기 케이크',price:180,recipe:[]},{id:'pudding',name:'푸딩',price:150,recipe:[]}];
  export const customers=[{id:'momo',name:'모모',patience:50,likes:[3,4],sweets:[2,3]},{id:'brew',name:'브루',patience:65,likes:[0,1],sweets:[0,1]},{id:'miru',name:'미루',patience:50,likes:[0,1,2,3,4,5],sweets:[0,1,2,3]},{id:'toto',name:'토토',patience:50,likes:[2,1],sweets:[0,1]},{id:'nutty',name:'너티',patience:40,likes:[2,4],sweets:[0,3]},{id:'popo',name:'포포',patience:65,likes:[5,3],sweets:[2,3]}];
  export const config={visits:8,startingCoins:0,tipRate:.1,tipThreshold:.55,goal:1500,brewMs:850,mixMs:450};
  export interface Order {customer:number;drink:number|null;dessert:number|null;maxMs:number;remainingMs:number;mistakes:number}
  export interface Daily {sales:number;tips:number;served:number;missed:number;mistakes:number;ratingSum:number;bonus:number}
  export const emptyDaily=():Daily=>({sales:0,tips:0,served:0,missed:0,mistakes:0,ratingSum:0,bonus:0});
  export const upgrades=[{id:'machine',name:'커피 머신',cost:[450,900],level:[1,2],desc:'추출 시간 25% / 45% 단축'},{id:'fridge',name:'냉장고',cost:[500,950],level:[1,2],desc:'딸기·초코라테 / 말차라테 해금'},{id:'display',name:'디저트 진열대',cost:[400,800],level:[1,2],desc:'크루아상·푸딩 / 딸기 케이크 해금'},{id:'counter',name:'카운터',cost:[350,700],level:[1,2],desc:'새 손님의 대기시간 +8 / +16초'}] as const;
  export const themePrices=[0,650,850];
  export type Equipment=typeof upgrades[number]['id'];
  export const emptyStats=()=>({sales:0,tips:0,bonuses:0,served:0,missed:0,days:0,bestSales:0,spent:0});
  export const SAVE_VERSION=2;
  export class Game {
    day=1;coins=config.startingCoins;completed=0;daily=emptyDaily();phase:'ready'|'open'|'closed'='ready';order:Order|null=null;sequence:Ingredient[]=[];dessert:number|null=null;pending:Ingredient|null=null;pendingMs=0;notice='오늘도 레두와 함께 카페를 열어 보자!';lastRating=0;lastCustomer=-1;
    equipment:Record<Equipment,number>={machine:0,fridge:0,display:0,counter:0}; theme=0;ownedThemes=[0];stats=emptyStats();
    get level(){const n=Object.values(this.equipment).reduce((a,b)=>a+b,0);return n>=5?3:n>=2?2:1}
    availableDrinks(){return [0,1,2,...(this.equipment.fridge>=1?[3,4]:[]),...(this.equipment.fridge>=2?[5]:[])]}
    availableDesserts(){return [0,...(this.equipment.display>=1?[1,3]:[]),...(this.equipment.display>=2?[2]:[])]}
    availableIngredient(id:Ingredient){return this.availableDrinks().some(i=>drinks[i]!.recipe.includes(id))}
    buy(id:Equipment){const u=upgrades.find(x=>x.id===id);if(!u)return false;const n=this.equipment[id];if(n>=2||this.level<u.level[n]!||this.coins<u.cost[n]!)return false;this.coins-=u.cost[n]!;this.stats.spent+=u.cost[n]!;this.equipment[id]++;return true}
    buyTheme(id:number){if(!Number.isInteger(id)||id<0||id>=themePrices.length)return false;if(!this.ownedThemes.includes(id)){if(this.coins<themePrices[id]!)return false;this.coins-=themePrices[id]!;this.stats.spent+=themePrices[id]!;this.ownedThemes.push(id)}this.theme=id;return true}
    goal=1100;
    constructor(private rng:()=>number=Math.random){}
    pick<T>(items:T[]):T{return items[Math.floor(this.rng()*items.length)]!}
    start(){if(this.phase==='open')return false;if(this.phase==='closed')this.day++;this.completed=0;this.daily=emptyDaily();this.phase='open';this.goal=1100+(this.level-1)*250;this.lastCustomer=-1;this.nextOrder();this.notice='영업 시작! 주문을 확인해 줘.';return true}
    private nextOrder(){this.sequence=[];this.dessert=null;this.pending=null;this.pendingMs=0;this.lastRating=0;const ids=customers.map((_,i)=>i).filter(i=>i!==this.lastCustomer);const c=this.pick(ids);this.lastCustomer=c;const guest=customers[c]!;const roll=this.rng();const ds=this.availableDrinks(),ss=this.availableDesserts();const preferred=guest.likes.filter(i=>ds.includes(i)),sweet=guest.sweets.filter(i=>ss.includes(i));const drink=roll<.12?null:this.pick(this.rng()<.8&&preferred.length?preferred:ds);const dessert=drink===null||roll>.45?this.pick(sweet.length?sweet:ss):null;const time=(guest.patience+this.equipment.counter*8)*1000;this.order={customer:c,drink,dessert,maxMs:time,remainingMs:time,mistakes:0}}
    price(){const o=this.order;return !o?0:(o.drink===null?0:drinks[o.drink]!.price)+(o.dessert===null?0:desserts[o.dessert]!.price)}
    add(ing:Ingredient){if(this.phase!=='open'||!this.order||this.pending||this.sequence.length>=4||!this.availableIngredient(ing))return false;this.pending=ing;this.pendingMs=ing==='coffee'?Math.round(config.brewMs*[1,.75,.55][this.equipment.machine]!):config.mixMs;this.notice=ing==='coffee'?'커피를 추출하고 있어…':'재료를 넣고 있어…';return true}
    selectDessert(id:number){if(this.phase!=='open'||!this.order||!Number.isInteger(id)||id<0||id>=desserts.length||!this.availableDesserts().includes(id))return false;this.dessert=this.dessert===id?null:id;return true}
    clear(){if(this.phase!=='open')return;this.sequence=[];this.dessert=null;this.pending=null;this.pendingMs=0;this.notice='컵과 접시를 비웠어. 다시 만들어 보자!'}
    tick(ms:number){if(this.phase!=='open'||!this.order||!Number.isFinite(ms)||ms<=0)return;this.order.remainingMs=Math.max(0,this.order.remainingMs-ms);if(this.order.remainingMs===0){this.daily.missed++;this.stats.missed++;this.finish('손님이 기다리다 떠났어. 다음 주문에 집중하자!');return}if(this.pending){this.pendingMs-=ms;if(this.pendingMs<=0){this.sequence.push(this.pending);this.pending=null;this.pendingMs=0;this.notice='재료 준비 완료!'}}}
    serve():'success'|'wrong'|'blocked'{const o=this.order;if(this.phase!=='open'||!o||this.pending)return 'blocked';const recipe=o.drink===null?[]:drinks[o.drink]!.recipe;const match=recipe.length===this.sequence.length&&recipe.every((v,i)=>v===this.sequence[i])&&this.dessert===o.dessert;if(!match){o.mistakes++;this.daily.mistakes++;this.notice='주문이 달라! 순서와 디저트를 확인해 줘. 팁이 줄어들어.';return 'wrong'}const ratio=o.remainingMs/o.maxMs;const price=this.price();const rating=o.mistakes?2:ratio>=config.tipThreshold?3:2;const tip=rating===3?Math.round(price*config.tipRate):0;this.coins+=price+tip;this.daily.sales+=price;this.daily.tips+=tip;this.daily.served++;this.daily.ratingSum+=rating;this.stats.sales+=price;this.stats.tips+=tip;this.stats.served++;this.finish(`주문 성공! +${price+tip} C${tip?' (팁 '+tip+' C)':''} · 만족도 ${rating}/3`);return 'success'}
    snapshot(){const {rng,...state}=this;return JSON.stringify({version:SAVE_VERSION,state})}
    static restore(raw:string,rng:()=>number=Math.random):Game|null{try{
      const data=JSON.parse(raw);if(data?.version!==SAVE_VERSION)return null;const x=data.state;if(!x||typeof x!=='object')return null;
      const int=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
      const num=(v:unknown,min:number,max:number)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
      const validRecord=(v:any,shape:object)=>v&&typeof v==='object'&&Object.keys(shape).every(k=>int(v[k]));
      if(!int(x.day,1)||!int(x.coins)||!int(x.completed,0,config.visits)||!['ready','open','closed'].includes(x.phase)||!validRecord(x.daily,emptyDaily())||!validRecord(x.stats,emptyStats())||!x.equipment||!upgrades.every(u=>int(x.equipment[u.id],0,2))||Object.keys(x.equipment).length!==4||!int(x.theme,0,2)||!Array.isArray(x.ownedThemes)||!x.ownedThemes.every((v:any)=>int(v,0,2))||new Set(x.ownedThemes).size!==x.ownedThemes.length||!x.ownedThemes.includes(0)||!x.ownedThemes.includes(x.theme)||![1100,1350,1600].includes(x.goal))return null;
      if(!Array.isArray(x.sequence)||x.sequence.length>4||!x.sequence.every((v:any)=>ingredients.some(i=>i.id===v))||!(x.pending===null||ingredients.some(i=>i.id===x.pending))||!num(x.pendingMs,0,config.brewMs)||((x.pending===null)!==(x.pendingMs===0))||!(x.dessert===null||int(x.dessert,0,desserts.length-1))||!int(x.lastRating,0,3)||!int(x.lastCustomer,-1,customers.length-1)||typeof x.notice!=='string'||x.notice.length>300)return null;
      if(x.completed!==x.daily.served+x.daily.missed||x.daily.ratingSum<x.daily.served||x.daily.ratingSum>x.daily.served*3||x.stats.served<x.daily.served||x.stats.missed<x.daily.missed||x.stats.sales<x.daily.sales||x.stats.tips<x.daily.tips||x.stats.bonuses<x.daily.bonus||x.stats.days!==(x.phase==='closed'?x.day:x.day-1)||x.coins!==x.stats.sales+x.stats.tips+x.stats.bonuses-x.stats.spent)return null;
      const g=new Game(rng);g.equipment={machine:x.equipment.machine,fridge:x.equipment.fridge,display:x.equipment.display,counter:x.equipment.counter};
      const spent=upgrades.reduce((n,u)=>n+u.cost.slice(0,g.equipment[u.id]).reduce((a,b)=>a+b,0),0)+x.ownedThemes.reduce((n:number,i:number)=>n+themePrices[i]!,0);if(spent!==x.stats.spent)return null;
      if(x.phase==='open'){const o=x.order;if(!o||x.completed>=config.visits||!int(o.customer,0,customers.length-1)||o.customer!==x.lastCustomer||!(o.drink===null||g.availableDrinks().includes(o.drink))||!(o.dessert===null||g.availableDesserts().includes(o.dessert))||(o.drink===null&&o.dessert===null)||!num(o.maxMs,40000,81000)||!num(o.remainingMs,Number.MIN_VALUE,o.maxMs)||!int(o.mistakes)||o.mistakes>x.daily.mistakes)return null;}else if(x.order!==null||x.pending!==null||x.sequence.length||x.dessert!==null||x.completed!==(x.phase==='closed'?config.visits:0))return null;
      if(!x.sequence.every((v:Ingredient)=>g.availableIngredient(v))||(x.pending&&!g.availableIngredient(x.pending))||(x.dessert!==null&&!g.availableDesserts().includes(x.dessert)))return null;
      // Assign only declared state fields, never functions or unknown keys.
      for(const k of Object.keys(g) as (keyof Game)[]){if(k!=='equipment'&&Object.prototype.hasOwnProperty.call(x,k)&&typeof (g as any)[k]!=='function')(g as any)[k]=x[k]}
      return g;
    }catch{return null}}
    private finish(msg:string){this.completed++;if(this.completed>=config.visits){this.phase='closed';this.order=null;this.pending=null;this.pendingMs=0;this.sequence=[];this.dessert=null;if(this.daily.sales>=this.goal){this.daily.bonus=100;this.coins+=100;this.stats.bonuses+=100}this.stats.days++;this.stats.bestSales=Math.max(this.stats.bestSales,this.daily.sales);this.notice='오늘의 영업을 마쳤어!'}else{this.nextOrder();this.notice=msg}}
  }
}
