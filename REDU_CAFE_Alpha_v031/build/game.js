"use strict";
var Cafe;
(function (Cafe) {
    Cafe.ingredients = [
        { id: 'coffee', name: '커피 추출', color: '#784229', asset: 'beans' }, { id: 'water', name: '물', color: '#9ed4e1', asset: 'water' }, { id: 'milk', name: '우유', color: '#fffdf4', asset: 'milk' }, { id: 'strawberry_base', name: '딸기', color: '#ef7895', asset: 'strawberry_base' }, { id: 'chocolate', name: '초콜릿', color: '#854a38', asset: 'chocolate' }, { id: 'matcha_powder', name: '말차', color: '#87b76f', asset: 'matcha_powder' }
    ];
    Cafe.drinks = [{ id: 'espresso', name: '에스프레소', price: 100, recipe: ['coffee'] }, { id: 'americano', name: '아메리카노', price: 150, recipe: ['coffee', 'water'] }, { id: 'latte', name: '카페라테', price: 200, recipe: ['coffee', 'milk'] }, { id: 'strawberry', name: '딸기라테', price: 250, recipe: ['strawberry_base', 'milk'] }, { id: 'choco', name: '초코라테', price: 250, recipe: ['chocolate', 'milk'] }, { id: 'matcha', name: '말차라테', price: 300, recipe: ['matcha_powder', 'milk'] }];
    Cafe.desserts = [{ id: 'cookie', name: '쿠키', price: 80, recipe: [] }, { id: 'croissant', name: '크루아상', price: 120, recipe: [] }, { id: 'cake', name: '딸기 케이크', price: 180, recipe: [] }, { id: 'pudding', name: '푸딩', price: 150, recipe: [] }];
    Cafe.customers = [{ id: 'momo', name: '모모', patience: 50, likes: [3, 4], sweets: [2, 3] }, { id: 'brew', name: '브루', patience: 65, likes: [0, 1], sweets: [0, 1] }, { id: 'miru', name: '미루', patience: 50, likes: [0, 1, 2, 3, 4, 5], sweets: [0, 1, 2, 3] }, { id: 'toto', name: '토토', patience: 50, likes: [2, 1], sweets: [0, 1] }, { id: 'nutty', name: '너티', patience: 40, likes: [2, 4], sweets: [0, 3] }, { id: 'popo', name: '포포', patience: 65, likes: [5, 3], sweets: [2, 3] }];
    Cafe.config = { visits: 8, startingCoins: 0, tipRate: .1, tipThreshold: .55, goal: 1500, brewMs: 850, mixMs: 450 };
    Cafe.emptyDaily = () => ({ sales: 0, tips: 0, served: 0, missed: 0, mistakes: 0, ratingSum: 0, bonus: 0 });
    Cafe.upgrades = [{ id: 'machine', name: '커피 머신', cost: [450, 900], level: [1, 2], desc: '추출 시간 25% / 45% 단축' }, { id: 'fridge', name: '냉장고', cost: [500, 950], level: [1, 2], desc: '딸기·초코라테 / 말차라테 해금' }, { id: 'display', name: '디저트 진열대', cost: [400, 800], level: [1, 2], desc: '크루아상·푸딩 / 딸기 케이크 해금' }, { id: 'counter', name: '카운터', cost: [350, 700], level: [1, 2], desc: '새 손님의 대기시간 +8 / +16초' }];
    Cafe.themePrices = [0, 650, 850];
    Cafe.emptyStats = () => ({ sales: 0, tips: 0, bonuses: 0, served: 0, missed: 0, days: 0, bestSales: 0, spent: 0 });
    Cafe.SAVE_VERSION = 2;
    class Game {
        get level() { const n = Object.values(this.equipment).reduce((a, b) => a + b, 0); return n >= 5 ? 3 : n >= 2 ? 2 : 1; }
        availableDrinks() { return [0, 1, 2, ...(this.equipment.fridge >= 1 ? [3, 4] : []), ...(this.equipment.fridge >= 2 ? [5] : [])]; }
        availableDesserts() { return [0, ...(this.equipment.display >= 1 ? [1, 3] : []), ...(this.equipment.display >= 2 ? [2] : [])]; }
        availableIngredient(id) { return this.availableDrinks().some(i => Cafe.drinks[i].recipe.includes(id)); }
        buy(id) { const u = Cafe.upgrades.find(x => x.id === id); if (!u)
            return false; const n = this.equipment[id]; if (n >= 2 || this.level < u.level[n] || this.coins < u.cost[n])
            return false; this.coins -= u.cost[n]; this.stats.spent += u.cost[n]; this.equipment[id]++; return true; }
        buyTheme(id) { if (!Number.isInteger(id) || id < 0 || id >= Cafe.themePrices.length)
            return false; if (!this.ownedThemes.includes(id)) {
            if (this.coins < Cafe.themePrices[id])
                return false;
            this.coins -= Cafe.themePrices[id];
            this.stats.spent += Cafe.themePrices[id];
            this.ownedThemes.push(id);
        } this.theme = id; return true; }
        constructor(rng = Math.random) {
            this.rng = rng;
            this.day = 1;
            this.coins = Cafe.config.startingCoins;
            this.completed = 0;
            this.daily = Cafe.emptyDaily();
            this.phase = 'ready';
            this.order = null;
            this.sequence = [];
            this.dessert = null;
            this.pending = null;
            this.pendingMs = 0;
            this.notice = '오늘도 레두와 함께 카페를 열어 보자!';
            this.lastRating = 0;
            this.lastCustomer = -1;
            this.equipment = { machine: 0, fridge: 0, display: 0, counter: 0 };
            this.theme = 0;
            this.ownedThemes = [0];
            this.stats = Cafe.emptyStats();
            this.goal = 1100;
        }
        pick(items) { return items[Math.floor(this.rng() * items.length)]; }
        start() { if (this.phase === 'open')
            return false; if (this.phase === 'closed')
            this.day++; this.completed = 0; this.daily = Cafe.emptyDaily(); this.phase = 'open'; this.goal = 1100 + (this.level - 1) * 250; this.lastCustomer = -1; this.nextOrder(); this.notice = '영업 시작! 주문을 확인해 줘.'; return true; }
        nextOrder() { this.sequence = []; this.dessert = null; this.pending = null; this.pendingMs = 0; this.lastRating = 0; const ids = Cafe.customers.map((_, i) => i).filter(i => i !== this.lastCustomer); const c = this.pick(ids); this.lastCustomer = c; const guest = Cafe.customers[c]; const roll = this.rng(); const ds = this.availableDrinks(), ss = this.availableDesserts(); const preferred = guest.likes.filter(i => ds.includes(i)), sweet = guest.sweets.filter(i => ss.includes(i)); const drink = roll < .12 ? null : this.pick(this.rng() < .8 && preferred.length ? preferred : ds); const dessert = drink === null || roll > .45 ? this.pick(sweet.length ? sweet : ss) : null; const time = (guest.patience + this.equipment.counter * 8) * 1000; this.order = { customer: c, drink, dessert, maxMs: time, remainingMs: time, mistakes: 0 }; }
        price() { const o = this.order; return !o ? 0 : (o.drink === null ? 0 : Cafe.drinks[o.drink].price) + (o.dessert === null ? 0 : Cafe.desserts[o.dessert].price); }
        add(ing) { if (this.phase !== 'open' || !this.order || this.pending || this.sequence.length >= 4 || !this.availableIngredient(ing))
            return false; this.pending = ing; this.pendingMs = ing === 'coffee' ? Math.round(Cafe.config.brewMs * [1, .75, .55][this.equipment.machine]) : Cafe.config.mixMs; this.notice = ing === 'coffee' ? '커피를 추출하고 있어…' : '재료를 넣고 있어…'; return true; }
        selectDessert(id) { if (this.phase !== 'open' || !this.order || !Number.isInteger(id) || id < 0 || id >= Cafe.desserts.length || !this.availableDesserts().includes(id))
            return false; this.dessert = this.dessert === id ? null : id; return true; }
        clear() { if (this.phase !== 'open')
            return; this.sequence = []; this.dessert = null; this.pending = null; this.pendingMs = 0; this.notice = '컵과 접시를 비웠어. 다시 만들어 보자!'; }
        tick(ms) { if (this.phase !== 'open' || !this.order || !Number.isFinite(ms) || ms <= 0)
            return; this.order.remainingMs = Math.max(0, this.order.remainingMs - ms); if (this.order.remainingMs === 0) {
            this.daily.missed++;
            this.stats.missed++;
            this.finish('손님이 기다리다 떠났어. 다음 주문에 집중하자!');
            return;
        } if (this.pending) {
            this.pendingMs -= ms;
            if (this.pendingMs <= 0) {
                this.sequence.push(this.pending);
                this.pending = null;
                this.pendingMs = 0;
                this.notice = '재료 준비 완료!';
            }
        } }
        serve() { const o = this.order; if (this.phase !== 'open' || !o || this.pending)
            return 'blocked'; const recipe = o.drink === null ? [] : Cafe.drinks[o.drink].recipe; const match = recipe.length === this.sequence.length && recipe.every((v, i) => v === this.sequence[i]) && this.dessert === o.dessert; if (!match) {
            o.mistakes++;
            this.daily.mistakes++;
            this.notice = '주문이 달라! 순서와 디저트를 확인해 줘. 팁이 줄어들어.';
            return 'wrong';
        } const ratio = o.remainingMs / o.maxMs; const price = this.price(); const rating = o.mistakes ? 2 : ratio >= Cafe.config.tipThreshold ? 3 : 2; const tip = rating === 3 ? Math.round(price * Cafe.config.tipRate) : 0; this.coins += price + tip; this.daily.sales += price; this.daily.tips += tip; this.daily.served++; this.daily.ratingSum += rating; this.stats.sales += price; this.stats.tips += tip; this.stats.served++; this.finish(`주문 성공! +${price + tip} C${tip ? ' (팁 ' + tip + ' C)' : ''} · 만족도 ${rating}/3`); return 'success'; }
        snapshot() { const { rng, ...state } = this; return JSON.stringify({ version: Cafe.SAVE_VERSION, state }); }
        static restore(raw, rng = Math.random) {
            try {
                const data = JSON.parse(raw);
                if (data?.version !== Cafe.SAVE_VERSION)
                    return null;
                const x = data.state;
                if (!x || typeof x !== 'object')
                    return null;
                const int = (v, min = 0, max = Number.MAX_SAFE_INTEGER) => typeof v === 'number' && Number.isSafeInteger(v) && v >= min && v <= max;
                const num = (v, min, max) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
                const validRecord = (v, shape) => v && typeof v === 'object' && Object.keys(shape).every(k => int(v[k]));
                if (!int(x.day, 1) || !int(x.coins) || !int(x.completed, 0, Cafe.config.visits) || !['ready', 'open', 'closed'].includes(x.phase) || !validRecord(x.daily, Cafe.emptyDaily()) || !validRecord(x.stats, Cafe.emptyStats()) || !x.equipment || !Cafe.upgrades.every(u => int(x.equipment[u.id], 0, 2)) || Object.keys(x.equipment).length !== 4 || !int(x.theme, 0, 2) || !Array.isArray(x.ownedThemes) || !x.ownedThemes.every((v) => int(v, 0, 2)) || new Set(x.ownedThemes).size !== x.ownedThemes.length || !x.ownedThemes.includes(0) || !x.ownedThemes.includes(x.theme) || ![1100, 1350, 1600].includes(x.goal))
                    return null;
                if (!Array.isArray(x.sequence) || x.sequence.length > 4 || !x.sequence.every((v) => Cafe.ingredients.some(i => i.id === v)) || !(x.pending === null || Cafe.ingredients.some(i => i.id === x.pending)) || !num(x.pendingMs, 0, Cafe.config.brewMs) || ((x.pending === null) !== (x.pendingMs === 0)) || !(x.dessert === null || int(x.dessert, 0, Cafe.desserts.length - 1)) || !int(x.lastRating, 0, 3) || !int(x.lastCustomer, -1, Cafe.customers.length - 1) || typeof x.notice !== 'string' || x.notice.length > 300)
                    return null;
                if (x.completed !== x.daily.served + x.daily.missed || x.daily.ratingSum < x.daily.served || x.daily.ratingSum > x.daily.served * 3 || x.stats.served < x.daily.served || x.stats.missed < x.daily.missed || x.stats.sales < x.daily.sales || x.stats.tips < x.daily.tips || x.stats.bonuses < x.daily.bonus || x.stats.days !== (x.phase === 'closed' ? x.day : x.day - 1) || x.coins !== x.stats.sales + x.stats.tips + x.stats.bonuses - x.stats.spent)
                    return null;
                const g = new Game(rng);
                g.equipment = { machine: x.equipment.machine, fridge: x.equipment.fridge, display: x.equipment.display, counter: x.equipment.counter };
                const spent = Cafe.upgrades.reduce((n, u) => n + u.cost.slice(0, g.equipment[u.id]).reduce((a, b) => a + b, 0), 0) + x.ownedThemes.reduce((n, i) => n + Cafe.themePrices[i], 0);
                if (spent !== x.stats.spent)
                    return null;
                if (x.phase === 'open') {
                    const o = x.order;
                    if (!o || x.completed >= Cafe.config.visits || !int(o.customer, 0, Cafe.customers.length - 1) || o.customer !== x.lastCustomer || !(o.drink === null || g.availableDrinks().includes(o.drink)) || !(o.dessert === null || g.availableDesserts().includes(o.dessert)) || (o.drink === null && o.dessert === null) || !num(o.maxMs, 40000, 81000) || !num(o.remainingMs, Number.MIN_VALUE, o.maxMs) || !int(o.mistakes) || o.mistakes > x.daily.mistakes)
                        return null;
                }
                else if (x.order !== null || x.pending !== null || x.sequence.length || x.dessert !== null || x.completed !== (x.phase === 'closed' ? Cafe.config.visits : 0))
                    return null;
                if (!x.sequence.every((v) => g.availableIngredient(v)) || (x.pending && !g.availableIngredient(x.pending)) || (x.dessert !== null && !g.availableDesserts().includes(x.dessert)))
                    return null;
                // Assign only declared state fields, never functions or unknown keys.
                for (const k of Object.keys(g)) {
                    if (k !== 'equipment' && Object.prototype.hasOwnProperty.call(x, k) && typeof g[k] !== 'function')
                        g[k] = x[k];
                }
                return g;
            }
            catch {
                return null;
            }
        }
        finish(msg) { this.completed++; if (this.completed >= Cafe.config.visits) {
            this.phase = 'closed';
            this.order = null;
            this.pending = null;
            this.pendingMs = 0;
            this.sequence = [];
            this.dessert = null;
            if (this.daily.sales >= this.goal) {
                this.daily.bonus = 100;
                this.coins += 100;
                this.stats.bonuses += 100;
            }
            this.stats.days++;
            this.stats.bestSales = Math.max(this.stats.bestSales, this.daily.sales);
            this.notice = '오늘의 영업을 마쳤어!';
        }
        else {
            this.nextOrder();
            this.notice = msg;
        } }
    }
    Cafe.Game = Game;
})(Cafe || (Cafe = {}));
// Presentation only: no writes to the economy or saved Game state.
class CafeAudio {
    constructor() {
        this.music = false;
        this.effects = false;
        this.musicVolume = .28;
        this.effectsVolume = .6;
        this.ctx = null;
        this.bus = null;
        this.fxBus = null;
        this.next = 0;
        this.step = 0;
        this.timer = null;
        this.voices = new Set();
        try {
            const x = JSON.parse(localStorage.getItem('redoodle.cafe.audio.v03') || 'null');
            if (x) {
                this.music = x.music === true;
                this.effects = x.effects === true;
                if (Number.isFinite(x.musicVolume))
                    this.musicVolume = Math.max(0, Math.min(1, x.musicVolume));
                if (Number.isFinite(x.effectsVolume))
                    this.effectsVolume = Math.max(0, Math.min(1, x.effectsVolume));
            }
        }
        catch { }
    }
    save() { try {
        localStorage.setItem('redoodle.cafe.audio.v03', JSON.stringify({ music: this.music, effects: this.effects, musicVolume: this.musicVolume, effectsVolume: this.effectsVolume }));
    }
    catch { } }
    async unlock() { if (!this.music && !this.effects)
        return; try {
        if (!this.ctx) {
            this.ctx = new AudioContext();
            this.bus = this.ctx.createGain();
            this.fxBus = this.ctx.createGain();
            this.bus.connect(this.ctx.destination);
            this.fxBus.connect(this.ctx.destination);
        }
        await this.ctx.resume();
        this.update();
    }
    catch { } }
    update() { this.save(); if (!this.ctx || !this.bus || !this.fxBus)
        return; const t = this.ctx.currentTime; this.bus.gain.setTargetAtTime(this.music && !document.hidden ? this.musicVolume * .26 : 0, t, .04); this.fxBus.gain.setTargetAtTime(this.effects && !document.hidden ? this.effectsVolume * .24 : 0, t, .02); if (this.music && !document.hidden && this.ctx.state === 'running') {
        if (this.timer === null) {
            this.next = t + .06;
            this.timer = window.setInterval(() => this.schedule(), 100);
            this.schedule();
        }
    }
    else if (this.timer !== null) {
        clearInterval(this.timer);
        this.timer = null;
        this.voices.forEach(o => { try {
            o.stop();
        }
        catch { } });
        this.voices.clear();
    } }
    tone(midi, t, d, volume, type, bus, track = false) { const c = this.ctx; if (!c)
        return; const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = 440 * 2 ** ((midi - 69) / 12); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, volume), t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(bus); if (track)
        this.voices.add(o); o.onended = () => { o.disconnect(); g.disconnect(); this.voices.delete(o); }; o.start(t); o.stop(t + d + .03); }
    schedule() {
        const c = this.ctx, b = this.bus;
        if (!c || !b || !this.music || document.hidden)
            return;
        if (this.next < c.currentTime)
            this.next = c.currentTime + .05;
        // Original 8-bar, 84 BPM café motif, no external recordings.
        const chords = [[48, 55, 64], [45, 52, 60], [41, 48, 57], [43, 50, 59], [48, 55, 64], [45, 52, 60], [41, 48, 57], [43, 50, 59]];
        const melody = [72, 76, 79, 76, 74, 72, 69, 72, 69, 72, 76, 74, 72, 69, 67, 69, 65, 69, 72, 69, 67, 65, 64, 65, 67, 71, 74, 71, 69, 67, 74, 71, 72, 76, 79, 81, 79, 76, 74, 72, 69, 72, 76, 79, 76, 72, 71, 69, 65, 69, 72, 76, 74, 72, 69, 65, 67, 71, 74, 76, 74, 71, 67, 71];
        while (this.next < c.currentTime + .24) {
            const n = this.step % 64, bar = Math.floor(n / 8), beat = n % 8, ch = chords[bar];
            if (beat % 2 === 0)
                this.tone(ch[Math.floor(beat / 2) % 3], this.next, .63, .22, 'sine', b, true);
            this.tone(melody[n], this.next, .33, beat % 2 === 0 ? .18 : .105, 'triangle', b, true);
            this.step++;
            this.next += 60 / 84 / 2;
        }
    }
    cue(kind) { const c = this.ctx, b = this.fxBus; if (!this.effects || !c || !b || c.state !== 'running' || document.hidden)
        return; const t = c.currentTime + .01; const notes = { bell: [84, 88], brew: [45, 48, 52], pour: [72, 74], ready: [76], success: [72, 76, 79, 84], wrong: [55, 52], miss: [60, 55], coin: [79, 84, 88], unlock: [67, 72, 76, 79, 84], close: [76, 74, 72], tap: [72] }; (notes[kind] || notes.tap).forEach((n, i) => this.tone(n, t + i * .075, kind === 'brew' ? .23 : .17, .28, kind === 'brew' ? 'triangle' : 'sine', b)); }
}
const $ = (id) => document.getElementById(id);
const el = (id) => $(id);
const pic = (id, src) => { const e = $(id); if (e.getAttribute('src') !== ASSETS[src])
    e.src = ASSETS[src]; };
