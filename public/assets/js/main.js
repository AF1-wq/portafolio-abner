gsap.registerPlugin(ScrollTrigger);

let scroll;

const body = document.body;
const select = (e) => document.querySelector(e);
const selectAll = (e) => document.querySelectorAll(e);
//const container = select('.site-main');

let loaderFallbackTimer = null;
let stickyCursorTween = null;
let timeZoneInterval = null;
let scrollLettersCleanups = [];
let scrollTriggerRefreshBound = false;

function cleanupPageRuntime() {
  if (stickyCursorTween) {
    stickyCursorTween.kill();
    stickyCursorTween = null;
  }
  if (timeZoneInterval) {
    clearInterval(timeZoneInterval);
    timeZoneInterval = null;
  }
  while (scrollLettersCleanups.length) {
    const fn = scrollLettersCleanups.pop();
    try { fn(); } catch (e) {}
  }
}

function prefersReducedMotion() {
  return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

function safeScrollCall(method) {
  if (method === 'stop') {
    document.documentElement.style.overflowY = 'hidden';
  } else if (method === 'start') {
    document.documentElement.style.overflowY = '';
  }
  if (scroll && typeof scroll[method] === 'function') {
    try {
      scroll[method]();
    } catch (e) {}
  }
}

function dismissLoaderFallback() {
  if (loaderFallbackTimer) {
    clearTimeout(loaderFallbackTimer);
    loaderFallbackTimer = null;
  }
  const loadingScreen = select('.loading-screen');
  const loadingWords = select('.loading-words');
  const bottomWrap = select('.loading-screen .rounded-div-wrap.bottom');
  const topWrap = select('.loading-screen .rounded-div-wrap.top');
  if (loadingScreen) {
    loadingScreen.style.top = 'calc(-100%)';
  }
  if (loadingWords) {
    loadingWords.style.opacity = '0';
  }
  if (bottomWrap) {
    bottomWrap.style.height = '0vh';
  }
  if (topWrap) {
    topWrap.style.height = '0vh';
  }
  selectAll('main .once-in').forEach((el) => {
    el.style.transform = '';
    el.style.opacity = '';
  });
  if (document.documentElement) {
    document.documentElement.style.cursor = 'auto';
    document.documentElement.classList.remove('is-transitioning');
  }
  if (document.body) {
    document.body.classList.remove('is-loading');
  }
  safeScrollCall('start');
  safeScrollCall('update');
}

function scheduleLoaderFallback(ms) {
  if (loaderFallbackTimer) {
    clearTimeout(loaderFallbackTimer);
  }
  loaderFallbackTimer = setTimeout(dismissLoaderFallback, ms || 3500);
}

const PAGE_CSS_VERSION = '20261206';
const PAGE_CSS_MAP = {
  home: '/assets/css/home.css?v=' + PAGE_CSS_VERSION,
  about: '/assets/css/about.css?v=' + PAGE_CSS_VERSION,
  work: '/assets/css/pages.css?v=' + PAGE_CSS_VERSION,
  contact: '/assets/css/pages.css?v=' + PAGE_CSS_VERSION
};

function syncPageStylesheet(namespace) {
  const targetHref = PAGE_CSS_MAP[namespace];
  if (!targetHref || !document.head) return;
  const existingLinks = Array.from(document.querySelectorAll('head link[rel="stylesheet"]')).filter((link) => {
    const href = link.getAttribute('href') || '';
    return (
      href.indexOf('assets/css/home.css') !== -1 ||
      href.indexOf('assets/css/about.css') !== -1 ||
      href.indexOf('assets/css/pages.css') !== -1
    );
  });
  if (existingLinks.some((link) => (link.getAttribute('href') || '') === targetHref)) {
    return;
  }
  const newLink = document.createElement('link');
  newLink.rel = 'stylesheet';
  newLink.href = targetHref;
  let cleaned = false;
  const cleanupOld = () => {
    if (cleaned) return;
    cleaned = true;
    existingLinks.forEach((oldLink) => {
      if (oldLink !== newLink && oldLink.parentNode) {
        oldLink.parentNode.removeChild(oldLink);
      }
    });
    safeScrollCall('update');
    try {
      ScrollTrigger.refresh();
    } catch (e) {}
  };
  newLink.onload = cleanupOld;
  newLink.onerror = cleanupOld;
  setTimeout(cleanupOld, 350);
  const polishLink = document.querySelector('head link[href*="assets/css/polish.css"]');
  if (polishLink && polishLink.parentNode) {
    polishLink.parentNode.insertBefore(newLink, polishLink);
  } else {
    document.head.appendChild(newLink);
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && loaderFallbackTimer !== null) {
    scheduleLoaderFallback(1200);
  }
});

window.addEventListener('load', () => {
  if (loaderFallbackTimer !== null) {
    scheduleLoaderFallback(1200);
  }
  const runIdlePrefetch = () => {
    try {
      const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      const isConstrainedNet = Boolean(conn && (conn.saveData || /2g/.test(conn.effectiveType || '')));
      if (!isConstrainedNet) {
        ['/assets/css/home.css?v=' + PAGE_CSS_VERSION, '/assets/css/about.css?v=' + PAGE_CSS_VERSION, '/assets/css/pages.css?v=' + PAGE_CSS_VERSION].forEach((href) => {
          if (!document.querySelector('link[href="' + href + '"]')) {
            const preload = document.createElement('link');
            preload.rel = 'prefetch';
            preload.as = 'style';
            preload.href = href;
            document.head.appendChild(preload);
          }
        });
      }
    } catch (e) {}
  };
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(runIdlePrefetch, { timeout: 3500 });
  } else {
    setTimeout(runIdlePrefetch, 2500);
  }
});

