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

    // ---------- iOS-навігація, вкладки, нові режими ----------
    chevBack: '<svg viewBox="0 0 13 21" width="13" height="21" aria-hidden="true" focusable="false"><path d="M11 1.5 2 10.5l9 9" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    checkBig: '<svg viewBox="0 0 54 54" width="54" height="54" aria-hidden="true" focusable="false" class="check-draw"><path d="M13 28l9 9 19-20" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    checkDraw: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" class="check-draw"><path d="M5 12.6l4.4 4.4L19 7.4" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    tabPath: s('<path d="M4 19.5c3.5 0 3.5-5 7-5s3.5-5 7-5"/><circle cx="4" cy="19.5" r="1.8"/><circle cx="18" cy="9.5" r="1.8"/><path d="M18 3.5v3"/><path d="M18 3.5l3 1.2-3 1.2"/>', 1.6),
    tabTrain: s('<rect x="3" y="9" width="3" height="6" rx="1"/><rect x="18" y="9" width="3" height="6" rx="1"/><rect x="6" y="6.5" width="3" height="11" rx="1"/><rect x="15" y="6.5" width="3" height="11" rx="1"/><path d="M9 12h6"/>', 1.6),
    tabStory: s('<path d="M4 5.5h11a2 2 0 012 2v6a2 2 0 01-2 2H9l-4 3.5V15.5H4a2 2 0 01-2-2v-6a2 2 0 012-2z" transform="translate(1 0)"/><path d="M19 9.5h1a2 2 0 012 2v5a2 2 0 01-2 2h-1v2.5l-3-2.5h-4"/>', 1.6),
    tabProgress: s('<path d="M3.5 20.5h17"/><rect x="5" y="12" width="3" height="6" rx=".8"/><rect x="10.5" y="7.5" width="3" height="10.5" rx=".8"/><rect x="16" y="4" width="3" height="14" rx=".8"/>', 1.6),
    tabSettings: s('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8l1.6 2.3 2.7-.8.6 2.8 2.7.9-.7 2.7 2.1 1.9-2.1 1.9.7 2.7-2.7.9-.6 2.8-2.7-.8L12 21.2l-1.6-2.3-2.7.8-.6-2.8-2.7-.9.7-2.7L3 11.4l2.1-1.9-.7-2.7 2.7-.9.6-2.8 2.7.8z"/>', 1.6),
    cards: s('<rect x="7" y="3.5" width="13" height="17" rx="2.2"/><path d="M4.5 6.5v12.5a2 2 0 002 2H15"/><path d="M11 10h5M11 13.5h3.5"/>'),
    verb: s('<path d="M4 6h8M8 6v12M14.5 18l3.5-9 3.5 9M15.6 15h4.8"/>'),
    ear: s('<path d="M6 10a6 6 0 0112 0c0 3.3-2.6 4.3-3.6 6.2-.8 1.6-1.6 3.8-4 3.8a3.4 3.4 0 01-3.4-3.4"/><path d="M9.5 10.2a2.6 2.6 0 015 .6c0 1.6-1.5 2-1.9 3"/>'),
    pencil: s('<path d="M15.5 4.5l4 4L8 20H4v-4z"/><path d="M13.5 6.5l4 4"/>'),
    mic: s('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21M8.5 21h7"/>'),
    wallet: s('<rect x="3" y="6" width="18" height="14" rx="2.5"/><path d="M3 10h18M6 3.5h12"/><circle cx="16.5" cy="15" r="1.3" fill="currentColor"/>'),
    target: s('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.8"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/>'),
    bolt: s('<path d="M13.5 2.5L5 13.5h6l-1 8 8.5-11h-6z"/>'),
    repeat: s('<path d="M17 2.5l3.5 3.5L17 9.5"/><path d="M20.5 6H8a4.5 4.5 0 00-4.5 4.5V12M7 21.5L3.5 18 7 14.5"/><path d="M3.5 18H16a4.5 4.5 0 004.5-4.5V12"/>'),
    weak: s('<path d="M12 3.5l9 16H3z"/><path d="M12 10v4.5M12 17.4v.2"/>'),
    trophy: s('<path d="M7.5 4h9v5a4.5 4.5 0 01-9 0z"/><path d="M7.5 6H4.5v1.5A3 3 0 007.5 10.5M16.5 6h3v1.5a3 3 0 01-3 3M12 13.5V17M8.5 20.5h7M9.5 17h5v3.5h-5z"/>'),
    lock: s('<rect x="5.5" y="10.5" width="13" height="10" rx="2"/><path d="M8.5 10.5V7.5a3.5 3.5 0 017 0v3"/>'),
    globe: s('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.4 3.9 5.4 3.9 9s-1.3 6.6-3.9 9c-2.6-2.4-3.9-5.4-3.9-9S9.4 5.4 12 3z"/>'),
    user: s('<circle cx="12" cy="8.5" r="4"/><path d="M4 20.5c1.4-4 4.4-6 8-6s6.6 2 8 6"/>'),
    sliders: s('<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>'),
    moon: s('<path d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z"/>'),
    sparkle: s('<path d="M12 3l1.8 5.4L19 10l-5.2 1.6L12 17l-1.8-5.4L5 10l5.2-1.6zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>'),
    chat: s('<path d="M4 5h16v11H9l-5 4z"/>'),
    keyboard: s('<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M9.5 10h.01M13 10h.01M16.5 10h.01M7 14h10"/>'),
    turtle: s('<path d="M4 15.5c0-4 3.6-7 8-7s8 3 8 7z"/><path d="M20 13.5h1.5a1.5 1.5 0 000-3H19M6.5 15.5l-1 3M17.5 15.5l1 3"/>'),
    home: s('<path d="M3.5 11.5 12 4l8.5 7.5"/><path d="M6 10v9.5h4.5v-5h3v5H18V10"/>'),
    // Знак застосунку: «Ñ» (для іконки на градієнті, колір — currentColor)
    logo: '<svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true" focusable="false"><path d="M12.5 30V15.5L27.5 30V15.5" fill="none" stroke="currentColor" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M13 9.6c2.2-2.2 4.6-2.2 6.9 0s4.7 2.2 7 0" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>',
    // Логотип Google для кнопки входу (кольори за правилами Google)
    google: '<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true" focusable="false">' +
      '<path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>' +
      '<path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>' +
      '<path fill="#FBBC05" d="M10.53 28.59A14.5 14.5 0 0 1 9.5 24c0-1.59.28-3.14.76-4.59l-7.98-6.19A23.94 23.94 0 0 0 0 24c0 3.87.92 7.54 2.56 10.78l7.97-6.19z"/>' +
      '<path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>',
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