const img = (key, alt = '') => `<img src="${ASSETS[key]}" alt="${alt}">`;
const menuAsset = (id) => 'menu_' + id;
const nameOf = (id) => Cafe.ingredients.find(x => x.id === id).name;
const SAVE_KEY = 'redoodle.cafe.alpha.v02';
let saveMessage = '자동 저장 준비', lastSaved = '', lastSaveAt = 0, restored = false;
function loadGame() { try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
        const g = Cafe.Game.restore(raw);
        if (g) {
            restored = true;
            saveMessage = '저장된 영업 복구 완료';
            return g;
        }
        saveMessage = '손상된 저장 데이터 · 새 게임 시작';
        try {
            localStorage.setItem(SAVE_KEY + '.invalid', raw);
        }
        catch { }
    }
}
catch {
    saveMessage = '저장소 접근 불가 · 세션 플레이';
} return new Cafe.Game(); }
let game = loadGame();
let tabId = 'cafe', modalAction = null, last = performance.now(), lastPhase = game.phase, manualPause = false;
const themes = [['theme_honey', '허니 카페'], ['theme_strawberry', '스트로베리 카페'], ['theme_forest', '포레스트 카페']];
function persist(force = false) { const now = performance.now(); const raw = game.snapshot(); if (raw === lastSaved)
    return; if (!force && now - lastSaveAt < 1000)
    return; lastSaveAt = now; try {
    localStorage.setItem(SAVE_KEY, raw);
    lastSaved = raw;
    saveMessage = '자동 저장 완료';
}
catch {
    saveMessage = '자동 저장 불가 · 브라우저 저장소 확인';
} $('saveStatus').textContent = saveMessage; }
const audio = new CafeAudio();
let fxUntil = 0, fxKind = '', fxStart = 0, lastOrder = null;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
function audioUI() { const enabled = audio.music || audio.effects; el('audioToggle').setAttribute('aria-pressed', String(enabled)); el('audioToggle').setAttribute('aria-label', enabled ? '사운드 끄기' : '사운드 켜기'); }
function sceneEffect(kind, text, guest) { fxKind = kind; fxStart = performance.now(); fxUntil = fxStart + 1100; const toast = $('sceneToast'); toast.hidden = false; toast.textContent = text; toast.style.animation = 'none'; void toast.offsetWidth; toast.style.animation = ''; if (guest !== undefined) {
    pic('departingGuest', Cafe.customers[guest].id);
    const e = $('departingGuest');
    e.hidden = false;
    e.style.animation = 'none';
    void e.offsetWidth;
    e.style.animation = '';
} if (['success', 'wrong', 'miss', 'unlock', 'close'].includes(kind)) {
    pic('faceFx', kind === 'success' ? 'reaction_love' : kind === 'wrong' ? 'reaction_worried' : kind === 'miss' ? 'reaction_sad' : kind === 'close' ? 'reaction_tired' : 'reaction_excited');
    $('faceFx').hidden = false;
}
else
    $('faceFx').hidden = true; audio.cue(kind); }
