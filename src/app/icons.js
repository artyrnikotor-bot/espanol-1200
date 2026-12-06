/* Вбудовані SVG-іконки (колір — currentColor). */
var ICONS = (function () {
  'use strict';
  function s(body, sw) {
    return '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="' +
      (sw || 2) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + body + '</svg>';
  }
  var STAR = 'M12 3.6l2.55 5.2 5.75.85-4.15 4.05.98 5.72L12 16.72 6.87 19.42l.98-5.72L3.7 9.65l5.75-.85z';
  var BOOK = '<path d="M3 5.6c3-1.3 6-1.2 9 .6 3-1.8 6-1.9 9-.6v13.2c-3-1.3-6-1.2-9 .6-3-1.8-6-1.9-9-.6z"/><path d="M12 6.2v13.2"/>';
  return {
    back: s('<path d="M15 18l-6-6 6-6"/>', 2.4),
    close: s('<path d="M6 6l12 12M18 6L6 18"/>', 2.4),
    star: s('<path d="' + STAR + '"/>'),
    starFill: s('<path d="' + STAR + '" fill="currentColor"/>'),
    more: s('<circle cx="5" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.7" fill="currentColor" stroke="none"/>'),
    speaker: s('<path d="M4 9.5h3.4L12 5.6v12.8l-4.6-3.9H4z"/><path d="M15.6 9.2a4 4 0 010 5.6M18.2 6.6a7.6 7.6 0 010 10.8"/>'),
    book: s(BOOK),
    check: s('<path d="M5 12.6l4.4 4.4L19 7.4"/>', 3),
    cross: s('<path d="M7 7l10 10M17 7L7 17"/>', 3),
    exam: s('<rect x="5" y="3.8" width="14" height="17.2" rx="2.6"/><path d="M9.2 3.8h5.6v2.4H9.2zM8.6 13l2.3 2.3 4.6-4.6"/>'),
    topics: s('<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.6" cy="6.5" r="1.3" fill="currentColor" stroke="none"/><circle cx="4.6" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="4.6" cy="17.5" r="1.3" fill="currentColor" stroke="none"/>'),
    mistakes: s('<path d="M4.5 12a7.5 7.5 0 102.2-5.3"/><path d="M4.5 4.2v3.6h3.6"/><path d="M12 8.6v4l2.6 1.6"/>'),
    stats: s('<path d="M5.5 20v-7M12 20V5M18.5 20v-10"/>', 2.6),
    settings: s('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>'),
    backup: s('<path d="M12 3.8v10.6M7.6 10l4.4 4.4 4.4-4.4"/><path d="M4 15.5v3a1.6 1.6 0 001.6 1.6h12.8A1.6 1.6 0 0020 18.5v-3"/>'),
    upload: s('<path d="M12 14.4V3.8M7.6 8.2L12 3.8l4.4 4.4"/><path d="M4 15.5v3a1.6 1.6 0 001.6 1.6h12.8A1.6 1.6 0 0020 18.5v-3"/>'),
    copy: s('<rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2.2"/><path d="M15.5 8.5V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7.5a2 2 0 002 2h2.5"/>'),
    share: s('<path d="M12 3.6v11.2M7.8 7.8L12 3.6l4.2 4.2"/><path d="M5.5 11.5v7a1.8 1.8 0 001.8 1.8h9.4a1.8 1.8 0 001.8-1.8v-7"/>'),
    file: s('<path d="M14 3.5H7.2a2 2 0 00-2 2v13a2 2 0 002 2h9.6a2 2 0 002-2V8.3z"/><path d="M14 3.5v4.8h4.8"/>'),
    chevron: s('<path d="M9.5 6l6 6-6 6"/>', 2.4),
    timer: s('<circle cx="12" cy="13.2" r="7.6"/><path d="M12 9.4v4l2.4 2.2M9.6 2.8h4.8"/>'),
    shuffle: s('<path d="M3.5 7h3.2c4.6 0 5.6 10 10.2 10H20.5M3.5 17h3.2c1.4 0 2.4-.9 3.3-2.3M13.9 9.3C14.8 7.9 15.8 7 17.2 7h3.3"/><path d="M18 4.5L20.5 7 18 9.5M18 14.5l2.5 2.5-2.5 2.5"/>'),
    info: s('<circle cx="12" cy="12" r="8.6"/><path d="M12 11v5.2M12 7.8h.01"/>'),
    bulb: s('<path d="M9.2 18h5.6M10 21h4"/><path d="M12 3a6 6 0 00-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0012 3z"/>'),
    phone: s('<rect x="7" y="2.6" width="10" height="18.8" rx="2.6"/><path d="M11 18.4h2"/>'),
    trash: s('<path d="M4.5 7h15M9.5 7V4.6h5V7M6.6 7l.9 12.4h9l.9-12.4"/>'),
    play: s('<path d="M8.5 5.8v12.4L18.4 12z" fill="currentColor"/>'),
    flame: s('<path d="M12 21c3.6 0 6-2.5 6-6 0-3.8-3-6-4-9.5C12.2 7.6 11 9 10.6 11 9.6 10 9.2 9 9 7.6 7.2 9.4 6 11.9 6 15c0 3.5 2.4 6 6 6z"/>'),
    warn: s('<path d="M12 4.2L21 19.4H3z"/><path d="M12 10v4.4M12 17h.01"/>')
  };
})();
