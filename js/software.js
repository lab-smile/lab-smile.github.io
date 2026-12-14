/**
 * Software page - fetch data/softwares.json, filter, and render a year-grouped index.
 */
(function () {
  // data/ is a sibling of this page at the repository root.
  var DATA_DIR = 'data/';
  var allSoftware = [];
  var state = { type: '', topic: '', search: '' };

  var LINK_LABELS = {
    github: 'GitHub',
    huggingface: 'Hugging Face',
    code_ocean: 'Code Ocean'
  };

  var ICONS = {
    github: '<svg class="sw-link-icon" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" clip-rule="evenodd"/></svg>',
    external: '<svg class="sw-link-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 17 17 7M9 7h8v8"/></svg>'
  };

  async function loadSoftware() {
    var container = document.getElementById('software-list');
    var loading = document.getElementById('software-loading');
    if (!container) return;

    try {
      var resp = await fetch(DATA_DIR + 'softwares.json');
      if (!resp.ok) throw new Error('Failed to load software data');
      allSoftware = await resp.json();

      buildTypeControl();
      buildTopicSelect();

      var countEl = document.getElementById('software-count');
      if (countEl) countEl.textContent = allSoftware.length;

      applyFilters();
    } catch (err) {
      console.error('Error loading software:', err);
      container.innerHTML =
        '<div class="sw-empty" role="alert">' +
          '<p class="sw-empty-title">The software list did not load.</p>' +
          '<p>Check your connection and reload the page. All projects are also listed on <a href="https://github.com/lab-smile" class="sw-inline-link">GitHub</a>.</p>' +
        '</div>';
    } finally {
      if (loading) loading.hidden = true;
    }
  }

  function topicsOf(s) {
    return Array.isArray(s.topics) ? s.topics : [];
  }

  function buildTypeControl() {
    var group = document.getElementById('filter-type');
    if (!group) return;
    var types = Array.from(new Set(allSoftware.map(function (s) { return s.type; }).filter(Boolean))).sort();
    types.forEach(function (t) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.type = t;
      btn.setAttribute('aria-pressed', 'false');
      btn.textContent = t;
      group.appendChild(btn);
    });
    group.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-type]');
      if (!btn) return;
      state.type = btn.dataset.type;
      applyFilters();
    });
  }

  function buildTopicSelect() {
    var select = document.getElementById('filter-topic');
    if (!select) return;
    var counts = {};
    allSoftware.forEach(function (s) {
      topicsOf(s).forEach(function (t) { counts[t] = (counts[t] || 0) + 1; });
    });
    Object.keys(counts).sort(function (a, b) { return a.localeCompare(b); }).forEach(function (t) {
      var opt = document.createElement('option');
      opt.value = t;
      opt.textContent = t + ' (' + counts[t] + ')';
      select.appendChild(opt);
    });
  }

  function syncControls() {
    document.querySelectorAll('#filter-type button[data-type]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(btn.dataset.type === state.type));
    });
    var select = document.getElementById('filter-topic');
    if (select) select.value = state.topic;
    var clear = document.getElementById('clear-filters');
    if (clear) clear.hidden = !(state.type || state.topic || state.search);
  }

  function applyFilters() {
    var q = state.search.trim().toLowerCase();
    var filtered = allSoftware.filter(function (s) {
      if (state.type && s.type !== state.type) return false;
      if (state.topic && topicsOf(s).indexOf(state.topic) === -1) return false;
      if (q) {
        var haystack = [s.title, s.description, s.type, s.year].concat(topicsOf(s)).filter(Boolean).join(' ').toLowerCase();
        if (haystack.indexOf(q) === -1) return false;
      }
      return true;
    });
    syncControls();
    render(filtered);
  }

  function render(filtered) {
    var container = document.getElementById('software-list');
    var resultCount = document.getElementById('result-count');
    if (!container) return;

    if (resultCount) {
      resultCount.textContent = filtered.length === allSoftware.length
        ? allSoftware.length + ' projects'
        : filtered.length + ' of ' + allSoftware.length;
    }

    if (filtered.length === 0) {
      container.innerHTML =
        '<div class="sw-empty">' +
          '<p class="sw-empty-title">Nothing matches those filters.</p>' +
          '<p>Try a broader search term, or <button type="button" class="sw-inline-link" data-action="clear">clear all filters</button>.</p>' +
        '</div>';
      return;
    }

    var groups = [];
    var byYear = {};
    filtered.forEach(function (s) {
      var y = s.year || 'Undated';
      if (!byYear[y]) { byYear[y] = []; groups.push(y); }
      byYear[y].push(s);
    });

    var i = 0;
    container.innerHTML = groups.map(function (year) {
      var items = byYear[year];
      return (
        '<section class="sw-year" aria-labelledby="sw-year-' + slugify(year) + '">' +
          '<h2 class="sw-year-label" id="sw-year-' + slugify(year) + '">' + escapeHtml(year) +
            '<span class="sw-year-count">' + items.length + (items.length === 1 ? ' project' : ' projects') + '</span>' +
          '</h2>' +
          '<div class="sw-year-items">' +
            items.map(function (s) { return createEntry(s, i++); }).join('') +
          '</div>' +
        '</section>'
      );
    }).join('');
  }

  function createEntry(s, index) {
    var id = slugify(s.title);
    var isCode = (s.type || '').toLowerCase() === 'code';
    var topics = topicsOf(s);
    var links = renderLinks(s.links);
    var hasCitation = s.citation && String(s.citation).trim().length > 0;

    return (
      '<article class="sw-entry" style="--i:' + Math.min(index, 12) + '">' +
        '<h3 class="sw-title">' + escapeHtml(s.title) +
          (isCode ? '' : '<span class="sw-kind">' + escapeHtml(s.type === 'Data' ? 'Dataset' : s.type) + '</span>') +
        '</h3>' +
        '<p class="sw-desc">' + escapeHtml(s.description) + '</p>' +
        (topics.length
          ? '<ul class="sw-topics" aria-label="Topics">' + topics.map(function (t) {
              var active = t === state.topic;
              return '<li><button type="button" class="sw-topic" data-topic="' + escapeHtml(t) + '" aria-pressed="' + active + '" title="Show only ' + escapeHtml(t) + '"><span>' + escapeHtml(t) + '</span></button></li>';
            }).join('') + '</ul>'
          : '') +
        ((links || hasCitation)
          ? '<div class="sw-actions">' + links +
              (hasCitation
                ? '<button type="button" class="sw-link" data-action="cite" aria-expanded="false" aria-controls="cite-' + id + '">Cite</button>'
                : '') +
            '</div>'
          : '') +
        (hasCitation
          ? '<div class="sw-cite" id="cite-' + id + '" hidden>' +
              '<p>' + escapeHtml(s.citation) + '</p>' +
              '<button type="button" class="sw-copy" data-action="copy">Copy citation</button>' +
            '</div>'
          : '') +
      '</article>'
    );
  }

  function renderLinks(links) {
    if (!Array.isArray(links)) return '';
    return links.map(function (link) {
      if (!link || !link.url) return '';
      var type = String(link.type || 'link');
      var label = LINK_LABELS[type] || (type.charAt(0).toUpperCase() + type.slice(1));
      var icon = type === 'github' ? ICONS.github : ICONS.external;
      return '<a class="sw-link" href="' + escapeHtml(link.url) + '" target="_blank" rel="noopener noreferrer">' +
        icon + '<span>' + escapeHtml(label) + '</span><span class="sr-only"> (opens in a new tab)</span></a>';
    }).join('');
  }

  // Bring the top of the (now shorter) list back into view below the sticky bars.
  function scrollToListTop() {
    var list = document.getElementById('software-list');
    var bar = document.querySelector('.sw-filters');
    var header = document.getElementById('site-header');
    if (!list) return;
    var offset = (header ? header.offsetHeight : 0) +
      (bar && getComputedStyle(bar).position === 'sticky' ? bar.offsetHeight : 0) + 24;
    var y = list.getBoundingClientRect().top + window.scrollY - offset;
    if (window.scrollY > y) {
      var smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: y, behavior: smooth ? 'smooth' : 'auto' });
    }
  }

  function clearFilters() {
    state = { type: '', topic: '', search: '' };
    var input = document.getElementById('software-search');
    if (input) input.value = '';
    applyFilters();
  }

  function onListClick(e) {
    var topicBtn = e.target.closest('.sw-topic');
    if (topicBtn) {
      var t = topicBtn.dataset.topic || '';
      state.topic = state.topic === t ? '' : t;
      applyFilters();
      scrollToListTop();
      return;
    }

    var actionBtn = e.target.closest('[data-action]');
    if (!actionBtn) return;
    var action = actionBtn.dataset.action;

    if (action === 'clear') {
      clearFilters();
    } else if (action === 'cite') {
      var panel = document.getElementById(actionBtn.getAttribute('aria-controls'));
      if (!panel) return;
      var open = panel.hidden;
      panel.hidden = !open;
      actionBtn.setAttribute('aria-expanded', String(open));
    } else if (action === 'copy') {
      var text = actionBtn.parentElement.querySelector('p').textContent;
      if (!navigator.clipboard) return;
      navigator.clipboard.writeText(text).then(function () {
        actionBtn.textContent = 'Copied';
        setTimeout(function () { actionBtn.textContent = 'Copy citation'; }, 1800);
      }, function () {
        actionBtn.textContent = 'Copy failed. Select the text instead.';
      });
    }
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    var div = document.createElement('div');
    div.textContent = String(str);
    return div.innerHTML.replace(/"/g, '&quot;');
  }

  function slugify(str) {
    return String(str || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  }

  function init() {
    loadSoftware();

    var search = document.getElementById('software-search');
    if (search) {
      search.addEventListener('input', function () {
        state.search = search.value;
        applyFilters();
      });
    }

    var topicSelect = document.getElementById('filter-topic');
    if (topicSelect) {
      topicSelect.addEventListener('change', function () {
        state.topic = topicSelect.value;
        applyFilters();
      });
    }

    var clear = document.getElementById('clear-filters');
    if (clear) clear.addEventListener('click', clearFilters);

    var list = document.getElementById('software-list');
    if (list) list.addEventListener('click', onListClick);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
