/* Tixali app — front-end wired to the Tixali API (Render).
   All accounts, events, orders, tickets and check-ins live on the server. */
const API = localStorage.getItem("tixali_api") || "https://tixali-backend.onrender.com";
const CATS = ["concerts","gospel","festivals","conferences","sports","workshops","parties"];
const CAT_STYLE = {
  concerts:{bg:"#2B4A8F",glyph:"♪"},
  gospel:{bg:"#7C4A12",glyph:"♫"},
  festivals:{bg:"#A63D2A",glyph:"★"},
  conferences:{bg:"#33566B",glyph:"◆"},
  sports:{bg:"#2E6B34",glyph:"●"},
  workshops:{bg:"#6B4A2F",glyph:"✎"},
  parties:{bg:"#7A3B4F",glyph:"♪"}
};

/* ---------- state ---------- */
const store = {
  get(k, d){ try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch(e){ return d; } },
  set(k, v){ localStorage.setItem(k, JSON.stringify(v)); }
};
let VIEW = "home", VIEW_ARG = null;
let homeState = { q:"", cat:"all" };
let NEWS_OK = false;                     // newsletter signup just completed
let selState = {};
let checkoutCtx = null;
let EVENTS = null, EVENTS_ERR = false;   // null = loading
let MY_TICKETS = null, MY_EVENTS = null, STRIPE_STATUS = null;
let TK_INFLIGHT = false, ORG_INFLIGHT = false, ORG_FLASH = null;
let CONFIRM = null;                      // {eventId, tickets:[{code,tier_name,used_at}]}
let RESET_TOKEN = null;
let EDIT_ID = null, CANCEL_ID = null;    // organizer edit / cancel-confirm state
let ORG_PAGE = null, ORG_PAGE_INFLIGHT = false;
let ADMIN_DATA = null, ADMIN_INFLIGHT = false, ADMIN_FLASH = false;

