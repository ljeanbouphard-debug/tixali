/* Tixali app — front-end engine (demo data; backend + Stripe Connect plug in at launch) */
const CATS = ["concerts","gospel","festivals","conferences","sports","workshops","parties"];
const CAT_STYLE = {
  concerts:{bg:"linear-gradient(135deg,#2B4A8F,#16264E)",glyph:"♪"},
  gospel:{bg:"linear-gradient(135deg,#B96A1B,#8A4B0F)",glyph:"♫"},
  festivals:{bg:"linear-gradient(135deg,#7C3AED,#4C1D95)",glyph:"★"},
  conferences:{bg:"linear-gradient(135deg,#0E7490,#164E63)",glyph:"◆"},
  sports:{bg:"linear-gradient(135deg,#15803D,#14532D)",glyph:"●"},
  workshops:{bg:"linear-gradient(135deg,#BE185D,#831843)",glyph:"✎"},
  parties:{bg:"linear-gradient(135deg,#DB2777,#9D174D)",glyph:"♪"}
};
const DEMO_EVENTS = [
 { id:"ev1", demo:true, cat:"gospel", title:"Gospel Night Live — Philadelphia", organizer:"Grace Community Church",
   date:"2027-01-16", time:"19:00", venue:"Grace Community Church", city:"Philadelphia, PA",
   desc:{en:"An evening of worship and praise with local gospel choirs and guest ministers. Doors open one hour before the service.",
         fr:"Une soirée de louange et d'adoration avec des chorales gospel locales et des ministres invités. Ouverture des portes une heure avant.",
         ht:"Yon sware adorasyon ak lwanj ak koral gospel lokal ak minis envite. Pòt yo louvri yon èdtan anvan.",
         es:"Una noche de adoración y alabanza con coros de gospel locales y ministros invitados. Las puertas abren una hora antes."},
   tiers:[{name:{en:"General Admission",fr:"Admission générale",ht:"Admisyon Jeneral",es:"Admisión general"},price:25,qty:180},
          {name:{en:"Reserved Seating",fr:"Places réservées",ht:"Plas Rezève",es:"Asientos reservados"},price:45,qty:60}]},
 { id:"ev2", demo:true, cat:"concerts", title:"Kompa Night — Brooklyn", organizer:"Haiti Live Events",
   date:"2027-02-06", time:"20:00", venue:"Brooklyn Expo Center", city:"Brooklyn, NY",
   desc:{en:"A full night of kompa with a live band and DJ sets between acts. Food and drinks available on site.",
         fr:"Une nuit entière de kompa avec un groupe live et des DJ entre les prestations. Restauration et boissons sur place.",
         ht:"Yon sware kompa konplè ak yon gwoup live ak DJ ant prezantasyon yo. Manje ak bwason disponib sou plas.",
         es:"Una noche completa de kompa con banda en vivo y DJ entre actuaciones. Comida y bebidas disponibles en el lugar."},
   tiers:[{name:{en:"General Admission",fr:"Admission générale",ht:"Admisyon Jeneral",es:"Admisión general"},price:40,qty:300},
          {name:{en:"VIP",fr:"VIP",ht:"VIP",es:"VIP"},price:85,qty:80}]},
 { id:"ev3", demo:true, cat:"conferences", title:"Small Business Summit 2027", organizer:"KayWeb Studio",
   date:"2027-02-20", time:"09:00", venue:"Pennsylvania Convention Center", city:"Philadelphia, PA",
   desc:{en:"One day of practical talks for small business owners: marketing, money, and growing online. Lunch included.",
         fr:"Une journée de conférences pratiques pour les petites entreprises : marketing, finances et croissance en ligne. Déjeuner inclus.",
         ht:"Yon jounen konferans pratik pou pwopriyetè ti biznis: maketing, lajan, ak grandi sou entènèt. Manje midi ladan l.",
         es:"Un día de charlas prácticas para pequeños negocios: marketing, finanzas y crecimiento en línea. Almuerzo incluido."},
   tiers:[{name:{en:"Standard",fr:"Standard",ht:"Estanda",es:"Estándar"},price:15,qty:150},
          {name:{en:"Premium (front rows + recordings)",fr:"Premium (premiers rangs + enregistrements)",ht:"Premium (premye ranje + anrejistreman)",es:"Premium (primeras filas + grabaciones)"},price:49,qty:40}]},
 { id:"ev4", demo:true, cat:"gospel", title:"New Year Worship & Thanksgiving Service", organizer:"Haitian Salem Baptist Church",
   date:"2027-01-01", time:"18:30", venue:"Haitian Salem Baptist Church", city:"Philadelphia, PA",
   desc:{en:"Start the year in worship and thanksgiving. Free entry — reserve your seat so we can plan seating for everyone.",
         fr:"Commencez l'année dans l'adoration et l'action de grâce. Entrée gratuite — réservez votre place pour nous aider à organiser les sièges.",
         ht:"Kòmanse ane a nan adorasyon ak aksyon de gras. Antre gratis — rezève plas ou pou n ka òganize chèz pou tout moun.",
         es:"Comienza el año en adoración y acción de gracias. Entrada gratuita: reserva tu asiento para ayudarnos a organizar los lugares."},
   tiers:[{name:{en:"Free Seat Reservation",fr:"Réservation de place gratuite",ht:"Rezèvasyon Plas Gratis",es:"Reserva de asiento gratis"},price:0,qty:220}]},
 { id:"ev5", demo:true, cat:"festivals", title:"Caribbean Food & Culture Festival", organizer:"Island Taste Collective",
   date:"2027-03-13", time:"12:00", venue:"Fair Park Grounds", city:"Miami, FL",
   desc:{en:"Taste dishes from across the Caribbean, with live music, local vendors and a kids' zone. Rain or shine.",
         fr:"Goûtez des plats de toute la Caraïbe, avec musique live, vendeurs locaux et un espace enfants. Beau temps ou pluie.",
         ht:"Goute pla ki soti nan tout Karayib la, ak mizik live, vandè lokal ak yon zòn pou timoun. Lapli kou solèy.",
         es:"Prueba platos de todo el Caribe, con música en vivo, vendedores locales y zona infantil. Llueva o haga sol."},
   tiers:[{name:{en:"Adult",fr:"Adulte",ht:"Granmoun",es:"Adulto"},price:20,qty:400},
          {name:{en:"Child (under 12)",fr:"Enfant (moins de 12 ans)",ht:"Timoun (anba 12 an)",es:"Niño (menor de 12 años)"},price:8,qty:150}]},
 { id:"ev6", demo:true, cat:"workshops", title:"Piano & Worship Keys Workshop", organizer:"Rondo Lessons",
   date:"2027-02-27", time:"10:00", venue:"Rondo Lessons Studio", city:"Boston, MA",
   desc:{en:"A hands-on workshop for church pianists: chord voicings, playing by ear, and accompanying a worship team. Bring your questions.",
         fr:"Un atelier pratique pour les pianistes d'église : voicings d'accords, jeu à l'oreille et accompagnement d'une équipe de louange. Apportez vos questions.",
         ht:"Yon atelye pratik pou pyanis legliz: fason pou jwe akò, jwe ak zòrèy, ak akonpaye yon ekip lwanj. Pote kesyon w yo.",
         es:"Un taller práctico para pianistas de iglesia: voicings de acordes, tocar de oído y acompañar a un equipo de adoración. Trae tus preguntas."},
   tiers:[{name:{en:"Workshop Seat",fr:"Place à l'atelier",ht:"Plas Atelye",es:"Lugar en el taller"},price:35,qty:30}]}
];

