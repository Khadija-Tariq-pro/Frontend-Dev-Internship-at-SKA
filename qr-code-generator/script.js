(() => {
  'use strict';

  // Encode as UTF-8 so non-English text and emoji scan correctly.
  qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];

  const $ = (id) => document.getElementById(id);
  const form = $('form');
  const canvas = $('canvas');
  const status = $('status');
  const tabs = document.querySelectorAll('[data-mode]');
  const panels = document.querySelectorAll('[data-panel]');
  let mode = 'url';

  const value = (id) => $(id).value.trim();

  // vCard treats \ ; , and line breaks as special characters.
  const escapeVCard = (s) => s.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');

  function getContent() {
    if (mode === 'text') return value('text') ? $('text').value : '';

    if (mode === 'url') {
      const url = value('url');
      if (!url) return '';
      // Add https:// when no scheme was typed, so phones open it as a link.
      return /^([a-z][a-z\d+.-]*:\/\/|mailto:|tel:|sms:)/i.test(url) ? url : `https://${url}`;
    }

    const [name, phone, email, org] = ['name', 'phone', 'email', 'org'].map((id) => escapeVCard(value(id)));
    if (!(name || phone || email || org)) return '';
    return [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `N:${name};;;;`,
      `FN:${name || org}`,
      phone && `TEL:${phone}`,
      email && `EMAIL:${email}`,
      org && `ORG:${org}`,
      'END:VCARD',
    ].filter(Boolean).join('\r\n');
  }

  // WCAG relative luminance, used to spot colors that scanners struggle with.
  function luminance(hex) {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function colorWarning() {
    const transparent = $('transparent').checked;
    const fg = luminance($('fg').value);
    const bg = transparent ? 1 : luminance($('bg').value);
    if (fg > bg) return 'The QR color is lighter than the background. Many scanners cannot read that.';
    if ((bg + 0.05) / (fg + 0.05) < 4) return 'Low contrast. Choose a darker QR color or a lighter background.';
    return '';
  }

  function showStatus(message, warn = false) {
    status.textContent = message;
    status.classList.toggle('warn', warn);
  }

  function setReady(ready) {
    canvas.hidden = !ready;
    $('placeholder').hidden = ready;
    $('download').disabled = !ready;
  }

  function draw(qr) {
    const size = Number($('size').value);
    const count = qr.getModuleCount();
    const quiet = 4; // blank border required around a QR code, in modules
    const cell = Math.floor(size / (count + quiet * 2)); // whole pixels keep edges sharp
    const offset = Math.floor((size - cell * count) / 2);
    const ctx = canvas.getContext('2d');

    canvas.width = canvas.height = size; // also clears the canvas
    if (!$('transparent').checked) {
      ctx.fillStyle = $('bg').value;
      ctx.fillRect(0, 0, size, size);
    }
    ctx.fillStyle = $('fg').value;
    for (let row = 0; row < count; row++) {
      for (let col = 0; col < count; col++) {
        if (qr.isDark(row, col)) ctx.fillRect(offset + col * cell, offset + row * cell, cell, cell);
      }
    }
  }

  function update() {
    $('bg').disabled = $('transparent').checked;
    const content = getContent();

    if (!content) {
      setReady(false);
      showStatus('');
      return;
    }

    try {
      const qr = qrcode(0, $('level').value); // 0 = choose the smallest size that fits
      qr.addData(content);
      qr.make();
      draw(qr);
      setReady(true);
      const warning = colorWarning();
      const ok = mode === 'url' ? `Ready. Links to ${content}` : 'Ready. Test it with your phone camera.';
      showStatus(warning || ok, Boolean(warning));
    } catch (error) {
      setReady(false);
      showStatus('That is too much to fit in one QR code. Shorten it or lower the error correction.', true);
    }
  }

  function setMode(next) {
    mode = next;
    tabs.forEach((tab) => tab.setAttribute('aria-pressed', String(tab.dataset.mode === mode)));
    panels.forEach((panel) => { panel.hidden = panel.dataset.panel !== mode; });
    update();
  }

  tabs.forEach((tab) => tab.addEventListener('click', () => setMode(tab.dataset.mode)));
  form.addEventListener('input', update);
  form.addEventListener('change', update);
  form.addEventListener('submit', (event) => event.preventDefault()); // Enter must not reload

  $('clear').addEventListener('click', () => {
    panels.forEach((panel) => panel.querySelectorAll('input, textarea').forEach((el) => { el.value = ''; }));
    update();
  });

  $('reset-all').addEventListener('click', () => {
    form.reset();
    setMode('url');
  });

  $('download').addEventListener('click', () => {
    canvas.toBlob((blob) => {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'qr-code.png';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }, 'image/png');
  });

  update();
})();