try {
  initPageTransitions();
} catch (err) {
  console.error('Error initializing transitions:', err);
  dismissLoaderFallback();
}

// Animation - First Page Load (Home: rápida y sin bloqueo prolongado)
function initLoaderHome() {
  if (prefersReducedMotion()) {
    dismissLoaderFallback();
    return;
  }

  scheduleLoaderFallback(1200);

  var tl = gsap.timeline({
    onComplete: function() {
      if (loaderFallbackTimer) {
        clearTimeout(loaderFallbackTimer);
        loaderFallbackTimer = null;
      }
    }
  });

  tl.set(".loading-screen", { top: "0" });
  tl.set(".loading-words", { opacity: 0 });
  tl.set(".loading-screen .rounded-div-wrap.bottom", { height: "4vh" });
  tl.set("main .once-in", { y: 20, opacity: 0 });

  tl.to(".loading-screen", {
    duration: 0.36,
    top: "-100%",
    ease: "power3.inOut",
    delay: 0.04
  });

  tl.to(".loading-screen .rounded-div-wrap.bottom", {
    duration: 0.36,
    height: "0vh",
    ease: "power3.inOut"
  }, "<");

  tl.set(".loading-screen", { top: "calc(-100%)" });

  tl.to("main .once-in", {
    duration: 0.5,
    y: 0,
    opacity: 1,
    stagger: 0.03,
    ease: "power3.out",
    clearProps: "transform,opacity"
  }, "-=0.22");
}

// Animation - First Page Load (Subpages: ágil y fluida)
function initLoader() {
  if (prefersReducedMotion()) {
    dismissLoaderFallback();
    return;
  }

  scheduleLoaderFallback(1200);

  var tl = gsap.timeline({
    onComplete: function() {
      if (loaderFallbackTimer) {
        clearTimeout(loaderFallbackTimer);
        loaderFallbackTimer = null;
      }
    }
  });

  tl.set(".loading-screen", { top: "0" });
  tl.set(".loading-words", { opacity: 0 });
  tl.set(".loading-screen .rounded-div-wrap.bottom", { height: "4vh" });
  tl.set("main .once-in", { y: 18, opacity: 0 });

  tl.to(".loading-screen", {
    duration: 0.34,
    top: "-100%",
    ease: "power3.inOut",
    delay: 0.03
  });

  tl.to(".loading-screen .rounded-div-wrap.bottom", {
    duration: 0.34,
    height: "0vh",
    ease: "power3.inOut"
  }, "<");

  tl.set(".loading-screen", { top: "calc(-100%)" });

  tl.to("main .once-in", {
    duration: 0.45,
    y: 0,
    opacity: 1,
    stagger: 0.025,
    ease: "power3.out",
    clearProps: "transform,opacity"
  }, "-=0.2");
}


// Animation - Page transition In
function pageTransitionIn() {
  if (prefersReducedMotion()) {
    return;
  }

  scheduleLoaderFallback(1400);

  var tl = gsap.timeline();
  tl.set(".loading-screen", { top: "100%" });
  tl.set(".loading-words", { opacity: 0, y: 0 });
  tl.set(".loading-screen .rounded-div-wrap.bottom", { height: "5vh" });

  tl.to(".loading-screen", {
    duration: 0.28,
    top: "0%",
    ease: "power3.in"
  });

  tl.to(".loading-words", {
    duration: 0.22,
    opacity: 1,
    y: -20,
    ease: "power2.out"
  }, "-=0.14");

  tl.to(".loading-screen", {
    duration: 0.38,
    top: "-100%",
    ease: "power3.inOut",
    delay: 0.05
  });

  tl.to(".loading-words", {
    duration: 0.2,
    opacity: 0,
    ease: "linear"
  }, "<");

  tl.to(".loading-screen .rounded-div-wrap.bottom", {
    duration: 0.38,
    height: "0vh",
    ease: "power3.inOut"
  }, "<");

  tl.set(".loading-screen", { top: "calc(-100%)" });
  tl.set(".loading-words", { opacity: 0 });
}


// Animation - Page transition Out
function pageTransitionOut() {
  if (prefersReducedMotion()) {
    dismissLoaderFallback();
    return;
  }

  var tl = gsap.timeline({
    onComplete: function() {
      if (loaderFallbackTimer) {
        clearTimeout(loaderFallbackTimer);
        loaderFallbackTimer = null;
      }
    }
  });

  tl.set("main .once-in", { y: 20, opacity: 0 });
  tl.to("main .once-in", {
    duration: 0.48,
    y: 0,
    opacity: 1,
    stagger: 0.03,
    ease: "power3.out",
    delay: 0.16,
    clearProps: "transform,opacity"
  });
}