/* ---------- state ---------- */
const store = {
  get(k, d){ try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch(e){ return d; } },
  set(k, v){ localStorage.setItem(k, JSON.stringify(v)); }
};
let VIEW = "home", VIEW_ARG = null;
let homeState = { q:"", cat:"all" };
let selState = {}; // tierIdx -> qty on event page
let checkoutCtx = null;

function allEvents(){
  const user = store.get("tixali_events", []);
  return DEMO_EVENTS.concat(user).slice().sort((a,b) => (a.date + a.time).localeCompare(b.date + b.time));
}
function soldCount(evId, tierIdx){
  return store.get("tixali_tickets", []).filter(x => x.eventId === evId && x.tierIdx === tierIdx).length;
}
function tierLeft(ev, i){ return ev.tiers[i].qty - soldCount(ev.id, i); }
function money(n){ return "$" + n.toFixed(2); }
function fmtDate(iso){ try { return new Intl.DateTimeFormat(LOCALES[LANG], { weekday:"short", year:"numeric", month:"short", day:"numeric" }).format(new Date(iso + "T12:00:00")); } catch(e){ return iso; } }
function fmtTime(hm){ const [h,m] = hm.split(":").map(Number); try { return new Intl.DateTimeFormat(LOCALES[LANG], { hour:"numeric", minute:"2-digit" }).format(new Date(2027,0,1,h,m)); } catch(e){ return hm; } }
function tierName(tier){ return typeof tier.name === "string" ? tier.name : (tier.name[LANG] || tier.name.en); }
function evDesc(ev){ return typeof ev.desc === "string" ? ev.desc : (ev.desc[LANG] || ev.desc.en); }
function catName(c){ return t("cat_" + c); }
function esc(s){ return String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }

