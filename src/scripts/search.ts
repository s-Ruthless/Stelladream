import { animate } from 'motion';
import { site } from '../config';

const { search } = site;

interface RawHeading {
  text: string;
  slug: string;
}

interface RawDocument {
  type: 'project' | 'page';
  id: string;
  title: string;
  description: string;
  url: string;
  tags?: string[];
  headings?: RawHeading[];
  text?: string;
  updated?: string;
}

interface PreparedHeading extends RawHeading {
  lower: string;
}

interface PreparedDocument {
  type: 'project' | 'page';
  id: string;
  title: string;
  description: string;
  url: string;
  tags: string[];
  headings: RawHeading[];
  text: string;
  updated?: string;
  _title: string;
  _desc: string;
  _tags: string[];
  _tagText: string;
  _headings: PreparedHeading[];
  _text: string;
}

interface SearchMatch {
  doc: PreparedDocument;
  score: number;
  heading: PreparedHeading | null;
}

interface SearchElements {
  dialog: HTMLElement;
  panel: HTMLElement;
  input: HTMLInputElement;
  form: HTMLFormElement;
  clear: HTMLButtonElement;
  quick: HTMLElement;
  resultsWrap: HTMLElement;
  results: HTMLElement;
  count: HTMLElement;
  message: HTMLElement;
  messageTitle: HTMLElement;
  messageHint: HTMLElement;
  content: HTMLElement;
}

const normalize = (value: string) => value.toLowerCase().normalize('NFKC');

const tokenize = (query: string): string[] =>
  normalize(query)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

let documents: PreparedDocument[] | null = null;
let indexPromise: Promise<PreparedDocument[]> | null = null;
let lastFocus: HTMLElement | null = null;
let activeIndex = -1;
let closeTimer = 0;
let debounceTimer = 0;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const prepareDocuments = (rawDocuments: RawDocument[]): PreparedDocument[] =>
  rawDocuments
    .filter((doc) => doc && typeof doc.url === 'string' && typeof doc.title === 'string')
    .map((doc) => {
      const tags = Array.isArray(doc.tags)
        ? doc.tags.filter((tag): tag is string => typeof tag === 'string' && tag.trim().length > 0)
        : [];
      const headings = Array.isArray(doc.headings)
        ? doc.headings.filter(
            (heading): heading is RawHeading =>
              Boolean(heading) && typeof heading.text === 'string' && typeof heading.slug === 'string',
          )
        : [];
      const text = typeof doc.text === 'string' ? doc.text : '';
      return {
        type: doc.type === 'project' ? 'project' : 'page',
        id: doc.id || doc.url,
        title: doc.title,
        description: typeof doc.description === 'string' ? doc.description : '',
        url: doc.url,
        tags,
        headings,
        text,
        updated: doc.updated,
        _title: normalize(doc.title),
        _desc: normalize(typeof doc.description === 'string' ? doc.description : ''),
        _tags: tags.map((tag) => normalize(tag)),
        _tagText: normalize(tags.join(' ')),
        _headings: headings.map((heading) => ({ ...heading, lower: normalize(heading.text) })),
        _text: normalize(text),
      };
    });

const loadIndex = (): Promise<PreparedDocument[]> => {
  if (documents) return Promise.resolve(documents);
  if (indexPromise) return indexPromise;

  indexPromise = fetch(search.indexUrl, { cache: 'force-cache' })
    .then((response) => {
      if (!response.ok) throw new Error(`search index ${response.status}`);
      return response.json() as Promise<{ documents?: RawDocument[] }>;
    })
    .then((data) => {
      documents = prepareDocuments(Array.isArray(data.documents) ? data.documents : []);
      return documents;
    })
    .catch((error) => {
      indexPromise = null;
      throw error;
    });

  return indexPromise;
};

const getElements = (): SearchElements | null => {
  const dialog = document.getElementById('search-dialog');
  if (!dialog) return null;
  const panel = dialog.querySelector<HTMLElement>('.search-panel');
  const input = dialog.querySelector<HTMLInputElement>('#search-input');
  const form = dialog.querySelector<HTMLFormElement>('[data-search-form]');
  const clear = dialog.querySelector<HTMLButtonElement>('[data-search-clear]');
  const quick = dialog.querySelector<HTMLElement>('[data-search-quick]');
  const resultsWrap = dialog.querySelector<HTMLElement>('[data-search-results-wrap]');
  const results = dialog.querySelector<HTMLElement>('[data-search-results]');
  const count = dialog.querySelector<HTMLElement>('[data-search-count]');
  const message = dialog.querySelector<HTMLElement>('[data-search-message]');
  const messageTitle = dialog.querySelector<HTMLElement>('[data-search-message-title]');
  const messageHint = dialog.querySelector<HTMLElement>('[data-search-message-hint]');
  const content = dialog.querySelector<HTMLElement>('[data-search-content]');
  if (
    !panel ||
    !input ||
    !form ||
    !clear ||
    !quick ||
    !resultsWrap ||
    !results ||
    !count ||
    !message ||
    !messageTitle ||
    !messageHint ||
    !content
  ) {
    return null;
  }
  return {
    dialog,
    panel,
    input,
    form,
    clear,
    quick,
    resultsWrap,
    results,
    count,
    message,
    messageTitle,
    messageHint,
    content,
  };
};

