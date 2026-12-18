// Same local event log, production hosts and collector schema as the Zero Tools demos.
const demoEvents = [];

(() => {
  'use strict';
  const endpoint = 'https://zero-tools-demo-tracker.zerotools.workers.dev/collect';
  const session = window.crypto?.randomUUID?.();
  const startedAt = performance.now();
  const production = ['www.zerotools.tech', 'zerotools.tech'].includes(location.hostname);
  const testMode = new URLSearchParams(location.search).getAll('test').includes('1');
  const supported = new Set([
    'page_view', 'probable_human', 'heartbeat', 'demo_started',
    'demo_completed', 'replay_clicked', 'cta_clicked'
  ]);

  function track(name, metadata = {}) {
    if (!supported.has(name)) return;
    demoEvents.push({ name, detail: {}, metadata, timestamp: new Date().toISOString() });
    if (!production || testMode || !session) return;
    // Only event categories and timing leave the page. Never include a link, DOM text or query string.
    const payload = {
      prospect: 'voice-receptionist',
      session_id: session,
      event_name: name,
      elapsed_ms: Math.round(performance.now() - startedAt),
      source: name === 'page_view' ? 'system' : 'user',
      interaction_type: metadata.interaction_type,
      visibility_state: metadata.visibility_state
    };
    fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      keepalive: true
    }).catch(() => {});
  }

  track('page_view');
  const interactions = { pointerdown: 'pointer', touchstart: 'touch', keydown: 'keyboard' };
  let human = false;
  let timer;
  function heartbeat(visibility_state) {
    track('heartbeat', { visibility_state });
  }
  function updateHeartbeat() {
    clearInterval(timer);
    if (!human) return;
    if (document.hidden) heartbeat('hidden');
    else timer = setInterval(() => heartbeat('visible'), 5000);
  }
  function onInteraction(event) {
    if (!event.isTrusted || human) return;
    human = true;
    for (const type of Object.keys(interactions)) document.removeEventListener(type, onInteraction, true);
    track('probable_human', { interaction_type: interactions[event.type] });
    updateHeartbeat();
  }
  for (const type of Object.keys(interactions)) {
    document.addEventListener(type, onInteraction, { capture: true, passive: true });
  }
  document.addEventListener('visibilitychange', updateHeartbeat);
  window.addEventListener('pagehide', () => {
    clearInterval(timer);
    if (human && !document.hidden) heartbeat('hidden');
  });
  window.addEventListener('pageshow', updateHeartbeat);

  for (const trigger of document.querySelectorAll('[data-open-contact]')) {
    trigger.addEventListener('click', event => {
      if (event.isTrusted) track('cta_clicked');
    });
  }

  const video = document.getElementById('demo');
  let started = false;
  let ended = false;
  let ranges = [];
  let segment;

  // A seek breaks continuity. A pause or buffering stall does not.
  video.addEventListener('seeking', () => { segment = null; });
  video.addEventListener('playing', () => {
    if (video.seeking || video.paused) return;
    if (ended) {
      if (video.currentTime > 1) return;
      track('replay_clicked');
      ended = false;
      started = false;
      ranges = [];
    }
    if (!started) {
      track('demo_started');
      started = true;
    }
    if (!segment) {
      segment = { start: video.currentTime, end: video.currentTime };
      ranges.push(segment);
    }
  });
  video.addEventListener('timeupdate', () => {
    if (segment && !video.seeking) segment.end = video.currentTime;
  });

  // Merge overlaps so replaying a short passage cannot inflate coverage.
  function viewedSeconds() {
    let covered = 0;
    let until = 0;
    for (const { start, end } of ranges.sort((a, b) => a.start - b.start)) {
      covered += Math.max(0, end - Math.max(start, until));
      until = Math.max(until, end);
    }
    return covered;
  }

  video.addEventListener('ended', () => {
    if (!started || ended) return;
    ended = true;
    const duration = video.duration;
    // Require 85% distinct coverage and continuous playback of the last two seconds.
    if (segment && segment.start <= duration - 2 && segment.end >= duration - 0.3 &&
        viewedSeconds() >= duration * 0.85) {
      track('demo_completed');
    }
    segment = null;
  });
})();