function initPageTransitions() {

  // do something before the transition starts
  barba.hooks.before(() => {
    select('html').classList.add('is-transitioning');
  });

  // do something after the transition finishes
  barba.hooks.after(() => {
    select('html').classList.remove('is-transitioning');
    safeScrollCall('update');
    safeScrollCall('start');
  });

  // scroll to the top of the page & track SPA page view
  barba.hooks.afterEnter(() => {
    window.scrollTo(0, 0);
    try {
      initCookieViews();
    } catch (e) {}
    try {
      if (typeof window.gtag === 'function') {
        window.gtag('event', 'page_view', {
          page_path: window.location.pathname + window.location.search,
          page_title: document.title
        });
      }
    } catch (e) {}
  });

  // Cerrar menú lateral/hamburguesa siempre (tanto en PC como en móvil) al cambiar de página
  barba.hooks.leave(() => {
    $(".btn-hamburger, .btn-menu").removeClass('active').attr('aria-expanded', 'false');
    $(".btn-menu .btn-click").attr('aria-expanded', 'false');
    $("main").removeClass('nav-active');
  });

  barba.init({
    sync: false,
    debug: false,
    timeout: 7000,
    transitions: [{
      name: 'default',
      once(data) {
        try { initSmoothScroll(data.next.container); } catch (e) { console.error(e); }
        try { initScript(); } catch (e) { console.error(e); }
        try { initCookieViews(); } catch (e) { console.error(e); }
        initLoader();
      },
      async leave(data) {
        pageTransitionIn(data.current);
        await delay(prefersReducedMotion() ? 50 : 280);
        data.current.container.remove();
      },
      async enter(data) {
        pageTransitionOut(data.next);
        initNextWord(data);
      },
      async beforeEnter(data) {
        cleanupPageRuntime();
        ScrollTrigger.getAll().forEach(t => t.kill());
        safeScrollCall('destroy');
        if (data && data.next && data.next.namespace) {
          syncPageStylesheet(data.next.namespace);
        }
        try { initSmoothScroll(data.next.container); } catch (e) { console.error(e); }
        try { initScript(); } catch (e) { console.error(e); }
      },
    }, 
    {
      name: 'to-home',
      from: {
      },
      to: {
        namespace: ['home']
      },
      once(data) {
        try { initSmoothScroll(data.next.container); } catch (e) { console.error(e); }
        try { initScript(); } catch (e) { console.error(e); }
        try { initCookieViews(); } catch (e) { console.error(e); }
        initLoaderHome();
      },
    }]
  });

  function initSmoothScroll(container) {
    const scrollContainer = container.querySelector('[data-scroll-container]');
    if (!scrollContainer) return;

    // Scroll nativo acelerado por hardware (60/120Hz): evita secuestro de rueda del ratón y lag de matrix3d
    scroll = {
      scrollTo(target) {
        if (target === 'top' || target === 0) {
          window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
        }
      },
      update() {},
      start() {},
      stop() {},
      destroy() {},
      on() {}
    };

    document.documentElement.classList.remove('has-scroll-smooth', 'has-scroll-init', 'has-scroll-scrolling');
    ScrollTrigger.defaults({ scroller: window });
    ScrollTrigger.refresh();
  }  
}

function initNextWord(data) {
  // update Text Loading https://github.com/barbajs/barba/issues/507
  let parser = new DOMParser();
  let dom = parser.parseFromString(data.next.html, 'text/html');
  let nextProjects = dom.querySelector('.loading-words');
  let currentWords = document.querySelector('.loading-words');
  if (nextProjects && currentWords) {
    currentWords.innerHTML = nextProjects.innerHTML;
  }
}

function delay(n) {
	n = n || 2000;
	return new Promise((done) => {
		setTimeout(() => {
			done();
		}, n);
	});
}


/**
 * Fire all scripts on page load
 */
function initScript() {
  select('body').classList.remove('is-loading');
  initWindowInnerheight();
  initCheckTouchDevice();
  initHamburgerNav();
  initMagneticButtons();
  initStickyCursorWithDelay();
  initVisualFilter();
  initScrolltriggerNav();
  initScrollLetters();
  initTricksWords();
  initContactForm();
  initTimeZone();
  initLazyLoad();
  initPlayVideoInview();
  initScrolltriggerAnimations();
}

/**
* Window Inner Height Check
*/
function initWindowInnerheight() {
  let vh = window.innerHeight * 0.01;
  document.documentElement.style.setProperty('--vh', `${vh}px`);
  $('.btn-hamburger').off('click.vhInit').on('click.vhInit', function(){
    let nextVh = window.innerHeight * 0.01;
    document.documentElement.style.setProperty('--vh', `${nextVh}px`);
  });
}

/**
* Check touch device
*/
function initCheckTouchDevice() {
  function isTouchScreendevice() {
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0;      
  }
  
  function syncTouchClass() {
    if (isTouchScreendevice()) {
      $('main').addClass('touch').removeClass('no-touch');
    } else {
      $('main').removeClass('touch').addClass('no-touch');
    }
  }

  syncTouchClass();
  $(window).off('resize.touchInit').on('resize.touchInit', syncTouchClass);
}