function token(){ return localStorage.getItem("tixali_token") || ""; }
function me(){ return store.get("tixali_user", null); }
async function api(path, opts = {}) {
  const r = await fetch(API + path, {
    method: opts.method || "GET",
    headers: { "Content-Type": "application/json", ...(token() ? { Authorization: "Bearer " + token() } : {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(data.error || ("HTTP " + r.status)); e.status = r.status; e.code = data.code || null; throw e; }
  return data;
}
/* Event photo URL: absolute URLs are used as-is (Cloudinary gets a
   card-sized, auto-format transformation); relative /uploads paths are
   served by the API. */
function imgSrc(url){
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) {
    if (url.includes("res.cloudinary.com") && url.includes("/upload/") && !url.includes("/upload/w_"))
      return url.replace("/upload/", "/upload/w_1200,h_800,c_fill,f_auto,q_auto/");
    return url;
  }
  return API + url;
}
/* Translate an API error by its stable code when we have a translation;
   otherwise fall back to the server's message. */
function errText(e, fallbackKey){
  if (e && e.code) {
    const k = "err_" + e.code;
    if ((I18N[LANG] && I18N[LANG][k]) || I18N.en[k]) return t(k);
  }
  return (e && e.message) || t(fallbackKey || "err_generic");
}
function mapEvent(e) {
  return { id: e.id, demo: !!e.demo, featured: !!e.featured, cat: e.category, title: e.title, organizer: e.organizer_name || "", organizer_id: e.organizer_id || null,
    date: e.date, time: e.time, venue: e.venue, city: e.city, desc: e.description || "", image_url: e.image_url || null,
    status: e.status, sales: e.sales || null,
    tiers: (e.tiers || []).map(x => ({ id: x.id, name: x.name, price: x.price_cents / 100, qty: x.qty, left: x.left })) };
}
async function loadEvents() {
  EVENTS_ERR = false;
  try { const d = await api("/api/events"); EVENTS = d.events.map(mapEvent); }
  catch (e) { EVENTS_ERR = true; EVENTS = []; }
  if (VIEW === "home" || VIEW === "event") renderApp();
}
function money(n){ return "$" + Number(n).toFixed(2); }
function fmtDate(iso){
  if (LANG === "ht") { const d = new Date(iso + "T12:00:00"); if (!isNaN(d)) return `${HT_DAYS[d.getDay()]}, ${d.getDate()} ${HT_MONTHS[d.getMonth()]} ${d.getFullYear()}`; return iso; }
  try { return new Intl.DateTimeFormat(LOCALES[LANG], { weekday:"short", year:"numeric", month:"short", day:"numeric" }).format(new Date(iso + "T12:00:00")); } catch(e){ return iso; } }
function fmtTime(hm){ const [h,m] = String(hm).split(":").map(Number); try { return new Intl.DateTimeFormat(LOCALES[LANG], { hour:"numeric", minute:"2-digit" }).format(new Date(2027,0,1,h,m)); } catch(e){ return hm; } }
function catName(c){ return t("cat_" + c); }
function esc(s){ return String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function findEvent(id){ return (EVENTS || []).find(e => String(e.id) === String(id)) || DIRECT_EVENTS[id] || null; }
const DIRECT_EVENTS = {}, DIRECT_INFLIGHT = new Set();
async function loadDirectEvent(id){
  if (DIRECT_EVENTS[id] || DIRECT_INFLIGHT.has(id)) return;
  DIRECT_INFLIGHT.add(id);
  try { const d = await api("/api/events/" + id); DIRECT_EVENTS[id] = mapEvent(d.event); }
  catch (e) { DIRECT_EVENTS[id] = null; }
  DIRECT_INFLIGHT.delete(id);
  if (VIEW === "event" && String(VIEW_ARG) === String(id)) renderApp();
}

/* ---------- router ---------- */
function go(view, anchor){
  VIEW = view; VIEW_ARG = null; selState = {}; ORG_FLASH = null;
  if (view !== "organizer") { EDIT_ID = null; CANCEL_ID = null; }
  renderApp();
  if (anchor){ const el = document.getElementById(anchor); if (el) el.scrollIntoView({ behavior:"smooth" }); }
  else window.scrollTo({ top:0 });
  document.getElementById("navLinks").classList.remove("open");
}
function goCat(c){ homeState.cat = c; go("home", "events"); }
function openEvent(id){ VIEW = "event"; VIEW_ARG = id; selState = {}; renderApp(); window.scrollTo({ top:0 }); }
function renderApp(){
  stopScan();
  const app = document.getElementById("app");
  if (VIEW === "home") app.innerHTML = viewHome();
  else if (VIEW === "event") app.innerHTML = viewEvent(VIEW_ARG);
  else if (VIEW === "checkout") app.innerHTML = viewCheckout();
  else if (VIEW === "confirmed") app.innerHTML = viewConfirmed();
  else if (VIEW === "tickets") { app.innerHTML = viewTickets(); maybeLoadTickets(); }
  else if (VIEW === "checkin") app.innerHTML = viewCheckin();
  else if (VIEW === "organizer") { app.innerHTML = viewOrganizer(); const w = document.getElementById("tierRows");
    if (w && !w.children.length) {
      const ev = EDIT_ID ? (MY_EVENTS || []).find(e => e.id === EDIT_ID) : null;
      if (ev) { ev.tiers.forEach(tier => addTierRow(tier)); const cat = document.getElementById("fCat"); if (cat) cat.value = ev.cat; }
      else addTierRow();
    }
    maybeLoadOrganizer(); }
  else if (VIEW === "reset") app.innerHTML = viewReset();
  else if (VIEW === "legal") app.innerHTML = viewLegal(VIEW_ARG);
  else if (VIEW === "contact") app.innerHTML = viewContact();
  else if (VIEW === "orgpage") { app.innerHTML = viewOrgPage(VIEW_ARG); maybeLoadOrgPage(VIEW_ARG); }
  else if (VIEW === "admin") { app.innerHTML = viewAdmin(); maybeLoadAdmin(); }
  applyI18n(); renderUserArea(); drawQRCodes();
  if (VIEW === "home") wireHome();
}
window.renderApp = renderApp;

/* ---------- home ---------- */
function eventCard(ev){
  const st = CAT_STYLE[ev.cat] || CAT_STYLE.concerts;
  const minPrice = Math.min(...ev.tiers.map(x => x.price));
  const priceHtml = minPrice === 0 ? `<span>${t("free")}</span>` : `${t("from")} <span>${money(minPrice)}</span>`;
  const lefts = ev.tiers.map(x => Math.max(0, x.left));
  const totalLeft = lefts.reduce((s, x) => s + x, 0);
  const minLeft = lefts.filter(x => x > 0).sort((a, b) => a - b)[0];
  const stockBadge = totalLeft === 0 ? `<span class="badge right soldout">${t("sold_out")}</span>`
    : (minLeft !== undefined && minLeft <= 10) ? `<span class="badge right low">${minLeft} ${t("ev_left")}</span>` : "";
  const visual = ev.image_url ? `<img src="${esc(imgSrc(ev.image_url))}" alt="" style="width:100%;height:100%;object-fit:cover;">` : st.glyph;
  return `<div class="card" onclick="openEvent(${ev.id})">
    <div class="ph" style="background:${st.bg};color:#fff;">${visual}${ev.demo ? `<span class="badge">${t("demo_tag")}</span>` : ""}${stockBadge}</div>
    <div class="cbody"><h3>${esc(ev.title)}</h3>
      <p class="meta">${fmtDate(ev.date)} · ${fmtTime(ev.time)}<br>${esc(ev.venue)} — ${esc(ev.city)}</p>
      <span class="catband">${catName(ev.cat)}</span>
      <p class="price">${priceHtml}</p></div></div>`;
}
function filteredEvents(){
  const q = homeState.q.trim().toLowerCase();
  return (EVENTS || []).filter(ev => {
    if (homeState.cat !== "all" && ev.cat !== homeState.cat) return false;
    if (!q) return true;
    return (ev.title + " " + ev.venue + " " + ev.city + " " + ev.organizer + " " + catName(ev.cat)).toLowerCase().includes(q);
  });
}
function viewHome(){
  const chips = ["all"].concat(CATS).map(c =>
    `<button class="chip ${homeState.cat === c ? "active" : ""}" data-cat="${c}">${c === "all" ? t("cat_all") : catName(c)}</button>`).join("");
  let grid;
  if (EVENTS === null) grid = `<div class="empty">${t("loading")}</div>`;
  else if (EVENTS_ERR) grid = `<div class="empty">${t("load_err")}<br><button class="btn" style="margin-top:14px;" onclick="EVENTS=null;renderApp();loadEvents();">${t("retry")}</button></div>`;
  else { const list = filteredEvents(); grid = list.length ? list.map(eventCard).join("") : `<div class="empty">${!homeState.q.trim() && EVENTS.length === 0 ? t("no_events_yet") : t("no_results")}</div>`; }
  const list = EVENTS ? filteredEvents() : [];
  const featured = (EVENTS && !EVENTS_ERR && !homeState.q) ? EVENTS.filter(ev => ev.featured) : [];
  const featuredHtml = featured.length ? `
  <section id="featured" style="background:var(--bg);"><div class="wrap">
    <h2>${t("featured_title")}</h2>
    <div class="grid">${featured.map(eventCard).join("")}</div>
  </div></section>` : "";
  return `
  <div class="hero"><div class="wrap">
    <h1>${t("hero_title")}</h1><p>${t("hero_sub")}</p>
    <form class="search" id="searchForm"><input id="searchInput" type="text" value="${esc(homeState.q)}" data-i18n-ph="search_ph" placeholder="${t("search_ph")}" aria-label="Search"><button class="btn" type="submit">${t("search_btn")}</button></form>
    <div class="cats">${chips}</div>
  </div></div>${featuredHtml}
  <section id="events"><div class="wrap">
    <h2>${homeState.q && EVENTS ? `${t("search_for")} “${esc(homeState.q)}” — ${list.length} ${t("results")}` : t("upcoming")}</h2>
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
  <section id="updates"><div class="wrap" style="max-width:640px;">
    <h2>${t("nl_title")}</h2><p class="sub">${t("nl_text")}</p>
    ${NEWS_OK ? `<div class="okmsg" style="display:block;">${t("nl_ok")}</div>` : `
    <div class="err" id="nlErr"></div>
    <form class="nl-form" id="nlForm"><input class="fi" id="nlEmail" type="email" autocomplete="email" placeholder="${t("nl_ph")}" aria-label="${t("nl_ph")}"><button class="btn" type="submit">${t("nl_btn")}</button></form>`}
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
  const nl = document.getElementById("nlForm");
  if (nl) nl.addEventListener("submit", e => { e.preventDefault(); subscribeNewsletter(); });
}
async function subscribeNewsletter(){
  const input = document.getElementById("nlEmail");
  const err = document.getElementById("nlErr");
  const email = (input.value || "").trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { err.textContent = t("nl_err"); err.style.display = "block"; return; }
  try {
    await api("/api/subscribe", { method: "POST", body: { email } });
    NEWS_OK = true; renderApp();
    const el = document.getElementById("updates"); if (el) el.scrollIntoView();
  } catch (e) { err.textContent = errText(e); err.style.display = "block"; }
}

/* ---------- share + calendar ---------- */
function eventUrl(id){ return location.origin + location.pathname + "?event=" + id; }
function shareRowHtml(ev){
  const url = eventUrl(ev.id);
  const text = encodeURIComponent(ev.title + " — " + fmtDate(ev.date) + " · " + ev.venue + ", " + ev.city);
  return `<div class="share-row"><span>${t("share_t")}:</span>
    <a class="share-btn wa" target="_blank" rel="noopener" href="https://wa.me/?text=${text}%20${encodeURIComponent(url)}">${t("share_wa")}</a>
    <a class="share-btn fb" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}">${t("share_fb")}</a>
    <button class="share-btn" onclick="copyLink(this, '${url}')">${t("share_copy")}</button></div>`;
}
async function copyLink(btn, url){
  try { await navigator.clipboard.writeText(url); }
  catch (e) { const ta = document.createElement("textarea"); ta.value = url; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); }
  const old = btn.textContent; btn.textContent = t("share_copied"); setTimeout(() => { btn.textContent = old; }, 1800);
}
function calParts(date, time){
  const [y, mo, d] = String(date).split("-").map(Number);
  const [h, mi] = String(time || "19:00").split(":").map(Number);
  const start = new Date(y, (mo || 1) - 1, d || 1, h || 0, mi || 0);
  const end = new Date(start.getTime() + 2 * 3600 * 1000);
  const p = n => String(n).padStart(2, "0");
  const f = dt => `${dt.getFullYear()}${p(dt.getMonth() + 1)}${p(dt.getDate())}T${p(dt.getHours())}${p(dt.getMinutes())}00`;
  return { start: f(start), end: f(end) };
}
function googleCalUrl(title, date, time, venue, city){
  const c = calParts(date, time);
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${c.start}/${c.end}&location=${encodeURIComponent(venue + ", " + city)}`;
}
function downloadIcs(title, date, time, venue, city){
  const c = calParts(date, time);
  const escI = s => String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Tixali//EN", "BEGIN:VEVENT",
    "UID:" + Date.now() + "@tixali", "DTSTART:" + c.start, "DTEND:" + c.end,
    "SUMMARY:" + escI(title), "LOCATION:" + escI(venue + ", " + city), "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  a.download = "tixali-event.ics"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function calRowHtml(title, date, time, venue, city){
  if (!date) return "";
  return `<div class="cal-row"><span>${t("cal_add")}:</span>
    <a target="_blank" rel="noopener" href="${googleCalUrl(title, date, time, venue, city)}">${t("cal_google")}</a>
    <a href="#" onclick="downloadIcs('${esc(title).replace(/'/g, "\\'")}','${date}','${time || ""}','${esc(venue).replace(/'/g, "\\'")}','${esc(city).replace(/'/g, "\\'")}');return false;">${t("cal_ics")}</a></div>`;
}

/* ---------- event detail ---------- */
function viewEvent(id){
  if (EVENTS === null) return `<div class="page"><div class="wrap"><div class="empty">${t("loading")}</div></div></div>`;
  const ev = findEvent(id);
  if (!ev) { if (!DIRECT_INFLIGHT.has(id) && DIRECT_EVENTS[id] === undefined) loadDirectEvent(id);
    return `<div class="page"><div class="wrap"><div class="empty">${DIRECT_EVENTS[id] === null ? t("no_results") : t("loading")}</div></div></div>`; }
  const st = CAT_STYLE[ev.cat] || CAT_STYLE.concerts;
  const orgLine = ev.organizer_id
    ? `${t("ev_organizer")}: <a href="#" onclick="openOrganizer(${ev.organizer_id});return false;" style="color:var(--orange);font-weight:700;">${esc(ev.organizer)}</a> · <a href="#" onclick="openOrganizer(${ev.organizer_id});return false;">${t("org_more")}</a>`
    : `${t("ev_organizer")}: ${esc(ev.organizer)}`;
  if (ev.status === "cancelled") {
    return `<div class="page"><div class="wrap">
      <p style="margin-bottom:16px;"><a href="#" onclick="go('home','events');return false;" style="color:var(--orange);font-weight:700;">${t("back")}</a></p>
      ${ev.image_url ? `<img src="${esc(imgSrc(ev.image_url))}" alt="" style="width:100%;max-height:320px;object-fit:cover;border-radius:16px;margin-bottom:16px;">` : ""}
      <div class="evhero" style="background:${st.bg};"><h2>${esc(ev.title)}</h2>
        <p class="meta">${fmtDate(ev.date)} · ${fmtTime(ev.time)}<br>${esc(ev.venue)} — ${esc(ev.city)}<br>${orgLine}</p></div>
      <div class="cancel-banner"><b>${t("ev_cancelled")}</b><br>${t("ev_cancelled_sub")}</div>
      <div class="panel"><h3 style="color:var(--navy);margin-bottom:8px;">${t("ev_about")}</h3><p style="line-height:1.65;">${esc(ev.desc)}</p></div>
    </div></div>`;
  }
  const tiers = ev.tiers.map((tier, i) => {
    const q = selState[i] || 0;
    if (tier.left <= 0) return `<div class="tierrow"><div><div class="tn">${esc(tier.name)}</div><div class="tl">${t("sold_out")}</div></div>
      <div class="tp">${tier.price === 0 ? t("free") : money(tier.price)}</div>
      <span class="pill used">${t("sold_out")}</span></div>`;
    return `<div class="tierrow"><div><div class="tn">${esc(tier.name)}</div><div class="tl">${tier.left} ${t("ev_left")}</div></div>
      <div class="tp">${tier.price === 0 ? t("free") : money(tier.price)}</div>
      <div class="qty"><button onclick="chgQty(${i},-1)" aria-label="−">−</button><b>${q}</b><button onclick="chgQty(${i},1)" aria-label="+">+</button></div></div>`;
  }).join("");
  const allSoldOut = ev.tiers.every(x => x.left <= 0);
  return `<div class="page"><div class="wrap">
    <p style="margin-bottom:16px;"><a href="#" onclick="go('home','events');return false;" style="color:var(--orange);font-weight:700;">${t("back")}</a></p>
    ${ev.image_url ? `<img src="${esc(imgSrc(ev.image_url))}" alt="" style="width:100%;max-height:320px;object-fit:cover;border-radius:16px;margin-bottom:16px;">` : ""}
    <div class="evhero" style="background:${st.bg};"><h2>${esc(ev.title)}</h2>
      <p class="meta">${fmtDate(ev.date)} · ${fmtTime(ev.time)}<br>${esc(ev.venue)} — ${esc(ev.city)}<br>${orgLine}</p></div>
    ${shareRowHtml(ev)}
    <div class="two"><div class="panel"><h3 style="color:var(--navy);margin-bottom:8px;">${t("ev_about")}</h3><p style="line-height:1.65;">${esc(ev.desc)}</p>
      ${calRowHtml(ev.title, ev.date, ev.time, ev.venue, ev.city)}</div>
    <div class="panel"><h3 style="color:var(--navy);margin-bottom:14px;">${t("ev_tickets")}</h3>${tiers}
      <button class="btn big" style="width:100%;" ${allSoldOut ? "disabled" : ""} onclick="toCheckout(${ev.id})">${allSoldOut ? t("sold_out") : t("ev_buy")}</button></div></div>
  </div></div>`;
}
function openOrganizer(id){ VIEW = "orgpage"; VIEW_ARG = id; ORG_PAGE = null; renderApp(); window.scrollTo({ top: 0 }); }
function chgQty(i, d){
  const ev = findEvent(VIEW_ARG); if (!ev) return;
  const cur = selState[i] || 0;
  selState[i] = Math.max(0, Math.min(ev.tiers[i].left, cur + d));
  renderApp();
}
function toCheckout(id){
  const ev = findEvent(id); if (!ev) return;
  const items = Object.entries(selState).filter(([,q]) => q > 0).map(([i,q]) => ({ tierIdx:Number(i), qty:q }));
  if (!items.length){ alert(t("ev_tickets")); return; }
  checkoutCtx = { eventId:id, items };
  VIEW = "checkout"; renderApp(); window.scrollTo({ top:0 });
}

/* ---------- checkout ---------- */
function coTotals(){
  const ev = findEvent(checkoutCtx.eventId);
  let subtotalC = 0; const lines = checkoutCtx.items.map(it => {
    const tier = ev.tiers[it.tierIdx]; const lineC = Math.round(tier.price * 100) * it.qty; subtotalC += lineC;
    return { label:`${tier.name} × ${it.qty}`, amount: lineC / 100, tier_id: tier.id, qty: it.qty };
  });
  const processingC = subtotalC > 0 ? Math.round(subtotalC * 0.029) + 30 : 0;
  return { ev, lines, subtotal: subtotalC / 100, processing: processingC / 100, total: (subtotalC + processingC) / 100 };
}
function viewCheckout(){
  if (!checkoutCtx || !findEvent(checkoutCtx.eventId)) return viewHome();
  const c = coTotals();
  const user = me();
  const lines = c.lines.map(l => `<div class="sumrow"><span>${esc(l.label)}</span><span>${money(l.amount)}</span></div>`).join("");
  return `<div class="page"><div class="wrap"><h2>${t("co_title")}</h2><p class="sub">${esc(c.ev.title)} — ${fmtDate(c.ev.date)} · ${fmtTime(c.ev.time)}</p>
  <div class="two">
    <div class="panel"><h3 style="color:var(--navy);">${t("co_info")}</h3>
      <div class="err" id="coErr"></div>
      <label class="fl">${t("co_name")} *</label><input class="fi" id="coName" type="text" autocomplete="name" value="${user ? esc(user.name) : ""}">
      <label class="fl">${t("co_email")} *</label><input class="fi" id="coEmail" type="email" autocomplete="email" value="${user ? esc(user.email) : ""}">
      <label class="fl">${t("co_phone")}</label><input class="fi" id="coPhone" type="tel" autocomplete="tel">
    </div>
    <div class="panel"><h3 style="color:var(--navy);margin-bottom:8px;">${t("co_summary")}</h3>
      ${lines}
      <div class="sumrow"><span>${t("co_processing")}</span><span>${money(c.processing)}</span></div>
      <p class="note">${t("co_processing_note")}</p>
      <div class="sumrow total"><span>${t("co_total")}</span><span>${money(c.total)}</span></div>
      <button class="btn big" id="payBtn" style="width:100%;margin-top:14px;" onclick="payNow()">${t("co_pay")} — ${money(c.total)}</button>
      <p class="note" style="margin-top:10px;">🔒 ${t("co_secure")}</p>
    </div></div></div></div>`;
}
function coError(msg){ const e = document.getElementById("coErr"); if (e){ e.textContent = msg; e.style.display = "block"; } }
async function payNow(){
  const name = document.getElementById("coName").value.trim();
  const email = document.getElementById("coEmail").value.trim();
  if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){ coError(t("co_err")); return; }
  const c = coTotals();
  const btn = document.getElementById("payBtn"); btn.disabled = true; btn.textContent = t("loading");
  try {
    const base = location.origin + location.pathname;
    const d = await api("/api/checkout", { method: "POST", body: {
      eventId: checkoutCtx.eventId, items: c.lines.map(l => ({ tier_id: l.tier_id, qty: l.qty })),
      buyerName: name, buyerEmail: email, successBase: base, cancelBase: base } });
    if (d.free) {
      CONFIRM = { eventId: checkoutCtx.eventId, tickets: d.codes.map((code, i) => ({ code, tier_name: c.lines.map(l => Array(l.qty).fill(l.label.split(" × ")[0])).flat()[i] || "", used_at: null })) };
      await loadEvents();
      VIEW = "confirmed"; renderApp(); window.scrollTo({ top: 0 });
    } else if (d.url) { location.href = d.url; }
  } catch (e) {
    btn.disabled = false; btn.textContent = t("co_pay") + " — " + money(c.total);
    coError(e.status === 503 && !e.code ? t("err_unavailable") : errText(e));
  }
}

/* ---------- tickets ---------- */
function ticketCardApi(tk, ev){
  const title = tk.event_title || (ev ? ev.title : "");
  const date = tk.event_date || (ev ? ev.date : ""), time = tk.event_time || (ev ? ev.time : "");
  const venue = tk.venue || (ev ? ev.venue : ""), city = tk.city || (ev ? ev.city : "");
  const used = !!tk.used_at || tk.used === true;
  const cancelledEv = tk.event_status === "cancelled";
  return `<div class="ticket"><div class="tstub"></div><div class="tbody">
    <h3>${esc(title)}</h3>
    <p class="meta">${date ? fmtDate(date) : ""} · ${time ? fmtTime(time) : ""}<br>${esc(venue)} — ${esc(city)}<br>${esc(tk.tier_name || tk.tier || "")} · ${t("tk_holder")}: ${esc(tk.holder_name || tk.holder || "")}</p>
    <div class="code">${esc(tk.code)}</div>
    ${cancelledEv ? `<span class="pill used">${t("tk_cancelled")}</span>` : `<span class="pill ${used ? "used" : "valid"}">${used ? t("tk_used") : t("tk_valid")}</span>`}
    ${!cancelledEv && !used ? calRowHtml(title, date, time, venue, city) : ""}
  </div><div class="qr" data-qr="${esc(tk.code)}"></div></div>`;
}
function drawQRCodes(){
  document.querySelectorAll("[data-qr]").forEach(el => {
    const code = el.dataset.qr;
    if (window.QRCode){ el.innerHTML = ""; new QRCode(el, { text: code, width: 104, height: 104, correctLevel: QRCode.CorrectLevel.M }); }
    else el.innerHTML = `<div class="qr-fallback">${esc(code)}</div>`;
  });
}
function viewConfirmed(){
  if (!CONFIRM) return `<div class="page"><div class="wrap"><div class="empty">${t("loading")}</div></div></div>`;
  const ev = findEvent(CONFIRM.eventId);
  return `<div class="page"><div class="wrap" style="max-width:820px;">
    <h2 style="color:var(--ok);">${t("ok_title")}</h2><p class="sub">${t("ok_sub")}</p>
    <div class="tkgrid" style="grid-template-columns:1fr;">${CONFIRM.tickets.map(tk => ticketCardApi(tk, ev)).join("")}</div>
    <p style="margin-top:22px;display:flex;gap:12px;flex-wrap:wrap;"><a class="btn" href="#" onclick="go('tickets');return false;">${t("ok_view")}</a>
    <a class="btn ghost" href="#" onclick="go('home','events');return false;">${t("ok_more")}</a></p>
  </div></div>`;
}
async function pollSession(sid) {
  VIEW = "confirmed"; CONFIRM = null; renderApp();
  for (let i = 0; i < 12; i++) {
    try {
      const d = await api("/api/orders/by-session/" + sid);
      if (d.status === "paid") { CONFIRM = { eventId: d.event_id, tickets: d.tickets }; await loadEvents(); renderApp(); return; }
    } catch (e) {}
    await new Promise(r => setTimeout(r, 2000));
  }
  CONFIRM = { eventId: null, tickets: [] }; renderApp();
}
function viewTickets(){
  const user = me();
  if (!user) return `<div class="page"><div class="wrap" style="max-width:640px;"><h2>${t("tk_title")}</h2>
    <div class="panel" style="text-align:center;padding:34px;"><p style="font-weight:600;color:var(--navy);">${t("tk_signin")}</p>
    <p style="margin-top:16px;"><button class="btn" onclick="openAuth('in')">${t("nav_signin")}</button></p></div></div></div>`;
  if (MY_TICKETS === null) return `<div class="page"><div class="wrap"><h2>${t("tk_title")}</h2><div class="empty">${t("loading")}</div></div></div>`;
  return `<div class="page"><div class="wrap"><h2>${t("tk_title")}</h2><p class="sub"></p>
  ${MY_TICKETS.length ? `<div class="tkgrid">${MY_TICKETS.map(tk => ticketCardApi(tk)).join("")}</div>` : `<div class="empty">${t("tk_empty")}</div>`}
  </div></div>`;
}
function maybeLoadTickets(){ if (me() && MY_TICKETS === null && !TK_INFLIGHT) loadMyTickets(); }
async function loadMyTickets(){
  if (!me() || TK_INFLIGHT) return;
  TK_INFLIGHT = true;
  try { const d = await api("/api/tickets/mine"); MY_TICKETS = d.tickets; } catch (e) { MY_TICKETS = []; }
  TK_INFLIGHT = false;
  if (VIEW === "tickets") renderApp();
}

/* ---------- check-in ---------- */
function viewCheckin(){
  if (!me()) return `<div class="page"><div class="wrap" style="max-width:640px;"><h2>${t("ci_title")}</h2>
    <div class="panel" style="text-align:center;padding:34px;"><p style="font-weight:600;color:var(--navy);">${t("signin_needed_checkin")}</p>
    <p style="margin-top:16px;"><button class="btn" onclick="openAuth('in')">${t("nav_signin")}</button></p></div></div></div>`;
  return `<div class="page"><div class="wrap" style="max-width:640px;"><h2>${t("ci_title")}</h2><p class="sub">${t("ci_sub")}</p>
  <div class="panel">
    <label class="fl">${t("tk_code")}</label>
    <div style="display:flex;gap:10px;flex-wrap:wrap;"><input class="fi" id="ciCode" style="flex:1;min-width:200px;" placeholder="${t("ci_ph")}">
    <button class="btn" onclick="checkCode()">${t("ci_check")}</button>
    <button class="btn ghost" id="scanBtn" onclick="startScan()">${t("ci_scan")}</button></div>
    ${viewScannerHtml()}
    <div class="ci-result" id="ciResult"></div>
  </div></div></div>`;
}
let ciFoundCode = null;
async function checkCode(){
  const code = document.getElementById("ciCode").value.trim().toUpperCase();
  const res = document.getElementById("ciResult");
  ciFoundCode = null;
  try {
    const d = await api("/api/checkin/verify", { method: "POST", body: { code } });
    const label = `${t("ci_for")} ${esc(d.ticket.event)} — ${esc(d.ticket.tier)} — ${esc(d.ticket.holder)}`;
    if (d.event_cancelled) { res.className = "ci-result bad"; res.innerHTML = `${t("ci_cancelled")}<br>${label}`; }
    else if (d.used) { res.className = "ci-result bad"; res.innerHTML = `${t("ci_used")}<br>${label}`; }
    else { ciFoundCode = code; res.className = "ci-result good"; res.innerHTML = `${t("ci_valid")}<br>${label}<br><button class="btn" style="margin-top:12px;" onclick="admitTicket()">${t("ci_admit")}</button>`; }
  } catch (e) {
    res.className = "ci-result bad";
    res.textContent = e.status === 404 ? t("ci_notfound") : e.status === 403 ? t("ci_forbidden") : (e.message || t("err_generic"));
  }
}
async function admitTicket(){
  if (!ciFoundCode) return;
  try { await api("/api/checkin/admit", { method: "POST", body: { code: ciFoundCode } }); }
  catch (e) { /* 409 = already used; the re-check below shows the truth */ }
  checkCode();
}

/* ---------- organizer ---------- */
function viewOrganizer(){
  PENDING_PHOTO = null;
  const user = me();
  if (!user) return `<div class="page"><div class="wrap" style="max-width:760px;"><h2>${t("orgp_title")}</h2><p class="sub">${t("orgp_sub")}</p>
    <div class="panel" style="text-align:center;padding:38px;"><p style="font-size:16px;color:var(--navy);font-weight:600;">${t("signin_needed")}</p>
    <p style="margin-top:16px;"><button class="btn" onclick="openAuth('up')">${t("a_signup")}</button></p></div></div></div>`;
  const catOpts = CATS.map(c => `<option value="${c}">${catName(c)}</option>`).join("");
  let stripeBlock = `<div class="panel" style="margin-bottom:20px;">${t("loading")}</div>`;
  if (STRIPE_STATUS) {
    stripeBlock = STRIPE_STATUS.ready
      ? `<div class="panel" style="margin-bottom:20px;border-color:#BFE8D4;"><b style="color:var(--ok);">✔ ${t("org_ready")}</b></div>`
      : `<div class="panel" style="margin-bottom:20px;"><h3 style="color:var(--navy);margin-bottom:6px;">${t("org_connect_t")}</h3><p style="color:var(--mut);line-height:1.55;">${t("org_connect_p")}</p>
         <p style="margin-top:14px;"><button class="btn" onclick="connectStripe()">${t("org_connect_btn")}</button></p>
         <div class="err" id="stripeErr"></div></div>`;
  }
  let myEvents = "";
  if (MY_EVENTS && MY_EVENTS.length) {
    myEvents = `<h3 style="color:var(--navy);margin:26px 0 12px;">${t("my_events")}</h3>` + MY_EVENTS.map(ev => {
      const pill = ev.status === "published" ? `<span class="pill valid">${t("status_live")}</span>`
        : ev.status === "cancelled" ? `<span class="pill used">${t("status_cancelled")}</span>`
        : `<span class="pill" style="background:#FFF3E0;color:#B96A1B;">${t("status_draft")}</span>`;
      const actions = ev.status === "cancelled" ? "" : `
        <button class="btn ghost" onclick="startEdit(${ev.id})">${t("edit_btn")}</button>
        ${ev.status !== "published" ? `<button class="btn" onclick="publishEvent(${ev.id})">${t("publish")}</button>` : ""}
        <button class="btn danger" onclick="CANCEL_ID=${ev.id};renderApp();">${t("cancel_btn")}</button>`;
      const confirmBox = CANCEL_ID === ev.id ? `<div class="confirmbox"><b>${t("cancel_confirm_t")}</b>
        <p>${t("cancel_confirm_p")}</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px;">
          <button class="btn danger" onclick="doCancelEvent(${ev.id})">${t("cancel_yes")}</button>
          <button class="btn ghost" onclick="CANCEL_ID=null;renderApp();">${t("cancel_no")}</button></div></div>` : "";
      return `<div class="tierrow"><div style="flex:1;min-width:220px;"><div class="tn">${esc(ev.title)}</div>
      <div class="tl">${fmtDate(ev.date)} · ${ev.sales ? `${ev.sales.orders} ${t("lbl_orders")} · ${money(ev.sales.gross_cents / 100)} ${t("lbl_gross")} · ${money(ev.sales.your_share_cents / 100)} ${t("lbl_share")}` : ""}</div></div>
      ${pill}${actions}</div>${confirmBox}`;
    }).join("");
  }
  const editing = EDIT_ID ? (MY_EVENTS || []).find(e => e.id === EDIT_ID) : null;
  return `<div class="page"><div class="wrap" style="max-width:760px;"><h2>${editing ? t("edit_t") : t("orgp_title")}</h2><p class="sub">${t("orgp_sub")}</p>
  ${stripeBlock}
  <div class="panel">
    <div class="err" id="orgErr"></div>${ORG_FLASH ? `<div class="okmsg" style="display:block;">${{ ok: t("f_ok"), draft: t("org_draft"), saved: t("edit_ok"), cancelled: t("cancel_done") }[ORG_FLASH] || ORG_FLASH}</div>` : ""}
    <label class="fl">${t("f_title")} *</label><input class="fi" id="fTitle" type="text" value="${editing ? esc(editing.title) : ""}">
    <label class="fl">${t("f_cat")}</label><select class="fi" id="fCat">${catOpts}</select>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">
      <div><label class="fl">${t("f_date")} *</label><input class="fi" id="fDate" type="date" value="${editing ? esc(editing.date) : ""}"></div>
      <div><label class="fl">${t("f_time")}</label><input class="fi" id="fTime" type="time" value="${editing ? esc(editing.time) : "19:00"}"></div>
    </div>
    <label class="fl">${t("f_venue")} *</label><input class="fi" id="fVenue" type="text" value="${editing ? esc(editing.venue) : ""}">
    <label class="fl">${t("f_city")} *</label><input class="fi" id="fCity" type="text" value="${editing ? esc(editing.city) : ""}">
    <label class="fl">${t("f_about")}</label><textarea class="fi" id="fAbout">${editing ? esc(editing.desc) : ""}</textarea>
    <label class="fl">${t("f_photo")}</label>
    ${editing && editing.image_url ? `<img src="${esc(imgSrc(editing.image_url))}" alt="" style="width:100%;max-height:180px;object-fit:cover;border-radius:12px;margin-bottom:10px;">` : ""}
    <input class="fi" id="fPhoto" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onchange="photoPicked(this)">
    <img id="photoPrev" alt="" style="display:none;width:100%;max-height:180px;object-fit:cover;border-radius:12px;margin-top:10px;">
    <p class="note">${t("f_photo_hint")}</p>
    <label class="fl">${t("f_tiers")}</label>
    <div id="tierRows"></div>
    <button class="btn ghost" onclick="addTierRow()">${t("f_add_tier")}</button>
    <p class="note" style="margin-top:16px;">${t("f_note")}</p>
    <button class="btn big" style="width:100%;margin-top:14px;" onclick="createEvent()">${editing ? t("save_btn") : t("f_publish")}</button>
    ${editing ? `<button class="btn ghost" style="width:100%;margin-top:10px;" onclick="EDIT_ID=null;renderApp();">${t("cancel_edit")}</button>` : ""}
  </div>
  <div id="myEventsWrap">${myEvents}</div>
  </div></div>`;
}
/* Event photo picked in the organizer form; uploaded right after the
   event is created or saved. Cleared whenever the form re-renders. */
let PENDING_PHOTO = null;
function photoPicked(input){
  const f = input.files && input.files[0];
  if (!f) { PENDING_PHOTO = null; return; }
  if (f.size > 5 * 1024 * 1024) { alert(t("photo_big")); input.value = ""; PENDING_PHOTO = null; return; }
  PENDING_PHOTO = f;
  const img = document.getElementById("photoPrev");
  if (img) { img.src = URL.createObjectURL(f); img.style.display = "block"; }
}
async function uploadPendingPhoto(eventId){
  if (!PENDING_PHOTO) return;
  const fd = new FormData();
  fd.append("image", PENDING_PHOTO);
  const r = await fetch(API + "/api/events/" + eventId + "/image", { method: "POST", headers: { Authorization: "Bearer " + token() }, body: fd });
  const data = await r.json().catch(() => ({}));
  PENDING_PHOTO = null;
  if (!r.ok) { const e = new Error(data.error || ("HTTP " + r.status)); e.code = data.code || null; throw e; }
}
function startEdit(id){
  EDIT_ID = id; CANCEL_ID = null; ORG_FLASH = null;
  renderApp();
  const ev = (MY_EVENTS || []).find(e => e.id === id);
  const cat = document.getElementById("fCat"); if (cat && ev) cat.value = ev.cat;
  const w = document.getElementById("tierRows");
  if (w && ev) { w.innerHTML = ""; ev.tiers.forEach(tier => addTierRow(tier)); }
  window.scrollTo({ top: 0 });
}
async function doCancelEvent(id){
  try {
    await api(`/api/events/${id}/cancel`, { method: "POST", body: {} });
    CANCEL_ID = null; if (EDIT_ID === id) EDIT_ID = null;
    ORG_FLASH = "cancelled";
    delete DIRECT_EVENTS[id];
    await loadEvents(); MY_EVENTS = null; loadOrganizer();
  } catch (e) { alert(errText(e)); }
}
function maybeLoadOrganizer(){ if (me() && STRIPE_STATUS === null && !ORG_INFLIGHT) loadOrganizer(); }
async function loadOrganizer(){
  if (!me() || ORG_INFLIGHT) return;
  ORG_INFLIGHT = true;
  try { STRIPE_STATUS = await api("/api/stripe/status"); } catch (e) { STRIPE_STATUS = { ready: false, connected: false }; }
  try { const d = await api("/api/organizer/events"); MY_EVENTS = d.events.map(mapEvent); } catch (e) { MY_EVENTS = []; }
  ORG_INFLIGHT = false;
  if (VIEW === "organizer") renderApp();
}
async function connectStripe(){
  try { const d = await api("/api/stripe/connect", { method: "POST", body: {} }); if (d.url) location.href = d.url; }
  catch (e) { const el = document.getElementById("stripeErr"); if (el){ el.textContent = e.status === 503 && !e.code ? t("err_unavailable") : errText(e); el.style.display = "block"; } }
}
function tierRowHtml(tier){
  const v = tier || {};
  return `<div class="tierrow tier-edit" ${v.id ? `data-tid="${v.id}"` : ""}>
    <input class="fi tname" style="flex:2;min-width:150px;" placeholder="${t("f_tier_name")}" value="${v.name ? esc(v.name) : ""}">
    <input class="fi tprice" style="flex:1;min-width:90px;" type="number" min="0" step="0.01" placeholder="${t("f_tier_price")}" value="${v.price !== undefined ? v.price : ""}">
    <input class="fi tqty" style="flex:1;min-width:90px;" type="number" min="1" step="1" placeholder="${t("f_tier_qty")}" value="${v.qty !== undefined ? v.qty : ""}">
  </div>`;
}
function addTierRow(tier){ const w = document.getElementById("tierRows"); if (w) w.insertAdjacentHTML("beforeend", tierRowHtml(tier)); }
async function createEvent(){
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
    if (name && !isNaN(price) && price >= 0 && qty > 0) {
      const tier = { name, price_cents: Math.round(price * 100), qty };
      if (r.dataset.tid) tier.id = Number(r.dataset.tid);
      tiers.push(tier);
    }
  });
  const err = document.getElementById("orgErr");
  if (!title || !date || !venue || !city || !tiers.length){ err.textContent = t("f_err"); err.style.display = "block"; return; }
  try {
    if (EDIT_ID) {
      const editId = EDIT_ID;
      await api(`/api/events/${editId}`, { method: "PUT", body: { title, category: cat, date, time, venue, city, description: about, tiers } });
      let photoFailed = false;
      if (PENDING_PHOTO) { try { await uploadPendingPhoto(editId); } catch (e) { photoFailed = true; } }
      err.style.display = "none";
      ORG_FLASH = "saved"; EDIT_ID = null;
      await loadEvents(); MY_EVENTS = null; loadOrganizer(); renderApp();
      if (photoFailed) alert(t("photo_failed"));
      return;
    }
    const d = await api("/api/events", { method: "POST", body: { title, category: cat, date, time, venue, city, description: about, tiers } });
    let photoFailed = false;
    if (PENDING_PHOTO && d.event) { try { await uploadPendingPhoto(d.event.id); } catch (e) { photoFailed = true; } }
    err.style.display = "none";
    ORG_FLASH = d.published ? "ok" : "draft";
    await loadEvents(); loadOrganizer();
    if (photoFailed) { renderApp(); alert(t("photo_failed")); }
    else if (d.published) setTimeout(() => go("home", "events"), 1200);
    else renderApp();
  } catch (e) { err.textContent = errText(e); err.style.display = "block"; }
}
async function publishEvent(id){
  try { await api(`/api/events/${id}/publish`, { method: "POST", body: {} }); await loadEvents(); MY_EVENTS = null; loadOrganizer(); }
  catch (e) { alert(errText(e)); }
}