/* ---------- router ---------- */
function go(view, anchor){
  VIEW = view; VIEW_ARG = null; selState = {};
  renderApp();
  if (anchor){ const el = document.getElementById(anchor); if (el) el.scrollIntoView({ behavior:"smooth" }); }
  else window.scrollTo({ top:0 });
  document.getElementById("navLinks").classList.remove("open");
}
function openEvent(id){ VIEW = "event"; VIEW_ARG = id; selState = {}; renderApp(); window.scrollTo({ top:0 }); }

function renderApp(){
  const app = document.getElementById("app");
  if (VIEW === "home") app.innerHTML = viewHome();
  else if (VIEW === "event") app.innerHTML = viewEvent(VIEW_ARG);
  else if (VIEW === "checkout") app.innerHTML = viewCheckout();
  else if (VIEW === "confirmed") app.innerHTML = viewConfirmed();
  else if (VIEW === "tickets") app.innerHTML = viewTickets();
  else if (VIEW === "checkin") app.innerHTML = viewCheckin();
  else if (VIEW === "organizer") app.innerHTML = viewOrganizer();
  applyI18n(); renderUserArea(); drawQRCodes();
  if (VIEW === "home") wireHome();
  if (VIEW === "organizer"){ const w = document.getElementById("tierRows"); if (w && !w.children.length) addTierRow(); }
}
window.renderApp = renderApp;