/**
* Hamburger Nav Open/Close
*/
function initHamburgerNav() {
  function setNavOpen(open) {
    if (open) {
      $(".btn-hamburger, .btn-menu").addClass('active').attr('aria-expanded', 'true');
      $(".btn-menu .btn-click").attr('aria-expanded', 'true');
      $("main").addClass('nav-active');
      safeScrollCall('stop');
    } else {
      $(".btn-hamburger, .btn-menu").removeClass('active').attr('aria-expanded', 'false');
      $(".btn-menu .btn-click").attr('aria-expanded', 'false');
      $("main").removeClass('nav-active');
      safeScrollCall('start');
    }
  }

  $(".btn-hamburger, .btn-menu").off('click.navInit keydown.navInit')
    .on('click.navInit', function() {
      setNavOpen(!$("main").hasClass('nav-active'));
    })
    .on('keydown.navInit', function(e) {
      if (e.key === 'Enter' || e.key === ' ' || e.keyCode === 13 || e.keyCode === 32) {
        e.preventDefault();
        setNavOpen(!$("main").hasClass('nav-active'));
      }
    });

  $('.fixed-nav-back').off('click.navInit').on('click.navInit', function() {
    setNavOpen(false);
  });

  $(document).off('keydown.navInit').on('keydown.navInit', function(e) {
    if (e.key === 'Escape' || e.keyCode === 27) {
      if ($('main').hasClass('nav-active')) {
        setNavOpen(false);
      }
    }
  });
}

/**
* Tactile Button Fill (sin mousemove magnético pesado ni conflicto con CSS transform)
*/
function initMagneticButtons() {
  // Limpiar cualquier transform residual en botones
  gsap.set('.magnetic, .magnetic .btn-text', { clearProps: 'transform' });

  $('.btn-click.magnetic').off('mouseenter.magFill mouseleave.magFill')
    .on('mouseenter.magFill', function() {
      if ($(this).closest('.work-filters, .nav-bar, .fixed-nav, .contact-glass-card').length) return;
      var $fill = $(this).find('.btn-fill');
      if ($fill.length) {
        gsap.killTweensOf($fill);
        gsap.fromTo($fill, { y: '76%' }, {
          y: '0%',
          duration: 0.32,
          ease: 'power2.out',
          overwrite: true
        });
      }
      var $txt = $(this).find('.btn-text-inner.change');
      if ($txt.length) {
        gsap.to($txt, {
          color: '#FFFFFF',
          duration: 0.2,
          ease: 'power2.out',
          overwrite: true
        });
      }
      $(this.parentNode).removeClass('not-active');
    })
    .on('mouseleave.magFill', function() {
      if ($(this).closest('.work-filters, .nav-bar, .fixed-nav, .contact-glass-card').length) return;
      var $fill = $(this).find('.btn-fill');
      if ($fill.length) {
        gsap.to($fill, {
          y: '-76%',
          duration: 0.3,
          ease: 'power2.inOut',
          overwrite: true
        });
      }
      var $txt = $(this).find('.btn-text-inner.change');
      if ($txt.length) {
        gsap.to($txt, {
          color: '#0a192f',
          duration: 0.22,
          ease: 'power2.out',
          delay: 0.06,
          clearProps: 'color',
          overwrite: true
        });
      }
      $(this.parentNode).removeClass('not-active');
    });
}


