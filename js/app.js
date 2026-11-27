/* Find Your Village — vanilla JS prototype. All state lives in localStorage. */
(function () {
  'use strict';

  const D = window.FYV_DATA;
  const STORE_KEY = 'fyv-state-v1';
  const STAGE_ORDER = D.CATEGORIES.stages;
  const ME_COLORS = ['#FFB38A', '#E8735A'];
  const GROUP_EMOJIS = ['🌷', '☕', '🛝', '📚', '🌲', '🎨', '💪', '🍷', '🧘‍♀️', '🏡', '🍼', '⚽'];
  const DISTANCES = [5, 10, 25, 50, 999];

  /* ---------- State ---------- */

  function defaultState() {
    return {
      version: 1,
      profile: null,
      decisions: {},      // momId -> 'connect' | 'pass'
      matches: [],        // momIds in match order
      convos: {},         // momId -> { msgs: [{from, text, ts}], unread, replyIdx }
      joined: [],         // groupIds
      customGroups: [],
      groupMsgs: {},      // groupId -> [{from, text, ts}]
      filters: { maxDistance: 25, looking: [] },
      createdAt: Date.now(),
    };
  }

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY));
      if (saved && saved.version === 1) return Object.assign(defaultState(), saved);
    } catch (e) { /* corrupted or unavailable storage: start fresh */ }
    return defaultState();
  }

  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* private mode */ }
  }

  let state = loadState();

  const ui = {
    tab: 'discover',
    sub: null,          // { name, id } for full-screen sub views
    subStack: [],
    modal: null,        // { type, ... }
    step: 0,            // onboarding step
    draft: emptyDraft(),
    gdraft: emptyGroupDraft(),
    inputs: {},         // composer text keyed by thread
    typing: {},         // threadKey -> momId currently "typing"
    pendingReply: {},
    seen: {},           // threadKey -> message count already shown (to animate only new bubbles)
    modalStatic: false, // true when re-rendering an already-open modal
    villageSeg: 'suggested',
  };

  function emptyDraft() {
    return { name: '', location: '', stages: [], situation: [], values: [], looking: [], bio: '' };
  }
  function emptyGroupDraft() {
    return { name: '', desc: '', tags: [], type: 'local', emoji: GROUP_EMOJIS[0] };
  }

  /* ---------- Helpers ---------- */

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tag = (id) => D.TAGS[id] || { label: id, emoji: '' };
  const momById = (id) => D.MOMS.find((m) => m.id === id);
  const allGroups = () => state.customGroups.concat(D.GROUPS);
  const groupById = (id) => allGroups().find((g) => g.id === id);
  const firstName = (n) => String(n || '').trim().split(/\s+/)[0] || 'friend';
  const initials = (n) => String(n || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const rand = (a, b) => a + Math.random() * (b - a);
  const overlap = (a, b) => (a || []).filter((x) => (b || []).includes(x));
  const clamp01 = (n) => Math.max(0, Math.min(1, n));
  const meName = () => firstName(state.profile && state.profile.name);

  function timeAgo(ts) {
    const s = Math.max(0, (Date.now() - ts) / 1000);
    if (s < 60) return 'now';
    if (s < 3600) return Math.floor(s / 60) + 'm';
    if (s < 86400) return Math.floor(s / 3600) + 'h';
    return Math.floor(s / 86400) + 'd';
  }

  function stageSummary(stages) {
    return (stages || []).map((s) => tag(s).label.replace(/ \(.*\)/, '')).join(' · ');
  }

  function distLabel(d) { return d >= 999 ? 'Any distance' : `Within ${d} mi`; }

  /* ---------- Matching ---------- */

  function fraction(a, b) {
    if (!a.length || !b.length) return 0;
    return clamp01(overlap(a, b).length / Math.min(a.length, b.length, 3));
  }

  function scoreMom(m, p) {
    p = p || state.profile;
    let stage = 0;
    if (overlap(m.stages, p.stages).length) stage = 1;
    else if (m.stages.some((s) => p.stages.some((t) => Math.abs(STAGE_ORDER.indexOf(s) - STAGE_ORDER.indexOf(t)) === 1))) stage = 0.5;
    const raw = 0.24 * stage
      + 0.24 * fraction(m.situation, p.situation)
      + 0.24 * fraction(m.values, p.values)
      + 0.16 * fraction(m.looking, p.looking)
      + 0.12 * clamp01(1 - m.distance / 30);
    return Math.round(20 + raw * 79);
  }

  function sharedTags(m, p) {
    p = p || state.profile;
    return [].concat(
      overlap(m.stages, p.stages), overlap(m.situation, p.situation),
      overlap(m.values, p.values), overlap(m.looking, p.looking));
  }

  function profileTags(p) {
    p = p || state.profile;
    return [].concat(p.stages, p.situation, p.values, p.looking);
  }

  function scoreGroup(g) {
    const n = overlap(g.tags, profileTags()).length;
    return Math.round(25 + 74 * clamp01(n / Math.min(3, g.tags.length)));
  }

  function candidates() {
    const f = state.filters;
    return D.MOMS
      .filter((m) => !state.decisions[m.id])
      .filter((m) => m.distance <= f.maxDistance)
      .filter((m) => !f.looking.length || overlap(m.looking, f.looking).length)
      .map((m) => ({ m, score: scoreMom(m) }))
      .sort((a, b) => b.score - a.score);
  }

  /* ---------- Icons ---------- */

  const ICON = {
    discover: '<path d="M12 20.5s-7.6-4.5-9.4-9C1.3 8.2 3.4 4.8 6.8 4.8c2 0 3.6 1.1 4.4 2.6.8-1.5 2.4-2.6 4.4-2.6 3.4 0 5.5 3.4 4.2 6.7-1.8 4.5-7.8 9-7.8 9z"/>',
    messages: '<path d="M5 4.5h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H10l-5 4v-4a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2z"/>',
    villages: '<circle cx="9" cy="8" r="3.2"/><circle cx="17" cy="9.2" r="2.5"/><path d="M3 19.5c0-3.3 2.7-5.6 6-5.6s6 2.3 6 5.6"/><path d="M15.6 14.3c.5-.2 1-.2 1.5-.2 2.4 0 3.9 1.8 3.9 4.6"/>',
    profile: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20.5c.9-3.7 4-5.8 7.5-5.8s6.6 2.1 7.5 5.8"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    filter: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
    send: '<path d="M4 12l16-8-6 16-2.5-6.5L4 12z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    heart: '<path d="M12 20.5s-7.6-4.5-9.4-9C1.3 8.2 3.4 4.8 6.8 4.8c2 0 3.6 1.1 4.4 2.6.8-1.5 2.4-2.6 4.4-2.6 3.4 0 5.5 3.4 4.2 6.7-1.8 4.5-7.8 9-7.8 9z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.8v.2"/>',
    pin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/>',
    refresh: '<path d="M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5"/>',
  };
  const icon = (name, cls) => `<svg class="ic ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true">${ICON[name]}</svg>`;

  /* ---------- Shared components ---------- */

  function avatar(p, size, opts) {
    const c = (p && p.colors) || ME_COLORS;
    const badge = opts && opts.badge && p.emoji ? `<span class="av-badge">${p.emoji}</span>` : '';
    const dot = opts && opts.dot ? '<span class="av-dot"></span>' : '';
    return `<div class="avatar av-${size || 'md'}" style="--c1:${c[0]};--c2:${c[1]}"><span>${esc(initials(p && p.name))}</span>${badge}${dot}</div>`;
  }

  function groupAvatar(g, size) {
    const c = g.colors || ME_COLORS;
    return `<div class="avatar gav av-${size || 'md'}" style="--c1:${c[0]};--c2:${c[1]}"><span class="gav-emoji">${g.emoji}</span></div>`;
  }

  function chip(id, opts) {
    opts = opts || {};
    const t = tag(id);
    const cls = ['chip', opts.on ? 'on' : '', opts.shared ? 'shared' : '', opts.small ? 'small' : ''].join(' ');
    const attrs = opts.field ? ` data-action="toggle-chip" data-field="${opts.field}" data-value="${id}" aria-pressed="${!!opts.on}"` : '';
    const el = opts.field ? 'button type="button"' : 'span';
    const close = opts.field ? 'button' : 'span';
    return `<${el} class="${cls}"${attrs}><span class="chip-e">${t.emoji}</span>${esc(t.label)}</${close}>`;
  }

  function chipPicker(field, options, selected) {
    return `<div class="chips">${options.map((id) => chip(id, { field, on: selected.includes(id) })).join('')}</div>`;
  }

  function tagList(ids, highlight) {
    return `<div class="chips">${ids.map((id) => chip(id, { small: true, shared: highlight && highlight.includes(id) })).join('')}</div>`;
  }

  function protoBadge() {
    return '<button class="proto-badge" data-action="open-about" aria-label="About this prototype">Prototype</button>';
  }

  function topbar(title, opts) {
    opts = opts || {};
    const left = opts.back ? `<button class="icon-btn" data-action="back" aria-label="Back">${icon('back')}</button>` : '';
    return `<header class="topbar ${opts.back ? 'with-back' : ''}">${left}<div class="topbar-title">${title}</div><div class="topbar-right">${opts.right || ''}</div></header>`;
  }

  /* ---------- Onboarding ---------- */

  const ONB_STEPS = [
    null,
    { title: 'Let’s start with you', sub: 'Just the basics — you can change these anytime.', valid: (d) => d.name.trim().length >= 2 && d.location.trim().length >= 2, err: 'Add your first name and city or ZIP' },
    { title: 'Where are your kids at?', sub: 'Pick every stage that fits your family.', field: 'stages', valid: (d) => d.stages.length > 0, err: 'Pick at least one stage' },
    { title: 'What’s your situation?', sub: 'Find moms who truly get your day-to-day.', field: 'situation', valid: () => true },
    { title: 'What matters to you?', sub: 'Shared values make friendships stick.', field: 'values', valid: () => true },
    { title: 'What are you looking for?', sub: 'We’ll prioritize moms who want the same.', field: 'looking', valid: (d) => d.looking.length > 0, err: 'Pick at least one thing you’re looking for' },
    { title: 'Say hello 👋', sub: 'A short bio helps other moms say hi back.', valid: () => true },
  ];

  function renderOnboarding() {
    if (ui.step === 0) {
      return `<div class="onb-welcome">
        <div class="welcome-art" aria-hidden="true">
          <div class="floaty b1">🧸</div><div class="floaty b2">☕</div><div class="floaty b3">🛝</div><div class="floaty b4">💛</div>
          <div class="welcome-logo">${logoSvg()}</div>
        </div>
        <h1 class="display">Find your<br><em>village</em></h1>
        <p class="lead">Meet moms nearby who share your stage, your values, and what you’re looking for — playdates, friendship, or someone who just gets it.</p>
        <button class="btn btn-primary btn-lg" data-action="onb-next">Get started</button>
        <p class="fineprint">${protoBadge()} Demo only — profiles are fictional and data stays on this device.</p>
      </div>`;
    }
    const s = ONB_STEPS[ui.step];
    const d = ui.draft;
    let body = '';
    if (ui.step === 1) {
      body = `
        <label class="field"><span>First name</span><input id="f-name" data-bind="draft.name" value="${esc(d.name)}" placeholder="e.g. Sarah" autocomplete="given-name" maxlength="30"></label>
        <label class="field"><span>City or ZIP</span><input id="f-loc" data-bind="draft.location" value="${esc(d.location)}" placeholder="e.g. Austin, TX or 78704" maxlength="40"></label>`;
    } else if (s.field) {
      body = chipPicker('draft.' + s.field, D.CATEGORIES[s.field], d[s.field]);
      if (s.field === 'situation' || s.field === 'values') body += '<p class="hint">Optional — skip if none fit.</p>';
    } else {
      body = `
        <label class="field"><span>Short bio</span><textarea id="f-bio" data-bind="draft.bio" rows="4" maxlength="240" placeholder="Mom of a busy 2-year-old, coffee lover, always up for a park day…">${esc(d.bio)}</textarea></label>
        <div class="preview-card">
          ${avatar({ name: d.name || 'You', colors: ME_COLORS }, 'lg')}
          <div><strong>${esc(d.name || 'You')}</strong><div class="muted">${esc(d.location)} · ${esc(stageSummary(d.stages))}</div></div>
        </div>`;
    }
    const total = ONB_STEPS.length - 1;
    return `<div class="onb">
      <div class="onb-top">
        <button class="icon-btn" data-action="onb-back" aria-label="Back">${icon('back')}</button>
        <div class="progress"><div style="width:${(ui.step / total) * 100}%"></div></div>
        <span class="step-count">${ui.step}/${total}</span>
      </div>
      <div class="onb-body">
        <h2 class="h2">${s.title}</h2>
        <p class="muted">${s.sub}</p>
        ${body}
      </div>
      <div class="onb-foot">
        <button class="btn btn-primary btn-block" data-action="onb-next">${ui.step === total ? 'Find my village' : 'Continue'}</button>
      </div>
    </div>`;
  }

  function logoSvg() {
    return `<svg viewBox="0 0 64 64" class="logo" aria-hidden="true">
      <circle cx="22" cy="24" r="8" fill="#E8735A"/><circle cx="42" cy="24" r="8" fill="#F4A261"/><circle cx="32" cy="16" r="7" fill="#7FA88B"/>
      <path d="M10 50c0-8 5.5-14 12-14s12 6 12 14z" fill="#E8735A"/><path d="M30 50c0-8 5.5-14 12-14s12 6 12 14z" fill="#F4A261"/>
      <path d="M21 50c0-9 5-15 11-15s11 6 11 15z" fill="#7FA88B"/></svg>`;
  }

  /* ---------- App shell ---------- */

  function renderApp() {
    const body = ui.sub ? renderSub() : `${renderTabHeader()}<main class="main ${ui.tab === 'discover' ? 'main-fixed' : ''}">${renderTab()}</main>${renderTabbar()}`;
    return `<div class="app">${body}</div>${renderModal()}`;
  }

  function unreadTotal() {
    return Object.values(state.convos).reduce((n, c) => n + (c.unread || 0), 0);
  }

  function renderTabbar() {
    const tabs = [['discover', 'Discover'], ['messages', 'Messages'], ['villages', 'Villages'], ['profile', 'Profile']];
    const unread = unreadTotal();
    return `<nav class="tabbar" aria-label="Main">${tabs.map(([id, labelText]) => `
      <button class="tab ${ui.tab === id ? 'active' : ''}" data-action="tab" data-tab="${id}" aria-current="${ui.tab === id ? 'page' : 'false'}">
        <span class="tab-ic">${icon(id)}${id === 'messages' && unread ? `<span class="badge">${unread}</span>` : ''}</span>
        <span class="tab-label">${labelText}</span>
      </button>`).join('')}</nav>`;
  }

  function renderTabHeader() {
    const titles = { discover: 'Discover', messages: 'Messages', villages: 'Villages', profile: 'Profile' };
    if (ui.tab === 'discover') {
      return `<header class="topbar"><div class="brand">${logoSvg()}<span>Find Your Village</span></div>
        <div class="topbar-right">${protoBadge()}<button class="icon-btn" data-action="open-filters" aria-label="Filters">${icon('filter')}${state.filters.looking.length ? '<span class="dot"></span>' : ''}</button></div></header>`;
    }
    const right = ui.tab === 'villages'
      ? `${protoBadge()}<button class="icon-btn accent" data-action="open-create-group" aria-label="Create a village">${icon('plus')}</button>`
      : protoBadge();
    return topbar(`<h1 class="h1">${titles[ui.tab]}</h1>`, { right });
  }

  function renderTab() {
    switch (ui.tab) {
      case 'messages': return renderMessages();
      case 'villages': return renderVillages();
      case 'profile': return renderProfile();
      default: return renderDiscover();
    }
  }

  /* ---------- Discover ---------- */

  function renderDiscover() {
    const list = candidates();
    const f = state.filters;
    const summary = `<button class="filter-summary" data-action="open-filters">${icon('pin')}<span>${distLabel(f.maxDistance)}${f.looking.length ? ' · ' + f.looking.map((l) => tag(l).label).join(', ') : ''}</span><span class="fs-edit">Edit</span></button>`;
    if (!list.length) {
      const passed = Object.values(state.decisions).filter((d) => d === 'pass').length;
      return `<div class="discover">${summary}
        <div class="empty">
          <div class="empty-art">🌙</div>
          <h3>You’re all caught up</h3>
          <p class="muted">You’ve seen every mom who matches your filters. Try widening your distance${passed ? ' or take another look at moms you passed' : ''}.</p>
          <div class="empty-actions">
            <button class="btn btn-soft" data-action="open-filters">Adjust filters</button>
            ${passed ? '<button class="btn btn-primary" data-action="reset-passes">Review passed moms</button>' : ''}
          </div>
        </div></div>`;
    }
    const top = list.slice(0, 3);
    const cards = top.map((c, i) => renderCard(c.m, c.score, i)).reverse().join('');
    const topId = top[0].m.id;
    return `<div class="discover">${summary}
      <div class="deck">${cards}</div>
      <div class="deck-actions">
        <button class="round-btn pass" data-action="pass" data-id="${topId}" aria-label="Pass">${icon('x')}</button>
        <button class="round-btn info" data-action="open-mom" data-id="${topId}" aria-label="View profile">${icon('info')}</button>
        <button class="round-btn connect" data-action="connect" data-id="${topId}" aria-label="Connect">${icon('heart')}</button>
      </div>
      <p class="deck-hint">${list.length} mom${list.length === 1 ? '' : 's'} nearby · swipe right to connect</p>
    </div>`;
  }

  function renderCard(m, score, i) {
    const shared = sharedTags(m);
    const why = shared.length
      ? tagList(shared.slice(0, 6), shared)
      : '<p class="muted small">Different paths — sometimes that’s the best kind of friend.</p>';
    return `<article class="card ${i === 0 ? 'top' : ''}" data-id="${m.id}" style="--i:${i};--c1:${m.colors[0]};--c2:${m.colors[1]}">
      <div class="card-hero">
        <div class="hero-avatar"><span>${esc(initials(m.name))}</span><span class="hero-emoji">${m.emoji}</span></div>
        <div class="match-pill"><strong>${score}%</strong> match</div>
        <div class="stamp yes">Connect</div><div class="stamp no">Pass</div>
      </div>
      <div class="card-body">
        <h2 class="card-name">${esc(firstName(m.name))}, ${m.age}</h2>
        <div class="meta">${icon('pin')} ${m.distance} mi · ${esc(m.hood)} · ${esc(stageSummary(m.stages))}</div>
        <div class="why"><h4>Why you match</h4>${why}</div>
        <p class="bio">${esc(m.bio)}</p>
      </div>
    </article>`;
  }

  /* ---------- Messages ---------- */

  function convo(id) {
    if (!state.convos[id]) state.convos[id] = { msgs: [], unread: 0, replyIdx: 0 };
    return state.convos[id];
  }

  function renderMessages() {
    const pending = Object.keys(state.decisions).filter((id) => state.decisions[id] === 'connect' && !state.matches.includes(id));
    const fresh = state.matches.filter((id) => !convo(id).msgs.some((m) => m.from === 'me'));
    const threads = state.matches
      .map((id) => ({ id, c: convo(id) }))
      .filter((t) => t.c.msgs.length)
      .sort((a, b) => b.c.msgs[b.c.msgs.length - 1].ts - a.c.msgs[a.c.msgs.length - 1].ts);

    if (!state.matches.length && !pending.length) {
      return `<div class="empty pad">
        <div class="empty-art">💌</div>
        <h3>No connections yet</h3>
        <p class="muted">When you and another mom both tap Connect, you can start chatting here.</p>
        <button class="btn btn-primary" data-action="tab" data-tab="discover">Discover moms</button>
      </div>`;
    }

    const strip = fresh.concat(pending);
    const stripHtml = strip.length ? `<section class="section">
      <h3 class="section-title">New connections</h3>
      <div class="strip">${strip.map((id) => {
        const m = momById(id);
        const isPending = pending.includes(id);
        return `<button class="strip-item ${isPending ? 'pending' : ''}" data-action="${isPending ? 'open-mom' : 'open-chat'}" data-id="${id}">
          ${avatar(m, 'lg', { badge: true })}<span>${esc(firstName(m.name))}</span>${isPending ? '<small>Waiting…</small>' : ''}</button>`;
      }).join('')}</div></section>` : '';

    const listHtml = threads.length ? `<section class="section">
      <h3 class="section-title">Chats</h3>
      <ul class="list">${threads.map(({ id, c }) => {
        const m = momById(id);
        const last = c.msgs[c.msgs.length - 1];
        const typing = ui.typing['chat:' + id];
        const preview = typing ? '<em class="typing-txt">typing…</em>' : esc((last.from === 'me' ? 'You: ' : '') + last.text);
        return `<li><button class="row ${c.unread ? 'unread' : ''}" data-action="open-chat" data-id="${id}">
          ${avatar(m, 'md', { dot: true })}
          <div class="row-main"><div class="row-top"><strong>${esc(m.name)}</strong><time>${timeAgo(last.ts)}</time></div>
          <div class="row-sub">${preview}</div></div>
          ${c.unread ? `<span class="pill-count">${c.unread}</span>` : ''}
        </button></li>`;
      }).join('')}</ul></section>` : '';

    return stripHtml + listHtml + '<p class="safety">🛡️ Meet in public places and trust your instincts. In this prototype, replies are simulated.</p>';
  }

  function renderChat(id) {
    const m = momById(id);
    const c = convo(id);
    const typing = ui.typing['chat:' + id];
    const head = `<button class="chat-head" data-action="open-mom" data-id="${id}">${avatar(m, 'sm', { dot: true })}<div><strong>${esc(m.name)}</strong><small>${scoreMom(m)}% match · ${m.distance} mi away</small></div></button>`;
    const showQuick = !c.msgs.some((x) => x.from === 'me');
    const quick = showQuick ? `<div class="quick">${['Hi! 👋 So glad we matched', 'Want to set up a playdate?', 'Coffee this week? ☕', 'Up for a walk sometime?']
      .map((q) => `<button class="chip small" data-action="quick-send" data-text="${esc(q)}">${esc(q)}</button>`).join('')}</div>` : '';
    return `${topbar(head, { back: true })}
      <main class="main thread" id="thread">
        <div class="thread-intro">${avatar(m, 'xl', { badge: true })}<p>You and ${esc(firstName(m.name))} matched! You share ${sharedTags(m).length} things in common.</p>${tagList(sharedTags(m).slice(0, 5), sharedTags(m))}</div>
        ${thread('chat:' + id, c.msgs, {})}
        ${typing ? typingBubble(m) : ''}
      </main>
      ${quick}
      ${composer('chat:' + id, 'send-chat', id, `Message ${firstName(m.name)}…`)}`;
  }

  // Renders a message list, animating only messages that arrived since the last render.
  function thread(key, msgs, opts) {
    const prev = key in ui.seen ? ui.seen[key] : msgs.length;
    ui.seen[key] = msgs.length;
    return msgs.map((msg, i) => bubble(msg, Object.assign({ fresh: i >= prev }, opts))).join('');
  }

  function bubble(msg, opts) {
    opts = opts || {};
    const fresh = opts.fresh ? ' fresh' : '';
    if (msg.from === 'system') return `<div class="sys-msg${fresh}">${esc(msg.text)}</div>`;
    const mine = msg.from === 'me';
    const m = mine ? null : momById(msg.from);
    const who = opts.group && !mine && m ? `<span class="who">${esc(firstName(m.name))}</span>` : '';
    const av = opts.group && !mine && m ? avatar(m, 'xs') : '';
    return `<div class="msg ${mine ? 'me' : 'them'}${fresh}">${av}<div class="bubble">${who}${esc(msg.text)}<time>${timeAgo(msg.ts)}</time></div></div>`;
  }

  function typingBubble(m) {
    return `<div class="msg them">${avatar(m, 'xs')}<div class="bubble typing" aria-label="${esc(firstName(m.name))} is typing"><i></i><i></i><i></i></div></div>`;
  }

  function composer(key, action, id, placeholder) {
    const inputId = 'composer-' + key.replace(/[^a-z0-9]/gi, '-');
    return `<form class="composer" data-action="${action}" data-id="${id}">
      <input id="${inputId}" data-bind="inputs.${key}" value="${esc(ui.inputs[key] || '')}" placeholder="${esc(placeholder)}" autocomplete="off" maxlength="500" enterkeyhint="send">
      <button class="send-btn" type="submit" aria-label="Send">${icon('send')}</button>
    </form>`;
  }

  /* ---------- Villages ---------- */

  function renderVillages() {
    const groups = allGroups().map((g) => ({ g, score: scoreGroup(g) }));
    const mine = groups.filter((x) => state.joined.includes(x.g.id));
    const seg = `<div class="segmented" role="tablist">
      <button class="${ui.villageSeg === 'suggested' ? 'on' : ''}" data-action="village-seg" data-seg="suggested">Suggested</button>
      <button class="${ui.villageSeg === 'mine' ? 'on' : ''}" data-action="village-seg" data-seg="mine">My villages${mine.length ? ` (${mine.length})` : ''}</button></div>`;
    let list;
    if (ui.villageSeg === 'mine') {
      list = mine.length ? mine.map((x) => groupCard(x.g, x.score)).join('') : `<div class="empty">
        <div class="empty-art">🏘️</div><h3>No villages yet</h3>
        <p class="muted">Join a suggested village or start your own — it only takes a minute.</p></div>`;
    } else {
      list = groups.filter((x) => !state.joined.includes(x.g.id)).sort((a, b) => b.score - a.score).map((x) => groupCard(x.g, x.score)).join('');
    }
    return `<div class="pad">${seg}
      <button class="create-cta" data-action="open-create-group"><span class="cta-ic">${icon('plus')}</span><span><strong>Start a village</strong><small>Gather moms around something you care about</small></span></button>
      <div class="group-list">${list}</div></div>`;
  }

  function memberCount(g) { return g.members + (g.custom ? 0 : (state.joined.includes(g.id) ? 1 : 0)); }

  function groupCard(g, score) {
    const joined = state.joined.includes(g.id);
    const mine = profileTags();
    return `<article class="gcard" data-action="open-group" data-id="${g.id}" role="button" tabindex="0">
      ${groupAvatar(g, 'lg')}
      <div class="gcard-main">
        <div class="gcard-top"><h3>${esc(g.name)}</h3><span class="match-mini">${score}%</span></div>
        <div class="gmeta">${icon(g.type === 'local' ? 'pin' : 'globe')}${g.type === 'local' ? 'Local' : 'Online'} · ${memberCount(g)} member${memberCount(g) === 1 ? '' : 's'}${g.custom ? ' · Created by you' : ''}</div>
        <p class="gdesc">${esc(g.desc)}</p>
        ${tagList(g.tags.slice(0, 4), mine)}
      </div>
      ${joined ? '<span class="joined-pill">Joined</span>' : `<button class="btn btn-sm btn-primary join-btn" data-action="join-group" data-id="${g.id}">Join</button>`}
    </article>`;
  }

  function groupThread(g) {
    const base = state.createdAt;
    const seeded = (g.seed || []).map(([from, text, mins]) => ({ from, text, ts: base - mins * 60000 }));
    return seeded.concat(state.groupMsgs[g.id] || []);
  }

  function renderGroup(id) {
    const g = groupById(id);
    if (!g) return topbar('Village', { back: true }) + '<main class="main"><div class="empty">This village no longer exists.</div></main>';
    const joined = state.joined.includes(id);
    const msgs = groupThread(g);
    const typingId = ui.typing['group:' + id];
    const members = (g.memberIds || []).map(momById).filter(Boolean);
    const names = (joined ? ['You'] : []).concat(members.slice(0, 2).map((m) => firstName(m.name)));
    const others = memberCount(g) - names.length;
    const memberText = others > 0 ? `${names.join(', ')} and ${others} other${others === 1 ? '' : 's'}` : names.join(' and ');
    const right = joined ? `<button class="btn btn-sm btn-ghost" data-action="leave-group" data-id="${id}">Leave</button>` : '';
    const head = `<div class="chat-head static">${groupAvatar(g, 'sm')}<div><strong>${esc(g.name)}</strong><small>${g.type === 'local' ? 'Local' : 'Online'} · ${memberCount(g)} members</small></div></div>`;
    const info = `<div class="group-info">
        ${groupAvatar(g, 'xl')}
        <h2 class="h2">${esc(g.name)}</h2>
        <p class="muted">${esc(g.desc)}</p>
        ${tagList(g.tags, profileTags())}
        <div class="members">${members.slice(0, 5).map((m) => avatar(m, 'sm')).join('')}${joined ? avatar({ name: state.profile.name, colors: ME_COLORS }, 'sm') : ''}
          <span class="muted small">${esc(memberText)}</span></div>
        ${joined ? '' : `<button class="btn btn-primary btn-block" data-action="join-group" data-id="${id}">Join village</button>`}
      </div>`;
    if (!joined) {
      return `${topbar(head, { back: true })}<main class="main thread">${info}
        <div class="locked"><div class="locked-preview">${msgs.slice(-2).map((x) => bubble(x, { group: true })).join('')}</div>
        <p>🔒 Join to read and post in the village chat.</p></div></main>`;
    }
    return `${topbar(head, { back: true, right })}
      <main class="main thread" id="thread">${info}
        ${thread('group:' + id, msgs, { group: true })}
        ${typingId ? typingBubble(momById(typingId)) : ''}
      </main>
      ${composer('group:' + id, 'send-group', id, 'Message the village…')}`;
  }

  function renderCreateGroup() {
    const d = ui.gdraft;
    const tagGroups = [['Looking for', 'looking'], ['Situation', 'situation'], ['Values', 'values'], ['Kids', 'stages']];
    return `${topbar('<h1 class="h1 small-h">Start a village</h1>', { back: true })}
      <main class="main"><form class="form pad" data-action="create-group">
        <div class="emoji-row">${GROUP_EMOJIS.map((e) => `<button type="button" class="emoji-opt ${d.emoji === e ? 'on' : ''}" data-action="set-value" data-field="gdraft.emoji" data-value="${e}" aria-label="Icon ${e}">${e}</button>`).join('')}</div>
        <label class="field"><span>Village name</span><input id="g-name" data-bind="gdraft.name" value="${esc(d.name)}" placeholder="e.g. Saturday Morning Park Crew" maxlength="40"></label>
        <label class="field"><span>Description</span><textarea id="g-desc" data-bind="gdraft.desc" rows="3" maxlength="200" placeholder="What’s it about? When do you meet?">${esc(d.desc)}</textarea></label>
        <div class="field"><span>Where does it meet?</span>
          <div class="segmented">
            <button type="button" class="${d.type === 'local' ? 'on' : ''}" data-action="set-value" data-field="gdraft.type" data-value="local">📍 Local</button>
            <button type="button" class="${d.type === 'online' ? 'on' : ''}" data-action="set-value" data-field="gdraft.type" data-value="online">🌐 Online</button>
          </div></div>
        <div class="field"><span>Tags <small class="muted">(${d.tags.length}/6 — helps the right moms find you)</small></span>
          ${tagGroups.map(([title, cat]) => `<div class="tag-group"><h5>${title}</h5>${chipPicker('gdraft.tags', D.CATEGORIES[cat], d.tags)}</div>`).join('')}</div>
        <button class="btn btn-primary btn-block" type="submit">Create village</button>
      </form></main>`;
  }

  /* ---------- Profiles ---------- */

  function renderMom(id) {
    const m = momById(id);
    const decision = state.decisions[id];
    const matched = state.matches.includes(id);
    const shared = sharedTags(m);
    let actions;
    if (matched) actions = `<button class="btn btn-primary btn-block" data-action="open-chat" data-id="${id}">${icon('messages')} Message ${esc(firstName(m.name))}</button>`;
    else if (decision === 'connect') actions = '<div class="status-note">💌 Request sent — waiting for her to connect back.</div>';
    else actions = `<div class="two-btn">
      <button class="btn btn-soft" data-action="pass" data-id="${id}">${icon('x')} Pass</button>
      <button class="btn btn-primary" data-action="connect" data-id="${id}">${icon('heart')} Connect</button></div>`;
    const section = (title, ids) => `<div class="psec"><h4>${title}</h4>${tagList(ids, shared)}</div>`;
    return `${topbar('', { back: true })}
      <main class="main"><div class="mom-hero" style="--c1:${m.colors[0]};--c2:${m.colors[1]}">
        <div class="hero-avatar"><span>${esc(initials(m.name))}</span><span class="hero-emoji">${m.emoji}</span></div></div>
        <div class="pad mom-body">
          <div class="mom-title"><h2 class="h2">${esc(m.name)}, ${m.age}</h2><span class="match-pill inline"><strong>${scoreMom(m)}%</strong> match</span></div>
          <div class="meta">${icon('pin')} ${m.distance} mi · ${esc(m.hood)}</div>
          <p class="bio-full">${esc(m.bio)}</p>
          ${shared.length ? `<div class="why-box"><h4>✨ Why you match</h4>${tagList(shared, shared)}</div>` : ''}
          ${section('Kids', m.stages)}${section('Situation', m.situation)}${section('Values', m.values)}${section('Looking for', m.looking)}
          <div class="mom-actions">${actions}</div>
        </div></main>`;
  }

  function renderProfile() {
    const p = state.profile;
    const section = (title, ids) => `<div class="psec"><h4>${title}</h4>${ids.length ? tagList(ids) : '<p class="muted small">Nothing selected</p>'}</div>`;
    return `<div class="pad">
      <div class="me-card">
        ${avatar({ name: p.name, colors: ME_COLORS }, 'xl')}
        <h2 class="h2">${esc(p.name)}</h2>
        <div class="meta">${icon('pin')} ${esc(p.location)}</div>
        ${p.bio ? `<p class="bio-full">${esc(p.bio)}</p>` : ''}
        <div class="stats">
          <div><strong>${state.matches.length}</strong><span>Connections</span></div>
          <div><strong>${state.joined.length}</strong><span>Villages</span></div>
          <div><strong>${Object.keys(state.decisions).length}</strong><span>Moms seen</span></div>
        </div>
        <button class="btn btn-soft btn-block" data-action="edit-profile">${icon('edit')} Edit profile</button>
      </div>
      ${section('Kids', p.stages)}${section('Situation', p.situation)}${section('Values', p.values)}${section('Looking for', p.looking)}
      <div class="settings">
        <button class="row" data-action="open-about"><span class="set-ic">ℹ️</span><div class="row-main"><strong>About this prototype</strong><div class="row-sub">What’s real and what’s simulated</div></div></button>
        <button class="row danger" data-action="confirm-reset"><span class="set-ic">↺</span><div class="row-main"><strong>Reset demo data</strong><div class="row-sub">Clear your profile, matches, and chats</div></div></button>
      </div>
    </div>`;
  }

  function renderEditProfile() {
    const d = ui.draft;
    return `${topbar('<h1 class="h1 small-h">Edit profile</h1>', { back: true, right: '<button class="btn btn-sm btn-primary" data-action="save-profile">Save</button>' })}
      <main class="main"><div class="form pad">
        <label class="field"><span>First name</span><input id="e-name" data-bind="draft.name" value="${esc(d.name)}" maxlength="30"></label>
        <label class="field"><span>City or ZIP</span><input id="e-loc" data-bind="draft.location" value="${esc(d.location)}" maxlength="40"></label>
        <label class="field"><span>Bio</span><textarea id="e-bio" data-bind="draft.bio" rows="3" maxlength="240">${esc(d.bio)}</textarea></label>
        <div class="field"><span>Kids</span>${chipPicker('draft.stages', D.CATEGORIES.stages, d.stages)}</div>
        <div class="field"><span>Situation</span>${chipPicker('draft.situation', D.CATEGORIES.situation, d.situation)}</div>
        <div class="field"><span>Values</span>${chipPicker('draft.values', D.CATEGORIES.values, d.values)}</div>
        <div class="field"><span>Looking for</span>${chipPicker('draft.looking', D.CATEGORIES.looking, d.looking)}</div>
        <button class="btn btn-primary btn-block" data-action="save-profile">Save changes</button>
      </div></main>`;
  }

  function renderSub() {
    const s = ui.sub;
    switch (s.name) {
      case 'chat': return renderChat(s.id);
      case 'mom': return renderMom(s.id);
      case 'group': return renderGroup(s.id);
      case 'create-group': return renderCreateGroup();
      case 'edit-profile': return renderEditProfile();
      default: return '';
    }
  }

  /* ---------- Modals ---------- */

  function renderModal() {
    const md = ui.modal;
    if (!md) return '';
    let inner = '';
    if (md.type === 'match') {
      const m = momById(md.id);
      inner = `<div class="match-modal">
        <div class="confetti" aria-hidden="true">${['🎉', '💛', '✨', '🌸', '💞', '🎉', '✨'].map((c, i) => `<span style="--d:${i}">${c}</span>`).join('')}</div>
        <div class="pair">${avatar({ name: state.profile.name, colors: ME_COLORS }, 'xl')}${avatar(m, 'xl', { badge: true })}</div>
        <h2 class="display sm">It’s a match!</h2>
        <p class="muted">You and ${esc(firstName(m.name))} both want to connect. She already said hi!</p>
        <button class="btn btn-primary btn-block" data-action="open-chat" data-id="${m.id}">Say hi back</button>
        <button class="btn btn-ghost btn-block" data-action="close-modal">Keep browsing</button></div>`;
    } else if (md.type === 'filters') {
      const f = state.filters;
      inner = `<div class="sheet"><div class="grabber"></div>
        <h3 class="h2">Filters</h3>
        <div class="field"><span>Distance</span><div class="chips">${DISTANCES.map((d) => `<button type="button" class="chip ${f.maxDistance === d ? 'on' : ''}" data-action="set-value" data-field="filters.maxDistance" data-value="${d}" data-num="1">${d >= 999 ? 'Any' : d + ' mi'}</button>`).join('')}</div></div>
        <div class="field"><span>Looking for <small class="muted">(any of)</small></span>${chipPicker('filters.looking', D.CATEGORIES.looking, f.looking)}</div>
        <p class="muted small">${candidates().length} moms match these filters</p>
        <div class="two-btn"><button class="btn btn-soft" data-action="clear-filters">Reset</button><button class="btn btn-primary" data-action="close-modal">Show moms</button></div></div>`;
    } else if (md.type === 'about') {
      inner = `<div class="sheet"><div class="grabber"></div>
        <div class="about-logo">${logoSvg()}</div>
        <h3 class="h2">About this prototype</h3>
        <p><span class="proto-badge static">Prototype</span></p>
        <p>Find Your Village is a clickable demo of an app that helps moms find other moms in similar situations, with similar values, looking for similar things.</p>
        <ul class="about-list">
          <li>👩 All ${D.MOMS.length} moms and ${D.GROUPS.length} villages are <strong>fictional</strong>.</li>
          <li>💬 Matches and replies are <strong>simulated</strong> to show the flow.</li>
          <li>🔒 No accounts or servers — everything is stored only in <strong>this browser</strong>.</li>
          <li>📍 Distances are illustrative and not based on your real location.</li>
        </ul>
        <button class="btn btn-primary btn-block" data-action="close-modal">Got it</button></div>`;
    } else if (md.type === 'reset') {
      inner = `<div class="sheet"><div class="grabber"></div>
        <h3 class="h2">Reset demo data?</h3>
        <p class="muted">This clears your profile, connections, chats, and villages on this device and restarts onboarding.</p>
        <div class="two-btn"><button class="btn btn-soft" data-action="close-modal">Cancel</button><button class="btn btn-danger" data-action="reset-demo">Reset</button></div></div>`;
    }
    return `<div class="overlay ${md.type === 'match' ? 'center' : ''} ${ui.modalStatic ? 'no-anim' : ''}" data-action="overlay">${inner}</div>`;
  }

  /* ---------- Render loop ---------- */

  function viewKey() {
    if (!state.profile) return 'onb:' + ui.step;
    return ui.sub ? ui.sub.name + ':' + (ui.sub.id || '') : 'tab:' + ui.tab + ':' + ui.villageSeg;
  }

  function render() {
    const root = document.getElementById('app');
    const active = document.activeElement;
    const focusId = active && active.id && root.contains(active) ? active.id : null;
    let sel = null;
    try { if (focusId && typeof active.selectionStart === 'number') sel = [active.selectionStart, active.selectionEnd]; } catch (e) { /* not a text field */ }
    const key = viewKey();
    const oldMain = root.querySelector('.main');
    const sameView = root.dataset.view === key;
    const prevScroll = oldMain && sameView ? oldMain.scrollTop : 0;
    const wasAtBottom = oldMain ? oldMain.scrollHeight - oldMain.scrollTop - oldMain.clientHeight < 80 : true;
    const sheet = root.querySelector('.sheet');
    const sheetScroll = sheet ? sheet.scrollTop : 0;
    const modalKey = ui.modal ? ui.modal.type + ':' + (ui.modal.id || '') : '';
    ui.modalStatic = !!modalKey && root.dataset.modal === modalKey;
    root.dataset.modal = modalKey;

    root.innerHTML = state.profile ? renderApp() : renderOnboarding();
    root.dataset.view = key;

    const main = root.querySelector('.main');
    if (main) {
      const isThread = main.id === 'thread';
      main.scrollTop = isThread && (!sameView || wasAtBottom) ? main.scrollHeight : prevScroll;
    }
    const newSheet = root.querySelector('.sheet');
    if (newSheet) newSheet.scrollTop = sheetScroll;
    if (focusId) {
      const el = document.getElementById(focusId);
      if (el) {
        el.focus({ preventScroll: true });
        if (sel && el.setSelectionRange) try { el.setSelectionRange(sel[0], sel[1]); } catch (e) { /* ignore */ }
      }
    }
    if (state.profile && !ui.sub && ui.tab === 'discover') bindSwipe();
  }

  /* ---------- Toasts ---------- */

  function toast(text) {
    const root = document.getElementById('app');
    const el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.textContent = text;
    root.parentElement.querySelector('.toasts').appendChild(el);
    setTimeout(() => el.classList.add('out'), 2400);
    setTimeout(() => el.remove(), 2800);
  }

  /* ---------- Navigation ---------- */

  function openSub(sub, replace) {
    if (ui.sub && !replace) ui.subStack.push(ui.sub);
    ui.sub = sub;
    ui.modal = null;
    if (sub.name === 'chat') convo(sub.id).unread = 0;
    save();
    render();
  }

  function back() {
    ui.sub = ui.subStack.pop() || null;
    if (ui.sub && ui.sub.name === 'chat') convo(ui.sub.id).unread = 0;
    render();
  }

  /* ---------- Data binding ---------- */

  function resolvePath(path) {
    const root = path.split('.')[0];
    const obj = { draft: ui.draft, gdraft: ui.gdraft, filters: state.filters, inputs: ui.inputs }[root];
    return { obj, key: path.slice(root.length + 1) };
  }

  /* ---------- Matching flow ---------- */

  let deciding = false;

  function decide(id, action) {
    if (deciding || state.decisions[id]) return;
    const card = document.querySelector(`.card.top[data-id="${id}"]`);
    const finish = () => {
      deciding = false;
      state.decisions[id] = action;
      save();
      if (action === 'connect') onConnect(id);
      if (ui.sub && ui.sub.name === 'mom' && ui.sub.id === id && action === 'pass') { back(); return; }
      render();
    };
    if (card) {
      deciding = true;
      const dir = action === 'connect' ? 1 : -1;
      card.style.transition = 'transform .32s ease-in, opacity .32s ease-in';
      card.style.transform = `translate(${dir * 520}px, -30px) rotate(${dir * 24}deg)`;
      card.style.opacity = '0';
      card.classList.add(action === 'connect' ? 'show-yes' : 'show-no');
      setTimeout(finish, 300);
    } else {
      finish();
    }
  }

  function onConnect(id) {
    const m = momById(id);
    toast(`💌 Request sent to ${firstName(m.name)}`);
    if (m.willConnect) setTimeout(() => makeMatch(id), rand(1600, 3200));
  }

  function makeMatch(id) {
    if (!state.profile || state.matches.includes(id) || state.decisions[id] !== 'connect') return;
    const m = momById(id);
    state.matches.push(id);
    const c = convo(id);
    c.msgs.push({ from: id, text: m.opener, ts: Date.now() });
    const viewing = ui.sub && ui.sub.name === 'chat' && ui.sub.id === id;
    if (!viewing) c.unread = (c.unread || 0) + 1;
    save();
    if (!ui.modal) ui.modal = { type: 'match', id };
    else toast(`🎉 You matched with ${firstName(m.name)}!`);
    render();
  }

  /* ---------- Messaging ---------- */

  function pickReply(m, c, text) {
    const me = meName();
    let pool = D.GENERIC_REPLIES;
    for (const [re, replies] of D.CHAT_REPLIES) {
      if (re.test(text)) { pool = replies; break; }
    }
    c.replyIdx = (c.replyIdx || 0) + 1;
    return pool[c.replyIdx % pool.length].replace(/\{me\}/g, me);
  }

  function sendChat(id, text) {
    text = String(text || '').trim();
    if (!text) return;
    const c = convo(id);
    c.msgs.push({ from: 'me', text, ts: Date.now() });
    ui.inputs['chat:' + id] = '';
    save();
    render();
    const key = 'chat:' + id;
    if (ui.pendingReply[key]) return;
    ui.pendingReply[key] = true;
    setTimeout(() => { ui.typing[key] = id; render(); }, rand(500, 900));
    setTimeout(() => {
      delete ui.typing[key];
      delete ui.pendingReply[key];
      const lastMine = [...c.msgs].reverse().find((x) => x.from === 'me');
      c.msgs.push({ from: id, text: pickReply(momById(id), c, lastMine ? lastMine.text : text), ts: Date.now() });
      if (!(ui.sub && ui.sub.name === 'chat' && ui.sub.id === id)) {
        c.unread = (c.unread || 0) + 1;
        toast(`💬 New message from ${firstName(momById(id).name)}`);
      }
      save();
      render();
    }, rand(2000, 3400));
  }

  function postGroup(gid, from, text) {
    (state.groupMsgs[gid] = state.groupMsgs[gid] || []).push({ from, text, ts: Date.now() });
  }

  function groupReply(gid, delay, text, fromId) {
    const g = groupById(gid);
    const pool = (g.memberIds || []).filter(Boolean);
    if (!pool.length && !fromId) return;
    const who = fromId || pool[Math.floor(Math.random() * pool.length)];
    const key = 'group:' + gid;
    setTimeout(() => { ui.typing[key] = who; render(); }, Math.max(300, delay - 1500));
    setTimeout(() => {
      if (!state.joined.includes(gid)) { delete ui.typing[key]; render(); return; }
      delete ui.typing[key];
      const line = text || D.GROUP_REPLIES[Math.floor(Math.random() * D.GROUP_REPLIES.length)];
      postGroup(gid, who, line.replace(/\{me\}/g, meName()));
      save();
      render();
    }, delay);
  }

  function joinGroup(id) {
    if (state.joined.includes(id)) return;
    const g = groupById(id);
    state.joined.push(id);
    postGroup(id, 'system', `${meName()} joined the village`);
    save();
    toast(`🏡 You joined ${g.name}`);
    groupReply(id, rand(2200, 3200), D.GROUP_REPLIES[0]);
  }

  function leaveGroup(id) {
    const g = groupById(id);
    state.joined = state.joined.filter((x) => x !== id);
    postGroup(id, 'system', `${meName()} left the village`);
    save();
    toast(`You left ${g.name}`);
  }

  function createGroup() {
    const d = ui.gdraft;
    if (d.name.trim().length < 3) return toast('Give your village a name (3+ characters)');
    if (d.desc.trim().length < 10) return toast('Add a short description (10+ characters)');
    if (!d.tags.length) return toast('Pick at least one tag');
    const id = 'c' + Date.now();
    const palette = D.PALETTES[state.customGroups.length % D.PALETTES.length];
    const g = { id, name: d.name.trim(), desc: d.desc.trim(), tags: d.tags.slice(), type: d.type, emoji: d.emoji, members: 1, memberIds: [], custom: true, colors: palette, seed: [] };
    state.customGroups.unshift(g);
    state.joined.push(id);
    postGroup(id, 'system', `You created ${g.name} 🎉 Invite moms who share your vibe.`);
    save();
    ui.gdraft = emptyGroupDraft();
    ui.villageSeg = 'mine';
    toast('🎉 Village created');
    openSub({ name: 'group', id }, true);

    // Simulate a couple of well-matched moms discovering the new village.
    const fans = D.MOMS
      .map((m) => ({ m, n: overlap(g.tags, [].concat(m.stages, m.situation, m.values, m.looking)).length + (state.matches.includes(m.id) ? 2 : 0) }))
      .sort((a, b) => b.n - a.n).slice(0, 2).map((x) => x.m);
    fans.forEach((m, i) => {
      setTimeout(() => {
        const live = groupById(id);
        if (!live || !state.joined.includes(id)) return;
        live.memberIds.push(m.id);
        live.members += 1;
        postGroup(id, 'system', `${firstName(m.name)} joined the village`);
        save();
        render();
        groupReply(id, 1800, i === 0 ? `This is exactly what I was looking for! So glad you started this, {me} 💛` : 'Hi everyone! 👋 Can’t wait to meet up.', m.id);
      }, 3500 + i * 4500);
    });
  }

  /* ---------- Swipe gestures ---------- */

  function bindSwipe() {
    const card = document.querySelector('.card.top');
    if (!card) return;
    let sx = 0, sy = 0, dx = 0, dy = 0, dragging = false, moved = false;

    card.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      dragging = true; moved = false; sx = e.clientX; sy = e.clientY; dx = dy = 0;
      card.setPointerCapture(e.pointerId);
      card.classList.add('dragging');
    });
    card.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      dx = e.clientX - sx; dy = e.clientY - sy;
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) moved = true;
      card.style.transform = `translate(${dx}px, ${dy * 0.25}px) rotate(${dx / 16}deg)`;
      card.style.setProperty('--yes', clamp01(dx / 110));
      card.style.setProperty('--no', clamp01(-dx / 110));
    });
    const end = (e) => {
      if (!dragging) return;
      dragging = false;
      card.classList.remove('dragging');
      const id = card.dataset.id;
      if (dx > 100) return decide(id, 'connect');
      if (dx < -100) return decide(id, 'pass');
      card.style.transform = '';
      card.style.setProperty('--yes', 0);
      card.style.setProperty('--no', 0);
      if (!moved && e.type === 'pointerup') openSub({ name: 'mom', id });
    };
    card.addEventListener('pointerup', end);
    card.addEventListener('pointercancel', end);
  }

  /* ---------- Actions ---------- */

  const actions = {
    tab(el) { ui.tab = el.dataset.tab; ui.sub = null; ui.subStack = []; ui.modal = null; render(); },
    back,
    overlay(el, e) { if (e.target === el) { ui.modal = null; render(); } },
    'close-modal'() { ui.modal = null; render(); },
    'open-about'() { ui.modal = { type: 'about' }; render(); },
    'open-filters'() { ui.modal = { type: 'filters' }; render(); },
    'clear-filters'() { state.filters = { maxDistance: 25, looking: [] }; save(); render(); },
    'confirm-reset'() { ui.modal = { type: 'reset' }; render(); },
    'reset-demo'() {
      try { localStorage.removeItem(STORE_KEY); } catch (e) { /* ignore */ }
      state = defaultState();
      Object.assign(ui, { tab: 'discover', sub: null, subStack: [], modal: null, step: 0, draft: emptyDraft(), gdraft: emptyGroupDraft(), inputs: {}, typing: {}, pendingReply: {}, seen: {}, villageSeg: 'suggested' });
      render();
    },

    'onb-next'() {
      const s = ONB_STEPS[ui.step];
      if (s && !s.valid(ui.draft)) return toast(s.err);
      if (ui.step === ONB_STEPS.length - 1) {
        const d = ui.draft;
        state.profile = { name: d.name.trim(), location: d.location.trim(), stages: d.stages, situation: d.situation, values: d.values, looking: d.looking, bio: d.bio.trim() };
        state.filters.looking = [];
        save();
        ui.tab = 'discover';
        render();
        toast(`Welcome to your village, ${meName()}! 💛`);
        return;
      }
      ui.step += 1;
      render();
    },
    'onb-back'() { ui.step = Math.max(0, ui.step - 1); render(); },

    'toggle-chip'(el) {
      const { obj, key } = resolvePath(el.dataset.field);
      const v = el.dataset.value;
      const arr = obj[key];
      const i = arr.indexOf(v);
      if (i >= 0) arr.splice(i, 1);
      else {
        if (el.dataset.field === 'gdraft.tags' && arr.length >= 6) return toast('Up to 6 tags');
        arr.push(v);
      }
      if (el.dataset.field.startsWith('filters')) save();
      render();
    },
    'set-value'(el) {
      const { obj, key } = resolvePath(el.dataset.field);
      obj[key] = el.dataset.num ? Number(el.dataset.value) : el.dataset.value;
      if (el.dataset.field.startsWith('filters')) save();
      render();
    },

    connect(el) { decide(el.dataset.id, 'connect'); },
    pass(el) { decide(el.dataset.id, 'pass'); },
    'reset-passes'() {
      Object.keys(state.decisions).forEach((id) => { if (state.decisions[id] === 'pass') delete state.decisions[id]; });
      save(); render();
    },
    'open-mom'(el) { openSub({ name: 'mom', id: el.dataset.id }); },
    'open-chat'(el) {
      const id = el.dataset.id;
      if (ui.sub && ui.sub.name === 'mom') openSub({ name: 'chat', id }, true);
      else openSub({ name: 'chat', id });
    },
    'quick-send'(el) { sendChat(ui.sub.id, el.dataset.text); },

    'village-seg'(el) { ui.villageSeg = el.dataset.seg; render(); },
    'open-group'(el) { openSub({ name: 'group', id: el.dataset.id }); },
    'join-group'(el, e) { e.stopPropagation(); joinGroup(el.dataset.id); render(); },
    'leave-group'(el) { leaveGroup(el.dataset.id); render(); },
    'open-create-group'() { openSub({ name: 'create-group' }); },

    'edit-profile'() {
      const p = state.profile;
      ui.draft = { name: p.name, location: p.location, bio: p.bio, stages: p.stages.slice(), situation: p.situation.slice(), values: p.values.slice(), looking: p.looking.slice() };
      openSub({ name: 'edit-profile' });
    },
    'save-profile'() {
      const d = ui.draft;
      if (d.name.trim().length < 2) return toast('Name is required');
      if (!d.stages.length) return toast('Pick at least one kid stage');
      if (!d.looking.length) return toast('Pick at least one thing you’re looking for');
      state.profile = { name: d.name.trim(), location: d.location.trim(), bio: d.bio.trim(), stages: d.stages, situation: d.situation, values: d.values, looking: d.looking };
      save();
      toast('Profile saved ✓');
      back();
    },
  };

  const submitActions = {
    'send-chat'(form) { sendChat(form.dataset.id, ui.inputs['chat:' + form.dataset.id]); },
    'send-group'(form) {
      const id = form.dataset.id;
      const key = 'group:' + id;
      const text = String(ui.inputs[key] || '').trim();
      if (!text) return;
      postGroup(id, 'me', text);
      ui.inputs[key] = '';
      save();
      render();
      if (!ui.pendingReply[key]) {
        ui.pendingReply[key] = true;
        const delay = rand(2400, 3600);
        groupReply(id, delay, D.GROUP_REPLIES[1 + Math.floor(Math.random() * (D.GROUP_REPLIES.length - 1))]);
        setTimeout(() => { delete ui.pendingReply[key]; }, delay);
      }
    },
    'create-group'() { createGroup(); },
  };

  /* ---------- Event wiring ---------- */

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el || el.tagName === 'FORM') return;
    const fn = actions[el.dataset.action];
    if (!fn) return;
    e.preventDefault();
    fn(el, e);
  });

  document.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.gcard')) {
      e.preventDefault();
      actions['open-group'](e.target);
    }
    if (e.key === 'Escape' && ui.modal) { ui.modal = null; render(); }
  });

  document.addEventListener('submit', (e) => {
    e.preventDefault();
    const fn = submitActions[e.target.dataset.action];
    if (fn) fn(e.target);
  });

  document.addEventListener('input', (e) => {
    const path = e.target.dataset && e.target.dataset.bind;
    if (!path) return;
    const { obj, key } = resolvePath(path);
    obj[key] = e.target.value;
  });

  /* ---------- Boot ---------- */

  // Resolve connect-backs that were still pending when the page was closed.
  Object.keys(state.decisions).forEach((id) => {
    const m = momById(id);
    if (state.decisions[id] === 'connect' && m && m.willConnect && !state.matches.includes(id)) {
      setTimeout(() => makeMatch(id), rand(1500, 2500));
    }
  });

  setInterval(() => { if (state.profile && (ui.tab === 'messages' || ui.sub)) render(); }, 60000); // refresh relative times

  render();
})();