const isSearchOpen = (): boolean => {
  const dialog = document.getElementById('search-dialog');
  return Boolean(dialog && !dialog.hidden && dialog.classList.contains('is-open'));
};

const scoreDocument = (doc: PreparedDocument, terms: string[]): SearchMatch | null => {
  let score = 0;

  for (const term of terms) {
    let termScore = 0;
    if (doc._title === term) termScore += 60;
    else if (doc._title.includes(term)) termScore += 26;

    if (doc._tags.some((tag) => tag === term)) termScore += 20;
    else if (doc._tagText.includes(term)) termScore += 10;

    if (doc._headings.some((heading) => heading.lower === term)) termScore += 18;
    else if (doc._headings.some((heading) => heading.lower.includes(term))) termScore += 12;

    if (doc._desc.includes(term)) termScore += 8;
    if (doc._text.includes(term)) termScore += 4;

    if (termScore === 0) return null;
    score += termScore;
  }

  const whole = terms.join(' ');
  if (doc._title === whole) score += 60;
  else if (doc._title.includes(whole)) score += 20;

  const allHeading = doc._headings.find((heading) => terms.every((term) => heading.lower.includes(term)));
  const anyHeading = doc._headings.find((heading) => terms.some((term) => heading.lower.includes(term)));
  return { doc, score, heading: allHeading ?? anyHeading ?? null };
};

const searchDocuments = (terms: string[]): { matches: SearchMatch[]; total: number } => {
  if (!documents || terms.length === 0) return { matches: [], total: 0 };
  const matches = documents
    .map((doc) => scoreDocument(doc, terms))
    .filter((match): match is SearchMatch => match !== null)
    .sort(
      (a, b) =>
        b.score - a.score ||
        (b.doc.updated ?? '').localeCompare(a.doc.updated ?? '') ||
        a.doc.title.localeCompare(b.doc.title, site.lang),
    );
  return { matches: matches.slice(0, search.maxResults), total: matches.length };
};

const appendHighlighted = (parent: HTMLElement, text: string, terms: string[]) => {
  if (!text) return;
  if (!terms.length) {
    parent.textContent = text;
    return;
  }
  const pattern = new RegExp(`(${terms.map(escapeRegExp).join('|')})`, 'gi');
  const termSet = new Set(terms);
  for (const part of text.split(pattern)) {
    if (!part) continue;
    if (termSet.has(normalize(part))) {
      const mark = document.createElement('mark');
      mark.textContent = part;
      parent.appendChild(mark);
    } else {
      parent.appendChild(document.createTextNode(part));
    }
  }
};

const buildSnippet = (doc: PreparedDocument, terms: string[]): string => {
  const source = doc.text || doc.description || '';
  if (!source) return '';
  const fallback = doc.description || source.slice(0, 116);

  let hit = -1;
  for (const term of terms) {
    const index = doc._text.indexOf(term);
    if (index !== -1 && (hit === -1 || index < hit)) hit = index;
  }
  if (hit === -1) return fallback;

  const start = Math.max(0, hit - 32);
  let sliceStart = start;
  if (start > 0 && /^[A-Za-z0-9]/.test(source.slice(start)) && /[A-Za-z0-9]$/.test(source.slice(0, start))) {
    const nextSpace = source.indexOf(' ', start);
    if (nextSpace !== -1 && nextSpace - start <= 14) sliceStart = nextSpace + 1;
  }
  let snippet = source.slice(sliceStart, start + 118).replace(/\s+/g, ' ').trim();
  if (start > 0) snippet = `…${snippet}`;
  if (start + 118 < source.length) snippet = `${snippet}…`;
  return snippet;
};