/**
* Floating Project Preview (rAF bajo demanda + GPU translate3d directo, 0% CPU en reposo)
*/
function initStickyCursorWithDelay() {
  if (stickyCursorTween) {
    if (typeof stickyCursorTween.kill === 'function') {
      stickyCursorTween.kill();
    }
    stickyCursorTween = null;
  }
  $(document).off('mousemove.stickyCursor');

  const isCoarsePointer = Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  if (isCoarsePointer || window.innerWidth <= 540 || prefersReducedMotion()) {
    return;
  }

  const listWrap = document.querySelector('.mouse-pos-list-image-wrap');
  const hasInteractiveTargets = Boolean(
    listWrap || document.querySelector('.single-tile-wrap, .mouse-pos-list-archive, .next-case-btn')
  );
  if (!hasInteractiveTargets) {
    return;
  }

  const cursorImageEl = document.querySelector('.mouse-pos-list-image');
  const cursorBtnEl = document.querySelector('.mouse-pos-list-btn');
  const cursorSpanEl = document.querySelector('.mouse-pos-list-span');
  const cursorEls = [cursorImageEl, cursorBtnEl, cursorSpanEl].filter(Boolean);

  cursorEls.forEach((el) => {
    el.style.left = '0px';
    el.style.top = '0px';
  });

  let targetX = 0, targetY = 0;
  let imgX = 0, imgY = 0;
  let btnX = 0, btnY = 0;
  let rafId = null;

  stickyCursorTween = {
    kill() {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }
  };

  function applyTransforms() {
    if (cursorImageEl) {
      cursorImageEl.style.transform = 'translate3d(' + imgX.toFixed(1) + 'px,' + imgY.toFixed(1) + 'px,0) translate(-50%,-50%)';
    }
    if (cursorBtnEl) {
      cursorBtnEl.style.transform = 'translate3d(' + btnX.toFixed(1) + 'px,' + btnY.toFixed(1) + 'px,0) translate(-50%,-50%)';
    }
    if (cursorSpanEl) {
      cursorSpanEl.style.transform = 'translate3d(' + btnX.toFixed(1) + 'px,' + btnY.toFixed(1) + 'px,0) translate(-50%,-50%)';
    }
  }

  function tickFloater() {
    imgX += (targetX - imgX) * 0.28;
    imgY += (targetY - imgY) * 0.28;
    btnX += (targetX - btnX) * 0.42;
    btnY += (targetY - btnY) * 0.42;
    applyTransforms();
    if (Math.abs(targetX - imgX) > 0.2 || Math.abs(targetY - imgY) > 0.2) {
      rafId = requestAnimationFrame(tickFloater);
    } else {
      imgX = btnX = targetX;
      imgY = btnY = targetY;
      applyTransforms();
      rafId = null;
    }
  }

  function moveFloaters(clientX, clientY) {
    targetX = clientX;
    targetY = clientY;
    if (rafId === null) {
      rafId = requestAnimationFrame(tickFloater);
    }
  }

  function snapFloaters(clientX, clientY) {
    targetX = imgX = btnX = clientX;
    targetY = imgY = btnY = clientY;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    applyTransforms();
  }

  $('.mouse-pos-list-image-wrap').off('.stickyCursorWrap .stickyCursorMove .stickyCursorItem')
    .on('pointermove.stickyCursorMove mousemove.stickyCursorMove', function(e) {
      if (typeof e.clientX === 'number' && typeof e.clientY === 'number') {
        moveFloaters(e.clientX, e.clientY);
      }
    })
    .on('mouseenter.stickyCursorWrap', 'a', function(e) {
      document.querySelectorAll('.mouse-pos-list-image .lazy[data-bg]').forEach((el) => {
        if (!el.style.backgroundImage) {
          el.style.backgroundImage = 'url("' + el.getAttribute('data-bg') + '")';
        }
      });
      if (typeof e.clientX === 'number' && typeof e.clientY === 'number') {
        if (cursorImageEl && !cursorImageEl.classList.contains('active')) {
          snapFloaters(e.clientX, e.clientY);
        } else {
          moveFloaters(e.clientX, e.clientY);
        }
      }
      $('.mouse-pos-list-image, .mouse-pos-list-btn, .mouse-pos-list-span, .mouse-pos-list-span-big').addClass('active');
    })
    .on('mouseleave.stickyCursorWrap', 'a', function() {
      $('.mouse-pos-list-image, .mouse-pos-list-btn, .mouse-pos-list-span, .mouse-pos-list-span-big').removeClass('active');
    })
    .on('mouseenter.stickyCursorItem', 'li.visible', function() {
      var $elements = $('.mouse-pos-list-image-wrap li.visible');
      var index = $elements.index($(this));
      var count = $('.mouse-pos-list-image li.visible').length;
      if ($('.float-image-wrap').length && count > 0 && index >= 0) {
        gsap.to($('.float-image-wrap'), {
          y: (index * 100) / (count * -1) + '%',
          duration: 0.35,
          ease: 'power3.out',
          overwrite: 'auto'
        });
      }
    });

  $('.single-tile-wrap a, .mouse-pos-list-archive a, .next-case-btn').off('.stickyCursor')
    .on('mouseenter.stickyCursor', function(e) {
      if (typeof e.clientX === 'number' && typeof e.clientY === 'number') {
        snapFloaters(e.clientX, e.clientY);
      }
      $('.mouse-pos-list-btn, .mouse-pos-list-span').addClass('active-big');
    })
    .on('mousemove.stickyCursor', function(e) {
      if (typeof e.clientX === 'number' && typeof e.clientY === 'number') {
        moveFloaters(e.clientX, e.clientY);
      }
    })
    .on('mouseleave.stickyCursor', function() {
      $('.mouse-pos-list-btn, .mouse-pos-list-span').removeClass('active-big');
    });

  $('main').off('mousedown.stickyCursor mouseup.stickyCursor')
    .on('mousedown.stickyCursor', function() {
      $('.mouse-pos-list-btn, .mouse-pos-list-span').addClass('pressed');
    })
    .on('mouseup.stickyCursor', function() {
      $('.mouse-pos-list-btn, .mouse-pos-list-span').removeClass('pressed');
    });
}