/* ---------- home ---------- */
function eventCard(ev){
  const st = CAT_STYLE[ev.cat] || CAT_STYLE.concerts;
  const minPrice = Math.min(...ev.tiers.map(x => x.price));
  const priceHtml = minPrice === 0 ? `<span>${t("free")}</span>` : `${t("from")} <span>${money(minPrice)}</span>`;
  return `<div class="card" onclick="openEvent('${ev.id}')">
    <div class="ph" style="background:${st.bg};color:#fff;">${st.glyph}${ev.demo ? `<span class="badge">${t("demo_tag")}</span>` : ""}</div>
    <div class="cbody"><h3>${esc(ev.title)}</h3>
      <p class="meta">${fmtDate(ev.date)} · ${fmtTime(ev.time)}<br>${esc(ev.venue)} — ${esc(ev.city)}</p>
      <span class="catband">${catName(ev.cat)}</span>
      <p class="price">${priceHtml}</p></div></div>`;
}
function filteredEvents(){
  const q = homeState.q.trim().toLowerCase();
  return allEvents().filter(ev => {
    if (homeState.cat !== "all" && ev.cat !== homeState.cat) return false;
    if (!q) return true;
    return (ev.title + " " + ev.venue + " " + ev.city + " " + ev.organizer + " " + catName(ev.cat)).toLowerCase().includes(q);
  });
}
function viewHome(){
  const chips = ["all"].concat(CATS).map(c =>
    `<button class="chip ${homeState.cat === c ? "active" : ""}" data-cat="${c}">${c === "all" ? t("cat_all") : catName(c)}</button>`).join("");
  const list = filteredEvents();
  const grid = list.length ? list.map(eventCard).join("") : `<div class="empty">${t("no_results")}</div>`;
  return `
  <div class="hero"><div class="wrap">
    <h1>${t("hero_title")}</h1><p>${t("hero_sub")}</p>
    <form class="search" id="searchForm"><input id="searchInput" type="text" value="${esc(homeState.q)}" data-i18n-ph="search_ph" placeholder="${t("search_ph")}" aria-label="Search"><button class="btn" type="submit">${t("search_btn")}</button></form>
    <div class="cats">${chips}</div>
  </div></div>
  <section id="events"><div class="wrap">
    <h2>${homeState.q ? `${t("search_for")} “${esc(homeState.q)}” — ${list.length} ${t("results")}` : t("upcoming")}</h2>
    <p class="sub">${t("upcoming_sub")}</p>
    <div class="grid" id="evGrid">${grid}</div>
  </div></section>
  <section id="how" style="background:var(--bg);"><div class="wrap">
    <h2>${t("how_title")}</h2><p class="sub">${t("how_sub")}</p>
    <div class="steps">
      <div class="step"><div class="n">1</div><h3>${t("s1t")}</h3><p>${t("s1p")}</p></div>
      <div class="step"><div class="n">2</div><h3>${t("s2t")}</h3><p>${t("s2p")}</p></div>
      <div class="step"><div class="n">3</div><h3>${t("s3t")}</h3><p>${t("s3p")}</p></div>
    </div>
    <div class="trust"><div>🔒 ${t("trust1")}</div><div>✉️ ${t("trust2")}</div><div>🌍 ${t("trust3")}</div><div>✔️ ${t("trust4")}</div></div>
  </div></section>
  <section id="organizers"><div class="wrap"><div class="feeband">
    <div><h2>${t("org_title")}</h2><p>${t("org_text")}</p>
    <p style="margin-top:16px;"><a class="btn" href="#" onclick="go('organizer');return false;">${t("org_cta")}</a></p></div>
    <div class="big">${t("org_big")}<small>${t("org_big_sub")}</small></div>
  </div></div></section>`;
}
function wireHome(){
  const form = document.getElementById("searchForm");
  if (form) form.addEventListener("submit", e => { e.preventDefault(); homeState.q = document.getElementById("searchInput").value; renderApp(); const el = document.getElementById("events"); if (el) el.scrollIntoView(); });
  document.querySelectorAll(".chip").forEach(ch => ch.addEventListener("click", () => { homeState.cat = ch.dataset.cat; renderApp(); const el = document.getElementById("events"); if (el) el.scrollIntoView(); }));
}

