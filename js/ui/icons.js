/* Inline SVG icon sprite (24x24, stroke icons). No icon fonts, no network: the sprite is injected once
   into the page as <symbol> elements and used through <use href="#ic-name">. */
(function (root) {
  'use strict';
  var LX = root.LX = root.LX || {};
  var I = LX.Icons = {};

  I.P = {
    close: '<path d="M18 6 6 18M6 6l12 12"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
    play: '<path d="M7 4l13 8-13 8z"/>',
    back: '<path d="M15 6l-6 6 6 6"/>',
    chevron: '<path d="M9 6l6 6-6 6"/>',
    down: '<path d="M6 9l6 6 6-6"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    alert: '<path d="M12 3 2 20h20zM12 9v5M12 17h.01"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.5-6.5 8-6.5s8 2.5 8 6.5"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5M16 5a3 3 0 0 1 0 6M18 14.5c2.5.5 4 2.5 4 5"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v3M8 20h8M10 16h4"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.09a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.09a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    scroll: '<path d="M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 0 2 2H8a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2z"/><path d="M6 3a2 2 0 0 0-2 2v1h4M9 8h6M9 12h6M9 16h4"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12M12 8s-1.5-5-4.5-5S4 8 8 8M12 8s1.5-5 4.5-5S20 8 16 8"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m16.2 7.8-2.1 6.3-6.3 2.1 2.1-6.3z"/>',
    tower: '<path d="M6 21V8H4V4h3v2h2V4h2v2h2V4h2v2h2V4h3v4h-2v13M4 21h16M10 21v-4h4v4"/>',
    castle: '<path d="M3 21V8h2V5h3v3h2V5h4v3h2V5h3v3h2v13zM3 21h18M10 21v-5h4v5"/>',
    skull: '<path d="M12 3a7 7 0 0 0-7 7c0 2.4 1.2 4.2 3 5.3V19h8v-3.7c1.8-1.1 3-2.9 3-5.3a7 7 0 0 0-7-7z"/><circle cx="9" cy="11" r="1.3"/><circle cx="15" cy="11" r="1.3"/><path d="M12 15v2"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    hourglass: '<path d="M6 3h12M6 21h12M7 3v3l5 6-5 6v3M17 3v3l-5 6 5 6v3"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    map: '<path d="m9 4-6 2v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14"/>',
    mountains: '<path d="m3 19 6-10 4 6 2-3 6 7z"/>',
    pin: '<path d="M12 21s7-6.3 7-12a7 7 0 0 0-14 0c0 5.7 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M12 8l1.2 2.6 2.8.3-2.1 1.9.6 2.7L12 14.2l-2.5 1.3.6-2.7L8 10.9l2.8-.3z"/>',
    spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
    ticket: '<path d="M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4z"/><path d="M9 7v2M9 11v2M9 15v2"/>',
    gem: '<path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20M12 21 8 9l3-6M12 21l4-12-3-6"/>',
    crystal: '<path d="M12 2l5 7-5 13-5-13z"/><path d="M7 9h10M12 2v20"/>',
    core: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/>',
    shard: '<path d="M4 20 8 4l4 8 3-6 5 14z"/>',
    flower: '<circle cx="12" cy="12" r="2.5"/><circle cx="12" cy="6" r="3"/><circle cx="12" cy="18" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="12" r="3"/>',
    sweet: '<path d="M8 8c-3 1-4 3-5 4 1 1 2 3 5 4M16 8c3 1 4 3 5 4-1 1-2 3-5 4"/><circle cx="12" cy="12" r="4.5"/>',
    charm: '<circle cx="12" cy="14" r="5"/><path d="M12 9V3M9 3h6"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2z"/><path d="M4 19a2 2 0 0 0 2 2h14M8 7h8M8 11h6"/>',
    sword: '<path d="M21 3 10.5 13.5M21 3h-4M21 3v4M7 16l-3 3M5 14l5 5-2 2-5-5z"/>',
    dagger: '<path d="M12 2l2.5 8L12 14l-2.5-4z"/><path d="M7 14h10M12 14v6M9.5 18h5"/>',
    shield: '<path d="M12 3 4.5 6v6c0 4.5 3.2 7.8 7.5 9 4.3-1.2 7.5-4.5 7.5-9V6z"/>',
    heart: '<path d="M12 21s-8-5.3-8-11.2C4 6.5 6.5 4.5 9 4.5c1.5 0 2.4.7 3 1.8.6-1.1 1.5-1.8 3-1.8 2.5 0 5 2 5 5.3C20 15.7 12 21 12 21z"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9l-5.4 2.9 1.1-6.1L3.2 9.4l6.1-.8z"/>',
    flame: '<path d="M12 22c4 0 7-2.8 7-7 0-3-1.5-5.3-3.5-7.5-.5 2-1.5 3-2.5 3.5C13 8 12 4 8.5 2c.5 3.5-1 5-2.5 7C4.5 11 5 13.5 5 15c0 4.2 3 7 7 7z"/>',
    drop: '<path d="M12 3s6 7 6 11.5a6 6 0 0 1-12 0C6 10 12 3 12 3z"/>',
    leaf: '<path d="M4 20c0-9 5-15 16-16 0 11-6 16-13 16M4 20c2-5 6-9 11-11"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>',
    crown: '<path d="M3 18h18M4 17l-1-9 5 3 4-7 4 7 5-3-1 9z"/>',
    ring: '<circle cx="12" cy="14" r="7"/><path d="M9 5l3-3 3 3-3 3z"/>',
    meteor: '<circle cx="9" cy="15" r="5"/><path d="M12 12 21 3M15 9l4-1M18 12l3-1M9 6l1-3"/>',
    atom: '<circle cx="12" cy="12" r="1.5"/><ellipse cx="12" cy="12" rx="9" ry="3.8"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(120 12 12)"/>',
    boot: '<path d="M6 3v9l-3 4v4h18v-4c-3 0-5-1-7-4V3z"/><path d="M6 11h6M9 17h8"/>',
    bow: '<path d="M5 3q9 3 9 9t-9 9M5 3v18M14 12h8M18 9l3 3-3 3"/>',
    cross: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
    echo: '<circle cx="12" cy="12" r="2.5"/><path d="M7.5 7.5a6.4 6.4 0 0 0 0 9M16.5 7.5a6.4 6.4 0 0 1 0 9M4.5 4.5a10.6 10.6 0 0 0 0 15M19.5 4.5a10.6 10.6 0 0 1 0 15"/>',
    fist: '<path d="M7 11V7a1.5 1.5 0 0 1 3 0v3M10 10V5.5a1.5 1.5 0 0 1 3 0V10M13 10V6a1.5 1.5 0 0 1 3 0v5M16 11V8.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1.5a5 5 0 0 1-4-2L5 15a1.6 1.6 0 0 1 2.4-2.1L9 14.5V11"/>',
    flag: '<path d="M5 21V4M5 4h13l-2.5 4L18 12H5"/>',
    ghost: '<path d="M5 21V10a7 7 0 0 1 14 0v11l-3-2-2 2-2-2-2 2-2-2zM9.5 11h.01M14.5 11h.01"/>',
    phoenix: '<path d="M12 21c0-4 0-7-3-9-3-2-6-2-7 1 2 0 3 1 3 2-2 0-3 1-3 2 3 0 5 2 6 4M12 21c0-4 0-7 3-9 3-2 6-2 7 1-2 0-3 1-3 2 2 0 3 1 3 2-3 0-5 2-6 4"/><path d="M12 12V4l2 3-2 2"/>',
    snow: '<path d="M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17M12 2l-2 2.5M12 2l2 2.5M12 22l-2-2.5M12 22l2-2.5"/>',
    storm: '<path d="M17 18a4 4 0 0 0 0-8 6 6 0 0 0-11.5-1.5A4 4 0 0 0 6 18h11z"/><path d="m12 13-2 4h3l-2 4"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    tornado: '<path d="M3 5h18M5 9h14M7 13h11M9 17h8M10 21h5"/>',
    void: '<circle cx="12" cy="12" r="2"/><path d="M12 4a8 8 0 0 1 8 8 6 6 0 0 1-6 6 4.5 4.5 0 0 1-4.5-4.5 3 3 0 0 1 3-3"/>',
    wind: '<path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h7a2.5 2.5 0 1 1-2.5 2.5"/>',
    wing: '<path d="M22 5c-7-1-13 3-16 11 3-1 5-3 7-6-1 4-1 6 1 8 1-3 2-4 4-5-1 3 0 5 2 6 0-2 1-4 3-5-1-3 0-6-1-9z"/>',
    anvil: '<path d="M3 7h14l4 2c-1 2-3 3-6 3v3h3l1 3H6l1-3h3v-3C7 12 4 10 3 7z"/><path d="M6 20h13"/>',
    bomb: '<circle cx="11" cy="14" r="6"/><path d="M14.5 9.5 17 7M17 7l-1-3M17 7l3 1M19 3l1 1"/>',
    chest: '<path d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v11H3z"/><path d="M3 12h18M11 11h2v3h-2z"/>',
    clover: '<circle cx="9" cy="9" r="3.5"/><circle cx="15" cy="9" r="3.5"/><circle cx="9" cy="15" r="3.5"/><circle cx="15" cy="15" r="3.5"/><path d="M12 15v6"/>',
    eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyehide: '<path d="M3 3l18 18M10.6 6.1A10 10 0 0 1 12 6c6.5 0 10 6 10 6a16 16 0 0 1-3.2 3.9M6.2 7.8A16 16 0 0 0 2 12s3.5 6 10 6a9.8 9.8 0 0 0 3.2-.5M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    flask: '<path d="M9 3h6M10 3v5l-5.5 9a2.5 2.5 0 0 0 2.2 3.7h10.6a2.5 2.5 0 0 0 2.2-3.7L14 8V3M7.5 14h9"/>',
    home: '<path d="M3 11 12 3l9 8M5 10v10h14V10M10 20v-6h4v6"/>',
    orb: '<circle cx="12" cy="12" r="7"/><path d="M4 12h16"/><ellipse cx="12" cy="12" rx="3" ry="7"/>',
    wall: '<path d="M3 9h18v12H3zM3 13h18M3 17h18M8 9v4M16 9v4M12 13v4M6 17v4M18 17v4"/>',
    hand: '<path d="M8 13V5a1.5 1.5 0 0 1 3 0v7M11 12V4a1.5 1.5 0 0 1 3 0v8M14 12V6a1.5 1.5 0 0 1 3 0v9l2-2a1.5 1.5 0 0 1 2 2l-4 6H8l-4-5a1.5 1.5 0 0 1 2-2z"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 16-5-5-9 9"/>',
    refresh: '<path d="M20 11A8 8 0 0 0 6.2 6.2L3 9.5M3 4v5.5h5.5M4 13a8 8 0 0 0 13.8 4.8L21 14.5M21 20v-5.5h-5.5"/>',
    fast: '<path d="M5 4l6 8-6 8M12 4l6 8-6 8"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5M3 17l9 5 9-5"/>',
    dart: '<path d="M19 5 5 19M19 5l-7 1M19 5l-1 7M8 4l3 3M4 8l3 3"/>',
    wand: '<path d="M4 20 18 6M18 6l-2-4M18 6l4 2M15 2l1 3M21 5l-3 1M11 3l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
    save: '<path d="M5 3h11l5 5v13H5z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>',
    upload: '<path d="M12 15V3M7 8l5-5 5 5M4 20h16"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M14 9l2 2"/>',
    sound: '<path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',
    music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    sort: '<path d="M4 6h16M6 12h12M8 18h8"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
    bag: '<path d="M5 8h14l1 13H4z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    castle2: '<path d="M4 21V9l8-5 8 5v12M4 21h16M10 21v-6h4v6"/>',
    hash: '<path d="M9 4 7 20M17 4l-2 16M5 9h15M4 15h15"/>',
    monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    particles: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="6" r="1.5"/><circle cx="19" cy="12" r="1.5"/><circle cx="12" cy="18" r="1.5"/><circle cx="8" cy="9" r="1"/><circle cx="16" cy="15" r="1"/><circle cx="16" cy="9" r="1"/><circle cx="8" cy="15" r="1"/>',
    translate: '<path d="M4 5h9M8.5 3v2M6 5c.5 4 3 7 6.5 8.5M11.5 5c-.5 4-3 7-6.5 8.5M13 21l4.5-11L22 21M14.8 17.5h5.4"/>',
    gauge: '<path d="M12 15l4-6M4 18a9 9 0 1 1 16 0"/><circle cx="12" cy="15" r="1.5"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/>',
    question: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 0 1 5 0c0 1.5-2.5 2-2.5 3.5M12 17h.01"/>',
    swap: '<path d="M7 7h13l-4-4M17 17H4l4 4"/>',
    logout: '<path d="M10 4H5v16h5M14 8l4 4-4 4M8 12h10"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    crane: '<path d="M12 3v18M5 9l7-6 7 6M4 21h16M8 17l4-4 4 4"/>'
  };

  I.has = function (n) { return !!I.P[n]; };

  /* <svg class="icon ..."><use href="#ic-name"></use></svg>; unknown names fall back to a star */
  I.svg = function (name, cls) {
    return '<svg class="icon ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#ic-' + (I.P[name] ? name : 'star') + '"></use></svg>';
  };
  I.mount = function (host) {
    var s = '<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true" focusable="false">', k;
    for (k in I.P) s += '<symbol id="ic-' + k + '" viewBox="0 0 24 24">' + I.P[k] + '</symbol>';
    s += '</svg>';
    host.innerHTML = s;
  };

  /* Custom logo: wordmark "LUNIX" in champagne gold with astral wings, "ISEKAI WORLD" in ice/silver below. */
  I.logo = function (uid) {
    var u = 'lg' + (uid || 'a').replace(/[^a-zA-Z0-9]/g, '');
    return '<svg class="logo" viewBox="0 0 640 230" role="img" aria-label="LUNIX ISEKAI WORLD">' +
      '<defs>' +
      '<linearGradient id="' + u + 'g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff9e2"/><stop offset="0.45" stop-color="#f3c55c"/><stop offset="1" stop-color="#b5791c"/></linearGradient>' +
      '<linearGradient id="' + u + 'v" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9ad8ff"/><stop offset="0.5" stop-color="#e8eefc"/><stop offset="1" stop-color="#9ad8ff"/></linearGradient>' +
      '<linearGradient id="' + u + 'w" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1e294a" stop-opacity="0.15"/><stop offset="1" stop-color="#8ab8ff" stop-opacity="0.72"/></linearGradient>' +
      '<filter id="' + u + 'f" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="4.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
      '<path id="' + u + 'wing" d="M186 118C146 70 96 40 22 30c26 26 38 44 28 66 34-8 58 2 66 22-26-4-40 6-44 22 30 0 54 8 64 22z"/>' +
      '</defs>' +
      '<use href="#' + u + 'wing" fill="url(#' + u + 'w)"/>' +
      '<use href="#' + u + 'wing" fill="url(#' + u + 'w)" transform="translate(640 0) scale(-1 1)"/>' +
      '<g filter="url(#' + u + 'f)"><text x="320" y="128" text-anchor="middle" font-family="Segoe UI Variable Display, Plus Jakarta Sans, Trebuchet MS, Segoe UI, sans-serif" font-weight="900" font-style="italic" font-size="118" letter-spacing="6" fill="url(#' + u + 'g)" stroke="#1a1208" stroke-width="4" paint-order="stroke">LUNIX</text></g>' +
      '<g filter="url(#' + u + 'f)"><text x="320" y="188" text-anchor="middle" font-family="Segoe UI Variable Display, Plus Jakarta Sans, Segoe UI, sans-serif" font-weight="700" font-size="34" letter-spacing="15" fill="url(#' + u + 'v)" stroke="#090d1a" stroke-width="1.5" paint-order="stroke">ISEKAI WORLD</text></g>' +
      '<path d="M168 205h122l10 5-10 5H168zM350 205h122l10 5-10 5H350z" fill="url(#' + u + 'g)" opacity="0.82"/>' +
      '<path d="M320 195l5 10 10 5-10 5-5 10-5-10-10-5 10-5z" fill="#fff6c8"/>' +
      '<path d="M96 60l3 7 7 3-7 3-3 7-3-7-7-3 7-3zM540 50l3 7 7 3-7 3-3 7-3-7-7-3 7-3zM300 18l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fff6c8" opacity="0.88"/>' +
      '</svg>';
  };
})(typeof window !== 'undefined' ? window : globalThis);