/**
* Visual Filter (respuesta inmediata sin bloquear el scroll ni saltar brusco al inicio)
*/
function initVisualFilter() {
  function activateFilterButton($btn, filterSelector) {
    if ($btn.hasClass('active')) return;
    $('.toggle-row .btn-normal').removeClass('active').addClass('not-active');
    $btn.addClass('active').removeClass('not-active');
    $('.work-tiles li, .work-items li').addClass('tile-fade-out');

    setTimeout(function() {
      var $allItems = $('.mouse-pos-list-image li, .mouse-pos-list-image-wrap li, .work-tiles li');
      if (!filterSelector) {
        $allItems.addClass('visible');
      } else {
        $allItems.removeClass('visible');
        $('.mouse-pos-list-image li' + filterSelector + ', .mouse-pos-list-image-wrap li' + filterSelector + ', .work-tiles li' + filterSelector).addClass('visible');
      }
      if ($('.float-image-wrap').length) {
        gsap.set($('.float-image-wrap'), { y: '0%' });
      }
      $('.work-tiles li, .work-items li').removeClass('tile-fade-out').addClass('tile-fade-in');
    }, 150);

    setTimeout(function() {
      $('.work-tiles li, .work-items li').removeClass('tile-fade-in');
      ScrollTrigger.refresh();
    }, 340);
  }

  $('.all-btn').off('click.visualFilter').on('click.visualFilter', function() {
    activateFilterButton($(this), '');
  });
  $('.design-btn').off('click.visualFilter').on('click.visualFilter', function() {
    activateFilterButton($(this), '.design');
  });
  $('.development-btn').off('click.visualFilter').on('click.visualFilter', function() {
    activateFilterButton($(this), '.development');
  });
  $('.open-source-btn').off('click.visualFilter').on('click.visualFilter', function() {
    activateFilterButton($(this), '.open-source');
  });

  $('.grid-row .rows-btn').off('click.visualGrid').on('click.visualGrid', function() {
    if ($(this).hasClass('active')) return;
    $('.grid-row .btn-normal').removeClass('active').addClass('not-active');
    Cookies.set('view', 'rows', { expires: 14, sameSite: 'Lax', secure: window.location.protocol === 'https:' });
    $(this).addClass('active').removeClass('not-active');
    $('.grid-columns-part').removeClass('visible');
    $('.grid-rows-part').addClass('visible');
    ScrollTrigger.refresh();
  });

  $('.grid-row .columns-btn').off('click.visualGrid').on('click.visualGrid', function() {
    if ($(this).hasClass('active')) return;
    $('.grid-row .btn-normal').removeClass('active').addClass('not-active');
    Cookies.set('view', 'columns', { expires: 14, sameSite: 'Lax', secure: window.location.protocol === 'https:' });
    $(this).addClass('active').removeClass('not-active');
    $('.grid-rows-part').removeClass('visible');
    $('.grid-columns-part').addClass('visible');
    ScrollTrigger.refresh();
  });
}


/**
* Cookie Views
*/
function initCookieViews() {
  if (Cookies.get("view") == "columns") {
    $('.grid-row .rows-btn').removeClass('active');
    $('.grid-row .columns-btn').addClass('active');
    $('#work .grid-rows-part').removeClass('visible');
    $('#work .grid-columns-part').addClass('visible');
    safeScrollCall('update');
    ScrollTrigger.refresh();
  }
}


/**
* Scrolltrigger Scroll Check (solo dispara al cruzar el umbral, no en cada píxel)
*/
function initScrolltriggerNav() {
  ScrollTrigger.create({
    start: 'top -30%',
    onEnter: () => {
      $('main').addClass('scrolled');
    },
    onLeaveBack: () => {
      $('main').removeClass('scrolled');
    },
  });
}


/**
* Scrolltrigger Scroll Letters Home (pausado automáticamente fuera del viewport)
*/
function initScrollLetters() {
  if (!document.querySelector('.big-name .name-wrap, .rollingText02') || prefersReducedMotion()) {
    return;
  }

  const roll1 = roll('.big-name .name-wrap', { duration: 20 }),
        roll2 = roll('.rollingText02', { duration: 12 }, true);
  const activeRolls = [roll1, roll2].filter(Boolean);

  const heroHeader = document.querySelector('.home-header');
  if (heroHeader && activeRolls.length && typeof IntersectionObserver === 'function') {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        activeRolls.forEach((tl) => {
          if (entry.isIntersecting) {
            tl.play();
          } else {
            tl.pause();
          }
        });
      });
    }, { threshold: 0 });
    io.observe(heroHeader);
    scrollLettersCleanups.push(() => io.disconnect());
  }

  function roll(targets, vars, reverse) {
    const elements = gsap.utils.toArray(targets);
    if (!elements.length) return null;
    vars = vars || {};
    vars.ease || (vars.ease = 'none');
    vars.force3D = true;
    const tl = gsap.timeline({
            repeat: -1,
            onReverseComplete() {
              this.totalTime(this.rawTime() + this.duration() * 10);
            }
          }),
          clones = elements.map(el => {
            let clone = el.cloneNode(true);
            clone.setAttribute('aria-hidden', 'true');
            clone.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach(heading => {
              heading.setAttribute('aria-hidden', 'true');
              heading.setAttribute('role', 'presentation');
            });
            el.parentNode.appendChild(clone);
            return clone;
          }),
          positionClones = () => elements.forEach((el, i) => gsap.set(clones[i], { position: 'absolute', overwrite: false, top: el.offsetTop, left: el.offsetLeft + (reverse ? -el.offsetWidth : el.offsetWidth) }));
    positionClones();
    elements.forEach((el, i) => tl.to([el, clones[i]], { xPercent: reverse ? 100 : -100, ...vars }, 0));
    const onResize = () => {
      let time = tl.totalTime();
      tl.totalTime(0);
      positionClones();
      tl.totalTime(time);
    };
    window.addEventListener('resize', onResize, { passive: true });
    scrollLettersCleanups.push(() => {
      window.removeEventListener('resize', onResize);
      tl.kill();
    });
    return tl;
  }
}