/* ---------- event detail ---------- */
function viewEvent(id){
  const ev = allEvents().find(e => e.id === id);
  if (!ev) return `<div class="page"><div class="wrap"><div class="empty">${t("no_results")}</div></div></div>`;
  const st = CAT_STYLE[ev.cat] || CAT_STYLE.concerts;
  const tiers = ev.tiers.map((tier, i) => {
    const left = tierLeft(ev, i); const q = selState[i] || 0;
    return `<div class="tierrow"><div><div class="tn">${esc(tierName(tier))}</div><div class="tl">${left} ${t("ev_left")}</div></div>
      <div class="tp">${tier.price === 0 ? t("free") : money(tier.price)}</div>
      <div class="qty"><button onclick="chgQty(${i},-1)" aria-label="−">−</button><b>${q}</b><button onclick="chgQty(${i},1)" aria-label="+">+</button></div></div>`;
  }).join("");
  return `<div class="page"><div class="wrap">
    <p style="margin-bottom:16px;"><a href="#" onclick="go('home','events');return false;" style="color:var(--orange);font-weight:700;">${t("back")}</a></p>
    <div class="evhero" style="background:${st.bg};"><h2>${esc(ev.title)}</h2>
      <p class="meta">${fmtDate(ev.date)} · ${fmtTime(ev.time)}<br>${esc(ev.venue)} — ${esc(ev.city)}<br>${t("ev_organizer")}: ${esc(ev.organizer)}</p></div>
    <div class="two"><div class="panel"><h3 style="color:var(--navy);margin-bottom:8px;">${t("ev_about")}</h3><p style="line-height:1.65;color:var(--ink);">${esc(evDesc(ev))}</p></div>
    <div class="panel"><h3 style="color:var(--navy);margin-bottom:14px;">${t("ev_tickets")}</h3>${tiers}
      <button class="btn big" style="width:100%;" onclick="toCheckout('${ev.id}')">${t("ev_buy")}</button></div></div>
  </div></div>`;
}
function chgQty(i, d){
  const ev = allEvents().find(e => e.id === VIEW_ARG); if (!ev) return;
  const cur = selState[i] || 0; const next = Math.max(0, Math.min(tierLeft(ev, i), cur + d));
  selState[i] = next; renderApp();
}
function toCheckout(id){
  const items = Object.entries(selState).filter(([,q]) => q > 0).map(([i,q]) => ({ tierIdx:Number(i), qty:q }));
  if (!items.length){ alert(t("ev_tickets")); return; }
  checkoutCtx = { eventId:id, items, buyer:null, tickets:null };
  VIEW = "checkout"; renderApp(); window.scrollTo({ top:0 });
}

/* ---------- checkout ---------- */
function coTotals(){
  const ev = allEvents().find(e => e.id === checkoutCtx.eventId);
  let subtotal = 0; const lines = checkoutCtx.items.map(it => {
    const tier = ev.tiers[it.tierIdx]; const line = tier.price * it.qty; subtotal += line;
    return { label:`${tierName(tier)} × ${it.qty}`, amount:line };
  });
  const processing = subtotal > 0 ? subtotal * 0.029 + 0.30 : 0;
  return { ev, lines, subtotal, processing, total: subtotal + processing };
}
function viewCheckout(){
  if (!checkoutCtx) return viewHome();
  const c = coTotals();
  const lines = c.lines.map(l => `<div class="sumrow"><span>${esc(l.label)}</span><span>${money(l.amount)}</span></div>`).join("");
  return `<div class="page"><div class="wrap"><h2>${t("co_title")}</h2><p class="sub">${esc(c.ev.title)} — ${fmtDate(c.ev.date)} · ${fmtTime(c.ev.time)}</p>
  <div class="two">
    <div class="panel"><h3 style="color:var(--navy);">${t("co_info")}</h3>
      <div class="err" id="coErr">${t("co_err")}</div>
      <label class="fl">${t("co_name")} *</label><input class="fi" id="coName" type="text" autocomplete="name">
      <label class="fl">${t("co_email")} *</label><input class="fi" id="coEmail" type="email" autocomplete="email">
      <label class="fl">${t("co_phone")}</label><input class="fi" id="coPhone" type="tel" autocomplete="tel">
    </div>
    <div class="panel"><h3 style="color:var(--navy);margin-bottom:8px;">${t("co_summary")}</h3>
      ${lines}
      <div class="sumrow"><span>${t("co_processing")}</span><span>${money(c.processing)}</span></div>
      <p class="note">${t("co_processing_note")}</p>
      <div class="sumrow total"><span>${t("co_total")}</span><span>${money(c.total)}</span></div>
      <button class="btn big" style="width:100%;margin-top:14px;" onclick="payNow()">${t("co_pay")} — ${money(c.total)}</button>
      <p class="note" style="margin-top:10px;">🔒 ${t("co_secure")}</p>
    </div></div></div></div>`;
}
function payNow(){
  const name = document.getElementById("coName").value.trim();
  const email = document.getElementById("coEmail").value.trim();
  const phone = document.getElementById("coPhone").value.trim();
  if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){ document.getElementById("coErr").style.display = "block"; return; }
  const ev = allEvents().find(e => e.id === checkoutCtx.eventId);
  const tickets = store.get("tixali_tickets", []);
  const made = [];
  checkoutCtx.items.forEach(it => {
    for (let k = 0; k < it.qty; k++){
      const code = "TXL-" + Array.from({ length:6 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 31)]).join("");
      const tk = { code, eventId: ev.id, tierIdx: it.tierIdx, tier: tierName(ev.tiers[it.tierIdx]), holder: name, email, phone, used:false, ts: Date.now() };
      tickets.push(tk); made.push(tk);
    }
  });
  store.set("tixali_tickets", tickets);
  checkoutCtx.tickets = made;
  VIEW = "confirmed"; renderApp(); window.scrollTo({ top:0 });
}