const setActiveIndex = (els: SearchElements, index: number) => {
  const items = Array.from(els.results.querySelectorAll<HTMLAnchorElement>('.search-result'));
  if (!items.length) {
    activeIndex = -1;
    els.input.removeAttribute('aria-activedescendant');
    return;
  }
  activeIndex = ((index % items.length) + items.length) % items.length;
  items.forEach((item, i) => {
    const active = i === activeIndex;
    item.classList.toggle('is-active', active);
    item.setAttribute('aria-selected', active ? 'true' : 'false');
  });
  const activeItem = items[activeIndex];
  els.input.setAttribute('aria-activedescendant', activeItem.id);

  const contentRect = els.content.getBoundingClientRect();
  const itemRect = activeItem.getBoundingClientRect();
  const padding = 8;
  if (itemRect.top < contentRect.top + padding) {
    els.content.scrollTop -= contentRect.top + padding - itemRect.top;
  } else if (itemRect.bottom > contentRect.bottom - padding) {
    els.content.scrollTop += itemRect.bottom - contentRect.bottom + padding;
  }
};

const showQuick = (els: SearchElements) => {
  els.quick.hidden = false;
  els.resultsWrap.hidden = true;
  els.message.hidden = true;
  els.results.textContent = '';
  els.count.textContent = '';
  els.input.setAttribute('aria-expanded', 'false');
  els.input.removeAttribute('aria-activedescendant');
  activeIndex = -1;
  els.content.scrollTop = 0;
};

const showMessage = (els: SearchElements, title: string, hint: string) => {
  els.quick.hidden = true;
  els.resultsWrap.hidden = true;
  els.message.hidden = false;
  els.results.textContent = '';
  els.count.textContent = '';
  els.messageTitle.textContent = title;
  els.messageHint.textContent = hint;
  els.messageHint.hidden = hint.length === 0;
  els.input.setAttribute('aria-expanded', 'false');
  els.input.removeAttribute('aria-activedescendant');
  activeIndex = -1;
  els.content.scrollTop = 0;
};

const buildResultElement = (match: SearchMatch, index: number, terms: string[]) => {
  const { doc, heading } = match;
  const link = document.createElement('a');
  link.className = 'search-result';
  link.id = `search-result-${index}`;
  link.setAttribute('role', 'option');
  link.setAttribute('aria-selected', 'false');
  link.dataset.searchIndex = String(index);
  link.href = heading ? `${doc.url}#${heading.slug}` : doc.url;

  const number = document.createElement('span');
  number.className = 'search-result-index';
  number.textContent = String(index + 1).padStart(2, '0');

  const main = document.createElement('span');
  main.className = 'search-result-main';

  const headingLine = document.createElement('span');
  headingLine.className = 'search-result-heading';

  const title = document.createElement('span');
  title.className = 'search-result-title';
  appendHighlighted(title, doc.title, terms);
  headingLine.appendChild(title);

  if (heading) {
    const section = document.createElement('span');
    section.className = 'search-result-section';
    appendHighlighted(section, `# ${heading.text}`, terms);
    headingLine.appendChild(section);
  }
  main.appendChild(headingLine);

  const snippet = buildSnippet(doc, terms);
  if (snippet) {
    const desc = document.createElement('span');
    desc.className = 'search-result-desc';
    appendHighlighted(desc, snippet, terms);
    main.appendChild(desc);
  }

  if (doc.tags.length > 0) {
    const matchedTags = doc.tags.filter((tag) => {
      const lower = normalize(tag);
      return terms.some((term) => lower.includes(term));
    });
    const displayTags = [
      ...matchedTags,
      ...doc.tags.filter((tag) => !matchedTags.includes(tag)),
    ].slice(0, 4);
    const meta = document.createElement('span');
    meta.className = 'search-result-meta';
    appendHighlighted(meta, displayTags.join(' · '), terms);
    main.appendChild(meta);
  }

  const arrow = document.createElement('span');
  arrow.className = 'search-result-arrow';
  arrow.setAttribute('aria-hidden', 'true');
  arrow.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M9 7h8v8"></path></svg>';

  link.append(number, main, arrow);
  link.addEventListener('pointerenter', () => {
    if (!isSearchOpen()) return;
    const current = getElements();
    if (!current) return;
    activeIndex = index;
    setActiveIndex(current, index);
  });

  return link;
};