/**
* Scrolltrigger Nav
*/
function initTricksWords() {
    
  // Copyright start
  // © Código por T.RICKS, https://www.tricksdesign.com/
  // You have the license to use this code in your projects but not redistribute it to others
  // Tutorial: https://www.youtube.com/watch?v=xiAqTu4l3-g&ab_channel=TimothyRicks

  // Find all text with .tricks class and break each letter into a span
  var spanWord = document.getElementsByClassName("span-lines");
  for (var i = 0; i < spanWord.length; i++) {
    var wordWrap = spanWord.item(i);
    if (wordWrap.dataset.tricksProcessed === "1") continue;
    wordWrap.innerHTML = wordWrap.innerHTML.replace(/(^|<\/?[^>]+>|\s+)([^\s<]+)/g, '$1<span class="span-line"><span class="span-line-inner">$2</span></span>');
    wordWrap.dataset.tricksProcessed = "1";
  }

}

/**
* Contact Form
*/
function initContactForm() {
  var $form = $('form.form');
  if (!$form.length) return;

  // Actualizar clase visual not-empty al escribir o desenfocar
  $('.field').off('input.fieldState focusout.fieldState').on('input.fieldState focusout.fieldState', function() {
    var val = $(this).val() || '';
    $(this).parent().toggleClass('not-empty', val.trim().length > 0);
  });

  $('.field').each(function () {
    var text_val = $(this).val() || '';
    $(this).parent().toggleClass('not-empty', text_val.trim() !== "");
  });

  // Manejador del envío del formulario con prevención de recarga y feedback AJAX
  $form.off('submit.contactSubmit').on('submit.contactSubmit', async function(e) {
    e.preventDefault();

    var $submitBtn = $form.find('.form-btn');
    var $status = $('#form-status-msg');
    if (!$status.length) {
      $status = $('<div class="form-status" id="form-status-msg" role="status" aria-live="polite" aria-atomic="true" style="padding: 1em 0; font-size: 1.05rem; font-weight: 500;"></div>');
      $form.find('.btn-contact-send').before($status);
    } else {
      $status.attr({ 'role': 'status', 'aria-live': 'polite', 'aria-atomic': 'true' });
    }

    function updateStatus(msg, color) {
      $status.show().css({
        'color': color,
        'display': 'block'
      }).text(msg);
    }

    var honeypot = $('#form-tel').val() || '';
    if (honeypot.trim().length > 0) {
      updateStatus('✓ ¡Mensaje enviado con éxito!', '#10b981');
      $form[0].reset();
      return;
    }

    var name = ($('#form-name').val() || '').trim();
    var email = ($('#form-email').val() || '').trim();
    var company = ($('#form-company').val() || '').trim();
    var service = ($('#form-service').val() || '').trim();
    var message = ($('#form-message').val() || '').trim();

    if (!name || name.length < 2) {
      updateStatus('⚠️ Por favor ingresa tu nombre (mínimo 2 caracteres).', '#f87171');
      $('#form-name').focus();
      return;
    }

    var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailPattern.test(email.toLowerCase())) {
      updateStatus('⚠️ Por favor ingresa un correo electrónico válido.', '#f87171');
      $('#form-email').focus();
      return;
    }

    if (!message || message.length < 5) {
      updateStatus('⚠️ Por favor escribe un mensaje de al menos 5 caracteres.', '#f87171');
      $('#form-message').focus();
      return;
    }

    var originalBtnText = $submitBtn.val() || 'Enviar mensaje';
    $submitBtn.prop('disabled', true).val('⏳ Enviando...');
    $form.find('input, textarea').prop('disabled', true);
    updateStatus('⏳ Enviando tu mensaje a Abner Franco...', '#94a3b8');

    try {
      var response = await fetch('/api/send-message', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          name: name,
          email: email,
          company: company,
          service: service,
          message: message,
          tel: honeypot,
          source: 'Formulario de Contacto'
        })
      });

      var resData = await response.json().catch(function() { return {}; });

      if (!response.ok) {
        throw new Error(resData.error || 'Error en el servidor (' + response.status + ')');
      }

      updateStatus('✓ ¡Mensaje recibido y enviado! Abner te responderá muy pronto.', '#10b981');
      $submitBtn.val('✓ ¡Enviado con éxito!');
      $form[0].reset();
      $('.field').parent().removeClass('not-empty');

      setTimeout(function() {
        $submitBtn.val(originalBtnText).prop('disabled', false);
        $form.find('input, textarea').prop('disabled', false);
      }, 6000);

    } catch (err) {
      console.error('Error enviando mensaje:', err);
      updateStatus('❌ Hubo un error al enviar el mensaje: ' + err.message + '. También puedes escribir directamente a contacto@abnerfranco.me', '#f87171');
      $submitBtn.val('↻ Reintentar').prop('disabled', false);
      $form.find('input, textarea').prop('disabled', false);
    }
  });
}

/**
* Footer Time Zone
*/
function initTimeZone() {
   if (timeZoneInterval) {
     clearInterval(timeZoneInterval);
     timeZoneInterval = null;
   }
   if(document.querySelector("#timeSpan")) {
     const timeSpan = document.querySelector("#timeSpan");
     const optionsTime = {
        timeZone: 'America/El_Salvador',
        timeZoneName: 'short',
        hour: '2-digit',
        hour12: true,
        minute: 'numeric',
     };

     const formatter = new Intl.DateTimeFormat([], optionsTime);
     updateTime();
     timeZoneInterval = setInterval(updateTime, 15000);

     function updateTime() {
       const dateTime = new Date();
       timeSpan.textContent = formatter.format(dateTime);
     }
   }
}

