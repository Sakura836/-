/**
 * Zhihu Retro Cleaner v1.3.15
 *
 * v1.3.15 修复:
 * - [文章操作栏] 滚动时隐藏固定底栏，仅在正文末尾显示。
 * - [推荐推广] 移除回答和文章末尾的“感兴趣”原生推荐卡。
 */
(() => {
  'use strict';

  // ==================== 调试日志 ====================
  /**
   * 生产环境静默，可通过控制台手动启用:
   * localStorage.setItem('tabbit_debug', 'true')
   */
  function logWarn(msg, err) {
    try {
      if (localStorage.getItem('tabbit_debug') === 'true') {
        console.warn('[Tabbit Zhihu]', msg, err || '');
      }
    } catch (_) { /* 无法访问 localStorage 时静默 */ }
  }

  // ==================== 颜色常量 ====================
  // 需与 style.css 中 CSS 变量保持同步，修改时请同步更新
  const COLORS = {
    BODY_BG: '#EAE5D9', // 对应 --tabbit-body-bg
  };

  // ==================== 常量 ====================
  const STORAGE_KEYS = {
    immersive: 'tabbit_zhihu_immersive',
    adblock: 'tabbit_zhihu_adblock'
  };

  const AD_SELECTORS = [
    '[data-za-detail-view-path-module="ad" i]',
    '[data-za-module-name="ad" i]',
    '[data-za-detail-view-path-module*="advert" i]',
    '[data-za-detail-view-path-module*="commercial" i]',
    '[data-za-detail-view-path-module*="promotion" i]',
    '[data-za-extra-module*="adjson" i]',
    '[data-za-extra-module*="advert" i]',
    '[data-za-extra-module*="commercial" i]',
    '[data-za-extra-module*="promotion" i]',
    '[data-za-module-info*="adjson" i]',
    '[data-za-module-info*="advert" i]',
    '[data-za-module-info*="commercial" i]',
    '[data-za-module-info*="promotion" i]',
    '[aria-label*="广告"]',
    '[aria-label*="推广"]',
    '.RichText-MCNLinkCardContainer',
    '.pc-article-answer-big-img',
    'a[href*="/parker/"]',
    'a[href*="campaign"]',
    'a[href*="spu="]',
    'img[alt*="广告"]'
  ].join(',');

  const INLINE_PROMOTION_SELECTORS = [
    '.Question-mainColumn .Card',
    '.Question-mainColumn .List-item',
    '.Question-mainColumn .ContentItem',
    '.Question-mainColumn [data-za-detail-view-path-module]',
    '.Question-mainColumn [data-za-extra-module]',
    '.Question-main .Card',
    '.Question-main .List-item',
    '.Question-main .ContentItem',
    '.Question-main [data-za-detail-view-path-module]',
    '.Question-main [data-za-extra-module]'
  ].join(',');

  const ARTICLE_PROMOTION_SELECTORS = [
    '.Post-Main > div',
    '.Post-Main .Card',
    '.Post-Main .List-item',
    '.Post-Main .ContentItem',
    '.Post-Main [data-za-detail-view-path-module]',
    '.Post-Main [data-za-extra-module]'
  ].join(',');

  const ARTICLE_CONTENT_SELECTORS = [
    '.Post-Header',
    '.Post-RichTextContainer',
    '.Post-RichText',
    '.ContentItem-time',
    '.Post-topicsAndReviewer',
    '.RichContent-actions',
    '.ContentItem-actions',
    '.Comments-container'
  ].join(',');

  const REAL_ANSWER_SELECTORS = [
    '.AnswerItem',
    '.AnswerCard',
    '[data-za-detail-view-path-module*="Answer"]',
    '[data-za-extra-module*="Answer"]'
  ].join(',');

  const ANSWER_SELECTORS = [
    '.AnswerItem',
    '.AnswerCard',
    '.List-item',
    '[data-za-detail-view-path-module*="Answer"]',
    '[data-za-extra-module*="Answer"]'
  ].join(',');

  // [v1.3.9] 缓存为数组，避免每次 debounce 回调重复 split
  const ANSWER_SELECTORS_LIST = ANSWER_SELECTORS.split(',');

  const BODY_CLASSES = [
    'tabbit-zhihu-mounted',
    'tabbit-zhihu-immersive',
    'tabbit-zhihu-adblock-on',
    'tabbit-zhihu-nav-hidden',
    'tabbit-zhihu-feed',
    'tabbit-zhihu-answer-page',
    'tabbit-zhihu-question-page',
    'tabbit-zhihu-profile-page',
    'tabbit-zhihu-search-page',
    'tabbit-zhihu-article-page',
    'tabbit-zhihu-generic-page',
    'tabbit-zhihu-ready'
  ];

  // ==================== 预挂载样式 ====================
  const PRESTYLE_ID = 'tabbit-zhihu-prestyle';
  // [v1.3.9] 使用 COLORS 常量 + 5 秒白屏防护动画
  const PRESTYLE_CSS = `
    html body.tabbit-zhihu-mounted:not(.tabbit-zhihu-ready) {
      background: ${COLORS.BODY_BG} !important;
    }
    html body.tabbit-zhihu-mounted:not(.tabbit-zhihu-ready) > * {
      visibility: hidden !important;
      animation: tabbit-zhihu-failsafe 0s 5s forwards;
    }
    html body.tabbit-zhihu-mounted:not(.tabbit-zhihu-ready) > #tabbit-zhihu-panel {
      visibility: visible !important;
    }
    html body.tabbit-zhihu-mounted.tabbit-zhihu-ready > * {
      visibility: visible !important;
    }
    @keyframes tabbit-zhihu-failsafe {
      to { visibility: visible !important; }
    }
  `;

  function injectPreStyle() {
    if (document.getElementById(PRESTYLE_ID)) return;
    const style = document.createElement('style');
    style.id = PRESTYLE_ID;
    style.textContent = PRESTYLE_CSS;
    (document.head || document.documentElement).appendChild(style);
  }

  function markReady() {
    if (document.body) document.body.classList.add('tabbit-zhihu-ready');
  }

  function mountImmediately() {
    if (document.body) {
      document.body.classList.add('tabbit-zhihu-mounted');
      return;
    }
    if (_bodyMountObserver) return;
    _bodyMountObserver = new MutationObserver(() => {
      if (document.body) {
        _bodyMountObserver.disconnect();
        _bodyMountObserver = null;
        document.body.classList.add('tabbit-zhihu-mounted');
      }
    });
    _bodyMountObserver.observe(document.documentElement, { childList: true, subtree: true });
  }

  // ==================== 状态 ====================
  const STATE = {
    immersive: true,
    adblock: true,
    lastScrollY: 0,
    ticking: false,
    currentPath: '',
    pendingRemovals: new Set(),
    removalScheduled: false,
    observer: null,
    navBound: false
  };

  let markRetryAbort = null;
  let _rerunTimer = null;
  let _bodyMountObserver = null;

  function readBool(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : raw === 'true';
    } catch (e) {
      logWarn('localStorage 读取失败', e);
      return fallback;
    }
  }

  function writeBool(key, value) {
    try {
      localStorage.setItem(key, String(value));
    } catch (e) {
      logWarn('localStorage 写入失败', e);
    }
    // [v1.3.9] 检查 chrome.storage.sync 写入错误
    try {
      if (chrome.storage && chrome.storage.sync) {
        chrome.storage.sync.set({ [key]: value }, () => {
          if (chrome.runtime.lastError) {
            logWarn('chrome.storage.sync 写入失败', chrome.runtime.lastError.message);
          }
        });
      }
    } catch (e) {
      logWarn('chrome.storage.sync 不可用', e);
    }
  }

  /**
   * [v1.3.9] 从 chrome.storage.sync 非阻塞同步设置
   * 用于跨设备同步场景，不阻塞主流程
   */
  function syncFromCloud() {
    try {
      if (!chrome.storage?.sync) return;
      chrome.storage.sync.get([STORAGE_KEYS.immersive, STORAGE_KEYS.adblock], result => {
        if (chrome.runtime.lastError) {
          logWarn('chrome.storage.sync 读取失败', chrome.runtime.lastError.message);
          return;
        }
        let changed = false;
        if (result[STORAGE_KEYS.immersive] !== undefined) {
          STATE.immersive = result[STORAGE_KEYS.immersive];
          try { localStorage.setItem(STORAGE_KEYS.immersive, String(STATE.immersive)); } catch (_) {}
          changed = true;
        }
        if (result[STORAGE_KEYS.adblock] !== undefined) {
          STATE.adblock = result[STORAGE_KEYS.adblock];
          try { localStorage.setItem(STORAGE_KEYS.adblock, String(STATE.adblock)); } catch (_) {}
          changed = true;
        }
        if (changed) applyBodyState();
      });
    } catch (e) {
      logWarn('syncFromCloud 异常', e);
    }
  }

  function isZhihuPage() {
    return location.hostname === 'www.zhihu.com' || location.hostname === 'zhuanlan.zhihu.com';
  }

  function getPageType() {
    if (!isZhihuPage()) return 'other';
    const path = location.pathname;
    if (path === '/' || path === '') return 'feed';
    if (path.startsWith('/follow')) return 'feed';
    if (path.startsWith('/hot')) return 'feed';
    if (path.includes('/answer/')) return 'answer';
    if (path.includes('/question/')) return 'question';
    if (path.startsWith('/people/')) return 'profile';
    if (path === '/search' || path.startsWith('/search/')) return 'search';
    if (path.startsWith('/recent') || path.startsWith('/settings') || path.startsWith('/collection')) return 'generic';
    if (path.includes('/p/')) return 'article';
    return 'other';
  }

  function isFeedPage() { return getPageType() === 'feed'; }
  function isAnswerPage() { return getPageType() === 'answer'; }
  function isQuestionPage() { return getPageType() === 'question'; }
  function isProfilePage() { return getPageType() === 'profile'; }
  function isSearchPage() { return getPageType() === 'search'; }
  function isArticlePage() { return getPageType() === 'article'; }
  function isGenericPage() { return getPageType() === 'generic'; }

  function applyBodyState() {
    const body = document.body;
    if (!body) return;
    if (!isZhihuPage()) {
      body.classList.remove(...BODY_CLASSES);
      return;
    }
    body.classList.add('tabbit-zhihu-mounted');
    body.classList.toggle('tabbit-zhihu-immersive', STATE.immersive);
    body.classList.toggle('tabbit-zhihu-adblock-on', STATE.adblock);
    body.classList.toggle('tabbit-zhihu-feed', isFeedPage());
    body.classList.toggle('tabbit-zhihu-answer-page', isAnswerPage());
    body.classList.toggle('tabbit-zhihu-question-page', isQuestionPage());
    body.classList.toggle('tabbit-zhihu-profile-page', isProfilePage());
    body.classList.toggle('tabbit-zhihu-search-page', isSearchPage());
    body.classList.toggle('tabbit-zhihu-article-page', isArticlePage());
    body.classList.toggle('tabbit-zhihu-generic-page', isGenericPage());
  }

  let _bodyGuardian = null;

  function initBodyGuardian() {
    if (!document.body || _bodyGuardian) return;
    _bodyGuardian = new MutationObserver(() => {
      if (!document.body.classList.contains('tabbit-zhihu-mounted')) {
        applyBodyState();
        markReady();
      }
    });
    _bodyGuardian.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }

  function bindAutoHideNav() {
    if (STATE.navBound) return;
    STATE.navBound = true;
    window.addEventListener('scroll', () => {
      if (!isZhihuPage() || STATE.ticking) return;
      STATE.ticking = true;
      requestAnimationFrame(() => {
        try {
          const y = window.scrollY;
          const delta = y - STATE.lastScrollY;
          if (y <= 20) {
            document.body.classList.remove('tabbit-zhihu-nav-hidden');
          } else if (delta > 8) {
            document.body.classList.add('tabbit-zhihu-nav-hidden');
          } else if (delta < -8) {
            document.body.classList.remove('tabbit-zhihu-nav-hidden');
          }
          STATE.lastScrollY = y;
        } catch (e) {
          logWarn('滚动处理异常', e);
        }
        STATE.ticking = false;
      });
    }, { passive: true });
  }

  function hasAdText(node) {
    try {
      const t = (node.textContent || '').replace(/\s+/g, '').trim();
      return t === '广告' || t === '推广' || t.includes('盐选推荐');
    } catch (e) {
      logWarn('hasAdText 异常', e);
      return false;
    }
  }

  function hasAdAttrs(node) {
    try {
      const info = [
        node.getAttribute('data-za-module-info') || '',
        node.getAttribute('data-za-module-name') || '',
        node.getAttribute('data-za-detail-view-path-module') || '',
        node.getAttribute('data-za-extra-module') || ''
      ].join(' ');
      return /"ad"\s*:|"is_ad"\s*:\s*true|adjson|advert|commercial|promotion|promoted|marketing|(?:^|[^a-z])ads?(?:$|[^a-z])/i.test(info);
    } catch (e) {
      logWarn('hasAdAttrs 异常', e);
      return false;
    }
  }

  function hasAdLinks(node) {
    try {
      for (const a of node.querySelectorAll('a[href]')) {
        const h = a.href || '';
        if (h.includes('/parker/') || h.includes('campaign') || h.includes('spu=')) return true;
      }
    } catch (e) {
      logWarn('hasAdLinks 异常', e);
    }
    return false;
  }

  function isAdNode(node) {
    if (!node || node.nodeType !== 1) return false;
    if (isArticlePage() && node.matches?.('.RichText-MCNLinkCardContainer, .pc-article-answer-big-img')) return true;
    return hasAdText(node) || hasAdAttrs(node) || hasAdLinks(node);
  }

  function hasInlinePromotionText(node) {
    try {
      const text = (node.textContent || '').replace(/\s+/g, '');
      return /\d+(?:\.\d+)?(?:万)?\+?(?:种草|感兴趣)/.test(text) ||
        /(?:广告|推广|赞助内容|商业推广|品牌推广)/.test(text);
    } catch (e) {
      logWarn('hasInlinePromotionText 异常', e);
      return false;
    }
  }

  function isInlineAnswerPromotion(node) {
    if (!node || node.nodeType !== 1) return false;
    if (!isAnswerPage() && !isQuestionPage()) return false;
    if (!node.closest('.Question-mainColumn, .Question-main')) return false;
    if (node.matches(REAL_ANSWER_SELECTORS) || node.closest(REAL_ANSWER_SELECTORS)) return false;
    if (node.querySelector?.(REAL_ANSWER_SELECTORS)) return false;
    if (node.closest('.QuestionHeader, .Recommendations-Main, .SimilarQuestions, [data-za-detail-view-path-module="RelatedQuestions"]')) return false;
    return hasInlinePromotionText(node) || hasAdAttrs(node) || hasAdLinks(node);
  }

  function queryIncludingRoot(root, selector) {
    const matches = [];
    if (root?.nodeType === 1 && root.matches?.(selector)) matches.push(root);
    root?.querySelectorAll?.(selector).forEach(node => matches.push(node));
    return matches;
  }

  function removeInlineAnswerPromotions(root) {
    if (!STATE.adblock || (!isAnswerPage() && !isQuestionPage())) return;
    queryIncludingRoot(root || document, INLINE_PROMOTION_SELECTORS).forEach(card => {
      if (!isInlineAnswerPromotion(card)) return;
      const nestedPromotion = Array.from(card.querySelectorAll(INLINE_PROMOTION_SELECTORS))
        .find(node => isInlineAnswerPromotion(node));
      if (nestedPromotion) return;
      card.classList.add('tabbit-zhihu-inline-promotion');
      scheduleRemoval(card);
    });
  }

  function isInlineArticlePromotion(node) {
    if (!node || node.nodeType !== 1 || !isArticlePage()) return false;
    if (!node.closest('.Post-Main')) return false;
    if (node.matches(ARTICLE_CONTENT_SELECTORS) || node.closest(ARTICLE_CONTENT_SELECTORS)) return false;
    if (node.querySelector?.('.Post-RichText, .RichContent-actions, .ContentItem-actions')) return false;
    return hasInlinePromotionText(node) || hasAdAttrs(node) || hasAdLinks(node);
  }

  function removeInlineArticlePromotions(root) {
    if (!STATE.adblock || !isArticlePage()) return;
    queryIncludingRoot(root || document, ARTICLE_PROMOTION_SELECTORS).forEach(card => {
      if (!isInlineArticlePromotion(card)) return;
      const nestedPromotion = Array.from(card.querySelectorAll(ARTICLE_PROMOTION_SELECTORS))
        .find(node => isInlineArticlePromotion(node));
      if (nestedPromotion) return;
      card.classList.add('tabbit-zhihu-inline-promotion');
      scheduleRemoval(card);
    });
  }

  function getStableCard(node) {
    if (!node || node.nodeType !== 1) return null;
    if (isArticlePage() && node.matches?.('.RichText-MCNLinkCardContainer, .pc-article-answer-big-img')) return node;
    if (node.matches?.('.TopstoryItem, .AnswerItem, .List-item, .AnswerCard, [data-za-detail-view-path-module]')) return node;
    return (
      node.closest('[data-za-detail-view-path-module]') ||
      node.closest('[data-za-extra-module]') ||
      node.closest('.TopstoryItem') ||
      node.closest('.AnswerCard') ||
      node.closest('.AnswerItem') ||
      node.closest('.List-item')
    );
  }

  function scheduleRemoval(node) {
    STATE.pendingRemovals.add(node);
    if (STATE.removalScheduled) return;
    STATE.removalScheduled = true;
    requestAnimationFrame(() => {
      try {
        STATE.pendingRemovals.forEach(n => {
          if (n.parentNode) n.remove();
        });
      } catch (e) {
        logWarn('广告移除异常', e);
      }
      STATE.pendingRemovals.clear();
      STATE.removalScheduled = false;
    });
  }

  function removeAds(root) {
    if (!STATE.adblock) return;
    if (!root) root = document;
    try {
      queryIncludingRoot(root, AD_SELECTORS).forEach(node => {
        if (!isAdNode(node)) return;
        scheduleRemoval(getStableCard(node) || node);
      });
      removeInlineAnswerPromotions(root);
      removeInlineArticlePromotions(root);
    } catch (e) {
      logWarn('removeAds 异常', e);
    }
  }

  /**
   * [v1.3.9] :has() 选择器的 JS 降级
   * 隐藏搜索下拉菜单弹窗（兼容不支持 CSS :has() 的浏览器，如 Firefox < 121）
   */
  function hideSearchDropdowns() {
    try {
      document.querySelectorAll('.Popover').forEach(popover => {
        if (popover.querySelector('.SearchBar-menu, [class*="SearchMenu"]')) {
          popover.style.display = 'none';
          popover.style.opacity = '0';
          popover.style.pointerEvents = 'none';
        }
      });
    } catch (e) {
      logWarn('hideSearchDropdowns 异常', e);
    }
  }

  function markLayout() {
    if (!isZhihuPage()) return;
    try {
      const header = document.querySelector('header.AppHeader, header[role="banner"]');
      if (header) header.classList.add('tabbit-zhihu-header');
      const main = document.querySelector('main.App-main, main[role="main"]');
      if (main) main.classList.add('tabbit-zhihu-main');

      if (isGenericPage()) {
        markGenericLayout();
        cleanGenericStyles();
      }

      if (isFeedPage()) markFeedLayout();
      if (isAnswerPage()) markAnswerLayout();
      if (isQuestionPage()) markQuestionLayout();
      if (isProfilePage()) markProfileLayout();
      if (isSearchPage()) markSearchLayout();
      if (isArticlePage()) markArticleLayout();

      document.querySelectorAll('.ContentItem-actions').forEach(actions => {
        actions.classList.add('tabbit-zhihu-actions');
        normalizeActions(actions);
      });

      hideSearchDropdowns();
    } catch (e) {
      logWarn('markLayout 异常', e);
    }
  }

  function markFeedLayout() {
    const topstory = document.querySelector('.Topstory');
    if (topstory) topstory.classList.add('tabbit-zhihu-topstory');
    const mainCol = document.querySelector('.Topstory-mainColumn');
    if (mainCol) mainCol.classList.add('tabbit-zhihu-main-column');
    const items = document.querySelectorAll('.ContentItem');
    items.forEach(item => {
      if (item.classList.contains('tabbit-zhihu-content-item')) return;
      const parent = item.parentElement;
      if (parent && parent.closest && parent.closest('.tabbit-zhihu-content-item')) return;
      item.classList.add('tabbit-zhihu-content-item');
      const card = item.closest('.TopstoryItem') || item.closest('[data-za-detail-view-path-module]') || item.closest('.List-item') || item.closest('.AnswerCard');
      if (card) card.classList.add('tabbit-zhihu-card');
      const title = item.querySelector('.ContentItem-title');
      if (title && title.parentElement === item) title.classList.add('tabbit-zhihu-title');
      const rich = item.querySelector('.RichContent');
      if (rich && rich.parentElement === item) rich.classList.add('tabbit-zhihu-summary');
    });
  }

  function markAnswerLayout() {
    const header = document.querySelector('.QuestionHeader');
    if (header) header.classList.add('tabbit-zhihu-question-header');
    const title = document.querySelector('.QuestionHeader-title');
    if (title) title.classList.add('tabbit-zhihu-question-title');
    document.querySelectorAll(ANSWER_SELECTORS).forEach(item => {
      if (item.classList.contains('tabbit-zhihu-answer-item')) return;
      if (item.parentElement && item.parentElement.closest('.tabbit-zhihu-answer-item')) return;
      item.classList.add('tabbit-zhihu-answer-item');
      const rich = item.querySelector('.RichContent');
      if (rich) rich.classList.add('tabbit-zhihu-answer-content');
    });
  }

  function markQuestionLayout() {
    const header = document.querySelector('.QuestionHeader');
    if (header) header.classList.add('tabbit-zhihu-question-header');
    const title = document.querySelector('.QuestionHeader-title');
    if (title) title.classList.add('tabbit-zhihu-question-title');
    document.querySelectorAll(ANSWER_SELECTORS).forEach(item => {
      if (item.classList.contains('tabbit-zhihu-answer-item')) return;
      if (item.parentElement && item.parentElement.closest('.tabbit-zhihu-answer-item')) return;
      item.classList.add('tabbit-zhihu-answer-item');
      const rich = item.querySelector('.RichContent');
      if (rich) rich.classList.add('tabbit-zhihu-answer-content');
    });
  }

  function markSearchLayout() {
    const container = document.querySelector('.Search-container');
    if (container) container.classList.add('tabbit-zhihu-search-container');

    const main = document.querySelector('.SearchMain');
    if (main) main.classList.add('tabbit-zhihu-search-main');

    const topLevelCards = new Set();
    document.querySelectorAll(
      '.SearchMain > .List, .SearchMain > .ListShortcut > .List, .SearchMain .ListShortcut > .List'
    ).forEach(list => {
      Array.from(list.children).forEach(card => {
        if (card.matches('[class*="placeholder" i], [class*="skeleton" i]')) return;
        topLevelCards.add(card);
      });
    });

    document.querySelectorAll('.SearchMain .tabbit-zhihu-search-card').forEach(card => {
      if (!topLevelCards.has(card)) card.classList.remove('tabbit-zhihu-search-card');
    });
    topLevelCards.forEach(card => {
      card.classList.add('tabbit-zhihu-search-card');
    });

    document.querySelectorAll('.SearchMain .ContentItem').forEach(item => {
      item.classList.add('tabbit-zhihu-content-item');
      const title = item.querySelector('.ContentItem-title');
      if (title) title.classList.add('tabbit-zhihu-title');
      const rich = item.querySelector('.RichContent');
      if (rich) rich.classList.add('tabbit-zhihu-summary');
    });
  }

  function markArticleLayout() {
    const row = document.querySelector('.Post-Row-Content');
    if (row) row.classList.add('tabbit-zhihu-article-row');

    const left = document.querySelector('.Post-Row-Content-left');
    if (left) left.classList.add('tabbit-zhihu-article-column');

    const articleColumn = document.querySelector('.Post-Row-Content-left-article');
    if (articleColumn) articleColumn.classList.add('tabbit-zhihu-article-wrap');

    const article = document.querySelector('.Post-Main');
    if (article) article.classList.add('tabbit-zhihu-article');

    const cover = articleColumn?.firstElementChild;
    if (cover && !cover.matches('.Post-Main')) cover.classList.add('tabbit-zhihu-article-cover');

    const rich = document.querySelector('.Post-RichText');
    if (rich) rich.classList.add('tabbit-zhihu-article-content');

    const comments = document.querySelector('.Post-Main + div .Comments-container');
    if (comments) comments.classList.add('tabbit-zhihu-article-comments');
  }

  function cleanGenericStyles() {
    if (!isGenericPage()) return;

    // 添加过渡效果
    document.body.classList.add('tabbit-zhihu-transition');

    // 清除 SettingsMain 子元素背景
    const settingsMain = document.querySelector('.tabbit-zhihu-settings-main');
    if (settingsMain) {
      settingsMain.querySelectorAll('*').forEach(el => {
        el.style.transition = 'background 0.3s ease, border 0.3s ease, box-shadow 0.3s ease';
        el.style.background = 'transparent';
        el.style.border = 'none';
        el.style.boxShadow = 'none';
        el.style.borderRadius = '0'; // [修复] 子元素取消圆角
      });
    }

    // 清除 SettingsNav 子元素背景
    const settingsNav = document.querySelector('.tabbit-zhihu-settings-nav');
    if (settingsNav) {
      settingsNav.querySelectorAll('*').forEach(el => {
        el.style.transition = 'background 0.3s ease, border 0.3s ease, box-shadow 0.3s ease';
        el.style.background = 'transparent';
        el.style.border = 'none';
        el.style.boxShadow = 'none';
        el.style.borderRadius = '0'; // [修复] 子元素取消圆角
      });
    }

    // 清除通用列表项子元素背景
    document.querySelectorAll('.tabbit-zhihu-generic-item').forEach(item => {
      item.querySelectorAll('*').forEach(el => {
        el.style.transition = 'background 0.3s ease, border 0.3s ease, box-shadow 0.3s ease';
        el.style.background = 'transparent';
        el.style.border = 'none';
        el.style.boxShadow = 'none';
        el.style.borderRadius = '0'; // [修复] 子元素取消圆角
      });
    });

    // [修复] 延迟移除过渡效果
    setTimeout(() => {
      document.body.classList.remove('tabbit-zhihu-transition');
    }, 300);
  }

  function markGenericLayout() {
    // 设置页特殊处理 - 添加防重复标记
    const settingsNav = document.querySelector('.SettingsNav');
    if (settingsNav && !settingsNav.classList.contains('tabbit-zhihu-settings-nav')) {
      settingsNav.classList.add('tabbit-zhihu-settings-nav');
    }

    const settingsMain = document.querySelector('.SettingsMain');
    if (settingsMain && !settingsMain.classList.contains('tabbit-zhihu-settings-main')) {
      settingsMain.classList.add('tabbit-zhihu-settings-main');
    }

    // [修复] 确保过渡效果类存在
    document.body.classList.add('tabbit-zhihu-transition');
  }

  function normalizeActions(actions) {
    if (!actions) return;
    try {
      actions.querySelectorAll('button, a').forEach(btn => {
        if (btn.classList.contains('VoteButton--down')) {
          btn.classList.add('tabbit-zhihu-action-hidden');
          return;
        }
        if (btn.classList.contains('VoteButton')) {
          btn.classList.remove('tabbit-zhihu-action-hidden');
          return;
        }
        const label = btn.getAttribute('aria-label') || '';
        const text = btn.textContent.trim();
        const c = (label + ' ' + text).replace(/\s+/g, ' ').trim();
        const KEEP_LIST = /^(赞同|评论|添加评论|收起评论|展开评论|收藏|取消收藏|已收藏|喜欢|取消喜欢|收起|展开|好问题|关注问题|关注|写回答|邀请回答)/;
        const HIDE_LIST = /^(反对|分享|举报|更多|不感兴趣|屏蔽|删除)/;
        const isKeep = KEEP_LIST.test(c);
        const isHide = HIDE_LIST.test(c) || btn.closest('.ShareMenu') || btn.closest('.OptionsButton') || btn.closest('.Post-ActionMenuButton') || btn.closest('[class*="ShareMenu"]') || btn.closest('[class*="OptionsButton"]');
        if (isKeep && !isHide) {
          btn.classList.remove('tabbit-zhihu-action-hidden');
        } else {
          btn.classList.add('tabbit-zhihu-action-hidden');
        }
      });

      Array.from(actions.children).forEach(child => {
        if (child.matches('button, a')) return;
        const hasVisibleAction = child.querySelector(
          'button:not(.tabbit-zhihu-action-hidden), a:not(.tabbit-zhihu-action-hidden)'
        );
        child.classList.toggle('tabbit-zhihu-action-group-visible', Boolean(hasVisibleAction));
      });
    } catch (e) {
      logWarn('normalizeActions 异常', e);
    }
  }

  function injectControlPanel() {
    if (!isZhihuPage()) return;
    if (document.getElementById('tabbit-zhihu-panel')) return;
    try {
      const root = document.createElement('div');
      root.id = 'tabbit-zhihu-panel';

      const gear = document.createElement('button');
      gear.id = 'tabbit-zhihu-gear';
      gear.type = 'button';
      gear.setAttribute('aria-label', '设置');
      gear.setAttribute('aria-haspopup', 'true');
      gear.setAttribute('aria-expanded', 'false');
      gear.textContent = '⚙';

      const menu = document.createElement('div');
      menu.id = 'tabbit-zhihu-menu';
      menu.setAttribute('role', 'dialog');
      menu.setAttribute('aria-hidden', 'true');
      menu.setAttribute('aria-label', '插件设置');

      const menuTitle = document.createElement('div');
      menuTitle.className = 'tabbit-zhihu-menu-title';
      menuTitle.textContent = '设置';

      const immRow = createSwitchRow('沉浸模式', 'tabbit-zhihu-immersive-toggle');
      const immToggle = immRow.querySelector('input');
      immToggle.checked = STATE.immersive;

      const adRow = createSwitchRow('广告拦截', 'tabbit-zhihu-adblock-toggle');
      const adToggle = adRow.querySelector('input');
      adToggle.checked = STATE.adblock;

      menu.appendChild(menuTitle);
      menu.appendChild(immRow);
      menu.appendChild(adRow);
      root.appendChild(gear);
      root.appendChild(menu);
      document.documentElement.appendChild(root);

      // [v1.3.9] 集中管理打开/关闭逻辑
      function openMenu() {
        root.classList.add('is-open');
        menu.setAttribute('aria-hidden', 'false');
        gear.setAttribute('aria-expanded', 'true');
      }

      function closeMenu() {
        root.classList.remove('is-open');
        menu.setAttribute('aria-hidden', 'true');
        gear.setAttribute('aria-expanded', 'false');
        gear.focus();
      }

      gear.addEventListener('click', () => {
        if (root.classList.contains('is-open')) {
          closeMenu();
        } else {
          openMenu();
        }
      });

      // [v1.3.9] Escape 键关闭 + 焦点回退
      document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && root.classList.contains('is-open')) {
          closeMenu();
          e.stopPropagation();
        }
      });

      // 点击外部关闭
      document.addEventListener('click', e => {
        if (!root.contains(e.target) && root.classList.contains('is-open')) {
          closeMenu();
        }
      });

      immToggle.addEventListener('change', () => {
        STATE.immersive = immToggle.checked;
        writeBool(STORAGE_KEYS.immersive, STATE.immersive);
        applyBodyState();
      });

      adToggle.addEventListener('change', () => {
        STATE.adblock = adToggle.checked;
        writeBool(STORAGE_KEYS.adblock, STATE.adblock);
        applyBodyState();
        removeAds(document);
      });
    } catch (e) {
      logWarn('injectControlPanel 异常', e);
    }
  }

  function createSwitchRow(label, id) {
    const row = document.createElement('label');
    row.className = 'tabbit-zhihu-switch-row';
    const span = document.createElement('span');
    span.textContent = label;
    span.id = id + '-label';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.id = id;
    input.setAttribute('aria-labelledby', span.id);
    row.appendChild(span);
    row.appendChild(input);
    return row;
  }

  function hookHistory() {
    if (window.__tabbitHistoryHooked) return;
    window.__tabbitHistoryHooked = true;
    const origPush = history.pushState;
    const origReplace = history.replaceState;
    history.pushState = function (...args) {
      origPush.apply(this, args);
      onRouteChange();
    };
    history.replaceState = function (...args) {
      origReplace.apply(this, args);
      onRouteChange();
    };
    window.addEventListener('popstate', onRouteChange);
  }

  function onRouteChange() {
    const p = location.pathname + location.search;
    if (p === STATE.currentPath) return;
    STATE.currentPath = p;
    scheduleRerun();
  }

  function scheduleRerun() {
    clearTimeout(_rerunTimer);
    _rerunTimer = setTimeout(fullUpdate, 200);
  }

  function fullUpdate() {
    if (!isZhihuPage()) {
      const body = document.body;
      if (body) body.classList.remove(...BODY_CLASSES);
      const panel = document.getElementById('tabbit-zhihu-panel');
      if (panel) panel.remove();
      return;
    }
    STATE.immersive = readBool(STORAGE_KEYS.immersive, true);
    STATE.adblock = readBool(STORAGE_KEYS.adblock, true);
    try {
      applyBodyState();
      initBodyGuardian();
      bindAutoHideNav();
      injectControlPanel();
      markLayout();
      removeAds(document);
    } catch (e) {
      logWarn('fullUpdate 异常', e);
    } finally {
      markReady();
    }
    scheduleMarkRetry();
  }

  function scheduleMarkRetry() {
    if (markRetryAbort) markRetryAbort.abort();
    markRetryAbort = new AbortController();
    const signal = markRetryAbort.signal;
    const delays = [200, 600, 1500, 3000, 5000, 8000];
    (async () => {
      for (const delay of delays) {
        if (signal.aborted) return;
        if (!isZhihuPage()) return;
        try {
          await new Promise((resolve, reject) => {
            const timer = setTimeout(resolve, delay);
            signal.addEventListener('abort', () => {
              clearTimeout(timer);
              reject(new DOMException('Aborted', 'AbortError'));
            }, { once: true });
          });
        } catch (e) {
          if (e.name === 'AbortError') return;
        }
        if (signal.aborted) return;
        markLayout();
        removeAds(document);
        const unmarked = document.querySelectorAll('.ContentItem:not(.tabbit-zhihu-content-item)');
        if (unmarked.length === 0) break;
      }
    })();
  }

  function debounce(fn, ms) {
    let t;
    return function (...args) {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), ms);
    };
  }

  const handleMutations = debounce(mutations => {
    if (!isZhihuPage()) return;
    let hasNewContent = false;
    const shouldScanInlinePromotions = STATE.adblock &&
      (isAnswerPage() || isQuestionPage() || isArticlePage()) &&
      mutations.some(mutation => mutation.addedNodes.length > 0);
    for (const m of mutations) {
      for (const node of m.addedNodes) {
        if (node.nodeType !== 1) continue;
        if (
          node.matches?.('.ContentItem') ||
          node.querySelector?.('.ContentItem') ||
          node.matches?.(ANSWER_SELECTORS_LIST) ||
          node.querySelector?.(ANSWER_SELECTORS_LIST) ||
          node.matches?.('.TopstoryItem') ||
          node.querySelector?.('.TopstoryItem') ||
          node.matches?.('.Feed') ||
          node.querySelector?.('.Feed') ||
          node.matches?.('.SearchMain, .SearchResult-Card') ||
          node.querySelector?.('.SearchMain, .SearchResult-Card') ||
          (isSearchPage() && node.closest?.('.SearchMain')) ||
          node.matches?.('.Post-Main, .Post-RichText, .Comments-container') ||
          node.querySelector?.('.Post-Main, .Post-RichText, .Comments-container') ||
          node.matches?.('[class*="placeholder" i]') ||
          node.querySelector?.('[class*="placeholder" i]')
        ) {
          hasNewContent = true;
        }
        if (STATE.adblock) {
          if (isAdNode(node)) scheduleRemoval(getStableCard(node) || node);
          removeInlineAnswerPromotions(node);
          removeInlineArticlePromotions(node);
        }
      }
    }
    if (shouldScanInlinePromotions) {
      removeInlineAnswerPromotions(document);
      removeInlineArticlePromotions(document);
    }
    if (hasNewContent) markLayout();
    const p = location.pathname + location.search;
    if (p !== STATE.currentPath) {
      STATE.currentPath = p;
      scheduleRerun();
    }
  }, 80);

  // [修复] 优化事件监听
  function initObserver() {
    if (STATE.observer) return;
    try {
      const target = document.body || document.documentElement;
      STATE.observer = new MutationObserver(handleMutations);
      STATE.observer.observe(target, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class']
      });

      // [修复] 使用更可靠的事件委托方式
      document.addEventListener('click', (e) => {
        if (e.target.matches('.SettingsNav-link')) {
          document.body.classList.add('tabbit-zhihu-transition');
          setTimeout(() => {
            document.body.classList.remove('tabbit-zhihu-transition');
          }, 300);
        }
      });
    } catch (e) {
      logWarn('Observer 初始化失败', e);
    }
  }

  function initFallbacks() {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) return;
      if (!isZhihuPage()) return;
      if (!document.body.classList.contains('tabbit-zhihu-mounted') || !document.body.classList.contains('tabbit-zhihu-ready')) {
        STATE.currentPath = location.pathname + location.search;
        injectPreStyle();
        mountImmediately();
        fullUpdate();
      }
    });
  }

  function init() {
    if (!isZhihuPage()) return;
    injectPreStyle();
    mountImmediately();
    hookHistory();
    initObserver();
    initFallbacks();
    syncFromCloud(); // [v1.3.9] 非阻塞同步云端设置
    const run = () => {
      STATE.currentPath = location.pathname + location.search;
      fullUpdate();
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', run, { once: true });
    } else {
      run();
    }
  }

  init();
})();