const renderResults = (els: SearchElements, query: string) => {
  const terms = tokenize(query);
  if (!documents) {
    showMessage(els, search.loading, '');
    loadIndex()
      .then(() => {
        const current = getElements();
        if (!current || !isSearchOpen()) return;
        if (!current.input.value.trim()) showQuick(current);
        else renderResults(current, current.input.value);
      })
      .catch(() => {
        const current = getElements();
        if (current && isSearchOpen()) showMessage(current, search.errorTitle, search.errorHint);
      });
    return;
  }

  const { matches, total } = searchDocuments(terms);
  if (matches.length === 0) {
    showMessage(els, search.noResultsTitle, search.noResultsHint);
    return;
  }

  els.quick.hidden = true;
  els.message.hidden = true;
  els.resultsWrap.hidden = false;
  els.count.textContent = `${total} ${search.resultUnit}`;
  els.results.textContent = '';

  const groups: Array<{ type: 'project' | 'page'; label: string; items: SearchMatch[] }> = [
    { type: 'project', label: search.groups.project, items: matches.filter((m) => m.doc.type === 'project') },
    { type: 'page', label: search.groups.page, items: matches.filter((m) => m.doc.type === 'page') },
  ];

  let index = 0;
  for (const group of groups) {
    if (group.items.length === 0) continue;
    const groupEl = document.createElement('div');
    groupEl.className = 'search-group';
    groupEl.setAttribute('role', 'group');
    groupEl.setAttribute('aria-label', group.label);

    const groupTitle = document.createElement('span');
    groupTitle.className = 'search-group-title';
    groupTitle.textContent = group.label;
    groupEl.appendChild(groupTitle);

    for (const item of group.items) {
      groupEl.appendChild(buildResultElement(item, index, terms));
      index += 1;
    }
    els.results.appendChild(groupEl);
  }

  els.input.setAttribute('aria-expanded', 'true');
  els.content.scrollTop = 0;
  setActiveIndex(els, 0);
};

const updateFromInput = (els: SearchElements) => {
  const query = els.input.value;
  els.clear.hidden = query.length === 0;
  if (!query.trim()) {
    showQuick(els);
    return;
  }
  renderResults(els, query);
};

const openSearch = () => {
  const els = getElements();
  if (!els) return;
  if (closeTimer) {
    window.clearTimeout(closeTimer);
    closeTimer = 0;
  }

  const active = document.activeElement as HTMLElement | null;
  const toggle = document.getElementById('search-toggle');
  lastFocus = active && active !== document.body && active !== toggle ? active : toggle;

  els.dialog.hidden = false;
  document.documentElement.classList.add('search-open');
  document.body.classList.add('search-open');
  void els.dialog.offsetWidth;
  els.dialog.classList.add('is-open');
  toggle?.setAttribute('aria-expanded', 'true');

  els.input.value = '';
  els.clear.hidden = true;
  showQuick(els);
  els.input.focus({ preventScroll: true });
  void loadIndex().catch(() => {});
};

const closeSearch = (restoreFocus = true) => {
  const dialog = document.getElementById('search-dialog');
  if (!dialog || dialog.hidden) return;
  if (debounceTimer) {
    window.clearTimeout(debounceTimer);
    debounceTimer = 0;
  }

  dialog.classList.remove('is-open');
  document.documentElement.classList.remove('search-open');
  document.body.classList.remove('search-open');
  document.getElementById('search-toggle')?.setAttribute('aria-expanded', 'false');
  const input = dialog.querySelector<HTMLInputElement>('#search-input');
  input?.setAttribute('aria-expanded', 'false');

  if (closeTimer) window.clearTimeout(closeTimer);
  closeTimer = window.setTimeout(
    () => {
      const current = document.getElementById('search-dialog');
      if (current && !current.classList.contains('is-open')) current.hidden = true;
      closeTimer = 0;
    },
    reducedMotion ? 0 : 180,
  );

  if (restoreFocus) {
    const target = lastFocus && document.contains(lastFocus) ? lastFocus : document.getElementById('search-toggle');
    target?.focus({ preventScroll: true });
  }
  lastFocus = null;
};

const openActiveResult = (els: SearchElements) => {
  if (els.resultsWrap.hidden) return;
  const items = Array.from(els.results.querySelectorAll<HTMLAnchorElement>('.search-result'));
  if (items.length === 0) return;
  const item = items[activeIndex >= 0 ? activeIndex : 0];
  item?.click();
};

const trapFocus = (event: KeyboardEvent, panel: HTMLElement) => {
  const focusables = Array.from(
    panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled])'),
  ).filter((el) => !el.hidden && el.offsetParent !== null);
  if (focusables.length === 0) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  const active = document.activeElement;
  if (event.shiftKey) {
    if (!panel.contains(active) || active === first) {
      event.preventDefault();
      last.focus();
    }
  } else if (!panel.contains(active) || active === last) {
    event.preventDefault();
    first.focus();
  }
};