/**
* Lazy Load
*/
function initLazyLoad() {
    // https://github.com/locomotivemtl/locomotive-scroll/issues/225
    // https://github.com/verlok/vanilla-lazyload
    var lazyLoadInstance = new LazyLoad({ 
      elements_selector: ".lazy",
    });

}

/**
* Play Video Inview
*/
function initPlayVideoInview() {

  let allVideoDivs = gsap.utils.toArray('.playpauze');

  allVideoDivs.forEach((videoDiv, i) => {

    let videoElem = videoDiv.querySelector('video')

    ScrollTrigger.create({
      trigger: videoElem,
      start: '0% 120%',
      end: '100% -20%',
      onEnter: () => { const p = videoElem.play(); if (p && p.catch) p.catch(() => {}); },
      onEnterBack: () => { const p = videoElem.play(); if (p && p.catch) p.catch(() => {}); },
      onLeave: () => videoElem.pause(),
      onLeaveBack: () => videoElem.pause(),
    });

  });
}

/**
* Scrolltrigger Animations Desktop + Mobile (100% GPU transforms/opacity, cero reflows en scroll)
*/
function initScrolltriggerAnimations() {
  if (prefersReducedMotion()) return;

  if (document.querySelector('.span-lines.animate')) {
    $('.span-lines.animate').each(function() {
      let triggerElement = $(this);
      let targetElement = $(this).find('.span-line-inner');
      if (!targetElement.length) return;
      gsap.from(targetElement, {
        y: '100%',
        stagger: 0.01,
        ease: 'power3.out',
        duration: 0.65,
        clearProps: 'transform',
        scrollTrigger: {
          trigger: triggerElement[0],
          start: 'top 92%',
          once: true
        }
      });
    });
  }

  if (document.querySelector('.fade-in.animate')) {
    $('.fade-in.animate').each(function() {
      gsap.from(this, {
        y: 18,
        opacity: 0,
        ease: 'power3.out',
        duration: 0.6,
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: this,
          start: 'top 92%',
          once: true
        }
      });
    });
  }

  // Revelado orgánico suave One UI para bloques de enfoque al entrar en pantalla
  const focusCards = gsap.utils.toArray('.home-area, .about-services .row:nth-child(2) .flex-col, .contact-glass-card');
  if (focusCards.length) {
    ScrollTrigger.batch(focusCards, {
      start: 'top 92%',
      once: true,
      onEnter: (batch) => {
        gsap.fromTo(batch,
          { y: 18, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.52, stagger: 0.06, ease: 'power3.out', clearProps: 'transform,opacity' }
        );
      }
    });
  }
}

/**
 * Terms & Privacy Modal (Accessible Dialog with Focus & Keyboard Handling)
 */
function initTermsModal() {
  const termsModal = document.getElementById('terms-modal');
  const closeTerms = document.getElementById('close-terms');
  if (!termsModal || !closeTerms) return;

  let lastFocusedElement = null;

  function openModal(e, triggerEl) {
    if (e) e.preventDefault();
    lastFocusedElement = triggerEl || document.activeElement;
    termsModal.classList.add('active');
    termsModal.setAttribute('aria-hidden', 'false');
    safeScrollCall('stop');
    setTimeout(() => closeTerms.focus(), 50);
  }

  function closeModal() {
    if (!termsModal.classList.contains('active')) return;
    termsModal.classList.remove('active');
    termsModal.setAttribute('aria-hidden', 'true');
    if (!document.querySelector('main.nav-active')) {
      safeScrollCall('start');
    }
    if (lastFocusedElement && document.contains(lastFocusedElement) && typeof lastFocusedElement.focus === 'function') {
      lastFocusedElement.focus();
    } else {
      const fallbackTrigger = document.querySelector('[data-open-terms], #open-terms');
      if (fallbackTrigger && typeof fallbackTrigger.focus === 'function') {
        fallbackTrigger.focus();
      }
    }
  }

  const modalBody = termsModal.querySelector('.modal-body');
  if (modalBody) {
    modalBody.addEventListener('wheel', (e) => {
      e.stopPropagation();
    }, { passive: true });
    modalBody.addEventListener('touchmove', (e) => {
      e.stopPropagation();
    }, { passive: true });
  }

  document.addEventListener('click', (e) => {
    const trigger = e.target && e.target.closest ? e.target.closest('#open-terms, [data-open-terms]') : null;
    if (trigger) {
      openModal(e, trigger);
    }
  });
  closeTerms.addEventListener('click', closeModal);

  termsModal.addEventListener('click', (e) => {
    if (e.target === termsModal) {
      closeModal();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (!termsModal.classList.contains('active')) return;
    if (e.key === 'Escape' || e.keyCode === 27) {
      e.preventDefault();
      closeModal();
    } else if (e.key === 'Tab') {
      const focusable = termsModal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initTermsModal);
} else {
  initTermsModal();
}