/* ---------- contact (Batch 3) ---------- */
let CONTACT_SENT = false;
function viewContact(){
  const user = me();
  return `<div class="page"><div class="wrap" style="max-width:640px;"><h2>${t("ct_title")}</h2><p class="sub">${t("ct_sub")}</p>
  <p class="sub" style="margin-top:-14px;">${t("ct_direct")} <a href="mailto:tixaliofficial@gmail.com" style="color:var(--orange);font-weight:700;">tixaliofficial@gmail.com</a></p>
  <div class="panel">
    ${CONTACT_SENT ? `<div class="okmsg" style="display:block;">${t("ct_ok")}</div>` : ""}
    <div class="err" id="ctErr"></div>
    <label class="fl">${t("ct_name")} *</label><input class="fi" id="ctName" type="text" autocomplete="name" value="${user ? esc(user.name) : ""}">
    <label class="fl">${t("ct_email")} *</label><input class="fi" id="ctEmail" type="email" autocomplete="email" value="${user ? esc(user.email) : ""}">
    <label class="fl">${t("ct_msg")} *</label><textarea class="fi" id="ctMsg" rows="5"></textarea>
    <button class="btn big" style="width:100%;margin-top:14px;" onclick="sendContact()">${t("ct_send")}</button>
  </div></div></div>`;
}
async function sendContact(){
  const name = document.getElementById("ctName").value.trim();
  const email = document.getElementById("ctEmail").value.trim();
  const message = document.getElementById("ctMsg").value.trim();
  const err = document.getElementById("ctErr");
  if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || message.length < 5) { err.textContent = t("err_bad_input"); err.style.display = "block"; return; }
  try {
    await api("/api/contact", { method: "POST", body: { name, email, message } });
    CONTACT_SENT = true; renderApp();
  } catch (e) { err.textContent = errText(e); err.style.display = "block"; }
}