function renderFx() {
    const now = performance.now();
    const paused = manualPause || tabId !== 'cafe' || !$('modal').hidden || document.hidden;
    $('scene').dataset.paused = String(paused);
    const active = now < fxUntil;
    let frame = '';
    if (game.pending) {
        frame = 'action_' + game.pending;
    }
    else if (active && fxKind === 'success') {
        frame = 'reaction_happy';
    }
    else if (active && fxKind === 'wrong') {
        frame = 'reaction_surprised';
    }
    else if (active && fxKind === 'miss') {
        frame = 'reaction_sad';
    }
    else if (game.phase === 'closed') {
        frame = 'reaction_tired';
    }
    else if (active && fxKind === 'unlock') {
        frame = 'reaction_excited';
    }
    else if (active && fxKind === 'thinking') {
        frame = 'reaction_thinking';
    }
    pic('mascot', frame || 'redu');
    $('mascot').classList.toggle('sprite', !!frame);
    $('mascot').classList.toggle('actionSticker', !!game.pending);
    $('steamFx').hidden = true;
    $('sceneToast').hidden = !active;
    $('faceFx').hidden = !active || !['success', 'wrong', 'miss', 'unlock', 'close'].includes(fxKind);
    if (now - fxStart > 650)
        $('departingGuest').hidden = true;
    for (const [id, key, visible] of [['machineLayer', 'equip_espresso_machine', game.equipment.machine > 0], ['grinderLayer', 'equip_grinder', game.equipment.machine > 1], ['displayLayer', 'equip_pastry_case', game.equipment.display > 0]]) {
        pic(id, key);
        $(id).hidden = !visible;
    }
    if (game.order !== lastOrder) {
        lastOrder = game.order;
        if (game.order) {
            const guest = $('guest');
            guest.classList.remove('arriving');
            void guest.offsetWidth;
            guest.classList.add('arriving');
            audio.cue('bell');
        }
    }
}
function resetFx() { fxUntil = 0; fxKind = ''; lastOrder = null; $('departingGuest').hidden = true; renderFx(); }
function showModal(title, body, label, action) { $('modalTitle').textContent = title; $('modalBody').innerHTML = body; $('modalClose').textContent = label; modalAction = action; $('modal').hidden = false; el('modalClose').focus(); }
function summary() { const d = game.daily; showModal('오늘의 영업 종료', `<div class="results"><p>완료 주문 <b>${d.served} / ${Cafe.config.visits}</b></p><p>떠난 손님 <b>${d.missed}명</b></p><p>메뉴 매출 <b>${d.sales.toLocaleString()} C</b></p><p>팁 <b>${d.tips} C</b></p><p>목표 보너스 <b>${d.bonus} C</b></p><p>평균 만족도 <b>${d.served ? (d.ratingSum / d.served).toFixed(1) : '—'} / 3</b></p><p>주문 실수 <b>${d.mistakes}회</b></p><p class="total">총 수익 <b>${(d.sales + d.tips + d.bonus).toLocaleString()} C</b></p></div>`, '결산 확인', () => { render(); }); }
function render() {
    const o = game.order;
    const active = game.phase === 'open' && o !== null;
    const order = active ? o : null;
    const progress = game.completed + (order ? 1 - order.remainingMs / order.maxMs : 0);
    const min = 540 + Math.min(540, Math.floor(progress / Cafe.config.visits * 540));
    $('day').textContent = 'DAY ' + String(game.day).padStart(2, '0');
    $('clock').textContent = String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0');
    $('coins').textContent = '● ' + game.coins.toLocaleString() + ' C';
    pic('background', themes[game.theme][0]);
    $('themeLabel').textContent = themes[game.theme][1];
    $('scene').classList.toggle('evening', min >= 900);
    $('scene').classList.toggle('afternoon', min >= 720 && min < 900);
    $('guest').hidden = !order;
    if (order)
        pic('guest', Cafe.customers[order.customer].id);
    $('customerName').textContent = order ? Cafe.customers[order.customer].name + '의 주문' : '영업 준비';
    const drink = order?.drink == null ? null : Cafe.drinks[order.drink];
    const dessert = order?.dessert == null ? null : Cafe.desserts[order.dessert];
    $('orderName').textContent = order ? [drink?.name, dessert?.name].filter(Boolean).join(' + ') : game.phase === 'closed' ? '영업 종료' : '카페 오픈 준비 완료!';
    $('recipeHint').textContent = order ? (drink ? '레시피: ' + drink.recipe.map(nameOf).join(' → ') : '디저트만 준비하면 돼!') : '해금 메뉴 ' + (game.availableDrinks().length + game.availableDesserts().length) + ' / 10종';
    $('orderIcons').hidden = !order;
    $('orderIcon').hidden = !order;
    if (order) {
        const first = (drink || dessert);
        pic('orderIcon', menuAsset(first.id));
        $('orderIcon').alt = first.name;
    }
    $('orderDessertIcon').hidden = !(drink && dessert);
    if (drink && dessert) {
        pic('orderDessertIcon', menuAsset(dessert.id));
        $('orderDessertIcon').alt = dessert.name;
    }
    $('orderPrice').textContent = order ? game.price() + ' C' : '';
    $('progress').textContent = `처리 ${game.completed} / ${Cafe.config.visits}`;
    $('patience').hidden = !order;
    $('patienceFill').style.width = order ? order.remainingMs / order.maxMs * 100 + '%' : '0%';
    $('patienceFill').classList.toggle('low', !!order && order.remainingMs / order.maxMs < .25);
    $('patienceText').textContent = order ? Math.ceil(order.remainingMs / 1000) + '초' : '';
    $('notice').textContent = game.notice;
    const current = game.sequence.join('|');
    if ($('cup').dataset.seq !== current) {
        $('cup').dataset.seq = current;
        $('cup').innerHTML = game.sequence.map(n => `<i style="background:${Cafe.ingredients.find(x => x.id === n).color}"></i>`).join('');
    }
    $('mixText').textContent = (game.sequence.map(nameOf).join(' → ') || '빈 컵') + (game.dessert !== null ? ' / ' + Cafe.desserts[game.dessert].name : '') + (game.pending ? ' · 조리 중…' : '');
    $('cup').classList.toggle('cooking', !!game.pending);
    $('mascot').classList.toggle('working', !!game.pending);
    document.querySelectorAll('[data-ing]').forEach(e => e.disabled = !active || manualPause || !!game.pending || game.sequence.length >= 4 || !game.availableIngredient(Cafe.ingredients[Number(e.dataset.ing)].id));
    document.querySelectorAll('[data-dessert]').forEach((e, i) => { e.disabled = !active || manualPause || !game.availableDesserts().includes(i); e.classList.toggle('selected', game.dessert === i); e.setAttribute('aria-pressed', String(game.dessert === i)); });
    el('clear').disabled = !active || manualPause;
    el('serve').disabled = manualPause || !!game.pending;
    el('serve').textContent = game.phase === 'ready' ? '오늘의 영업 시작' : game.phase === 'closed' ? '다음 날 영업 시작' : '손님에게 전달하기';
    el('pause').disabled = !active;
    el('pause').textContent = manualPause ? '계속하기' : '일시정지';
    $('pauseNotice').hidden = !(active && (manualPause || tabId !== 'cafe' || !$('modal').hidden));
    $('target').textContent = `오늘 매출 ${game.daily.sales.toLocaleString()} / ${game.goal.toLocaleString()} C`;
    $('level').textContent = 'LV.' + game.level;
    $('scene').dataset.level = String(game.level);
    $('growthBadge').textContent = ['', '작은 카페', '디저트 카페', '인기 카페'][game.level];
    document.querySelectorAll('[data-ing],[data-dessert]').forEach(b => { const locked = b.dataset.ing !== undefined ? !game.availableIngredient(Cafe.ingredients[Number(b.dataset.ing)].id) : !game.availableDesserts().includes(Number(b.dataset.dessert)); b.classList.toggle('locked', locked); b.title = locked ? '설비를 강화하면 해금돼' : ''; });
    renderFx();
    if (tabId !== 'cafe')
        renderPanels();
    persist();
    if (lastPhase !== 'closed' && game.phase === 'closed') {
        audio.cue('close');
        summary();
    }
    lastPhase = game.phase;
}
$('ingredients').innerHTML = Cafe.ingredients.map((v, i) => `<button data-ing="${i}">${img(v.asset)}${v.name}</button>`).join('');
$('desserts').innerHTML = Cafe.desserts.map((v, i) => `<button data-dessert="${i}">${img(menuAsset(v.id), v.name)}${v.name}</button>`).join('');
$('ingredients').onclick = e => { const b = e.target.closest('[data-ing]'); if (b && !manualPause) {
    const ing = Cafe.ingredients[Number(b.dataset.ing)].id;
    if (game.add(ing)) {
        audio.cue(ing === 'coffee' ? 'brew' : 'pour');
    }
    render();
} };
$('desserts').onclick = e => { const b = e.target.closest('[data-dessert]'); if (b && !manualPause) {
    if (game.selectDessert(Number(b.dataset.dessert)))
        audio.cue('tap');
    render();
} };
el('clear').onclick = () => { if (!manualPause) {
    game.clear();
    sceneEffect('thinking', '다시 만들어 보자!');
    render();
} };
el('serve').onclick = () => { if (manualPause)
    return; if (game.phase !== 'open')
    game.start();
else {
    const guest = game.order?.customer, coins = game.coins;
    const r = game.serve();
    if (r === 'success') {
        sceneEffect('success', '+' + (game.coins - coins) + ' C', guest);
        audio.cue('coin');
    }
    else if (r === 'wrong')
        sceneEffect('wrong', '레시피를 확인해 줘!');
} render(); };
el('pause').onclick = () => { manualPause = !manualPause; render(); };
let panelSignature = '';
function renderPanels() {
    const signature = JSON.stringify([game.coins, game.equipment, game.ownedThemes, game.theme, game.stats, tabId]);
    if (signature === panelSignature)
        return;
    panelSignature = signature;
    $('menuList').innerHTML = [...Cafe.drinks, ...Cafe.desserts].map(m => { const d = Cafe.drinks.indexOf(m), available = d >= 0 ? game.availableDrinks().includes(d) : game.availableDesserts().includes(Cafe.desserts.indexOf(m)); return `<div class="item ${available ? '' : 'lockedItem'}">${img(menuAsset(m.id), m.name)}<div><b>${m.name}</b><span class="muted">${m.recipe.map(nameOf).join(' → ') || '진열대에서 선택'}</span></div><span class="right">${available ? m.price + ' C' : '잠김'}</span></div>`; }).join('');
    $('shopList').innerHTML = `<div class="growth"><b>LV.${game.level} · ${['', '작은 카페', '디저트 카페', '인기 카페'][game.level]}</b><p>설비 강화 ${Object.values(game.equipment).reduce((a, b) => a + b, 0)}회 · LV.2는 2회, LV.3은 5회 강화</p></div>` + Cafe.upgrades.map(u => { const n = game.equipment[u.id], max = n >= 2, cost = u.cost[n], locked = !max && game.level < u.level[n]; return `<div class="item upgrade"><div><b>${u.name} · ${n}/2</b><span class="muted">${u.desc}</span></div><button data-buy="${u.id}" ${max || locked || game.coins < cost ? 'disabled' : ''}>${max ? '최대' : locked ? 'LV.' + u.level[n] + ' 필요' : cost + ' C'}</button></div>`; }).join('') + `<div class="growth"><b>누적 영업 기록</b><p>영업 ${game.stats.days}일 · 완료 ${game.stats.served}건 · 놓친 주문 ${game.stats.missed}건</p><p>누적 매출 ${game.stats.sales.toLocaleString()} C · 팁 ${game.stats.tips.toLocaleString()} C</p><p>최고 일일 매출 ${game.stats.bestSales.toLocaleString()} C · 투자 ${game.stats.spent.toLocaleString()} C</p></div>`;
    $('themeList').innerHTML = themes.map((t, i) => { const owned = game.ownedThemes.includes(i); return `<button class="theme ${game.theme === i ? 'chosen' : ''}" data-theme="${i}" ${!owned && game.coins < Cafe.themePrices[i] ? 'disabled' : ''}>${img(t[0], t[1])}<div><b>${t[1]}</b><span class="tag">${game.theme === i ? '사용 중' : owned ? '적용하기' : Cafe.themePrices[i] + ' C · 구매'}</span></div></button>`; }).join('');
}
$('shopList').onclick = e => { const b = e.target.closest('[data-buy]'); if (b && game.buy(b.dataset.buy)) {
    sceneEffect('unlock', '설비 강화 완료!');
    persist(true);
    render();
} };
$('themeList').onclick = e => { const b = e.target.closest('[data-theme]'); if (b && game.buyTheme(Number(b.dataset.theme))) {
    sceneEffect('unlock', '테마 적용 완료!');
    persist(true);
    tab('cafe');
} };
function tab(id) { tabId = id; document.querySelectorAll('.screen').forEach(e => e.hidden = e.id !== id); document.querySelectorAll('[data-tab]').forEach(e => { e.classList.toggle('on', e.dataset.tab === id); e.setAttribute('aria-current', e.dataset.tab === id ? 'page' : 'false'); }); window.scrollTo(0, 0); render(); }
document.querySelector('.nav').onclick = e => { const b = e.target.closest('[data-tab]'); if (b)
    tab(b.dataset.tab); };