/* ---------- tickets rendering ---------- */
function ticketCard(tk){
  const ev = allEvents().find(e => e.id === tk.eventId);
  if (!ev) return "";
  return `<div class="ticket"><div class="tstub"></div><div class="tbody">
    <h3>${esc(ev.title)}</h3>
    <p class="meta">${fmtDate(ev.date)} · ${fmtTime(ev.time)}<br>${esc(ev.venue)} — ${esc(ev.city)}<br>${esc(tk.tier)} · ${t("tk_holder")}: ${esc(tk.holder)}</p>
    <div class="code">${tk.code}</div>
    <span class="pill ${tk.used ? "used" : "valid"}">${tk.used ? t("tk_used") : t("tk_valid")}</span>
  </div><div class="qr" data-qr="${tk.code}"></div></div>`;
}
function drawQRCodes(){
  document.querySelectorAll("[data-qr]").forEach(el => {
    const code = el.dataset.qr;
    if (window.QRCode){ el.innerHTML = ""; new QRCode(el, { text: code, width: 104, height: 104, correctLevel: QRCode.CorrectLevel.M }); }
    else el.innerHTML = `<div class="qr-fallback">${code}</div>`;
  });
}
function viewConfirmed(){
  const made = (checkoutCtx && checkoutCtx.tickets) || [];
  return `<div class="page"><div class="wrap" style="max-width:820px;">
    <h2 style="color:var(--ok);">${t("ok_title")}</h2><p class="sub">${t("ok_sub")}</p>
    <div class="tkgrid" style="grid-template-columns:1fr;">${made.map(ticketCard).join("")}</div>
    <p style="margin-top:22px;display:flex;gap:12px;flex-wrap:wrap;"><a class="btn" href="#" onclick="go('tickets');return false;">${t("ok_view")}</a>
    <a class="btn ghost" href="#" onclick="go('home','events');return false;">${t("ok_more")}</a></p>
  </div></div>`;
}
function viewTickets(){
  const mine = store.get("tixali_tickets", []).slice().reverse();
  return `<div class="page"><div class="wrap"><h2>${t("tk_title")}</h2><p class="sub"></p>
  ${mine.length ? `<div class="tkgrid">${mine.map(ticketCard).join("")}</div>` : `<div class="empty">${t("tk_empty")}</div>`}
  </div></div>`;
}