/* ---------- organizer public page (Batch 3) ---------- */
function viewOrgPage(id){
  if (!ORG_PAGE || String(ORG_PAGE.organizer.id) !== String(id)) return `<div class="page"><div class="wrap"><div class="empty">${t("loading")}</div></div></div>`;
  const org = ORG_PAGE.organizer;
  const grid = ORG_PAGE.events.length ? ORG_PAGE.events.map(eventCard).join("") : `<div class="empty">${t("org_none")}</div>`;
  return `<div class="page"><div class="wrap">
    <p style="margin-bottom:16px;"><a href="#" onclick="go('home','events');return false;" style="color:var(--orange);font-weight:700;">${t("back")}</a></p>
    <h2>${t("org_page_events")} ${esc(org.name)}</h2><p class="sub"></p>
    <div class="share-row"><span>${t("share_t")}:</span>
      <a class="share-btn wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(org.name + " — Tixali")}%20${encodeURIComponent(location.origin + location.pathname + "?organizer=" + org.id)}">${t("share_wa")}</a>
      <button class="share-btn" onclick="copyLink(this, '${location.origin + location.pathname}?organizer=${org.id}')">${t("share_copy")}</button></div>
    <div class="grid">${grid}</div>
  </div></div>`;
}
function maybeLoadOrgPage(id){ if ((!ORG_PAGE || String(ORG_PAGE.organizer.id) !== String(id)) && !ORG_PAGE_INFLIGHT) loadOrgPage(id); }
async function loadOrgPage(id){
  ORG_PAGE_INFLIGHT = true;
  try { const d = await api("/api/organizers/" + id); ORG_PAGE = { organizer: d.organizer, events: d.events.map(mapEvent) }; }
  catch (e) { ORG_PAGE = { organizer: { id, name: "" }, events: [] }; }
  ORG_PAGE_INFLIGHT = false;
  if (VIEW === "orgpage") renderApp();
}