el('modalClose').onclick = () => { $('modal').hidden = true; const f = modalAction; modalAction = null; f?.(); render(); };
el('settings').onclick = () => { showModal('설정', `<label>배경음악 <input type="checkbox" id="music" ${audio.music ? 'checked' : ''}></label><label>음악 음량 <input type="range" id="musicVolume" min="0" max="100" value="${Math.round(audio.musicVolume * 100)}"></label><label>효과음 <input type="checkbox" id="sound" ${audio.effects ? 'checked' : ''}></label><label>효과음 음량 <input type="range" id="effectsVolume" min="0" max="100" value="${Math.round(audio.effectsVolume * 100)}"></label><p>브라우저 자동 저장 · 같은 주소와 브라우저에서 이어하기</p><button class="reset" id="resetSave">저장 데이터 초기화</button><p>다른 메뉴를 보거나 화면을 숨기면 영업 시간이 일시정지됩니다.</p>`, '닫기', () => { }); const applyAudio = () => { audio.music = $('music').checked; audio.effects = $('sound').checked; audio.musicVolume = Number($('musicVolume').value) / 100; audio.effectsVolume = Number($('effectsVolume').value) / 100; audio.update(); audioUI(); void audio.unlock(); }; for (const id of ['music', 'sound', 'musicVolume', 'effectsVolume'])
    $(id).addEventListener('input', applyAudio); $('resetSave').onclick = () => { if (!confirm('모든 코인과 카페 진행을 초기화할까요?'))
    return; game = new Cafe.Game(); manualPause = false; lastPhase = game.phase; lastSaved = ''; resetFx(); try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(SAVE_KEY + '.invalid');
}
catch { } $('modal').hidden = true; modalAction = null; tab('cafe'); persist(true); }; render(); };
document.addEventListener('visibilitychange', () => { last = performance.now(); audio.update(); if (document.hidden)
    persist(true); });
window.addEventListener('pagehide', () => persist(true));
document.addEventListener('click', () => { persist(true); void audio.unlock(); });
el('audioToggle').onclick = () => { const on = !(audio.music || audio.effects); audio.music = on; audio.effects = on; audio.update(); audioUI(); void audio.unlock(); };
audioUI();
setInterval(() => { const now = performance.now(); const delta = now - last; last = now; if (game.phase === 'open' && !manualPause && tabId === 'cafe' && $('modal').hidden && !document.hidden) {
    const pending = game.pending, guest = game.order?.customer, missed = game.daily.missed;
    game.tick(Math.min(delta, 250));
    if (game.daily.missed > missed)
        sceneEffect('miss', '다음 손님을 맞이해 줘!', guest);
    else if (pending && !game.pending)
        audio.cue('ready');
    render();
}
else
    renderFx(); }, 100);
render();
if (restored) {
    $('notice').textContent = '저장된 영업을 이어서 진행해!';
    if (game.phase === 'open') {
        manualPause = true;
        render();
    }
}
$('saveStatus').textContent = saveMessage;
