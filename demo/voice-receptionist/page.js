(() => {
  'use strict';

  const theme = document.getElementById('theme');
  const root = document.documentElement;
  function setTheme(dark) {
    root.dataset.theme = dark ? 'dark' : 'light';
    theme.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    theme.setAttribute('aria-pressed', String(dark));
  }
  setTheme(root.dataset.theme === 'dark');
  theme.hidden = false;
  theme.addEventListener('click', () => {
    setTheme(root.dataset.theme !== 'dark');
    try {
      localStorage.setItem('zeroToolsTheme', root.dataset.theme);
    } catch { /* The current page still switches without storage. */ }
  });

  // Leave native controls in place without JS. Hand off to them on the first play.
  const video = document.getElementById('demo');
  const play = document.querySelector('.play');
  const fallback = document.querySelector('.fallback');
  function showControls() {
    play.hidden = true;
    video.controls = true;
  }
  function showFallback() {
    showControls();
    fallback.hidden = false;
  }

  if (video.canPlayType?.('video/mp4') && !video.error) {
    video.controls = false;
    play.hidden = false;
    play.addEventListener('click', () => {
      showControls();
      video.focus({ preventScroll: true });
      video.play().catch(error => {
        if (error.name !== 'AbortError') showFallback();
      });
    });
    video.addEventListener('playing', () => {
      showControls();
      fallback.hidden = true;
    });
    video.addEventListener('error', showFallback);
  } else {
    showFallback();
  }

  const fullCall = document.querySelector('.full-call');
  const audio = fullCall.querySelector('audio');
  audio.addEventListener('play', () => {
    if (!video.paused) video.pause();
  });
  video.addEventListener('play', () => {
    if (!audio.paused) audio.pause();
  });
  fullCall.addEventListener('toggle', () => {
    if (fullCall.open) {
      fullCall.scrollIntoView({ block: 'nearest' });
    } else if (!audio.paused) {
      audio.pause();
    }
  });

  const email = document.getElementById('email').textContent;
  const subject = encodeURIComponent('Voice AI Receptionist Enquiry — Zero Tools');
  const body = encodeURIComponent('Hi Zero Tools, I’m interested in a Voice AI Receptionist for my business. Could we discuss how it would handle our customer enquiries and appointment bookings?');
  document.getElementById('helpGmailLink').href =
    `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}&su=${subject}&body=${body}`;
  document.getElementById('helpEmailLink').href = `mailto:${email}?subject=${subject}&body=${body}`;
  document.getElementById('helpWhatsAppLink').href = `https://wa.me/923211997575?text=${body}`;

  const dialog = document.getElementById('helpContactDialog');
  if (dialog.showModal) {
    document.querySelectorAll('[data-open-contact]').forEach(trigger => {
      trigger.setAttribute('aria-haspopup', 'dialog');
      trigger.setAttribute('aria-controls', dialog.id);
      trigger.addEventListener('click', event => {
        event.preventDefault();
        dialog.showModal();
      });
    });
    dialog.querySelector('.close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
  }

  // Selecting the displayed text also gives a manual fallback if the browser blocks copying.
  function copySelection(element) {
    const selection = window.getSelection();
    selection.selectAllChildren(element);
    if (!document.execCommand('copy')) return false;
    selection.removeAllRanges();
    return true;
  }

  document.querySelectorAll('[data-copy]').forEach(button => {
    const target = document.getElementById(button.dataset.copy);
    const status = button.closest('.copy-row').nextElementSibling;
    const label = button.querySelector('span');
    const icon = button.querySelector('use');
    let reset;
    button.hidden = false;
    button.addEventListener('click', async () => {
      clearTimeout(reset);
      label.textContent = 'Copy';
      icon.setAttribute('href', '#copy');
      status.textContent = '';
      let copied = false;
      try {
        await navigator.clipboard.writeText(target.textContent);
        copied = true;
      } catch {
        try { copied = copySelection(target); } catch { /* Show manual instructions below. */ }
      }
      status.classList.toggle('error', !copied);
      if (!copied) {
        status.textContent = 'Copy unavailable. Select the text and copy it manually.';
        return;
      }
      status.textContent = target.id === 'number' ? 'Phone number copied.' : 'Email address copied.';
      label.textContent = 'Copied';
      icon.setAttribute('href', '#check');
      reset = setTimeout(() => {
        label.textContent = 'Copy';
        icon.setAttribute('href', '#copy');
        status.textContent = '';
      }, 2500);
    });
  });
})();