/* ---------- admin dashboard (Batch 3) ---------- */
function viewAdmin(){
  const user = me();
  if (!user || user.role !== "admin") return `<div class="page"><div class="wrap" style="max-width:640px;"><h2>${t("adm_title")}</h2>
    <div class="panel" style="text-align:center;padding:34px;"><p style="font-weight:600;color:var(--navy);">${t("signin_needed")}</p>
    <p style="margin-top:16px;"><button class="btn" onclick="openAuth('in')">${t("nav_signin")}</button></p></div></div></div>`;
  if (!ADMIN_DATA) return `<div class="page"><div class="wrap"><h2>${t("adm_title")}</h2><div class="empty">${t("loading")}</div></div></div>`;
  const d = ADMIN_DATA;
  const stat = (label, val) => `<div class="stat"><div class="sv">${val}</div><div class="sl">${label}</div></div>`;
  const orderRows = d.orders.length ? d.orders.map(o => `<tr><td>#${o.id}</td><td>${esc(o.event_title)}</td><td>${esc(o.buyer_name)}<br><span class="tl">${esc(o.buyer_email)}</span></td><td>${money(o.total_cents / 100)}</td><td>${o.status}${o.transfer_status === "held" ? " · held" : o.transfer_status === "released" ? " · paid out" : ""}</td></tr>`).join("") : `<tr><td colspan="5">${t("adm_none")}</td></tr>`;
  const eventRows = d.events_list.length ? d.events_list.map(e => `<tr><td>${esc(e.title)}</td><td>${esc(e.organizer_name || "")}</td><td>${fmtDate(e.date)}</td><td>${e.status}</td><td>${e.sales ? e.sales.orders : 0}</td></tr>`).join("") : `<tr><td colspan="5">${t("adm_none")}</td></tr>`;
  const msgRows = d.messages.length ? d.messages.map(m => `<div class="msgrow"><b>${esc(m.name)}</b> <span class="tl">&lt;${esc(m.email)}&gt; · ${new Date(m.created_at).toLocaleString()}</span><p>${esc(m.message)}</p></div>`).join("") : `<p class="tl">${t("adm_none")}</p>`;
  const subRows = (d.subscribers_list && d.subscribers_list.length) ? d.subscribers_list.map(s => `<div class="msgrow"><b>${esc(s.email)}</b> <span class="tl">· ${new Date(s.created_at).toLocaleString()}</span></div>`).join("") : `<p class="tl">${t("adm_none")}</p>`;
  return `<div class="page"><div class="wrap"><h2>${t("adm_title")}</h2><p class="sub"></p>
  ${ADMIN_FLASH ? `<div class="okmsg" style="display:block;">${t("adm_released")}</div>` : ""}
  <div class="stat-grid">
    ${stat(t("adm_users"), d.users)}${stat(t("adm_events"), d.events)}${stat(t("adm_orders"), d.orders_paid)}
    ${stat(t("adm_refunded"), d.orders_refunded)}${stat(t("adm_gross"), money(d.gross_cents / 100))}${stat(t("adm_held"), money(d.held_cents / 100))}
    ${stat(t("adm_subscribers"), d.subscribers || 0)}
  </div>
  <p style="margin:18px 0 26px;"><button class="btn" onclick="releasePayouts()">${t("adm_release")}</button></p>
  <h3 style="color:var(--navy);margin-bottom:10px;">${t("adm_recent_orders")}</h3>
  <div class="tablewrap"><table class="adm"><thead><tr><th>#</th><th>Event</th><th>Buyer</th><th>Total</th><th>Status</th></tr></thead><tbody>${orderRows}</tbody></table></div>
  <h3 style="color:var(--navy);margin:26px 0 10px;">${t("adm_all_events")}</h3>
  <div class="tablewrap"><table class="adm"><thead><tr><th>Event</th><th>Organizer</th><th>Date</th><th>Status</th><th>Orders</th></tr></thead><tbody>${eventRows}</tbody></table></div>
  <h3 style="color:var(--navy);margin:26px 0 10px;">${t("adm_messages")}</h3>
  <div class="panel">${msgRows}</div>
  <h3 style="color:var(--navy);margin:26px 0 10px;">${t("adm_subscribers")}</h3>
  <div class="panel">${subRows}</div>
  </div></div>`;
}
function maybeLoadAdmin(){ if (me() && me().role === "admin" && !ADMIN_DATA && !ADMIN_INFLIGHT) loadAdmin(); }
async function loadAdmin(){
  ADMIN_INFLIGHT = true;
  try { ADMIN_DATA = await api("/api/admin/overview"); } catch (e) { ADMIN_DATA = null; }
  ADMIN_INFLIGHT = false;
  if (VIEW === "admin") renderApp();
}
async function releasePayouts(){
  try { await api("/api/admin/release-payouts", { method: "POST", body: {} }); ADMIN_FLASH = true; ADMIN_DATA = null; loadAdmin(); }
  catch (e) { alert(errText(e)); }
}

