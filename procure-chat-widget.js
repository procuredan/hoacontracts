/*!
 * Procure Media — first-party site chat widget (factory file)
 * ---------------------------------------------------------------------------
 * A lazy-loaded chat panel that runs the server-side chat flow (engine POST /chat).
 * The engine holds the LLM key, the flow (voice_scripts `words.chat`) and the lead write.
 * This file is ONLY the UI + the section-B transport. It is config-driven (window.PMCW_CONFIG,
 * set by the page) — NO hostname table — so the same file ships to any site with chat on.
 * Self-contained, namespaced (.pmcw-*). Loaded on the first "Chat now" tap or at idle,
 * never before first paint (the page controls that). Exposes window.PMCW = { open, close }.
 * Contract: BRIEF-HOA-chat-launch-2026-12-15.md section B.
 * ---------------------------------------------------------------------------
 */
(function () {
  if (window.__pmChatWidget) return;            // guard against double-include
  window.__pmChatWidget = true;

  var CFG = window.PMCW_CONFIG || {};
  var ENGINE = (CFG.engine || 'https://procure-lead-engine.dan-fda.workers.dev').replace(/\/$/, '');
  var CONFIG = {
    CHAT: ENGINE + '/chat',
    PARTIAL: ENGINE + '/partial',
    SITE: CFG.site || (location.hostname || '').replace(/^www\./, ''),
    BRAND: CFG.brand || '',
    AGENT: CFG.agentName || '',
    CHAT_CONV: CFG.chatConversionSendTo || '',          // chat-lead Ads conversion send_to; empty = nothing fires
    PHONE_DISPLAY: CFG.phoneDisplay || '',
    PHONE_TEL: CFG.phoneTel || '',
    CONSENT_HTML: CFG.consentHtml || '',          // the on-screen consent line (page supplies it)
    getCtx: (typeof CFG.getCtx === 'function') ? CFG.getCtx : function () { return (CFG.ctx || {}); }
  };

  var C = { navy:'#0A2540', navyDark:'#07253D', gold:'#F6A821', goldDark:'#C98A12',
            text:'#142132', muted:'#6E7A8A', line:'#E5EBF2', light:'#F5F7FA' };

  var css = [
    '.pmcw-btn{position:fixed;right:16px;bottom:72px;z-index:2147483000;display:flex;align-items:center;gap:9px;',
      'background:'+C.navy+';color:#fff;border:1.5px solid rgba(255,255,255,.18);border-radius:999px;padding:12px 18px;font:800 15px/1 Inter,system-ui,sans-serif;',
      'cursor:pointer;box-shadow:0 10px 28px rgba(10,37,64,.32);}',
    '.pmcw-btn svg{width:20px;height:20px;display:block;}',
    '@media(min-width:900px){.pmcw-btn{bottom:20px;}}',
    '.pmcw-panel{position:fixed;right:16px;bottom:16px;z-index:2147483001;width:372px;max-width:calc(100vw - 24px);',
      'display:none;flex-direction:column;background:#fff;border-radius:18px;overflow:hidden;',
      'box-shadow:0 24px 60px rgba(7,37,61,.34);font:400 15px/1.5 Inter,system-ui,sans-serif;color:'+C.text+';}',
    '.pmcw-panel.pmcw-open{display:flex;}',
    '@media(max-width:520px){',
      '.pmcw-panel{right:0;left:0;top:0;bottom:auto;width:auto;max-width:none;height:100vh;height:100dvh;border-radius:0;}',
      '.pmcw-wrap{height:auto;flex:1 1 auto;min-height:0;}',
      '.pmcw-head{padding:12px 14px;}.pmcw-head p{display:none;}',
    '}',
    '.pmcw-head{background:linear-gradient(160deg,'+C.navy+' 0%,'+C.navyDark+' 100%);color:#fff;padding:15px 16px;display:flex;align-items:center;justify-content:space-between;gap:10px;}',
    '.pmcw-head h3{margin:0;font:800 15.5px/1.2 Inter,sans-serif;}',
    '.pmcw-head p{margin:2px 0 0;font-size:12px;color:#CBD6E4;}',
    '.pmcw-x{background:rgba(255,255,255,.14);border:none;color:#fff;width:30px;height:30px;border-radius:8px;font-size:18px;cursor:pointer;line-height:1;flex:0 0 auto;}',
    '.pmcw-wrap{display:flex;flex-direction:column;height:min(520px,70vh);}',
    '.pmcw-thread{flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:10px;padding:14px;}',
    '.pmcw-b{max-width:86%;padding:10px 13px;border-radius:14px;font-size:14px;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere;}',
    '.pmcw-b.bot{align-self:flex-start;background:'+C.light+';border:1px solid '+C.line+';color:'+C.text+';border-bottom-left-radius:5px;}',
    '.pmcw-b.me{align-self:flex-end;background:'+C.navy+';color:#fff;border-bottom-right-radius:5px;}',
    '.pmcw-typing{align-self:flex-start;display:flex;gap:4px;padding:12px 14px;background:'+C.light+';border:1px solid '+C.line+';border-radius:14px;border-bottom-left-radius:5px;}',
    '.pmcw-typing i{width:7px;height:7px;border-radius:50%;background:'+C.muted+';animation:pmcw-bounce 1.2s infinite;}',
    '.pmcw-typing i:nth-child(2){animation-delay:.15s;}.pmcw-typing i:nth-child(3){animation-delay:.3s;}',
    '@keyframes pmcw-bounce{0%,60%,100%{opacity:.3;transform:translateY(0);}30%{opacity:1;transform:translateY(-3px);}}',
    '.pmcw-foot{flex:0 0 auto;border-top:1px solid '+C.line+';padding:10px 12px 12px;}',
    '.pmcw-inputrow{display:flex;gap:8px;align-items:flex-end;}',
    '.pmcw-inputrow textarea{flex:1;border:1.5px solid '+C.line+';border-radius:12px;padding:10px 12px;font:400 16px Inter,sans-serif;color:'+C.text+';resize:none;height:42px;max-height:92px;}',
    '.pmcw-inputrow textarea:focus{outline:none;border-color:'+C.gold+';box-shadow:0 0 0 3px rgba(246,168,33,.16);}',
    '.pmcw-inputrow button{flex:0 0 auto;background:'+C.gold+';color:'+C.navy+';border:none;border-radius:12px;padding:0 16px;height:42px;font:900 14px Inter,sans-serif;cursor:pointer;}',
    '.pmcw-inputrow button:disabled{opacity:.5;cursor:default;}',
    '.pmcw-consent{margin:9px 2px 0;font-size:10.5px;line-height:1.45;color:'+C.muted+';}',
    '.pmcw-consent a{color:'+C.goldDark+';}',
    '.pmcw-actions{display:flex;flex-direction:column;gap:8px;margin-top:2px;}',
    '.pmcw-action{text-align:left;background:#fff;border:1.5px solid '+C.gold+';border-radius:12px;min-height:44px;padding:11px 14px;font:800 14px Inter,sans-serif;color:'+C.navy+';cursor:pointer;}',
    '.pmcw-action:hover{background:'+C.light+';}',
    '.pmcw-call{display:block;text-align:center;background:'+C.navy+';color:#fff;border-radius:11px;padding:11px 18px;font:800 14px Inter,sans-serif;text-decoration:none;}',
    '@media(prefers-reduced-motion:reduce){.pmcw-typing i{animation:none;}}'
  ].join('');

  var style = document.createElement('style');
  style.setAttribute('data-pmcw', '');
  style.textContent = css;
  document.head.appendChild(style);

  var PHONE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg>';
  var CHAT_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-8.5 8.5 8.5 8.5 0 0 1-3.6-.8L3 21l1.9-5.4A8.5 8.5 0 1 1 21 11.5z"/></svg>';

  // launcher bubble (persistent entry once the widget is loaded)
  var btn = document.createElement('button');
  btn.className = 'pmcw-btn'; btn.type = 'button'; btn.setAttribute('aria-label', 'Open chat');
  btn.innerHTML = CHAT_SVG + '<span>Chat now</span>';
  var panel = document.createElement('div');
  panel.className = 'pmcw-panel'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Chat with ' + CONFIG.BRAND);
  function mount() { if (!document.body || btn.parentNode) return; document.body.appendChild(btn); document.body.appendChild(panel); }
  if (document.readyState !== 'loading') mount(); else document.addEventListener('DOMContentLoaded', mount);

  var state = { messages: [], leadToken: '', done: false, busy: false, opened: false, captured: false, msgs: 0, flowVersion: '', checkTimer: null, checks: 0 };

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }

  function render() {
    panel.innerHTML =
      '<div class="pmcw-head"><div><h3>' + (CONFIG.AGENT ? esc(CONFIG.AGENT) + ' · automated assistant' : 'Automated assistant') + '</h3><p>' + esc(CONFIG.BRAND) + '</p></div>'
      + '<button class="pmcw-x" type="button" aria-label="Close chat">&times;</button></div>'
      + '<div class="pmcw-wrap"><div class="pmcw-thread" id="pmcw-thread"></div>'
      + '<div class="pmcw-foot"><div class="pmcw-inputrow">'
      + '<textarea id="pmcw-in" rows="1" placeholder="Type your message…" aria-label="Your message"></textarea>'
      + '<button id="pmcw-go" type="button">Send</button></div>'
      + (CONFIG.CONSENT_HTML ? '<div class="pmcw-consent">' + CONFIG.CONSENT_HTML + '</div>' : '')
      + '</div></div>';
    panel.querySelector('.pmcw-x').addEventListener('click', close);
    var go = document.getElementById('pmcw-go'), inp = document.getElementById('pmcw-in');
    go.addEventListener('click', sendUser);
    go.addEventListener('mousedown', function (e) { e.preventDefault(); });   // keep the keyboard up: Send must not steal focus from the input
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendUser(); } });
    inp.addEventListener('input', function () { inp.style.height = 'auto'; inp.style.height = Math.min(inp.scrollHeight, 92) + 'px'; });
  }

  function bubble(role, text) {
    var t = document.getElementById('pmcw-thread'); if (!t) return;
    var d = document.createElement('div');
    d.className = 'pmcw-b ' + (role === 'user' ? 'me' : 'bot');
    d.textContent = text;
    t.appendChild(d); t.scrollTop = t.scrollHeight;
  }
  function typing(on) {
    var t = document.getElementById('pmcw-thread'); if (!t) return;
    var ex = document.getElementById('pmcw-typing'); if (ex) ex.remove();
    if (on) { var d = document.createElement('div'); d.className = 'pmcw-typing'; d.id = 'pmcw-typing';
      d.innerHTML = '<i></i><i></i><i></i>'; t.appendChild(d); t.scrollTop = t.scrollHeight; }
  }
  function setBusy(b) {
    state.busy = b;
    var go = document.getElementById('pmcw-go');
    if (go) go.disabled = b;                 // block double-send via the button; never disable the input (keeps the keyboard up), never blur/focus from code
  }
  function lockInput() {
    var foot = panel.querySelector('.pmcw-foot');
    if (foot && CONFIG.PHONE_TEL) foot.innerHTML = '<a class="pmcw-call" href="tel:' + esc(CONFIG.PHONE_TEL) + '" data-callpos="chat">' + 'Call ' + esc(CONFIG.PHONE_DISPLAY) + '</a>';
  }

  // ---- tracking beacons (section B): /partial top-level chat fields; never touches last_field ----
  function ga(n, p) { try { if (window.gtag) gtag('event', n, p || {}); } catch (e) {} }
  function partial(obj) {
    try {
      var ctx = CONFIG.getCtx() || {};
      var sid = ctx.pm_sid; if (!sid) return;
      var body = Object.assign({ session_id: sid, site: CONFIG.SITE }, obj);
      var b = new Blob([JSON.stringify(body)], { type: 'text/plain' });
      if (navigator.sendBeacon) navigator.sendBeacon(CONFIG.PARTIAL, b);
      else fetch(CONFIG.PARTIAL, { method: 'POST', body: JSON.stringify(body), mode: 'no-cors', keepalive: true });
    } catch (e) {}
  }

  function sendUser() {
    var inp = document.getElementById('pmcw-in'); if (!inp || state.busy || state.done) return;
    var text = inp.value.trim(); if (!text) return;
    inp.value = ''; inp.style.height = '42px';
    clearTimeout(state.checkTimer); clearActions();
    state.messages.push({ role: 'user', content: text });
    bubble('user', text);
    state.msgs += 1;
    if (state.msgs === 1) ga('chat_start', { site: CONFIG.SITE });
    partial({ chat_msgs: state.msgs });
    fetchTurn();
  }

  // A2 connect-check: when a reply starts a live connect it carries check_after (seconds).
  // Poll /chat again with event:"connect_check" (no new visitor message, no chat_msgs, no GA4),
  // show a non-empty reply, follow at most 3 times; cancelled by a visitor message or a close.
  function scheduleCheck(d) {
    var after = parseInt(d && d.check_after, 10);
    if (!(after > 0) || state.checks >= 3 || state.done) return;
    clearTimeout(state.checkTimer);
    state.checkTimer = setTimeout(sendCheck, after * 1000);
  }
  function sendCheck() {
    if (state.done || !panel.classList.contains('pmcw-open')) return; // panel closed / page left -> send nothing
    state.checks += 1;
    typing(true);
    var payload = { site: CONFIG.SITE, messages: state.messages, ctx: CONFIG.getCtx(), _gotcha: '', event: 'connect_check' };
    if (state.leadToken) payload.lead_token = state.leadToken;
    fetch(CONFIG.CHAT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        typing(false); d = d || {};
        if (d.lead_token) state.leadToken = d.lead_token;
        if (d.flow_version) state.flowVersion = d.flow_version;
        if (d.reply) { state.messages.push({ role: 'assistant', content: d.reply }); bubble('bot', d.reply); }
        if (d.captured && !state.captured) { state.captured = true; partial({ chat_captured: 1 }); ga('generate_lead', { method: 'chat', site: CONFIG.SITE }); if (CONFIG.CHAT_CONV) ga('conversion', { send_to: CONFIG.CHAT_CONV }); }
        if (d.done) { state.done = true; lockInput(); }
        if (!d.done && Array.isArray(d.actions) && d.actions.length) renderActions(d.actions);
        scheduleCheck(d);
      })
      .catch(function () { typing(false); });
  }
  function clearActions() { var a = document.getElementById('pmcw-actions'); if (a) a.remove(); }
  function renderActions(actions) {
    clearActions();
    var t = document.getElementById('pmcw-thread'); if (!t) return;
    var wrap = document.createElement('div'); wrap.className = 'pmcw-actions'; wrap.id = 'pmcw-actions';
    actions.forEach(function (a) {
      if (!a || !a.key) return;                                  // show any key the engine sends; do not hard-code
      var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'pmcw-action';
      btn.textContent = a.label || a.key;
      btn.addEventListener('click', function () { chooseAction(a.key, a.label || a.key); });
      wrap.appendChild(btn);
    });
    t.appendChild(wrap); t.scrollTop = t.scrollHeight;
  }
  function chooseAction(key, label) {                            // a tap is a visitor message with event:key
    if (state.busy || state.done) return;
    clearActions(); clearTimeout(state.checkTimer);
    state.messages.push({ role: 'user', content: label });
    bubble('user', label);
    state.msgs += 1;
    if (state.msgs === 1) ga('chat_start', { site: CONFIG.SITE });
    partial({ chat_msgs: state.msgs });
    ga('chat_choice', { key: key, site: CONFIG.SITE });
    fetchTurn(key);
  }
  function fetchTurn(evt) {
    setBusy(true); typing(true);
    var payload = { site: CONFIG.SITE, messages: state.messages, ctx: CONFIG.getCtx(), _gotcha: '' };
    if (evt) payload.event = evt;
    if (state.leadToken) payload.lead_token = state.leadToken;
    fetch(CONFIG.CHAT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        typing(false);
        d = d || {};
        if (d.lead_token) state.leadToken = d.lead_token;
        if (d.flow_version) state.flowVersion = d.flow_version;
        var reply = d.reply || ('Sorry — I hit a snag. Please call ' + CONFIG.PHONE_DISPLAY + '.');
        state.messages.push({ role: 'assistant', content: reply });
        bubble('bot', reply);
        if (d.captured && !state.captured) {
          state.captured = true;
          partial({ chat_captured: 1 });
          ga('generate_lead', { method: 'chat', site: CONFIG.SITE });
          if (CONFIG.CHAT_CONV) ga('conversion', { send_to: CONFIG.CHAT_CONV });
        }
        if (!d.done && Array.isArray(d.actions) && d.actions.length) renderActions(d.actions);
        if (d.done) { state.done = true; lockInput(); } else { setBusy(false); }
        scheduleCheck(d);
      })
      .catch(function () {
        typing(false);
        bubble('bot', 'Network hiccup — please call ' + CONFIG.PHONE_DISPLAY + ', or try again.');
        setBusy(false);
      });
  }

  // ---- mobile fit: size + place the panel inside visualViewport; keep newest message in view ----
  function scrollDown() { var t = document.getElementById('pmcw-thread'); if (t) t.scrollTop = t.scrollHeight; }
  function isSheet() { return window.innerWidth <= 520; }
  function fitPanel() {
    if (!panel.classList.contains('pmcw-open')) return;
    if (!isSheet()) {                                   // desktop: let the stylesheet govern
      panel.style.top = panel.style.bottom = panel.style.left = panel.style.right = panel.style.width = panel.style.height = '';
      return;
    }
    var vv = window.visualViewport;
    panel.style.left = '0'; panel.style.right = '0'; panel.style.width = 'auto'; panel.style.bottom = 'auto';
    if (vv) { panel.style.top = vv.offsetTop + 'px'; panel.style.height = vv.height + 'px'; }   // above the keyboard, below the browser bar
    else { panel.style.top = '0'; panel.style.height = ''; }                                    // CSS 100dvh/100vh fallback
    scrollDown();
  }
  function bindVV() {
    window.addEventListener('resize', fitPanel);
    if (window.visualViewport) { window.visualViewport.addEventListener('resize', fitPanel); window.visualViewport.addEventListener('scroll', fitPanel); }
  }
  function unbindVV() {
    window.removeEventListener('resize', fitPanel);
    if (window.visualViewport) { window.visualViewport.removeEventListener('resize', fitPanel); window.visualViewport.removeEventListener('scroll', fitPanel); }
  }
  var savedScroll = 0;
  function lockPage() {                                 // freeze the page behind the sheet (phones only)
    if (!isSheet()) return;
    savedScroll = window.pageYOffset || document.documentElement.scrollTop || 0;
    var b = document.body; b.style.position = 'fixed'; b.style.top = (-savedScroll) + 'px'; b.style.left = '0'; b.style.right = '0'; b.style.width = '100%';
  }
  function unlockPage() {
    var b = document.body;
    if (b.style.position === 'fixed') { b.style.position = ''; b.style.top = ''; b.style.left = ''; b.style.right = ''; b.style.width = ''; window.scrollTo(0, savedScroll); }
  }
  function open() {
    mount();
    if (!state.opened) {
      state.opened = true;
      render();
      partial({ chat_open_at: new Date().toISOString() });
      ga('chat_open', { site: CONFIG.SITE });
      fetchTurn();                       // empty messages → engine returns the opener
    }
    lockPage();
    panel.classList.add('pmcw-open'); btn.style.display = 'none';
    bindVV(); fitPanel();
    var inp = document.getElementById('pmcw-in'); if (inp) inp.focus();
  }
  function close() {
    unbindVV(); clearTimeout(state.checkTimer);
    panel.classList.remove('pmcw-open'); btn.style.display = '';
    panel.style.top = panel.style.bottom = panel.style.left = panel.style.right = panel.style.width = panel.style.height = '';   // clear inline sizing
    unlockPage();
  }

  btn.addEventListener('click', open);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('pmcw-open')) close(); });

  window.PMCW = { open: open, close: close };
})();