const initSearchDialog = () => {
  const els = getElements();
  if (!els || els.dialog.dataset.searchReady === '1') return;
  els.dialog.dataset.searchReady = '1';

  els.input.addEventListener('input', () => {
    els.clear.hidden = els.input.value.length === 0;
    if (debounceTimer) window.clearTimeout(debounceTimer);
    const value = els.input.value;
    if (!value.trim()) {
      showQuick(els);
      return;
    }
    debounceTimer = window.setTimeout(() => {
      const current = getElements();
      if (current && isSearchOpen() && current.input.value === value) updateFromInput(current);
    }, 60);
  });

  els.input.addEventListener('keydown', (event) => {
    if (event.isComposing) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!els.resultsWrap.hidden) {
        const items = els.results.querySelectorAll('.search-result');
        if (items.length) setActiveIndex(els, activeIndex + 1);
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!els.resultsWrap.hidden) {
        const items = els.results.querySelectorAll('.search-result');
        if (items.length) setActiveIndex(els, activeIndex - 1);
      }
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (debounceTimer) {
        window.clearTimeout(debounceTimer);
        debounceTimer = 0;
        updateFromInput(els);
      }
      openActiveResult(els);
    }
  });

  els.form.addEventListener('submit', (event) => {
    event.preventDefault();
    openActiveResult(els);
  });

  els.clear.addEventListener('click', () => {
    els.input.value = '';
    els.clear.hidden = true;
    showQuick(els);
    els.input.focus({ preventScroll: true });
  });

  els.dialog.addEventListener('click', (event) => {
    const target = event.target as Element | null;
    if (!target || typeof target.closest !== 'function') return;
    if (target.closest('[data-search-close]')) {
      closeSearch();
      return;
    }
    const link = target.closest<HTMLAnchorElement>('.search-result');
    if (link) closeSearch(false);
  });
};

const searchWindow = window as unknown as { __sdSearchBound?: boolean };

if (!searchWindow.__sdSearchBound) {
  searchWindow.__sdSearchBound = true;

  document.addEventListener('click', (event) => {
    const target = event.target as Element | null;
    if (!target || typeof target.closest !== 'function') return;
    const toggle = target.closest<HTMLElement>('#search-toggle');
    if (toggle) {
      event.preventDefault();
      if (!reducedMotion) {
        try {
          animate(
            toggle,
            { scale: [1, 0.84, 1.05, 1], rotate: [0, -14, 0] },
            { duration: 0.36, ease: 'easeOut' },
          );
        } catch {}
      }
      if (isSearchOpen()) closeSearch();
      else openSearch();
    }
  });

  document.addEventListener('pointerover', (event) => {
    const target = event.target as Element | null;
    if (!target || typeof target.closest !== 'function') return;
    if (target.closest('#search-toggle')) void loadIndex().catch(() => {});
  });

  document.addEventListener('keydown', (event) => {
    const els = getElements();
    const open = isSearchOpen();

    if (open) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeSearch();
        return;
      }
      if (event.key === 'Tab') {
        if (els) trapFocus(event, els.panel);
        return;
      }
      if (event.defaultPrevented) return;
      if (els && !els.resultsWrap.hidden && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
        const items = els.results.querySelectorAll('.search-result');
        if (items.length) {
          event.preventDefault();
          setActiveIndex(els, activeIndex + (event.key === 'ArrowDown' ? 1 : -1));
        }
      }
      return;
    }

    if (event.defaultPrevented) return;
    const key = event.key.toLowerCase();
    if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && key === search.shortcutKey) {
      event.preventDefault();
      openSearch();
      return;
    }
    if (key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable)
      ) {
        return;
      }
      if (document.documentElement.classList.contains('lightbox-open')) return;
      event.preventDefault();
      openSearch();
    }
  });

  const resetSearchState = () => {
    if (closeTimer) {
      window.clearTimeout(closeTimer);
      closeTimer = 0;
    }
    if (debounceTimer) {
      window.clearTimeout(debounceTimer);
      debounceTimer = 0;
    }
    document.documentElement.classList.remove('search-open');
    document.body.classList.remove('search-open');
    const dialog = document.getElementById('search-dialog');
    if (dialog) {
      dialog.classList.remove('is-open');
      dialog.hidden = true;
    }
    document.getElementById('search-toggle')?.setAttribute('aria-expanded', 'false');
  };

  document.addEventListener('astro:before-swap', resetSearchState);
  document.addEventListener('astro:page-load', () => {
    resetSearchState();
    initSearchDialog();
  });
}

if (document.readyState !== 'loading') initSearchDialog();
else document.addEventListener('DOMContentLoaded', initSearchDialog);

export {};