/* ---------- legal pages ---------- */
function openLegal(kind){ VIEW = "legal"; VIEW_ARG = kind; renderApp(); window.scrollTo({ top: 0 }); document.getElementById("navLinks").classList.remove("open"); }
function viewLegal(kind){
  const conf = { terms: ["legal_terms", "terms_body"], privacy: ["legal_privacy", "privacy_body"], refund: ["legal_refund", "refund_body"], about: ["about_title", "about_body"] }[kind] || ["legal_terms", "terms_body"];
  const others = [["terms", "legal_terms"], ["privacy", "legal_privacy"], ["refund", "legal_refund"]].filter(([k]) => k !== kind)
    .map(([k, lk]) => `<a href="#" onclick="openLegal('${k}');return false;">${t(lk)}</a>`).join("");
  return `<div class="page"><div class="wrap" style="max-width:820px;">
    <p style="margin-bottom:16px;"><a href="#" onclick="go('home');return false;" style="color:var(--orange);font-weight:700;">${t("back")}</a></p>
    <h2>${t(conf[0])}</h2><p class="sub"></p>
    <div class="panel legal">${t(conf[1])}</div>
    <p class="legal-nav">${others}</p>
  </div></div>`;
}

/* ---------- camera QR scanning ---------- */
let SCAN = null; // {stream, raf}
function viewScannerHtml(){
  return `<div class="scanwrap" id="scanWrap" hidden>
    <div class="scanstage"><video id="scanVideo" playsinline muted></video>
    <div class="scanbox"><span class="c tl"></span><span class="c tr"></span><span class="c bl"></span><span class="c br"></span><div class="scanline"></div></div></div>
    <p class="scanmsg">${t("ci_scanning")}</p>
    <button class="btn ghost" onclick="stopScan();document.getElementById('scanWrap').hidden=true;document.getElementById('scanBtn').hidden=false;">${t("ci_stop")}</button>
  </div>`;
}
async function startScan(){
  const wrap = document.getElementById("scanWrap"), btn = document.getElementById("scanBtn"), res = document.getElementById("ciResult");
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.jsQR) { res.className = "ci-result bad"; res.textContent = t("ci_cam_err"); return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
    const video = document.getElementById("scanVideo");
    video.srcObject = stream; await video.play();
    wrap.hidden = false; btn.hidden = true;
    const canvas = document.createElement("canvas");
    SCAN = { stream, raf: 0 };
    const tick = () => {
      if (!SCAN) return;
      if (video.readyState === video.HAVE_ENOUGH_DATA) {
        canvas.width = video.videoWidth; canvas.height = video.videoHeight;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(video, 0, 0);
        const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const found = window.jsQR(img.data, img.width, img.height);
        if (found && found.data) {
          const code = found.data.trim().toUpperCase();
          stopScan(); wrap.hidden = true; btn.hidden = false;
          const input = document.getElementById("ciCode"); if (input) input.value = code;
          checkCode(); return;
        }
      }
      SCAN.raf = requestAnimationFrame(tick);
    };
    tick();
  } catch (e) { res.className = "ci-result bad"; res.textContent = t("ci_cam_err"); }
}
function stopScan(){
  if (SCAN) { cancelAnimationFrame(SCAN.raf); SCAN.stream.getTracks().forEach(tr => tr.stop()); SCAN = null; }
}

