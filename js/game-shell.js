/* What the eighteen simulations share, apart from their rules and their scenes:
   the Sargam icons (github.com/planetabhi/sargam-icons 1.6.7, MIT) that the
   games ask for by name, the colours a canvas chart needs, and moving the
   reader to the top of the panel when a new screen opens. The look is in
   css/game-stage.css and the scenes in js/game-art.js. */
(function () {
  'use strict';
  var ICONS = {
    Activity: '<path d="M1 12h4l4 9 7-18 3 9h4"/>',
    Alert: '<path stroke-miterlimit="10" d="M12 16h.008M12 10v3m-1.425-7.783L3.517 17a1.667 1.667 0 0 0 1.425 2.5h14.116a1.666 1.666 0 0 0 1.425-2.5L13.426 5.217a1.666 1.666 0 0 0-2.85 0"/>',
    Arrow_right: '<path stroke-miterlimit="10" d="m14 16 4-4m0 0-4-4m4 4H6"/>',
    Article: '<path stroke-miterlimit="10" d="M8 12h8m-8 3h4M8 9h8M4.4 4h15.2A2.4 2.4 0 0 1 22 6.4v11.2a2.4 2.4 0 0 1-2.4 2.4H4.4A2.4 2.4 0 0 1 2 17.6V6.4A2.4 2.4 0 0 1 4.4 4"/>',
    Bar_chart: '<path stroke-miterlimit="10" d="M2 22h20M9 8.6A1.6 1.6 0 0 0 7.4 7H4.6A1.6 1.6 0 0 0 3 8.6V22m6 0V3.6A1.6 1.6 0 0 1 10.6 2h2.8A1.6 1.6 0 0 1 15 3.6V22m6 0v-8.4a1.6 1.6 0 0 0-1.6-1.6h-2.8a1.6 1.6 0 0 0-1.6 1.6"/>',
    Book: '<path stroke-miterlimit="10" d="M12 7.333C12 5.5 10.5 4 8.667 4H2v12h6.708C12 16 12 19.334 12 19.334m0-12C12 5.5 13.5 4 15.333 4H22v12h-6.667C12 16 12 19.334 12 19.334m0-12v12m1.875 1.124A2.58 2.58 0 0 1 16.167 19H21m-10.875 1.458A2.54 2.54 0 0 0 7.833 19H3"/>',
    Briefcase: '<path stroke-miterlimit="10" d="M15 21V4.8a.8.8 0 0 0-.8-.8H9.8a.8.8 0 0 0-.8.8V21M4.4 7h15.2A2.4 2.4 0 0 1 22 9.4v9.2a2.4 2.4 0 0 1-2.4 2.4H4.4A2.4 2.4 0 0 1 2 18.6V9.4A2.4 2.4 0 0 1 4.4 7"/>',
    Building: '<path stroke-miterlimit="10" d="M20 5v14.6a2.4 2.4 0 0 1-2.4 2.4H6.4A2.4 2.4 0 0 1 4 19.6V5m11 17v-3.2a.8.8 0 0 0-.8-.8H9.8a.8.8 0 0 0-.8.8V22m3-14v2m0 3v2m4-7v2m0 3v2M8 8v2m0 3v2M2.8 2h18.4a.8.8 0 0 1 .8.8v1.4a.8.8 0 0 1-.8.8H2.8a.8.8 0 0 1-.8-.8V2.8a.8.8 0 0 1 .8-.8"/>',
    Chat: '<path stroke-miterlimit="10" d="M19 16h-2.525a.99.99 0 0 0-.775.375l-2.925 3.65c-.4.5-1.162.5-1.562 0l-2.925-3.65A.99.99 0 0 0 7.512 16H5c-1.662 0-3-1.338-3-3V6c0-1.662 1.338-3 3-3h14c1.663 0 3 1.338 3 3v7c0 1.662-1.337 3-3 3Z"/>',
    Check_circle: '<path d="m8 13 3 3 5-7m6 3c0 5.523-4.477 10-10 10S2 17.523 2 12 6.477 2 12 2s10 4.477 10 10"/>',
    Clipboard: '<path stroke-miterlimit="10" d="M16 3h2.6A2.4 2.4 0 0 1 21 5.4v15.2a2.4 2.4 0 0 1-2.4 2.4H5.4A2.4 2.4 0 0 1 3 20.6V5.4A2.4 2.4 0 0 1 5.4 3H8m.8-2h6.4a.8.8 0 0 1 .8.8v2.4a.8.8 0 0 1-.8.8H8.8a.8.8 0 0 1-.8-.8V1.8a.8.8 0 0 1 .8-.8"/>',
    Clock: '<path stroke-miterlimit="10" d="M12 6v5.8a.2.2 0 0 1-.2.2H8m14 0c0 5.523-4.477 10-10 10S2 17.523 2 12 6.477 2 12 2s10 4.477 10 10"/>',
    Close_circle: '<path stroke-miterlimit="10" d="m7.757 16.243 8.486-8.486m0 8.486L7.757 7.757M22 12c0 5.523-4.477 10-10 10S2 17.523 2 12 6.477 2 12 2s10 4.477 10 10"/>',
    Cloud: '<path stroke-miterlimit="10" d="M4.178 18.555H18.28a4.7 4.7 0 1 0 0-9.4 5 5 0 0 0-.783.07A6.267 6.267 0 0 0 5.87 11.042q-.123.617-.125 1.246v.446a3.133 3.133 0 1 0-1.567 5.82Z" clip-rule="evenodd"/>',
    Credit_card: '<path stroke-miterlimit="10" d="M1 10h22M3.4 4h17.2A2.4 2.4 0 0 1 23 6.4v11.2a2.4 2.4 0 0 1-2.4 2.4H3.4A2.4 2.4 0 0 1 1 17.6V6.4A2.4 2.4 0 0 1 3.4 4"/>',
    Direction: '<path stroke-miterlimit="10" d="m12 3 7 18-7-4.093L5 21z"/>',
    Expand_more: '<path d="m8 10 4 4 4-4"/>',
    Flare: '<g clip-path="url(#a)"><path stroke-miterlimit="10" d="M7 12H1m22 0h-6m-5 5v6m3.536-7.464 1.414 1.414m-9.9-9.9 1.414 1.414m7.072 0L16.95 7.05m-9.9 9.9 1.414-1.414M12 1v6m2 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0"/></g><defs><clipPath id="a"><path fill="#fff" d="M0 0h24v24H0z"/></clipPath></defs>',
    Hammer: '<path fill="currentColor" d="m14.657 11.586.53-.53a.75.75 0 0 0-1.06 0zm-2.121 2.121.53.53zm-9.617 7.354-.53.53zm-.566-.566.53-.53zm0-2.262.53.53zm7.354-7.354-.53-.53zm2.122-2.122.53.53a.75.75 0 0 0 0-1.06zm9.475 2.405.53-.53zm-3.536 3.535-.53.53zm-2.404-9.475.53-.53zM3.52 4.692a.75.75 0 0 0 1.06 1.06l-.53-.53zm11.137 6.894-.53-.53-2.122 2.12.53.531.53.53 2.122-2.121zm-2.121 2.121-.53-.53L4.65 20.53l.53.53.531.53 7.354-7.354zm-7.354 7.354-.53-.53a.85.85 0 0 1-1.203 0l-.53.53-.53.53a2.35 2.35 0 0 0 3.323 0zm-2.263 0 .53-.53-.565-.566-.53.53-.531.53.566.566zm-.566-.566.53-.53a.85.85 0 0 1 0-1.202l-.53-.53-.53-.53a2.35 2.35 0 0 0 0 3.323zm0-2.262.53.53 7.355-7.354-.53-.53-.531-.53-7.354 7.353zm7.354-7.354.53.53 2.122-2.121-.53-.53-.53-.531-2.122 2.121zm11.597.283-.53.53a.85.85 0 0 1 0 1.202l.53.53.53.53a2.35 2.35 0 0 0 0-3.323zm0 2.262-.53-.53-1.273 1.273.53.53.53.53 1.273-1.272zm-1.273 1.273-.53-.53a.85.85 0 0 1-1.203 0l-.53.53-.53.53a2.35 2.35 0 0 0 3.323 0zm-4.667-9.475-.53.53 4.95 4.95.53-.53.53-.53-4.95-4.95zm4.95 4.95-.53.53.99.99.53-.53.53-.53-.99-.99zm-2.546 4.525.53-.53-.99-.99-.53.53-.53.53.99.99zm-.99-.99.53-.53-2.12-2.122-.531.53-.53.531 2.12 2.121zm0 0 .53.53 3.536-3.535-.53-.53-.53-.53-3.536 3.535zm-4.95-4.95.53-.53-4.949-4.95-.53.53-.53.53 4.95 4.95zm.708 4.95.53-.53-2.828-2.829-.53.53-.531.531 2.828 2.828zM4.05 5.222l.53.53a7.25 7.25 0 0 1 10.254 0l.53-.53.53-.53a8.75 8.75 0 0 0-12.374 0z"/>',
    Heart: '<path d="M16.696 3C14.652 3 12.887 4.197 12 5.943 11.113 4.197 9.348 3 7.304 3 4.374 3 2 5.457 2 8.481s1.817 5.796 4.165 8.073S12 21 12 21s3.374-2.133 5.835-4.446C20.46 14.088 22 11.514 22 8.481S19.626 3 16.696 3"/>',
    Home: '<path stroke-miterlimit="10" d="M18.6 22H5.4A2.4 2.4 0 0 1 3 19.588V8.332c0-.382.18-.734.48-.965l7.78-5.126a1.195 1.195 0 0 1 1.44 0l7.82 5.126c.3.231.48.583.48.965v11.256A2.4 2.4 0 0 1 18.6 22Z"/><path stroke-miterlimit="10" d="M9.8 12h4.4c.44 0 .8.36.8.8V22H9v-9.2c0-.44.36-.8.8-.8Z"/>',
    Lamp: '<path stroke-miterlimit="10" d="M12 13v6m10-7c0-5.523-4.477-10-10-10S2 6.477 2 12v1h20zM8.818 19h6.364c1 0 1.818.9 1.818 2v1H7v-1c0-1.1.818-2 1.818-2"/>',
    Lightning: '<path stroke-miterlimit="10" d="m12.667 10.5 1.25-7.5L6 13h5l-1.25 7.5 7.917-10z" clip-rule="evenodd"/>',
    North_east: '<path d="m8 16 8-8m0 0v5m0-5h-5"/>',
    Rupee: '<path stroke-miterlimit="10" d="M7 4h3.75c1.393 0 2.728.474 3.713 1.318S16 7.307 16 8.5s-.553 2.338-1.537 3.182c-.985.844-2.32 1.318-3.712 1.318H7l8.2 7M7 8.5h11M11 4h7"/>',
    Settings: '<g stroke-miterlimit="10" clip-path="url(#a)"><path d="M21 10h-2.29a7.454 7.454 0 0 0-.54-1.32l1.62-1.62c.78-.78.78-2.05 0-2.83s-2.05-.78-2.83 0l-1.62 1.62c-.21-.11-.42-.21-.64-.3h-.01c-.22-.09-.44-.17-.67-.24V3c0-1.1-.9-2-2-2s-2 .9-2 2v2.29c-.23.07-.45.15-.67.24h-.01c-.22.09-.43.19-.64.3L7.08 4.21c-.78-.78-2.05-.78-2.83 0s-.78 2.05 0 2.83l1.62 1.62a7.5 7.5 0 0 0-.54 1.32H3c-1.1 0-2 .9-2 2s.9 2 2 2h2.29c.07.23.15.46.24.68s.19.44.31.65l-1.62 1.62c-.78.78-.78 2.05 0 2.83s2.05.78 2.83 0l1.62-1.62c.21.11.43.21.65.31.22.09.45.17.68.24v2.29c0 1.1.9 2 2 2s2-.9 2-2v-2.29c.23-.07.46-.15.68-.24s.44-.19.65-.31l1.62 1.62c.78.78 2.05.78 2.83 0s.78-2.05 0-2.83l-1.62-1.62c.11-.21.21-.43.31-.65.09-.22.17-.45.24-.68H21c1.1 0 2-.9 2-2s-.9-2-2-2z"/><path d="M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"/></g><defs><clipPath id="a"><path fill="#fff" d="M0 0h24v24H0z"/></clipPath></defs>',
    Shield: '<path stroke-miterlimit="10" d="M12.113 21.98a.33.33 0 0 1-.226 0C10.917 21.64 4 18.94 4 11.252V4.304a.4.4 0 0 1 .303-.389l7.6-1.903a.4.4 0 0 1 .194 0l7.6 1.903a.4.4 0 0 1 .303.389v6.948c0 7.765-6.916 10.397-7.887 10.729Z"/>',
    South_east: '<path d="m8 8 8 8m0 0v-5m0 5h-5"/>',
    Star: '<path stroke-miterlimit="10" d="m12 2 2.4 7.619 7.6-.005-6.114 4.181 2.29 7.253L12 16.624l-6.181 4.424 2.29-7.253L2 9.615l7.595.004z"/>',
    User: '<path d="M19.523 21.99H4.488c-1.503 0-2.663-1.134-2.466-2.624l.114-.869c.207-1.2 1.305-1.955 2.497-2.214L11.928 15h.144l7.295 1.283c1.212.28 2.29.993 2.497 2.214l.114.88c.197 1.49-.963 2.623-2.466 2.623zM17 7A5 5 0 1 1 7 7a5 5 0 0 1 10 0"/>',
    Wallet: '<path d="M21 9V6.4c0-1.325-.88-2.4-1.964-2.4H2.964C1.879 4 1 5.075 1 6.4v11.2c0 1.325.88 2.4 1.964 2.4h16.072C20.121 20 21 18.925 21 17.6V15m-1-3h.01M16.6 9h4.8a1.6 1.6 0 0 1 1.6 1.6v2.8a1.6 1.6 0 0 1-1.6 1.6h-4.8a1.6 1.6 0 0 1-1.6-1.6v-2.8A1.6 1.6 0 0 1 16.6 9"/>',
    Warning: '<path stroke-miterlimit="10" d="M12 16h.008M12 8v5m10-1c0-5.523-4.477-10-10-10S2 6.477 2 12s4.477 10 10 10 10-4.477 10-10"/>',
    Widget: '<path stroke-miterlimit="10" d="M9.2 14H3.8a.8.8 0 0 0-.8.8v5.4a.8.8 0 0 0 .8.8h5.4a.8.8 0 0 0 .8-.8v-5.4a.8.8 0 0 0-.8-.8M10.138 6.434 7.027 3.323a.8.8 0 0 0-1.131 0L2.784 6.434a.8.8 0 0 0 0 1.132l3.112 3.11a.8.8 0 0 0 1.131 0l3.111-3.11a.8.8 0 0 0 0-1.132M17.5 21a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M19.275 3.5c-.795 0-1.481.466-1.826 1.144-.345-.679-1.032-1.144-1.826-1.144-1.14 0-2.063.955-2.063 2.132 0 1.176.707 2.254 1.62 3.139s2.269 1.729 2.269 1.729 1.312-.83 2.269-1.729c1.021-.959 1.62-1.96 1.62-3.14 0-1.179-.923-2.131-2.063-2.131"/>'
  };
  // IMXIcon('Star', 16) gives the icon as inline SVG, in the colour of the text
  window.IMXIcon = function (name, size) {
    size = size || 16;
    return '<svg class="gs-i" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  };
  // the value of a colour token now, for charts drawn on a canvas
  window.IMXInk = function (token) { return getComputedStyle(document.documentElement).getPropertyValue('--' + token).trim(); };

  // icons written in the page as <i data-icon="Star">
  [].forEach.call(document.querySelectorAll('i[data-icon]'), function (n) { n.innerHTML = IMXIcon(n.getAttribute('data-icon'), +n.getAttribute('data-size') || 20); });

  // charts redraw themselves on resize, so a change of theme is announced as one
  new MutationObserver(function () { window.dispatchEvent(new Event('resize')); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  var side = document.querySelector('.gs-side'); if (!side) return;
  function screens() { return [].filter.call(side.children, function (n) { return !n.hasAttribute('data-keep') && n.getClientRects().length; }).map(function (n) { return n.id || n.className; }).join(); }
  var was = screens();
  document.addEventListener('click', function () {
    [60, 500, 1300].forEach(function (t) {
      setTimeout(function () {
        var now = screens(); if (now === was) return; was = now;
        window.scrollTo(0, 0); side.scrollTop = 0;
        if (document.activeElement === document.body || !document.activeElement.getClientRects().length) side.focus({ preventScroll: true });
      }, t);
    });
  });
})();
