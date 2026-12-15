
class Component extends DCLogic {
  static KEY = 'birkun-app-v1';
  static LETTER = 'yigirma yil davomida boshqalar taqdiri haqida qaror qabul qildim. Bolaligimda esa boshqa hayotni orzu qilardim. Sizdan bir narsa soʻrayman: menga bir kun qaror qabul qilish emas, unga ishonishni oʻrgating.';
  static P = [
    {k:'avi',r:'I',prof:'AVIATSIYA',city:'TOSHKENT',title:'Kapitan kreslosi yonida',master:'Kapitan Rustam Aliyev',short:'Kapitan R. Aliyev',mSub:'18 400 soat parvoz · 31 yil',apps:412,date:'Sha, 21-noy',price:9800000,code:'AVI',codeSub:'aviatsiya',icon:'plane',ph:'Kabina, tong yorugʻi',place:'Uchuv akademiyasi, Sergeli',time:'06:30',end:'15:00',dress:'Qulay, yopiq poyabzal',tags:['Osmon'],q:'“Qachon oxirgi marta qoʻrquvni yengib, qaror qabul qildingiz?”',sign:'R. Aliyev',signSub:'KAPITAN · A320 · 18 400 SOAT',dts:[['21','NOY','Shanba','Sha'],['28','NOY','Shanba','Sha'],['05','DEK','Juma','Ju']],plan:[['06:30','Meteobrifing va parvoz rejasi'],['07:30','Kabinaga kirish, tekshiruv roʻyxati'],['09:00','Toshkent — Samarqand: toʻliq parvoz'],['14:00','Debrifing, kapitan imzosi']]},
    {k:'osh',r:'II',prof:'HAUTE CUISINE',city:'TOSHKENT',title:'Yopiq oshxona: oʻn bir taomli kecha',master:'Shef Nodira Yusupova',short:'Shef N. Yusupova',mSub:'«Ipak» bosh oshpazi · 19 yil',apps:338,date:'Ju, 20-noy',price:7400000,code:'OSH',codeSub:'oshxona',icon:'chef-hat',ph:'Shef qoʻllari',place:'Restoran «Ipak», Yunusobod',time:'15:00',end:'00:00',dress:'Kitel beriladi',tags:['Oshxona'],q:'“Qaysi taom sizga uyni eslatadi va nega?”',sign:'N. Yusupova',signSub:'SHEF · RESTORAN IPAK',dts:[['20','NOY','Juma','Ju'],['27','NOY','Juma','Ju'],['04','DEK','Payshanba','Pa']],plan:[['15:00','Bozor: masalliq tanlash'],['16:30','Mise en place, pichoq ishi'],['19:00','Servis: oʻn bir taom'],['23:30','Shef bilan oxirgi taom']]},
    {k:'ork',r:'III',prof:'DIRIJYORLIK',city:'TOSHKENT',title:'Orkestr oldida: bitta asar',master:'Maestro Kamola Ergasheva',short:'Maestro K. Ergasheva',mSub:'Davlat orkestri · 24 yil',apps:291,date:'Ya, 22-noy',price:8200000,code:'ORK',codeSub:'orkestr',icon:'music',ph:'Dirijyor, sahna nuri',place:'Konservatoriya, katta zal',time:'10:00',end:'21:00',dress:'Qora, rasmiy',tags:['Sahna'],q:'“Qaysi musiqa sizni toʻxtatib qoʻygan?”',sign:'K. Ergasheva',signSub:'MAESTRO · DAVLAT ORKESTRI',dts:[['22','NOY','Yakshanba','Ya'],['29','NOY','Yakshanba','Ya'],['06','DEK','Shanba','Sha']],plan:[['10:00','Partitura bilan ishlash'],['12:00','Orkestr bilan repetitsiya'],['16:00','Sahna, nur, tayoq'],['19:00','Konsert: bitta asar']]},
    {k:'atr',r:'IV',prof:'PARFYUMERIYA',city:'TOSHKENT',title:'120 notadan bitta formula',master:'Parfyumer Leyla Hamidova',short:'Parfyumer L. Hamidova',mSub:'Maison Ipak asoschisi · 16 yil',apps:256,date:'Sha, 21-noy',price:6900000,code:'ATR',codeSub:'atir',icon:'flask-conical',ph:'Atir shishalari',place:'Maison Ipak, Mirobod',time:'09:00',end:'18:00',dress:'Hidsiz kiyim, atirsiz',tags:[],q:'“Bolaligingiz qanday hid edi?”',sign:'L. Hamidova',signSub:'PARFYUMER · MAISON IPAK',dts:[['21','NOY','Shanba','Sha'],['28','NOY','Shanba','Sha'],['03','DEK','Chorshanba','Cho']],plan:[['09:00','Hid xotirasi: 40 nota'],['11:30','Formula: yurak va baza'],['14:00','Aralashma va kutish'],['17:00','Oʻz atiringiz — 30 ml']]},
    {k:'loy',r:'V',prof:'KULOLCHILIK',city:'RISHTON',title:'Yettinchi avlod ustasining charxida',master:'Usta Alisher Nazirov',short:'Usta A. Nazirov',mSub:'7-avlod kulol · 40 yil',apps:204,date:'Du, 23-noy',price:5600000,code:'LOY',codeSub:'kulolchilik',icon:'hand',ph:'Loy va charx',place:'Nazirovlar ustaxonasi, Rishton',time:'07:00',end:'18:00',dress:'Ish kiyimi beriladi',tags:[],q:'“Qoʻlingiz bilan yasagan eng birinchi narsa nima edi?”',sign:'A. Nazirov',signSub:'USTA · RISHTON, 7-AVLOD',dts:[['23','NOY','Dushanba','Du'],['30','NOY','Dushanba','Du'],['07','DEK','Yakshanba','Ya']],plan:[['07:00','Loy tayyorlash, pishitish'],['09:00','Charxda birinchi kosa'],['13:00','Ishqor sir va naqsh'],['17:00','Xumdonga joylash']]}
  ];
  static J = [
    {k:'non',r:'1',prof:'NONVOYXONA',area:'SAMARQAND DARVOZA',title:'Tandirda tonggi non',master:'Usta Bahodir Karimov',mName:'Bahodir Karimov',mSub:'«Non uyi» · 22 yil tandir boshida',pay:280000,free:4,total:6,hours:8,date:'Du, 24-noy',dateFull:'Du, 24-noyabr',start:'05:00',shift:'05:00 — 13:00',place:'«Non uyi», Samarqand darvoza',dress:'Fartuk beriladi',code:'NON',codeSub:'nonvoyxona',icon:'wheat',ph:'Tandir, tonggi non',tags:['Oshxona'],quote:'“Qoʻlingiz yengil ekan. Yana keling.”',sign:'B. KARIMOV',endStamp:'DU, 24-NOY · 13:12',endRoman:'24.XI.26',plan:[['05:00','Xamir qorish, zuvala yasash'],['06:30','Tandirga yopish — birinchi non'],['09:00','Peshtaxtada savdo'],['12:30','Hisob va ish haqi']]},
    {k:'kofe',r:'2',prof:'KOFEXONA',area:'CHILONZOR',title:'Barista: ertalabki smena',master:'Barista Madina Rahimova',mName:'Madina Rahimova',mSub:'«Qahva uyi» · 9 yil',pay:220000,free:3,total:5,hours:7,date:'Se, 25-noy',dateFull:'Se, 25-noyabr',start:'07:00',shift:'07:00 — 14:00',place:'«Qahva uyi», Chilonzor',dress:'Fartuk beriladi',code:'KOFE',codeSub:'kofexona',icon:'coffee',ph:'Barista',tags:['Oshxona'],quote:'“Birinchi kuni shunday sut koʻpirtirish — kam uchraydi.”',sign:'M. RAHIMOVA',endStamp:'SE, 25-NOY · 14:05',endRoman:'25.XI.26',plan:[['07:00','Mashinani sozlash, don tortish'],['08:00','Tonggi navbat: espresso'],['11:00','Latte-art mashqi'],['13:30','Hisob va ish haqi']]},
    {k:'aero',r:'3',prof:'AEROPORT',area:'2-TERMINAL',title:'Aeroport: yer xizmati smenasi',master:'Smena boshligʻi Olga Kim',mName:'Olga Kim',mSub:'Yer xizmati · 14 yil',pay:350000,free:4,total:10,hours:9,date:'Ju, 27-noy',dateFull:'Ju, 27-noyabr',start:'06:00',shift:'06:00 — 15:00',place:'Toshkent aeroporti, 2-terminal',dress:'Forma beriladi',code:'AERO',codeSub:'aeroport',icon:'plane-takeoff',ph:'Aeroport perroni',tags:['Osmon'],quote:'“Perronda tinch ishladingiz. Jamoaga mos ekansiz.”',sign:'O. KIM',endStamp:'JU, 27-NOY · 15:10',endRoman:'27.XI.26',plan:[['06:00','Xavfsizlik brifingi'],['07:00','Perronda yuk va bagaj'],['11:00','Samolyotni kutib olish'],['14:30','Hisob va ish haqi']]},
    {k:'bort',r:'4',prof:'BORT OSHXONASI',area:'AEROPORT',title:'Bort oshxonasi: tonggi tayyorlov',master:'Oshpaz Dilshod Usmonov',mName:'Dilshod Usmonov',mSub:'Bort taomlari · 12 yil',pay:260000,free:8,total:12,hours:8,date:'Ju, 5-dek',dateFull:'Ju, 5-dekabr',start:'04:00',shift:'04:00 — 12:00',place:'Bort oshxonasi, aeroport',dress:'Forma beriladi',code:'BORT',codeSub:'bort oshxonasi',icon:'utensils',ph:'Bort oshxonasi',tags:['Osmon','Oshxona'],quote:'“Tez va toza. Yana chaqiramiz.”',sign:'D. USMONOV',endStamp:'JU, 5-DEK · 12:20',endRoman:'05.XII.26',plan:[['04:00','Gigiyena va forma'],['04:30','400 porsiya tayyorlov'],['08:00','Qadoqlash, tamgʻa'],['11:30','Hisob va ish haqi']]}
  ];
  state = (() => {
    let s = {}; try { s = JSON.parse(localStorage.getItem(Component.KEY) || '{}'); } catch (e) {}
    return { screen:'splash', hist:[], lang:0, onb:0, mode:'premium', hi:0, sel:'avi', job:'non', cat:0, ftype:0, fdate:1, fcity:0, fsort:0, date:0, pay:0, mailTab:0, opened:false, sent:false, paid:false, booked:false, verdict:'ok', name:'Bekzod', letter:Component.LETTER, chat:[], chatSeen:0, disp:[], promo:null, inv:'', city:'Toshkent', about:'', notif:{ reply:true, shift:true, fresh:true, sms:false }, priv:{ hide:true, show:true, face:true }, cards:[['Uzcard','4127'],['Humo','8810'],['Click','telefon']], payout:0, ...s, code:[], hold:0, toast:'', chatIn:'', dOrder:0, dReason:0, dText:'', dvId:null, promoIn:'', addOpen:false, cardNum:'', cardExp:'', faqOpen:0, hTab:0, delAsk:false, t:6*3600+42*60+18 };
  })();
  componentDidMount() {
    this.iv = setInterval(() => this.setState(s => ({ t: Math.max(0, s.t - 1) })), 1000);
    if (this.state.screen === 'splash') this.armSplash();
    const SCR = ['splash','lang','onb','reg','sms','form','home','catalog','results','filters','job','jticket','wage','exp','dates','letter','sealed','mail','reply','verdict','pay','pticket','profile','pedit','chat','disputes','dnew','dview','history','cards','settings','faq','promocode'];
    this.onHash = () => { const k = decodeURIComponent((location.hash || '').slice(1)); if (SCR.includes(k) && k !== this.state.screen) this.root(k); };
    this.onHash(); window.addEventListener('hashchange', this.onHash);
    this.sv = setInterval(() => { const r = localStorage.getItem('birkun-sync-v1'); if (r !== this._sr) { this._sr = r; if (this.state.screen === 'chat') this.setState({ chatSeen: Date.now() }); else this.forceUpdate(); } }, 1200);
  }
  hm = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  sendChat = (txt) => {
    const t = String(txt || '').trim(); if (!t) return;
    const now = Date.now(), first = !this.state.chat.some(m => m.f === 'u');
    this.setState(s => ({ chat:[...s.chat, { f:'u', t, time:this.hm(), ts:now }], chatIn:'', chatSeen:now }));
    if (first) { clearTimeout(this.ct); this.ct = setTimeout(() => this.setState(s => ({ chat:[...s.chat, { f:'a', t:'Murojaatingiz qabul qilindi. Kotibiyat xodimi tez orada shu yerda javob beradi.', time:this.hm(), ts:Date.now(), auto:true }], chatSeen: s.screen === 'chat' ? Date.now() : s.chatSeen })), 1400); }
  };
  rs() { try { return JSON.parse(localStorage.getItem('birkun-sync-v1') || '{}'); } catch (e) { return {}; } }
  componentWillUnmount() { window.removeEventListener('hashchange', this.onHash); clearTimeout(this.ct); clearInterval(this.sv); clearInterval(this.iv); clearInterval(this.hv); clearTimeout(this.st); clearTimeout(this.tt); }
  componentDidUpdate(pp, ps) {
    const s = this.state;
    if (ps.screen !== s.screen && s.screen === 'splash') this.armSplash();
    const keep = ['screen','hist','lang','onb','mode','hi','sel','job','cat','ftype','fdate','fcity','fsort','date','pay','mailTab','opened','sent','paid','booked','verdict','name','letter','chat','chatSeen','disp','promo','inv','city','about','notif','priv','cards','payout','dvId'];
    try { localStorage.setItem(Component.KEY, JSON.stringify(Object.fromEntries(keep.map(k => [k, s[k]])))); } catch (e) {}
  }
  armSplash() { clearTimeout(this.st); this.st = setTimeout(() => { if (this.state.screen === 'splash') this.go('lang'); }, 2200); }
  go = (screen, extra = {}) => this.setState(s => ({ screen, hist: [...s.hist, s.screen].slice(-30), ...extra }));
  root = (screen, extra = {}) => this.setState({ screen, hist: [], ...extra });
  back = () => this.setState(s => { const h = [...s.hist]; const p = h.pop() || 'home'; return { screen: p, hist: h }; });
  say = (toast) => { clearTimeout(this.tt); this.setState({ toast }); this.tt = setTimeout(() => this.setState({ toast: '' }), 1900); };
  press = (k) => {
    if (!k) return;
    this.setState(s => {
      if (k === '⌫') return { code: s.code.slice(0, -1) };
      if (s.code.length >= 4) return null;
      const code = [...s.code, k];
      if (code.length === 4) setTimeout(() => this.go('form', { code: [] }), 450);
      return { code };
    });
  };
  holdStart = () => {
    clearInterval(this.hv);
    this.hv = setInterval(() => {
      const h = Math.min(1, this.state.hold + 0.04);
      if (h >= 1) { clearInterval(this.hv); this.go('verdict', { hold: 0, opened: true, verdict: this.rs().letterSt === 'rad' ? 'no' : 'ok' }); }
      else this.setState({ hold: h });
    }, 30);
  };
  holdEnd = () => { if (this.state.hold < 1) { clearInterval(this.hv); this.setState({ hold: 0 }); } };
  renderVals() {
    const s = this.state, ov = (this.rs().doors) || {};
    const P = Component.P.map(p => ov[p.k] ? { ...p, title: ov[p.k].title || p.title, master: ov[p.k].master || p.master, price: ov[p.k].amount || p.price } : p);
    const JS = Component.J.map(j => ov[j.k] ? { ...j, title: ov[j.k].title || j.title, master: ov[j.k].master || j.master, pay: ov[j.k].amount || j.pay } : j);
    const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    const mln = n => (n / 1e6).toFixed(1).replace('.', ',') + ' mln soʻm';
    const S0 = P.find(p => p.k === s.sel) || P[0], J0 = JS.find(j => j.k === s.job) || JS[0];
    const S = { ...S0, slot:'app-p-' + S0.k, mslot:'app-pm-' + S0.k, priceTxt: fmt(S0.price) + ' soʻm', plan: S0.plan.map(([t, n]) => ({ t, n })) };
    const J = { ...J0, slot:'app-j-' + J0.k, mslot:'app-jm-' + J0.k, payTxt: '+' + fmt(J0.pay) + ' soʻm', confirm: J0.master.split(' ').slice(-1)[0] + ' ishingizni tasdiqladi.', plan: J0.plan.map(([t, n]) => ({ t, n })) };
    const is = {}; ['splash','lang','onb','reg','sms','form','home','catalog','results','filters','job','jticket','wage','exp','dates','letter','sealed','mail','reply','verdict','pay','pticket','profile','pedit','chat','disputes','dnew','dview','history','cards','settings','faq','promocode'].forEach(k => is[k] = s.screen === k);
    const ticketScreen = s.paid ? 'pticket' : s.booked ? 'jticket' : 'pticket';
    const g = {
      lang: () => this.go('lang'), onb: () => this.go('onb', { onb: 0 }), reg: () => this.go('reg'), sms: () => this.go('sms', { code: [] }),
      onbNext: () => s.onb < 2 ? this.setState({ onb: s.onb + 1 }) : this.go('reg'),
      invite: () => this.say('Taklif kodi shart emas — davom eting'),
      back: this.back, homeRoot: () => this.root('home'),
      mailTab: () => this.root('mail'), ticketTab: () => this.root(ticketScreen),
      reply: () => this.go('reply', { hold: 0 }),
      results: () => this.go('results'), filters: () => this.go('filters'),
      clearF: () => this.setState({ ftype: 0, fdate: 1, fcity: 0, fsort: 0 }),
      applyF: () => s.hist[s.hist.length - 1] === 'results' ? this.back() : this.go('results'),
      cycleSort: () => this.setState({ fsort: (s.fsort + 1) % 3 }),
      book: () => { this.go('jticket', { booked: true }); this.say('Oʻrin band qilindi — chipta tayyor'); },
      wage: () => this.go('wage'),
      toPremium: () => this.root('home', { mode: 'premium', hi: 0 }),
      moreJobs: () => this.root('catalog', { cat: 2 }),
      dates: () => this.go('dates'), letter: () => this.go('letter'),
      seal: () => this.go('sealed', { sent: true }),
      doPay: () => { this.go('pticket', { paid: true, promo: null }); this.say('Toʻlov qabul qilindi — pul BirKun hisobida turadi'); },
      bookmark: () => this.say('Saqlanganlarga qoʻshildi'),
      calendar: () => this.say('Kalendarga qoʻshildi'), route: () => this.say('Xaritada yoʻnalish ochildi'),
      wallet: () => this.say('Chipta Wallet’ga qoʻshildi'), share: () => this.say('Havola nusxalandi'),
      restart: () => { this.root('splash', { onb: 0, opened: false, sent: false, paid: false, booked: false, mode: 'premium', hi: 0, sel: 'avi', job: 'non', cat: 0, letter: Component.LETTER, chat: [], chatSeen: 0, disp: [], promo: null, inv: '', delAsk: false }); },
      profile: () => this.root('profile'), settings: () => this.go('settings'), pedit: () => this.go('pedit'),
      chat: () => this.go('chat', { chatSeen: Date.now() }), disputes: () => this.go('disputes'), dnew: () => this.go('dnew', { dText: '', dReason: 0 }),
      history: () => this.go('history', { hTab: 0 }), cards: () => this.go('cards', { addOpen: false }), faq: () => this.go('faq'), promocode: () => this.go('promocode'),
      logout: () => { this.root('reg'); this.say('Hisobdan chiqdingiz'); },
      psave: () => { this.back(); this.say('Maʼlumotlar saqlandi'); },
      phone: () => this.say('Yangi raqamga 4 raqamli kod yuboriladi'),
      attach: () => this.say('Surat yoki chek biriktirish'), call: () => this.say('Kotibiyat: +998 71 200 04 12'),
      chatSend: () => this.sendChat(s.chatIn),
      addOpen: () => this.setState({ addOpen: true, cardNum: '', cardExp: '' }), addClose: () => this.setState({ addOpen: false }),
      addCard: () => { const d = s.cardNum.replace(/\D/g, ''); if (d.length < 16) return this.say('Karta raqami 16 ta raqam boʻlsin'); const brand = d.startsWith('9860') ? 'Humo' : d.startsWith('8600') || d.startsWith('5614') ? 'Uzcard' : 'Visa'; this.setState(st => ({ cards: [...st.cards, [brand, d.slice(-4)]], addOpen: false })); this.say(`${brand} •••• ${d.slice(-4)} qoʻshildi`); },
      devOut: () => this.say('Samarqanddagi brauzerdan chiqarildi'), terms: () => this.say('Shartlar sahifasi ochildi'),
      delAsk: () => this.setState({ delAsk: true }), delNo: () => this.setState({ delAsk: false }), delYes: () => { g.restart(); this.say('Akkaunt oʻchirildi'); },
      promoApply: () => { const c = s.promoIn.trim().toUpperCase(); if (!c) return; const SY0 = this.rs(); const list = (SY0.promos && SY0.promos.length) ? SY0.promos : [{ code:'YANGI-AZO', type:'chegirma', value:5, on:true }, { code:'BIRKUN-OSMON', type:'taklif', value:0, on:true }]; const p = list.find(x => x.code === c && x.on); if (!p) return this.say('Kod topilmadi yoki muddati tugagan'); if (p.type === 'chegirma') { this.setState({ promo: { code: c, value: p.value }, promoIn: '' }); this.say(`${c}: keyingi toʻlovga −${p.value}%`); } else { this.setState({ inv: c, promoIn: '' }); this.say('Taklif kodi qabul qilindi — yopiq eshiklar ochildi'); } },
      promoRm: () => this.setState({ promo: null, inv: '' }),
      holdStart: this.holdStart, holdEnd: this.holdEnd
    };
    const OPEN = 'perspective(300px) rotateY(-60deg)';
    const AMBER = { light:'radial-gradient(70% 60% at 50% 70%,#fff1cf,#f0b866 60%,#b36b2a)', leaf:'linear-gradient(90deg,#2c1f15,#3a2a1d 50%,#2a1d13)', ring:'rgba(228,182,115,.5)', glowC:'rgba(255,200,120,.45)', knob:'#e4b673', numOn:'#ffd896' };
    const GREEN = { light:'radial-gradient(70% 60% at 50% 70%,#effff4,#8fdcb0 60%,#1f7a4a)', leaf:'linear-gradient(90deg,#16231b,#1f3025 50%,#152019)', ring:'rgba(108,192,147,.55)', glowC:'rgba(120,220,160,.4)', knob:'#6cc093', numOn:'#a8ebc4' };
    const langs = ['Oʻzbekcha','Русский','English'].map((name, i) => { const on = i === s.lang; return { name, tf: on ? OPEN : 'none', glow: on ? '40px' : '0px', c: on ? '#ffd896' : '#a99a88', onClick: () => this.setState({ lang: i }) }; });
    const langCone = (s.lang * 108) + 'px';
    const mkDots = i => [0,1,2].map(k => ({ w: k === i ? '28px' : '12px', c: k === i ? '#e4b673' : 'rgba(241,231,216,.2)' }));
    const onbs = [
      { isDoors:true, bg:'linear-gradient(180deg,#0c0a09 0%,#15100c 49%,#090706 49.2%,#0f0b09 100%)', kicker:'I · ESHIK', title:'Ikki xil eshik: ishlab koʻring yoki ustadan oʻrganing.', text:'Ish kuni — oddiy kasbda bir kun ishlaysiz, kechqurun pulingiz kartangizda. Premium — noyob kasb, usta yonida bir kun, buning uchun siz toʻlaysiz.', cta:'KEYINGI' },
      { isEnv:true, bg:'radial-gradient(120% 60% at 50% 28%,#3d171a,#120a09 70%)', kicker:'II · XAT', title:'Premium eshikda — xat. Usta oʻzi tanlaydi.', text:'Ustaga nega aynan siz ekaningizni yozasiz. Xat muhrlanadi, ismingiz usta tanlamaguncha yashirin qoladi.', cta:'KEYINGI' },
      { isTicket:true, bg:'radial-gradient(100% 60% at 50% 28%,#1c2a20,#0f0b09 70%)', kicker:'III · CHIPTA', title:'Javob konvertda keladi. Yashil muhr — chiptangiz.', text:'Premiumda qabul qilinsangiz yoki ish kuniga yozilsangiz — chipta olasiz: vaqt, joy va usta.', cta:'BOSHLASH' }
    ];
    const ob = { isDoors:false, isEnv:false, isTicket:false, ...onbs[s.onb], dots: mkDots(s.onb) };
    const obDoors = ['I','II','1','III','2'].map((r, i) => { const T = (i === 2 || i === 4) ? GREEN : AMBER, on = i === 0 || i === 2; return { r, rad: T === GREEN ? '0' : '27px 27px 0 0', light:T.light, leaf:T.leaf, ring:T.ring, glowC:T.glowC, glow: on ? '36px' : '0px', tf: on ? OPEN : 'none', numC: on ? T.numOn : '#7d6c58' }; });
    const sms = [0,1,2,3].map(i => ({ d: s.code[i] || '', bg: i < s.code.length ? '#efe3cb' : '#1d1714', ring: i === s.code.length ? 'inset 0 0 0 1.5px #e4b673' : 'none' }));
    const keypad = ['1','2','3','4','5','6','7','8','9','','0','⌫'].map(k => ({ k, onClick: () => this.press(k) }));
    const form = [['ISM, FAMILIYA', s.name + ' Aliqulov'],['KASBINGIZ (MAXFIY)','Prokuratura, katta maslahatchi'],['SHAHAR','Toshkent'],['QAYSI HAYOTNI ORZU QILASIZ?','Osmon. Bolaligimdan beri.']].map(([k, v]) => ({ k, v }));
    // Home
    const prem = s.mode === 'premium', items = prem ? P : JS, hi = Math.min(s.hi, items.length - 1), T = prem ? AMBER : GREEN;
    const n = items.length, w = (331 - 8 * (n - 1)) / n;
    const homeDoors = items.map((e, i) => { const on = i === hi; return { r: e.r, rad: prem ? '40px 40px 0 0' : '0', light:T.light, leaf:T.leaf, ring:T.ring, glowC:T.glowC, knob:T.knob, glow: on ? '40px' : '0px', tf: on ? OPEN : 'none', numC: on ? T.numOn : '#7d6c58', onClick: () => this.setState({ hi: i }) }; });
    const cone = { left: (hi * (w + 8)) + 'px', w: (22 + w) + 'px', c: prem ? 'rgba(255,214,150,.5)' : 'rgba(150,230,180,.32)' };
    const it = items[hi];
    const F = prem
      ? { kick:`PREMIUM · ${it.prof} · ${it.apps} XAT`, kc:'#e4b673', title:it.title, meta:`${it.master} · ${it.date} · ${mln(it.price)}`, lIcon:'hourglass', lText:this.clock(s.t), lc:'#f6d9a8', ring:'rgba(228,182,115,.4)', cta:'TAQILLATISH', ctaBg:'#e4b673', ctaInk:'#1a120c', onClick: () => this.go('exp', { sel: it.k }) }
      : { kick:`ISH KUNI · ${it.prof} · ${it.free} OʻRIN`, kc:'#6cc093', title:it.title, meta:`${it.master} · ${it.date} · +${fmt(it.pay)} soʻm`, lIcon:'users', lText:`${it.free} / ${it.total} boʻsh`, lc:'#cfeedd', ring:'rgba(108,192,147,.45)', cta:'YOZILISH', ctaBg:'#1f7a4a', ctaInk:'#eef7f1', onClick: () => this.go('job', { job: it.k }) };
    const modes = [['premium','PREMIUM','siz toʻlaysiz'],['job','ISH KUNI','sizga toʻlanadi']].map(([k, nn, ss]) => { const on = s.mode === k, gr = k === 'job'; return { n: nn, s: ss, bg: on ? (gr ? '#1f7a4a' : '#e4b673') : 'transparent', ink: on ? (gr ? '#eef7f1' : '#1a120c') : (gr ? '#6cc093' : '#e4b673'), sub: on ? 'inherit' : '#a99a88', onClick: () => this.setState({ mode: k, hi: 0 }) }; });
    const modeRing = prem ? 'rgba(228,182,115,.3)' : 'rgba(108,192,147,.35)';
    const showEnv = !s.opened, showTicketRow = s.opened && (s.paid || s.booked);
    const ticketRow = s.paid ? { t: `Chipta: ${S0.title}`, s: `${S0.date.toUpperCase()} · ${S0.time}` } : { t: `Chipta: ${J0.title}`, s: `${J0.date.toUpperCase()} · ${J0.start}` };
    // Catalog
    const TP = { pc:'#e4b673', mc:'#e4b673', frame:'rgba(228,182,115,.45)', bbg:'rgba(12,10,9,.78)', bc:'#e4b673', badge:'PREMIUM', r1:'64px 64px 0 0', r2:'59px 59px 0 0', r1s:'36px 36px 0 0', r2s:'32px 32px 0 0' };
    const TJ = { pc:'#6cc093', mc:'#6cc093', frame:'rgba(108,192,147,.5)', bbg:'#1f7a4a', bc:'#eef7f1', badge:'ISH KUNI', r1:'3px', r2:'1px', r1s:'3px', r2s:'1px' };
    const pc = p => ({ ...TP, type:'p', prof:p.prof, rprof:'PREMIUM · ' + p.prof, title:p.title, master:p.master, money:mln(p.price), short:mln(p.price).replace(' soʻm',''), meta:`${p.apps} xat · ${p.date}`, ph:p.ph, slot:'app-p-' + p.k, tags:p.tags, val:p.price, comp:p.apps, onClick: () => this.go('exp', { sel: p.k }) });
    const jc = j => ({ ...TJ, type:'j', prof:j.prof, rprof:'ISH KUNI · ' + j.prof, title:j.title, master:j.master, money:'+' + fmt(j.pay) + ' soʻm', short:'+' + fmt(j.pay), meta:`${j.free} oʻrin boʻsh · ${j.date}`, ph:j.ph, slot:'app-j-' + j.k, tags:j.tags, val:j.pay, comp:j.total - j.free, onClick: () => this.go('job', { job: j.k }) });
    const all = []; for (let i = 0; i < Math.max(P.length, JS.length); i++) { if (P[i]) all.push(pc(P[i])); if (JS[i]) all.push(jc(JS[i])); }
    const catNames = ['Barchasi','Premium','Ish kuni','Osmon','Oshxona','Sahna'];
    const catalog = all.filter(e => s.cat === 0 || (s.cat === 1 && e.type === 'p') || (s.cat === 2 && e.type === 'j') || (s.cat > 2 && e.tags.includes(catNames[s.cat])));
    const cats = catNames.map((nn, i) => ({ n: nn, bg: i === s.cat ? '#e4b673' : 'transparent', ink: i === s.cat ? '#1a120c' : '#f1e7d8', onClick: () => this.setState({ cat: i }) }));
    const catCount = `${catalog.length} ESHIK · ${catNames[s.cat].toUpperCase()}`;
    // Results & filters
    const sortNames = ['Kam raqobat','Eng yangi eshiklar','Ish haqi: yuqorisidan'];
    let results = all.filter(e => e.tags.includes('Osmon') && (s.ftype === 0 || (s.ftype === 1 && e.type === 'p') || (s.ftype === 2 && e.type === 'j')));
    if (s.fsort === 0) results = [...results].sort((a, b) => a.comp - b.comp);
    if (s.fsort === 2) results = [...results].sort((a, b) => (b.type === 'j') - (a.type === 'j') || b.val - a.val);
    const fdates = [['JU','20'],['SHA','21'],['YA','22'],['DU','23'],['SE','24'],['CH','25']].map(([ww, d], i) => ({ w: ww, d, bg: i === s.fdate ? '#2b2016' : 'transparent', ink: i === s.fdate ? '#f3e9d6' : '#2b2016', dash: i === s.fdate ? 'rgba(243,233,214,.35)' : '#c9b48f', onClick: () => this.setState({ fdate: i }) }));
    const fcities = ['Toshkent','Samarqand','Rishton','Chorvoq'].map((nn, i) => ({ n: nn, bg: i === s.fcity ? '#2b2016' : 'transparent', ink: i === s.fcity ? '#f3e9d6' : '#2b2016', onClick: () => this.setState({ fcity: i }) }));
    const ftypes = [['Ikkalasi','hammasi'],['Premium','siz toʻlaysiz'],['Ish kuni','sizga toʻlanadi']].map(([nn, ss], i) => ({ n: nn, s: ss, bg: i === s.ftype ? '#2b2016' : 'transparent', ink: i === s.ftype ? '#f3e9d6' : '#2b2016', onClick: () => this.setState({ ftype: i }) }));
    const fsort = sortNames.map((nn, i) => ({ n: nn, dot: i === s.fsort ? '5px' : '0px', onClick: () => this.setState({ fsort: i }) }));
    // Job
    const stats2 = [['+' + Math.round(J0.pay / 1000) + 'K','SIZGA','#1f7a4a'],[`${J0.free} / ${J0.total}`,'BOʻSH OʻRIN','#1c1a17'],[`${J0.hours} soat`,'SMENA','#1c1a17']].map(([v, k, c], i) => ({ v, k, c, bl: i ? '2px dashed #cfc5b2' : 'none' }));
    const jfields = [['SANA',J0.dateFull],['YIGʻILISH',J0.start],['JOY',J0.place],['USTA',J0.mName],['KIYIM',J0.dress],['SMENA',J0.shift]].map(([k, v]) => ({ k, v }));
    const bonus = 40000, fee = Math.round((J0.pay + bonus) * 0.05);
    const receipt = [[`Ish haqi · ${J0.hours} soat`, fmt(J0.pay), '#2b2016'],['Usta bonusi','+' + fmt(bonus), '#1f7a4a'],['BirKun xizmati · 5%','−' + fmt(fee), '#8e1b17']].map(([k, v, c]) => ({ k, v, c }));
    const wageTotal = fmt(J0.pay + bonus - fee) + ' soʻm';
    // Premium
    const stats = [[String(S0.apps),'XAT'],['1','OʻRIN'],[(100 / S0.apps).toFixed(2).replace('.', ',') + '%','IMKON']].map(([v, k], i) => ({ v, k, bl: i ? '2px dashed #cfc5b2' : 'none' }));
    const di = Math.min(s.date, 2), notes = [S0.apps, Math.round(S0.apps * .38), Math.round(S0.apps * .15)];
    const dates = S0.dts.map(([d, m, ww], i) => { const on = i === di; return { d, m, w: ww, time: `${S0.time} — ${S0.end}`, note: `${notes[i]} xat · 1 oʻrin`, bg: on ? '#efe3cb' : 'transparent', ink: on ? '#1c1a17' : '#f1e7d8', ring: on ? 'none' : 'inset 0 0 0 1px rgba(228,182,115,.35)', dash: on ? '#cfc5b2' : 'rgba(228,182,115,.35)', icon: on ? 'check' : 'plus', onClick: () => this.setState({ date: i }) }; });
    const dSel = S0.dts[di], dateShort = `${dSel[3]}, ${+dSel[0]}-${dSel[1].toLowerCase()}`;
    const track = [['Muhrlandi','12.XI · 09:41','done'],['Ustaga yetkazildi','12.XI · 09:42','done'],['Usta oʻqiydi','tanlov 19.XI gacha','now'],['Javob konverti','20.XI gacha','todo']]
      .map(([nn, tt, st], i, a) => ({ n: nn, t: tt, dot: st === 'done' ? '#e4b673' : st === 'now' ? '#f3d6b0' : 'rgba(241,231,216,.18)', halo: st === 'now' ? '5px' : '0px', c: st === 'todo' ? '#9c8572' : '#f1e7d8', line: i === a.length - 1 ? 'transparent' : (st === 'done' ? '#e4b673' : 'rgba(241,231,216,.15)') }));
    // Mail
    const PAPER = 'linear-gradient(170deg,#f3e9d6,#e3d2b2)', FLAP = 'linear-gradient(180deg,#e9dbc0,#d3bf99)';
    const base = { seal:false, stamp:false, wait:false, bg:PAPER, ink:'#2b2016', flap:FLAP, flapOp:.35, ring:'none' };
    const pk = k => P.find(p => p.k === k);
    const received = [
      s.opened
        ? { ...base, tag:'OCHILGAN', tagC:'#1f7a4a', from:S0.master, meta:`${S0.prof[0] + S0.prof.slice(1).toLowerCase()} · ${S0.r} · bugun 08:12`, stamp:true, stampT:'QABUL', sc:'#1f7a4a', onClick: () => this.go('verdict', { verdict: 'ok' }) }
        : { ...base, tag:'YANGI · OCHILMAGAN', tagC:'#8e1b17', from:S0.master, meta:`${S0.prof[0] + S0.prof.slice(1).toLowerCase()} · ${S0.r} · bugun 08:12`, seal:true, flapOp:1, ring:'0 10px 20px -10px rgba(0,0,0,.7)', onClick: () => this.go('reply', { hold: 0 }) },
      ...(s.sel !== 'ork' ? [{ ...base, tag:'OCHILGAN', tagC:'#1f7a4a', from:'Maestro Kamola Ergasheva', meta:'Dirijyorlik · III · 4-noy', stamp:true, stampT:'QABUL', sc:'#1f7a4a', onClick: () => this.go('verdict', { verdict: 'ok', sel: 'ork', opened: true }) }] : []),
      ...(s.sel !== 'atr' ? [{ ...base, tag:'OCHILGAN', tagC:'#b3261e', from:'Parfyumer Leyla Hamidova', meta:'Parfyumeriya · IV · 28-okt', stamp:true, stampT:'RAD', sc:'#b3261e', onClick: () => this.go('verdict', { verdict: 'no', rejBy: 'atr' }) }] : [])
    ];
    const waitItem = (p) => ({ ...base, tag:'YUBORILGAN · USTA OʻQIMOQDA', tagC:'#e4b673', from:p.master, meta:`${p.prof[0] + p.prof.slice(1).toLowerCase()} · ${p.r} · javob 19-noy`, wait:true, bg:'#17110e', ink:'#f1e7d8', flap:'rgba(228,182,115,.08)', flapOp:1, ring:'inset 0 0 0 1px rgba(228,182,115,.3)', onClick: () => this.go('sealed') });
    const sentList = [...(s.sent && !s.opened ? [waitItem(S0)] : []), ...(s.sel !== 'osh' ? [waitItem(pk('osh'))] : [])];
    const mail = s.mailTab === 0 ? received : sentList;
    const mailTabs = [`Kelgan · ${received.length}`, `Yuborilgan · ${sentList.length}`].map((nn, i) => ({ n: nn, bg: i === s.mailTab ? '#e4b673' : 'transparent', ink: i === s.mailTab ? '#1a120c' : '#a99a88', onClick: () => this.setState({ mailTab: i }) }));
    // Verdict
    const R = pk(s.rejBy || 'atr');
    const V = s.verdict === 'no'
      ? { bg:'radial-gradient(100% 50% at 50% 30%,#3d171a,#120809 75%)', sc:'#b3261e', stamp:'RAD', stamp2:'ETILDI', body:'xatingiz samimiy edi, lekin bu safar oʻrinni bu ishni koʻproq vaqt orzu qilgan odamga berdim. Bu “yoʻq” emas — “hali emas”. Keyingi xatingizni birinchilardan oʻqiyman.', sign:R.sign, signSub:R.signSub, note:'Keyingi xatingizga ustuvorlik muhri qoʻyildi. Hech narsa toʻlamaysiz.', cta:'BOSHQA ESHIKLAR', btnBg:'transparent', btnInk:'#f6d9a8', btnRing:'inset 0 0 0 1px #e4b673', onClick: () => this.root('catalog', { cat: 0 }) }
      : { bg:'radial-gradient(100% 50% at 50% 30%,#163222,#0c100d 75%)', sc:'#1f7a4a', stamp:'QABUL', stamp2:'QILINDI', body:`xatingizni uch marta oʻqidim. Sizda bu ish uchun eng kerakli narsa bor — qiziqish va sabr. ${dateShort}, soat ${S0.time} da sizni kutaman. Qulay kiyim va ochiq yurak bilan keling.`, sign:S0.sign, signSub:S0.signSub, note:s.paid ? 'Toʻlangan. Chiptangiz tayyor.' : 'Chipta toʻlovdan soʻng beriladi. Pul kun oʻtgach ustaga oʻtadi.', cta:s.paid ? 'CHIPTANI KOʻRISH' : 'TOʻLOVGA OʻTISH', btnBg:'#1f7a4a', btnInk:'#f1f7f2', btnRing:'none', onClick: () => s.paid ? this.go('pticket') : this.go('pay') };
    // Pay & ticket
    const disc = s.promo ? Math.round(S0.price * s.promo.value / 100) : 0;
    const invoice = [['Bir kunlik tajriba', fmt(S0.price - 300000)],['Sugʻurta va forma','300 000'], ...(disc ? [[`Promo ${s.promo.code} · −${s.promo.value}%`, '−' + fmt(disc)]] : [])].map(([k, v]) => ({ k, v }));
    if (disc) S.priceTxt = fmt(S0.price - disc) + ' soʻm';
    const cardNum = (n, num) => n === 'Click' ? '+998 90 ••• •• 12' : '•••• ' + num;
    const pays = s.cards.map(([nn, num], i) => ({ icon: nn === 'Click' ? 'smartphone' : 'credit-card', n: nn, s: nn === 'Click' ? 'telefon' : '•••• ' + num, dot: i === s.pay ? '5px' : '0px', onClick: () => this.setState({ pay: i }) }));
    const payLabel = `${fmt(S0.price - disc)} SOʻM TOʻLASH`;
    const tfields = [['SANA', dateShort],['YIGʻILISH', S0.time],['JOY', S0.place],['USTA', S0.short],['KIYIM', S0.dress],['OʻRIN','1 / 1']].map(([k, v]) => ({ k, v }));
    const N = 11, fin = (r, c) => { const f = (r0, c0) => r >= r0 && r < r0 + 3 && c >= c0 && c < c0 + 3; return f(0, 0) || f(0, 8) || f(8, 0); };
    const qr = []; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) qr.push({ c: (fin(r, c) || (r * 7 + c * 13 + r * c) % 5 < 2) ? '#1c1a17' : 'transparent' });
    // Chrome
    // Profile & support
    const SY = this.rs(), dOv = SY.disp || {};
    const adminMsgs = (SY.chat || []).map(m => ({ f:'a', t:m.t, time:m.time, ts:m.ts }));
    const allChat = [{ f:'a', t:`Assalomu alaykum, ${s.name}! Bu — BirKun kotibiyati. Xat, toʻlov, smena yoki boshqa savol boʻlsa, shu yerga yozing.`, time:'08:00', ts:0 }, ...s.chat, ...adminMsgs].sort((a, b) => a.ts - b.ts);
    const unread = adminMsgs.filter(m => m.ts > s.chatSeen).length;
    const chat = allChat.map(m => m.f === 'u' ? { t:m.t, al:'flex-end', bg:'rgba(228,182,115,.18)', c:'#f1e7d8', rad:'14px 14px 4px 14px', meta: m.time + ' · siz' } : { t:m.t, al:'flex-start', bg:'#f3e9d6', c:'#2b2016', rad:'14px 14px 14px 4px', meta: m.time + ' · kotibiyat' });
    const quick = ['Xatim qayerda?','Pulni qaytarish','Sanani koʻchirish','Ish haqi kelmadi'].map(n => ({ n, go: () => this.sendChat(n) }));
    const DST = { yangi:['YUBORILDI','#e4b673'], korib:['KOʻRILMOQDA','#9fb4d8'], qaytarildi:['QAYTARILDI','#6cc093'], qisman:['QISMAN QAYTARILDI','#6cc093'], kochirildi:['KOʻCHIRILDI','#6cc093'], tolandi:['TOʻLANDI','#6cc093'], rad:['RAD ETILDI','#e07a6e'], bekor:['BEKOR QILINDI','#7d6c58'] };
    const myD = [...s.disp.map(d => ({ ...d, ...(dOv[d.id] || {}) })).reverse(), { id:'N-0388', title:'Barista: ertalabki smena', kind:'Ish haqi xato', amount:42000, date:'27-okt', st:'tolandi', text:'Bir soat qoʻshimcha ishladim, hisobga kirmagan.', log:[['27-okt 15:10','Soʻrov yuborildi'],['27-okt 18:40','Farq toʻlandi · 42 000 soʻm']], demo:true }];
    const dDecor = d => { const [sn, sc] = DST[d.st] || DST.yangi; return { ...d, sn, sc, kindUp: d.kind.toUpperCase(), amt: fmt(d.amount) + ' soʻm' }; };
    const disps = myD.map(d => ({ ...dDecor(d), go: () => this.go('dview', { dvId: d.id }) }));
    const activeD = myD.filter(d => d.st === 'yangi' || d.st === 'korib').length;
    const dSteps = [['1','Ariza yozasiz'],['2','Kotibiyat 24 soatda koʻradi'],['3','Pul 1–3 kunda kartada']].map(([n, t]) => ({ n, t }));
    const orders = [
      ...(s.paid ? [{ k:S0.k, title:S0.title, meta:`Premium · ${dateShort}`, amount:S0.price - disc, payId:'T-LIVE' }] : []),
      ...(s.booked ? [{ k:J0.k, title:J0.title, meta:`Ish kuni · ${J0.date}`, amount:J0.pay, payId:'' }] : []),
      { k:'kofe', title:'Barista: ertalabki smena', meta:'Ish kuni · 25-okt', amount:247000, payId:'' },
      { k:'non', title:'Tandirda tonggi non', meta:'Ish kuni · 18-okt', amount:304000, payId:'' }
    ];
    const oi = Math.min(s.dOrder, orders.length - 1);
    const dOrders = orders.map((o, i) => ({ title:o.title, meta:`${o.meta} · ${fmt(o.amount)} soʻm`, dot: i === oi ? '5px' : '0px', go: () => this.setState({ dOrder: i }) }));
    const REAS = ['Pulni qaytarish','Sanani koʻchirish','Ish haqi xato','Usta / sifat','Boshqa'];
    const dReasons = REAS.map((n, i) => ({ n, bg: i === s.dReason ? '#2b2016' : 'transparent', ink: i === s.dReason ? '#f3e9d6' : '#2b2016', go: () => this.setState({ dReason: i }) }));
    const canSend = s.dText.trim().length > 3;
    g.dsend = () => { if (!canSend) return this.say('Nima boʻlganini qisqacha yozing'); const o = orders[oi], id = 'N-LIVE' + (s.disp.length + 1), tm = this.hm(); this.setState(st => ({ disp: [...st.disp, { id, k:o.k, title:o.title, kind:REAS[st.dReason], amount:o.amount, payId:o.payId, text:st.dText.trim(), date:'12-noy', st:'yangi', ts:Date.now(), log:[[`12-noy ${tm}`, 'Soʻrov yuborildi']] }], dText:'', dvId:id, screen:'dview', hist:[...st.hist.filter(h => h !== 'dnew'), 'disputes'].slice(-30) })); this.say('Soʻrov yuborildi — kotibiyat 24 soatda javob beradi'); };
    const dv0 = myD.find(d => d.id === s.dvId) || myD[0], dvx = dDecor(dv0), dvOpen = (dv0.st === 'yangi' || dv0.st === 'korib') && !dv0.demo;
    const DV = { ...dvx, bg: dvx.sc === '#6cc093' ? 'radial-gradient(100% 80% at 80% 0%,#163222,#0f0b09)' : dvx.sc === '#e07a6e' ? 'radial-gradient(100% 80% at 80% 0%,#3d171a,#0f0b09)' : 'radial-gradient(100% 80% at 80% 0%,#2a1d13,#0f0b09)', log: (dv0.log || []).map(([d, t], i, a) => ({ d, t, c: i === a.length - 1 ? dvx.sc : '#4d4237' })), canCancel: dvOpen,
      cancel: () => { this.setState(st => ({ disp: st.disp.map(x => x.id !== dv0.id ? x : { ...x, st:'bekor', log:[...x.log, [`12-noy ${this.hm()}`, 'Siz soʻrovni bekor qildingiz']] }) })); this.say('Soʻrov bekor qilindi'); } };
    const hist = s.hTab === 0 ? [
      ...(s.paid ? [{ icon:'ticket', tc:'#e4b673', ib:'rgba(228,182,115,.12)', kick:'PREMIUM · FAOL CHIPTA', title:S0.title, meta:`${dateShort} · ${S0.time}`, amt:'', ac:'#e4b673', op:'1', go: () => this.go('pticket') }] : []),
      ...(s.booked ? [{ icon:'ticket', tc:'#6cc093', ib:'rgba(108,192,147,.12)', kick:'ISH KUNI · FAOL CHIPTA', title:J0.title, meta:`${J0.date} · ${J0.start}`, amt:'', ac:'#6cc093', op:'1', go: () => this.go('jticket') }] : []),
      ...(s.sent && !s.paid ? [{ icon:'mail', tc:'#e4b673', ib:'rgba(228,182,115,.12)', kick:'XAT · USTA OʻQIMOQDA', title:S0.title, meta:'Javob konvertda keladi', amt:'', ac:'#e4b673', op:'1', go: () => this.root('mail') }] : []),
      { icon:'ticket-check', tc:'#7d6c58', ib:'rgba(241,231,216,.05)', kick:'ISH KUNI · ISHLATILGAN', title:'Barista: ertalabki smena', meta:'25-okt · 07:00', amt:'', ac:'#7d6c58', op:'.6', go: () => this.say('Bu chipta ishlatilgan') },
      { icon:'ticket-check', tc:'#7d6c58', ib:'rgba(241,231,216,.05)', kick:'ISH KUNI · ISHLATILGAN', title:'Tandirda tonggi non', meta:'18-okt · 05:00', amt:'', ac:'#7d6c58', op:'.6', go: () => this.say('Bu chipta ishlatilgan') }
    ] : orders.map((o, i) => { const isP = o.payId === 'T-LIVE', pend = !isP && i === (s.paid ? 1 : 0) && s.booked; return { icon: isP ? 'credit-card' : 'banknote', tc: isP ? '#e4b673' : '#6cc093', ib: isP ? 'rgba(228,182,115,.12)' : 'rgba(108,192,147,.12)', kick: isP ? 'PREMIUM · TOʻLANDI' : pend ? 'ISH HAQI · SMENADAN KEYIN' : 'ISH HAQI · KARTAGA TUSHDI', title:o.title, meta:o.meta.split(' · ')[1] + ' · ' + cardNum(...s.cards[isP ? s.pay : s.payout] || ['Uzcard','4127']), amt: (isP ? '−' : '+') + fmt(o.amount), ac: isP ? '#e4b673' : '#6cc093', op:'1', go: () => this.go('dnew', { dOrder:i, dText:'', dReason: isP ? 0 : 2 }) }; });
    const hTabs = ['CHIPTALAR','TOʻLOVLAR'].map((n, i) => ({ n, bg: i === s.hTab ? '#e4b673' : 'transparent', ink: i === s.hTab ? '#1a120c' : '#a99a88', go: () => this.setState({ hTab:i }) }));
    const cardsV = s.cards.map(([nn, num], i) => ({ brand: nn.toUpperCase(), num: cardNum(nn, num), main: i === s.pay, bg: nn === 'Humo' ? 'linear-gradient(135deg,#1d2a24,#0f1713)' : nn === 'Click' ? 'linear-gradient(135deg,#1b2233,#0e121c)' : 'linear-gradient(135deg,#2c2016,#140e0a)', ring: i === s.pay ? 'inset 0 0 0 1.5px #e4b673' : 'inset 0 0 0 1px rgba(241,231,216,.1)', go: () => { this.setState({ pay:i }); this.say(`${nn} asosiy karta qilindi`); } }));
    const payoutV = s.cards.map(([nn, num], i) => ({ nn, i, n:`${nn} ${cardNum(nn, num)}` })).filter(c => c.nn !== 'Click').map(c => ({ n:c.n, dot: c.i === s.payout ? '5px' : '0px', go: () => this.setState({ payout:c.i }) }));
    const tg = (on, go, n, sub) => ({ n, s: sub, go, bg: on ? '#e4b673' : '#2a221c', x: on ? '20px' : '2px', kc: on ? '#1a120c' : '#7d6c58' });
    const setN = k => () => this.setState(st => ({ notif:{ ...st.notif, [k]: !st.notif[k] } })), setP = k => () => this.setState(st => ({ priv:{ ...st.priv, [k]: !st.priv[k] } }));
    const sGroups = [
      { k:'BILDIRISHNOMALAR', items:[tg(s.notif.reply, setN('reply'), 'Usta javobi va xatlar', 'Konvert kelganda darhol'), tg(s.notif.shift, setN('shift'), 'Smena eslatmasi', 'Bir kun oldin va 2 soat oldin'), tg(s.notif.fresh, setN('fresh'), 'Yangi eshiklar', 'Siz qiziqqan yoʻnalishlarda'), tg(s.notif.sms, setN('sms'), 'SMS orqali ham', 'Internet boʻlmasa ham yetib boradi')] },
      { k:'MAXFIYLIK VA XAVFSIZLIK', items:[tg(s.priv.hide, setP('hide'), 'Ismimni xatda yashirish', 'Usta tanlamaguncha'), tg(s.priv.show, setP('show'), 'Profilim ustalarga koʻrinsin', 'Faqat ism va “oʻzim haqimda”'), tg(s.priv.face, setP('face'), 'Face ID bilan kirish', 'Toʻlovlarni ham tasdiqlaydi')] }
    ];
    const LN = ['Oʻzbekcha','Русский','English'];
    const sLangs = LN.map((n, i) => ({ n, bg: i === s.lang ? '#e4b673' : 'transparent', ink: i === s.lang ? '#1a120c' : '#a99a88', go: () => this.setState({ lang:i }) }));
    const FAQ = [
      ['Xatim qachon koʻrib chiqiladi?','Avval kotibiyat 24 soat ichida oʻqiydi, keyin usta. Javob odatda 3–7 kunda konvertda keladi.'],
      ['Rad etilsam pul qaytadimi?','Premiumda pul faqat qabul qilingandan keyin olinadi. Rad etilsangiz, hech narsa toʻlamaysiz.'],
      ['Kunni boshqa sanaga koʻchirsa boʻladimi?','Ha, 72 soat oldin — bepul. Undan kech boʻlsa, “Nizo va qaytarish” boʻlimidan ariza yozing.'],
      ['Ish haqi qachon tushadi?','Smena yopilib, usta tasdiqlagach — odatda shu kuni kechqurun. Ish haqidan 5% xizmat haqi ushlanadi.'],
      ['Usta kelmasa yoki kun bekor boʻlsa?','Pul toʻliq qaytariladi va keyingi xatingizga ustuvorlik muhri qoʻyiladi.'],
      ['Maʼlumotlarimni kim koʻradi?','Telefon va lavozim faqat kotibiyatga koʻrinadi. Ustaga faqat ismingiz va xatingiz boradi.']
    ];
    const faq = FAQ.map(([q, a], i) => ({ q, a, open: i === s.faqOpen, rot: i === s.faqOpen ? 'rotate(180deg)' : 'none', go: () => this.setState({ faqOpen: i === s.faqOpen ? -1 : i }) }));
    const PR = { has: !!(s.promo || s.inv), code: s.promo ? s.promo.code : s.inv, sub: s.promo ? `Keyingi Premium toʻloviga −${s.promo.value}%` : 'Taklif kodi · yopiq eshiklar ochiq' };
    const ini = s.name.trim().split(/\s+/).map(w => w[0] || '').join('').slice(0, 2).toUpperCase() || 'B';
    const lastAdmin = adminMsgs[adminMsgs.length - 1];
    const lastMsg = allChat[allChat.length - 1];
    const badges = [...(s.sent || s.paid ? [{ n:'PREMIUM', c:'#e4b673' }] : []), ...(s.booked ? [{ n:'ISH KUNI', c:'#6cc093' }] : [])];
    const mkIt = (icon, n, sub, go, b) => ({ icon, n, sub, go, badge: String(b || 0), hasBadge: (b || 0) > 0 });
    const PF = { ini, city: s.city.toUpperCase(), badges: badges.length ? badges : [{ n:'AʼZO', c:'#a99a88' }],
      stats: [{ v: String(2 + (s.sent ? 1 : 0)), k:'XAT', c:'#f1e7d8', go: g.mailTab }, { v: String(2 + (s.paid ? 1 : 0) + (s.booked ? 1 : 0)), k:'CHIPTA', c:'#f1e7d8', go: g.history }, { v:'551 000', k:'ISHLADI', c:'#6cc093', go: () => this.go('history', { hTab:1 }) }],
      hasAlert: unread > 0, alertT: lastAdmin ? lastAdmin.t : '',
      groups: [
        { k:'MENING', items:[mkIt('ticket','Chiptalar va tarix', `${2 + (s.paid ? 1 : 0) + (s.booked ? 1 : 0)} chipta · ${orders.length} toʻlov`, g.history), mkIt('credit-card','Toʻlov usullari', `${(s.cards[s.pay] || ['Uzcard'])[0]} ${cardNum(...(s.cards[s.pay] || ['Uzcard','4127']))} · asosiy`, g.cards), mkIt('ticket-percent','Promo va taklif kodi', PR.has ? `${PR.code} · faol` : 'Kod kiritish', g.promocode)] },
        { k:'KOTIBIYAT', items:[mkIt('message-circle','Kotibiyat bilan yozishish', lastMsg.t, g.chat, unread), mkIt('scale','Nizo va qaytarish', activeD ? `${activeD} ta faol soʻrov` : 'Pul, sana yoki smena muammosi', g.disputes), mkIt('circle-help','Savol-javob','Eng koʻp soʻraladigan savollar', g.faq)] },
        { k:'SOZLAMALAR', items:[mkIt('user','Shaxsiy maʼlumotlar', `${s.name} · +998 90 412 04 12`, g.pedit), mkIt('bell','Bildirishnomalar va til', `${LN[s.lang]} · ${Object.values(s.notif).filter(Boolean).length} ta yoqilgan`, g.settings), mkIt('shield-check','Maxfiylik va xavfsizlik', s.priv.face ? 'Face ID yoqilgan' : 'Face ID oʻchiq', g.settings)] }
      ] };
    const pCities = ['Toshkent','Samarqand','Buxoro','Fargʻona','Namangan'].map(n => ({ n, bg: n === s.city ? '#2b2016' : 'transparent', ink: n === s.city ? '#f3e9d6' : '#2b2016', go: () => this.setState({ city:n }) }));
    const myCode = 'DOST-' + (s.name.trim().split(/\s+/)[0] || 'AZO').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 8);
    const tabScreens = { home:0, catalog:1, mail:2, profile:4 };
    const showTabs = s.screen in tabScreens;
    const tabs = [['door-open','Bugun','home'],['layout-grid','Katalog','catalog'],['mail','Xatlar','mail'],['ticket','Chipta',ticketScreen],['user','Profil','profile']].map(([icon, label, sc], i) => ({ icon, label, c: i === tabScreens[s.screen] ? '#e4b673' : '#7d6c58', bd: (i === 2 && !s.opened) || (i === 4 && unread > 0) ? 1 : 0, onClick: () => this.root(sc) }));
    const idx = [['01','Splash','splash'],['02','Til','lang'],['03','Onboarding','onb'],['06','Roʻyxatdan oʻtish','reg'],['07','SMS kod','sms'],['08','Anketa','form'],['10','Bugun','home'],['20','Katalog','catalog'],['21','Qidiruv natijalari','results'],['22','Filtr','filters'],['31','Ish kuni — tafsilot','job'],['32','Ish kuni — chipta','jticket'],['33','Ish kuni — ish haqi','wage'],['30','Premium — tajriba','exp'],['34','Sana tanlash','dates'],['35','Ustaga xat','letter'],['36','Xat muhrlandi','sealed'],['40','Pochta','mail'],['41','Javob keldi','reply'],['42','Usta javobi','verdict'],['44','Toʻlov','pay'],['45','Premium chipta','pticket'],['50','Profil','profile'],['51','Shaxsiy maʼlumotlar','pedit'],['52','Kotibiyat chat','chat'],['53','Nizo va qaytarish','disputes'],['54','Yangi soʻrov','dnew'],['55','Soʻrov holati','dview'],['56','Chiptalar va tarix','history'],['57','Toʻlov usullari','cards'],['58','Sozlamalar','settings'],['59','Savol-javob','faq'],['60','Promo-kod','promocode']];
    const index = idx.map(([no, nn, sc]) => { const on = s.screen === sc; return { no, n: nn, bg: on ? 'rgba(228,182,115,.12)' : 'transparent', c: on ? '#f1e7d8' : '#a99a88', nc: on ? '#e4b673' : '#7d6c58', go: () => this.root(sc) }; });
    const sbC = s.screen === 'filters' ? '#7d6c58' : '#f1e7d8';
    return {
      showIndex: this.props.showIndex ?? true, userName: s.name,
      onName: e => this.setState({ name: e.target.value }), onLetter: e => this.setState({ letter: e.target.value }),
      is, g, S, J, langs, langCone, ob, obDoors, sms, keypad, form,
      modes, modeRing, homeDoors, cone, F, showEnv, showTicketRow, ticketRow, unreadOp: s.opened ? 0 : 1,
      cats, catalog, catCount, results, resTitle: `${results.length} eshik topildi`, noResults: results.length === 0, sortName: sortNames[s.fsort],
      fdates, fcities, ftypes, fsort, applyLabel: `${results.length} ESHIKNI KOʻRSATISH`,
      stats2, jfields, receipt, wageTotal, stats, dates, dateShort, letter: s.letter, letterCount: s.letter.length, track,
      mail, mailTabs, holdOffset: String(377 * (1 - s.hold)), holdScale: String(1 - s.hold * 0.08), V,
      invoice, pays, payLabel, tfields, qr, pStamp: s.paid ? 'TOʻLANDI' : 'QABUL',
      showTabs, tabs, index, sbC, hasToast: !!s.toast, toast: s.toast,
      PF, pCities, about: s.about, onAbout: e => this.setState({ about: e.target.value }),
      chat, quick, chatIn: s.chatIn, onChatIn: e => this.setState({ chatIn: e.target.value }), onChatKey: e => { if (e.key === 'Enter') this.sendChat(s.chatIn); },
      dSteps, disps, dOrders, dReasons, dNo: String(s.disp.length + 1).padStart(2, '0'), dText: s.dText, onDText: e => this.setState({ dText: e.target.value }), dBtn: canSend ? { bg:'#e4b673', c:'#1a120c' } : { bg:'#2a221c', c:'#7d6c58' }, DV,
      hist, hTabs, hHint: s.hTab === 1 ? 'Muammo boʻlsa — toʻlovni bosing, ariza tayyor holda ochiladi.' : 'Faol chiptani bosing — darvozada koʻrsatasiz.',
      cardsV, payoutV, addOpenV: s.addOpen, addClosed: !s.addOpen, cardNum: s.cardNum, cardExp: s.cardExp,
      onCardNum: e => this.setState({ cardNum: e.target.value.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ') }), onCardExp: e => this.setState({ cardExp: e.target.value.replace(/[^\d/]/g, '').slice(0, 5) }),
      sLangs, sGroups, delAsk: s.delAsk, faq, PR, promoIn: s.promoIn, onPromoIn: e => this.setState({ promoIn: e.target.value.toUpperCase() }), myCode
    };
  }
  clock(t) { const p = n => String(n).padStart(2, '0'); return p(Math.floor(t / 3600)) + ':' + p(Math.floor(t % 3600 / 60)) + ':' + p(t % 60); }
}