/* ---------- check-in ---------- */
function viewCheckin(){
  return `<div class="page"><div class="wrap" style="max-width:640px;"><h2>${t("ci_title")}</h2><p class="sub">${t("ci_sub")}</p>
  <div class="panel">
    <label class="fl">${t("tk_code")}</label>
    <div style="display:flex;gap:10px;flex-wrap:wrap;"><input class="fi" id="ciCode" style="flex:1;min-width:200px;" placeholder="${t("ci_ph")}">
    <button class="btn" onclick="checkCode()">${t("ci_check")}</button></div>
    <div class="ci-result" id="ciResult"></div>
  </div></div></div>`;
}
let ciFound = null;
function checkCode(){
  const code = document.getElementById("ciCode").value.trim().toUpperCase();
  const res = document.getElementById("ciResult");
  const tickets = store.get("tixali_tickets", []);
  const tk = tickets.find(x => x.code === code);
  ciFound = tk || null;
  if (!tk){ res.className = "ci-result bad"; res.textContent = t("ci_notfound"); return; }
  const ev = allEvents().find(e => e.id === tk.eventId);
  const label = `${t("ci_for")} ${ev ? esc(ev.title) : ""} — ${esc(tk.tier)} — ${esc(tk.holder)}`;
  if (tk.used){ res.className = "ci-result bad"; res.innerHTML = `${t("ci_used")}<br>${label}`; }
  else { res.className = "ci-result good"; res.innerHTML = `${t("ci_valid")}<br>${label}<br><button class="btn" style="margin-top:12px;" onclick="admitTicket()">${t("ci_admit")}</button>`; }
}
function admitTicket(){
  if (!ciFound) return;
  const tickets = store.get("tixali_tickets", []);
  const tk = tickets.find(x => x.code === ciFound.code);
  if (tk){ tk.used = true; store.set("tixali_tickets", tickets); }
  checkCode();
}

/* ---------- organizer ---------- */
function viewOrganizer(){
  const user = store.get("tixali_user", null);
  const catOpts = CATS.map(c => `<option value="${c}">${catName(c)}</option>`).join("");
  const body = user ? `
  <div class="panel">
    <div class="err" id="orgErr">${t("f_err")}</div><div class="okmsg" id="orgOk">${t("f_ok")}</div>
    <label class="fl">${t("f_title")} *</label><input class="fi" id="fTitle" type="text">
    <label class="fl">${t("f_cat")}</label><select class="fi" id="fCat">${catOpts}</select>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">
      <div><label class="fl">${t("f_date")} *</label><input class="fi" id="fDate" type="date"></div>
      <div><label class="fl">${t("f_time")}</label><input class="fi" id="fTime" type="time" value="19:00"></div>
    </div>
    <label class="fl">${t("f_venue")} *</label><input class="fi" id="fVenue" type="text">
    <label class="fl">${t("f_city")} *</label><input class="fi" id="fCity" type="text">
    <label class="fl">${t("f_about")}</label><textarea class="fi" id="fAbout"></textarea>
    <label class="fl">${t("f_tiers")}</label>
    <div id="tierRows"></div>
    <button class="btn ghost" onclick="addTierRow()">${t("f_add_tier")}</button>
    <p class="note" style="margin-top:16px;">${t("f_note")}</p>
    <button class="btn big" style="width:100%;margin-top:14px;" onclick="publishEvent()">${t("f_publish")}</button>
  </div>` : `<div class="panel" style="text-align:center;padding:38px;"><p style="font-size:16px;color:var(--navy);font-weight:600;">${t("signin_needed")}</p>
    <p style="margin-top:16px;"><button class="btn" onclick="openAuth('up')">${t("a_signup")}</button></p></div>`;
  return `<div class="page"><div class="wrap" style="max-width:760px;"><h2>${t("orgp_title")}</h2><p class="sub">${t("orgp_sub")}</p>${body}</div></div>`;
}
function tierRowHtml(){
  return `<div class="tierrow tier-edit">
    <input class="fi tname" style="flex:2;min-width:150px;" placeholder="${t("f_tier_name")}">
    <input class="fi tprice" style="flex:1;min-width:90px;" type="number" min="0" step="0.01" placeholder="${t("f_tier_price")}">
    <input class="fi tqty" style="flex:1;min-width:90px;" type="number" min="1" step="1" placeholder="${t("f_tier_qty")}">
  </div>`;
}
function addTierRow(){ const w = document.getElementById("tierRows"); if (w) w.insertAdjacentHTML("beforeend", tierRowHtml()); }
function publishEvent(){
  const user = store.get("tixali_user", null);
  const title = document.getElementById("fTitle").value.trim();
  const date = document.getElementById("fDate").value;
  const time = document.getElementById("fTime").value || "19:00";
  const venue = document.getElementById("fVenue").value.trim();
  const city = document.getElementById("fCity").value.trim();
  const about = document.getElementById("fAbout").value.trim();
  const cat = document.getElementById("fCat").value;
  const tiers = [];
  document.querySelectorAll(".tier-edit").forEach(r => {
    const name = r.querySelector(".tname").value.trim();
    const price = parseFloat(r.querySelector(".tprice").value);
    const qty = parseInt(r.querySelector(".tqty").value, 10);
    if (name && !isNaN(price) && price >= 0 && qty > 0) tiers.push({ name, price, qty });
  });
  if (!title || !date || !venue || !city || !tiers.length){ document.getElementById("orgErr").style.display = "block"; return; }
  const evs = store.get("tixali_events", []);
  evs.push({ id:"u" + Date.now(), demo:false, cat, title, organizer: user ? user.name : "", date, time, venue, city, desc: about || "—", tiers });
  store.set("tixali_events", evs);
  document.getElementById("orgErr").style.display = "none";
  document.getElementById("orgOk").style.display = "block";
  setTimeout(() => go("home", "events"), 1200);
}