/* ---------- password reset ---------- */
function viewReset(){
  return `<div class="page"><div class="wrap" style="max-width:480px;"><h2>${t("reset_t")}</h2><p class="sub"></p>
  <div class="panel"><div class="err" id="resetErr"></div><div class="okmsg" id="resetOk">${t("reset_ok")}</div>
    <label class="fl">${t("a_pass")} *</label><input class="fi" id="resetPass" type="password" autocomplete="new-password">
    <button class="btn big" style="width:100%;margin-top:16px;" onclick="doReset()">${t("reset_btn")}</button>
  </div></div></div>`;
}
async function doReset(){
  const pass = document.getElementById("resetPass").value;
  try { await api("/api/auth/reset", { method: "POST", body: { token: RESET_TOKEN, password: pass } });
    document.getElementById("resetOk").style.display = "block";
    setTimeout(() => openAuth("in"), 1000);
  } catch (e) { const el = document.getElementById("resetErr"); el.textContent = errText(e); el.style.display = "block"; }
}

/* ---------- auth ---------- */
function renderUserArea(){
  const user = me();
  const area = document.getElementById("userArea");
  if (!area) return;
  area.innerHTML = user
    ? `<span>${t("a_welcome")} ${esc(user.name.split(" ")[0])}</span>${user.role === "admin" ? `<button class="linklike" onclick="go('admin')">Admin</button>` : ""}<button class="linklike" onclick="signOut()">${t("nav_signout")}</button>`
    : `<button class="linklike" onclick="openAuth('in')">${t("nav_signin")}</button>`;
}
function openAuth(mode){
  const modal = document.getElementById("authModal"); const body = document.getElementById("authBody");
  if (mode === "forgot") {
    body.innerHTML = `<h3>${t("forgot")}</h3>
      <div class="err" id="authErr"></div><div class="okmsg" id="authOk">${t("forgot_sent")}</div>
      <label class="fl">${t("a_email")} *</label><input class="fi" id="auEmail" type="email" autocomplete="email">
      <button class="btn big" style="width:100%;margin-top:18px;" onclick="doForgot()">${t("forgot")}</button>
      <button class="switch-link" onclick="openAuth('in')">${t("a_yes")}</button>`;
  } else {
    const isUp = mode === "up";
    body.innerHTML = `<h3>${isUp ? t("a_signup") : t("a_signin")}</h3>
      <div class="err" id="authErr"></div>
      ${isUp ? `<label class="fl">${t("a_name")} *</label><input class="fi" id="auName" type="text" autocomplete="name">
      <label class="fl">${t("a_type")}</label><select class="fi" id="auType"><option value="buyer">${t("a_type_buyer")}</option><option value="organizer">${t("a_type_org")}</option></select>` : ""}
      <label class="fl">${t("a_email")} *</label><input class="fi" id="auEmail" type="email" autocomplete="email">
      <label class="fl">${t("a_pass")} *</label><input class="fi" id="auPass" type="password" autocomplete="${isUp ? "new-password" : "current-password"}">
      <button class="btn big" style="width:100%;margin-top:18px;" onclick="doAuth('${mode}')">${isUp ? t("a_btn_up") : t("a_btn_in")}</button>
      ${isUp ? "" : `<button class="switch-link" onclick="openAuth('forgot')">${t("forgot")}</button><br>`}
      <button class="switch-link" onclick="openAuth('${isUp ? "in" : "up"}')">${isUp ? t("a_yes") : t("a_no")}</button>`;
  }
  modal.hidden = false; applyI18n();
}
function closeAuth(){ document.getElementById("authModal").hidden = true; }
async function doForgot(){
  const email = document.getElementById("auEmail").value.trim();
  try { await api("/api/auth/forgot", { method: "POST", body: { email } }); document.getElementById("authOk").style.display = "block"; }
  catch (e) { const el = document.getElementById("authErr"); el.textContent = errText(e); el.style.display = "block"; }
}
async function doAuth(mode){
  const email = document.getElementById("auEmail").value.trim();
  const pass = document.getElementById("auPass").value;
  const err = document.getElementById("authErr");
  try {
    let d;
    if (mode === "up") {
      const name = document.getElementById("auName").value.trim();
      const accountType = document.getElementById("auType").value;
      if (!name) { err.textContent = t("a_err"); err.style.display = "block"; return; }
      d = await api("/api/auth/register", { method: "POST", body: { name, email, password: pass, accountType } });
    } else {
      d = await api("/api/auth/login", { method: "POST", body: { email, password: pass } });
    }
    localStorage.setItem("tixali_token", d.token);
    store.set("tixali_user", d.user);
    MY_TICKETS = null; MY_EVENTS = null; STRIPE_STATUS = null;
    closeAuth(); renderApp();
  } catch (e) { err.textContent = errText(e, "a_err"); err.style.display = "block"; }
}
function signOut(){
  localStorage.removeItem("tixali_token"); localStorage.removeItem("tixali_user");
  MY_TICKETS = null; MY_EVENTS = null; STRIPE_STATUS = null; ADMIN_DATA = null; ORG_PAGE = null; EDIT_ID = null; CANCEL_ID = null;
  renderApp();
}

/* ---------- boot ---------- */
document.getElementById("burger").addEventListener("click", () => document.getElementById("navLinks").classList.toggle("open"));
document.getElementById("authModal").addEventListener("click", e => { if (e.target.id === "authModal") closeAuth(); });
(function boot(){
  document.documentElement.lang = LANG;
  const params = new URLSearchParams(location.search);
  if (params.get("reset")) { RESET_TOKEN = params.get("reset"); VIEW = "reset"; }
  renderApp();
  loadEvents();
  if (params.get("session_id")) { pollSession(params.get("session_id")); history.replaceState({}, "", location.pathname); }
  else if (params.get("stripe") === "done") { go("organizer"); history.replaceState({}, "", location.pathname); }
  else if (params.get("event")) { openEvent(params.get("event")); }
  else if (params.get("organizer")) { openOrganizer(params.get("organizer")); }
})();