/* ---------- auth ---------- */
function renderUserArea(){
  const user = store.get("tixali_user", null);
  const area = document.getElementById("userArea");
  if (!area) return;
  area.innerHTML = user
    ? `<span>${t("a_welcome")} ${esc(user.name.split(" ")[0])}</span><button class="linklike" onclick="signOut()">${t("nav_signout")}</button>`
    : `<button class="linklike" onclick="openAuth('in')">${t("nav_signin")}</button>`;
}
function openAuth(mode){
  const modal = document.getElementById("authModal"); const body = document.getElementById("authBody");
  const isUp = mode === "up";
  body.innerHTML = `<h3>${isUp ? t("a_signup") : t("a_signin")}</h3>
    <div class="err" id="authErr">${t("a_err")}</div>
    ${isUp ? `<label class="fl">${t("a_name")} *</label><input class="fi" id="auName" type="text" autocomplete="name">` : ""}
    <label class="fl">${t("a_email")} *</label><input class="fi" id="auEmail" type="email" autocomplete="email">
    <label class="fl">${t("a_pass")} *</label><input class="fi" id="auPass" type="password" autocomplete="${isUp ? "new-password" : "current-password"}">
    <button class="btn big" style="width:100%;margin-top:18px;" onclick="doAuth('${mode}')">${isUp ? t("a_btn_up") : t("a_btn_in")}</button>
    <button class="switch-link" onclick="openAuth('${isUp ? "in" : "up"}')">${isUp ? t("a_yes") : t("a_no")}</button>`;
  modal.hidden = false; applyI18n();
}
function closeAuth(){ document.getElementById("authModal").hidden = true; }
function doAuth(mode){
  const email = document.getElementById("auEmail").value.trim();
  const pass = document.getElementById("auPass").value;
  const nameEl = document.getElementById("auName");
  const name = nameEl ? nameEl.value.trim() : (store.get("tixali_user", {}) || {}).name;
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || pass.length < 6 || (mode === "up" && !name)){
    document.getElementById("authErr").style.display = "block"; return;
  }
  store.set("tixali_user", { name: name || email.split("@")[0], email });
  closeAuth(); renderApp();
}
function signOut(){ localStorage.removeItem("tixali_user"); renderApp(); }

/* ---------- boot ---------- */
document.getElementById("burger").addEventListener("click", () => document.getElementById("navLinks").classList.toggle("open"));
document.getElementById("authModal").addEventListener("click", e => { if (e.target.id === "authModal") closeAuth(); });
document.documentElement.lang = LANG;
renderApp();
