"use strict";

(() => {
  const catalog = window.ATLAS_CATALOG;
  const introductions = window.ATLAS_TRADITION_INTROS ?? {};
  const integrations = window.ATLAS_INTEGRATIONS ?? { atlases: [], subjects: [] };
  const search = document.querySelector("#search");
  const clear = document.querySelector("#clear-search");
  const browse = document.querySelector("#browse");
  const layout = browse.closest(".atlas-layout");
  const browseToggle = document.querySelector("#page-browse-toggle");
  const browseClose = document.querySelector("#page-browse-close");
  const content = document.querySelector("#browse-content");
  const announcement = document.querySelector("#announcement");

  browseToggle.addEventListener("click", () => {
    if (layout.classList.contains("page-browse-open")) closePageBrowse();
    else focusBrowse();
  });
  browseClose.addEventListener("click", closePageBrowse);
  browse.addEventListener("keydown", event => {
    if (event.key !== "Escape" || event.defaultPrevented || layout.classList.contains("map-fullscreen-active")) return;
    event.preventDefault();
    closePageBrowse();
  });

  if (!catalog?.traditions?.length || !catalog?.regions?.length) {
    setPageBrowse(true);
    content.querySelector(".browse-empty").textContent = "网页目录暂不可用。请通过页脚的飞书目录继续浏览。";
    document.querySelector("#map-message").hidden = false;
    document.querySelector("#search-form").hidden = true;
    return;
  }

  const regions = new Map(catalog.regions.map(region => [region.id, region]));
  const traditions = new Map(catalog.traditions.map(tradition => [tradition.id, tradition]));
  const atlasById = new Map(integrations.atlases.map(atlas => [atlas.id, atlas]));
  const subjects = integrations.subjects.filter(subject => traditions.has(subject.traditionId));
  const subjectById = new Map(subjects.map(subject => [subject.id, subject]));

  const regionGroups = [
    ["欧洲", ["northern-europe", "western-europe", "central-europe", "eastern-europe", "southern-europe"]],
    ["亚洲", ["east-asia", "southeast-asia", "south-asia", "central-asia", "west-asia"]],
    ["非洲", ["north-africa", "west-africa", "central-africa", "east-africa", "southern-africa"]],
    ["美洲", ["north-america", "central-america", "caribbean", "south-america"]],
    ["大洋洲与跨地区", ["oceania", "cross-regional"]],
  ];
  const browsePositions = new Map();
  let route = {};
  let renderedHash;
  let composing = false;

  function element(tag, className = "", value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) node.textContent = value;
    return node;
  }

  function newRoute(input) {
    const region = regions.get(input.region);
    const tradition = traditions.get(input.tradition);
    const subject = subjectById.get(input.subject);
    return {
      region: region?.id,
      tradition: tradition?.id,
      subject: subject?.traditionId === tradition?.id ? subject?.id : undefined,
      section: input.section === "folklore" ? input.section : undefined,
      q: String(input.q ?? "").trim().slice(0, 150),
      within: Boolean(region && input.within === "1"),
    };
  }

  function routeHash(next) {
    const params = new URLSearchParams();
    for (const key of ["region", "tradition", "subject", "section", "q"]) {
      if (next[key]) params.set(key, next[key]);
    }
    if (next.region && next.within) params.set("within", "1");
    const fragment = params.toString();
    return fragment ? "#" + fragment : "";
  }

  function viewFor(next) {
    if (next.q && !next.tradition) return "search";
    if (next.tradition) return "detail";
    if (next.section) return "folklore";
    return next.region ? "region" : "world";
  }

  function anchor(label, next, className) {
    const link = element("a", className, label);
    link.setAttribute("href", routeHash(next) || "#");
    link.dataset.route = "";
    return link;
  }

  function safeUrl(value) {
    if (typeof value !== "string" || !value) return null;
    if (/^https?:\/\//i.test(value)) return value;
    if (/^atlas\/[a-z-]+\/index\.html(?:#[\w%-]+)?$/.test(value)) return value;
    return null;
  }

  function outbound(label, value, className) {
    const href = safeUrl(value);
    if (!href) return null;
    const link = element("a", className, label);
    link.href = href;
    if (/^https?:\/\//i.test(href)) {
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    }
    return link;
  }

  function browseHeader(title, options = {}) {
    const header = element("header", "browse-header");
    if (options.trail?.length) {
      const trail = element("nav", "trail");
      trail.setAttribute("aria-label", "当前位置");
      for (const [index, item] of options.trail.entries()) {
        if (index) {
          const separator = element("span", "", "/");
          separator.setAttribute("aria-hidden", "true");
          trail.append(separator);
        }
        trail.append(item);
      }
      header.append(trail);
    }
    const heading = element("h2", "", title);
    heading.id = "browse-title";
    heading.tabIndex = -1;
    header.append(heading);
    return header;
  }

  function resetPanel(title, options) {
    const body = element("div", "browse-body");
    content.replaceChildren(browseHeader(title, options), body);
    return body;
  }

  function renderWorld() {
    const body = resetPanel("按地区浏览");
    const grouped = new Set(regionGroups.flatMap(([, ids]) => ids));
    const additional = catalog.regions.filter(region => !grouped.has(region.id)).map(region => region.id);
    for (const [label, ids] of [...regionGroups, ["其他地区", additional]]) {
      const items = ids.map(id => regions.get(id)).filter(Boolean);
      if (!items.length) continue;
      const group = element("section", "region-group");
      group.append(element("h3", "", label));
      const list = element("ul", "region-list");
      for (const region of items) {
        const link = anchor(region.name, { region: region.id }, "region-link");
        const item = element("li");
        item.append(link);
        list.append(item);
      }
      group.append(list);
      body.append(group);
    }
  }

  function introductionFor(tradition) {
    const existing = introductions[tradition.id];
    if (existing) return existing;
    const scope = tradition.scope?.trim() || "";
    const documented = tradition.narrative?.trim() || tradition.practice?.trim() || "";
    const draft = documented || scope;
    const firstSentence = draft.match(/^[^。！？\n]+[。！？]?/)?.[0] || draft;
    return { short: firstSentence, intro: documented || scope };
  }

  function resultLink(name, next, meta, summary) {
    const link = anchor("", next, "result-link");
    const text = element("span", "result-main");
    text.append(element("strong", "", name));
    if (summary) text.append(element("span", "result-summary", summary));
    if (meta) text.append(element("span", "result-meta", meta));
    link.append(text);
    const item = element("li");
    item.append(link);
    return item;
  }

  function renderRegion(region) {
    const body = resetPanel(region.name, {
      trail: [anchor("所有地区", {})],
    });
    const list = element("ul", "results-list results-scroll regional-results");
    for (const id of region.traditionIds) {
      const record = traditions.get(id);
      if (!record) continue;
      const item = resultLink(record.name, { region: region.id, tradition: record.id }, record.status, introductionFor(record).short);
      item.firstChild.dataset.tradition = record.id;
      list.append(item);
    }
    if (list.childElementCount) body.append(list);
    else body.append(element("p", "empty-search", "该地区的目录正在整理。"));
  }

  function normalized(value) {
    return String(value ?? "").normalize("NFKD").toLowerCase()
      .replace(/\p{Mark}+/gu, "")
      .replace(/[^\p{Letter}\p{Number}]+/gu, " ")
      .trim();
  }

  function indexItem(item, record, kind) {
    return {
      item,
      record,
      kind,
      name: normalized(item.name),
      aliases: (item.aliases ?? []).map(normalized).filter(Boolean),
      context: item === record ? "" : normalized(record.name),
    };
  }

  const searchIndex = [
    ...catalog.traditions.map(tradition => indexItem(tradition, tradition, "传统")),
    ...subjects.map(subject => indexItem(subject, traditions.get(subject.traditionId), subject.kind === "story" ? "故事" : "人物")),
  ];

  function searchScore(entry, query, tokens) {
    if (entry.name === query) return 600;
    if (entry.aliases.includes(query)) return 510;
    if (entry.name.startsWith(query)) return 410;
    if (entry.aliases.some(alias => alias.startsWith(query))) return 320;
    if (entry.name.includes(query)) return 210;
    if (entry.aliases.some(alias => alias.includes(query))) return 120;
    const names = [entry.name, ...entry.aliases];
    if (tokens.some(token => names.some(name => name.includes(token))) &&
        tokens.every(token => [...names, entry.context].some(value => value.includes(token)))) return 50;
    return 0;
  }

  function changeSearch(query, within = route.within, options) {
    navigate({ region: route.region, q: query, within }, options);
  }

  function clearSearch() {
    changeSearch("", false, { replace: true });
    search.value = "";
    search.focus();
  }

  function renderSearch() {
    const region = regions.get(route.region);
    const query = normalized(route.q);
    const tokens = query.split(" ").filter(Boolean);
    const matches = query ? searchIndex
      .filter(entry => !region || !route.within || entry.record.regionIds.includes(region.id))
      .map(entry => [entry, searchScore(entry, query, tokens)])
      .filter(([, score]) => score)
      .sort((first, second) => second[1] - first[1] || first[0].item.name.localeCompare(second[0].item.name, "zh-Hans")) : [];
    const body = resetPanel("搜索结果", {
      trail: [anchor(region?.name ?? "所有地区", { region: region?.id })],
    });
    if (region) {
      const label = element("label", "filter-row");
      const checkbox = element("input");
      checkbox.type = "checkbox";
      checkbox.checked = route.within;
      checkbox.addEventListener("change", () => {
        changeSearch(route.q, checkbox.checked, { replace: true });
        content.querySelector(".filter-row input")?.focus({ preventScroll: true });
      });
      label.append(checkbox, element("span", "", "只搜索" + region.name));
      body.append(label);
    }
    announcement.textContent = "找到 " + matches.length + " 项结果。";
    if (!matches.length) {
      body.append(element("p", "empty-search", "没有找到与「" + route.q + "」匹配的条目。"));
      const actions = element("div", "empty-actions");
      const button = element("button", "text-button", "清空搜索");
      button.type = "button";
      button.addEventListener("click", clearSearch);
      actions.append(button, anchor("浏览地区", { region: region?.id }, "button-quiet"));
      body.append(actions);
      return;
    }
    const list = element("ul", "results-list results-scroll");
    for (const [{ item, record, kind }] of matches) {
      const inRegion = region && record.regionIds.includes(region.id);
      const next = {
        region: inRegion ? region.id : undefined,
        tradition: record.id,
        subject: item === record ? undefined : item.id,
      };
      const meta = kind + " · " + (item === record ? regions.get(record.primaryRegion)?.name ?? "跨地区" : record.name);
      const row = resultLink(item.name, next, meta, kind === "传统" ? introductionFor(record).short : "");
      const target = safeUrl(item.url);
      if (kind !== "传统" && target) {
        row.firstChild.removeAttribute("data-route");
        row.firstChild.href = target;
      }
      list.append(row);
    }
    body.append(list);
  }

  function appendRichText(container, value) {
    const syntax = /\[([^\]\n]+)\]\((https?:\/\/(?:[^()\s]+|\([^()\s]*\))+)\)/gi;
    let previous = 0;
    for (const match of value.matchAll(syntax)) {
      container.append(document.createTextNode(value.slice(previous, match.index)));
      const link = outbound(match[1], match[2]);
      if (link) container.append(link);
      previous = match.index + match[0].length;
    }
    container.append(document.createTextNode(value.slice(previous)));
  }

  function detailSection(body, title, value) {
    if (!value) return;
    const section = element("section", "detail-section");
    section.append(element("h3", "", title));
    for (const paragraph of value.split(/\n{2,}/)) {
      const p = element("p");
      appendRichText(p, paragraph);
      section.append(p);
    }
    body.append(section);
  }

  function renderDetail(tradition) {
    const current = regions.get(route.region);
    const subject = subjectById.get(route.subject);
    const trail = [anchor("所有地区", {})];
    if (current) trail.push(anchor(current.name, { region: current.id }));
    const body = resetPanel(tradition.name, { trail });
    body.classList.add("detail-body");
    const header = content.querySelector(".browse-header");
    const meta = element("div", "detail-meta");
    if (tradition.kind) meta.append(element("span", "", tradition.kind));
    if (tradition.status) meta.append(element("span", "detail-status", tradition.status));
    if (meta.childElementCount) header.append(meta);
    if (tradition.aliases?.length) body.append(element("p", "detail-aliases", "别名 · " + tradition.aliases.join("、")));
    if (subject) body.append(element("p", "detail-subject", (subject.kind === "story" ? "故事" : "人物") + " · " + subject.name));

    const introduction = introductionFor(tradition);
    if (introduction.intro) {
      const section = element("section", "detail-intro");
      section.append(element("h3", "", "介绍"), element("p", "", introduction.intro));
      if (introduction.sources?.length) {
        const list = element("ul", "sources intro-sources");
        for (const source of introduction.sources) {
          const item = element("li");
          item.append(outbound(source.label, source.url) ?? document.createTextNode(source.label));
          list.append(item);
        }
        section.append(list);
      }
      body.append(section);
    }

    const atlases = integrations.atlases.filter(atlas => atlas.traditionIds.includes(tradition.id));
    const relatedAtlas = atlasById.get(subject?.atlasId);
    if (relatedAtlas && !atlases.includes(relatedAtlas)) atlases.push(relatedAtlas);
    const actions = element("div", "detail-actions");
    for (const atlas of atlases) {
      const link = outbound(atlases.length === 1 ? "看神谱" : atlas.title, atlas.url, "button-primary");
      if (link) {
        if (typeof atlas.thumbnail === "string" && /^atlas\/[a-z-]+\/assets\/[\w/.-]+$/.test(atlas.thumbnail)) {
          const image = element("img", "atlas-thumbnail");
          image.src = atlas.thumbnail;
          image.alt = "";
          image.loading = "lazy";
          image.addEventListener("error", () => image.remove(), { once: true });
          link.prepend(image);
        }
        link.title = atlas.title;
        actions.append(link);
      }
    }
    for (const [label, url] of [["读导读", tradition.guideUrl], ["在飞书中打开", tradition.feishuUrl]]) {
      const link = outbound(label, url, "button-secondary");
      if (link) actions.append(link);
    }
    if (actions.childElementCount) body.append(actions);
    detailSection(body, "传统范围与时期", tradition.scope);
    detailSection(body, "代表叙事与异传", tradition.narrative);
    detailSection(body, "仪式与信仰实践", tradition.practice);

    if (tradition.sources?.length) {
      const section = element("section", "detail-section");
      section.append(element("h3", "", "出处"));
      const list = element("ul", "sources");
      for (const source of tradition.sources) {
        const item = element("li");
        item.append(outbound(source.label, source.url) ?? document.createTextNode(source.label));
        list.append(item);
      }
      section.append(list);
      body.append(section);
    }
    if (tradition.sourceText && !tradition.sources?.length) detailSection(body, "出处", tradition.sourceText);
    if (tradition.regionIds.length) {
      const section = element("section", "detail-section");
      section.append(element("h3", "", "所在地区"));
      const list = element("ul", "related-regions");
      for (const id of tradition.regionIds) {
        const region = regions.get(id);
        if (!region) continue;
        const item = element("li");
        item.append(anchor(region.name, { region: id }, "button-quiet"));
        list.append(item);
      }
      section.append(list);
      body.append(section);
    }
  }

  function renderFolklore() {
    const body = resetPanel("民俗与异闻", { trail: [anchor("地图与目录", {})] });
    body.classList.add("folklore");
    body.append(element("p", "", "从作品与事件两个入口查阅现有民俗和异闻材料。"));
    const links = element("div", "detail-actions");
    links.append(
      outbound("神州异闻录", "https://shenzhou-yiwen-poster.brisk-venus-3899.chatgpt.site", "button-primary"),
      outbound("飞书异闻档案", "https://my.feishu.cn/base/R9E6bkHFpaYYXcs76WycYuz7nFh?table=tbllGbFAIq0aknQX", "button-secondary"),
    );
    body.append(links);
  }

  const mapBrowser = window.createAtlasMapBrowser({
    stages: {
      stage: document.querySelector("#map-stage"),
      canvas: document.querySelector("#world-map"),
      labels: document.querySelector("#map-hotspots"),
      message: document.querySelector("#map-message"),
      compass: document.querySelector(".compass"),
      worldControl: document.querySelector("#map-world-view"),
    },
    regions,
    traditions,
    makeLink: anchor,
    selectRegion: id => navigate({ region: id }),
    reset: () => navigate({}),
  });

  function paint() {
    const view = viewFor(route);
    setPageBrowse(view !== "world");
    const selected = route.region ?? traditions.get(route.tradition)?.primaryRegion;
    mapBrowser.update(selected, route.tradition);
    for (const [id, active] of [["nav-map", view !== "folklore"], ["nav-folklore", view === "folklore"]]) {
      const link = document.getElementById(id);
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    if (search.value !== route.q && document.activeElement !== search) search.value = route.q;
    clear.hidden = !route.q && !search.value;

    announcement.textContent = "";
    if (view === "search") renderSearch();
    else if (view === "region") renderRegion(regions.get(route.region));
    else if (view === "detail") renderDetail(traditions.get(route.tradition));
    else if (view === "folklore") renderFolklore();
    else renderWorld();
  }

  function rememberRegionPosition(next) {
    if (viewFor(route) !== "region" || viewFor(next) === "region") return;
    browsePositions.set(route.region, {
      windowTop: window.scrollY,
      panelTop: browse.scrollTop,
      listTop: content.querySelector(".results-scroll")?.scrollTop ?? 0,
      tradition: next.tradition,
    });
  }

  function setPageBrowse(open) {
    layout.classList.toggle("page-browse-open", open);
    browseToggle.setAttribute("aria-expanded", String(open));
    browseToggle.textContent = open ? "收起目录" : "浏览地区";
  }

  function closePageBrowse() {
    setPageBrowse(false);
    browseToggle.focus();
  }

  function showFullscreenBrowse() {
    if (!layout.classList.contains("map-fullscreen-active")) return false;
    layout.dispatchEvent(new Event("atlas:open-fullscreen-browse"));
    return true;
  }

  function focusBrowse({ forceScroll = false } = {}) {
    const inFullscreen = showFullscreenBrowse();
    if (!inFullscreen) setPageBrowse(true);
    const heading = document.querySelector("#browse-title");
    heading.focus({ preventScroll: true });
    if (inFullscreen) {
      browse.scrollTop = 0;
      return;
    }
    if (forceScroll || matchMedia("(max-width: 875px)").matches) {
      window.scrollTo({ top: Math.max(window.scrollY + browse.getBoundingClientRect().top - 13, 0), behavior: "instant" });
    }
  }

  function enter(next, { focus = false, restore = false } = {}) {
    rememberRegionPosition(next);
    route = next;
    renderedHash = location.hash;
    paint();
    if (restore && viewFor(route) === "region" && browsePositions.has(route.region)) {
      const { windowTop, panelTop, listTop, tradition } = browsePositions.get(route.region);
      const inFullscreen = showFullscreenBrowse();
      const list = content.querySelector(".results-scroll");
      if (inFullscreen) browse.scrollTop = panelTop || listTop;
      else if (list) list.scrollTop = listTop || panelTop;
      const item = [...content.querySelectorAll("[data-tradition]")].find(link => link.dataset.tradition === tradition);
      (item ?? document.querySelector("#browse-title")).focus({ preventScroll: true });
      if (!inFullscreen) window.scrollTo({ top: windowTop, behavior: "instant" });
    } else if (focus) {
      focusBrowse();
    }
  }

  function navigate(values, { replace = false, focus = false, restore = false } = {}) {
    const hash = routeHash(values);
    if (hash !== location.hash) {
      history[replace ? "replaceState" : "pushState"](null, "", hash || location.href.split("#")[0]);
    }
    enter(newRoute(Object.fromEntries(new URLSearchParams(hash.slice(1)))), { focus, restore });
  }

  function syncLocation() {
    if (renderedHash === location.hash || (renderedHash !== undefined && location.hash === "#browse")) return;
    search.value = "";
    enter(newRoute(Object.fromEntries(new URLSearchParams(location.hash.slice(1)))), { restore: true });
  }

  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.addEventListener("popstate", syncLocation);
  window.addEventListener("hashchange", syncLocation);

  document.addEventListener("click", event => {
    const link = event.target.closest("a");
    if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    if (link.getAttribute("href") === "#browse") {
      event.preventDefault();
      focusBrowse({ forceScroll: true });
      return;
    }
    if (!link.hasAttribute("data-route")) return;
    event.preventDefault();
    const next = newRoute(Object.fromEntries(new URLSearchParams(link.hash.slice(1))));
    const isBrand = link.classList.contains("brand");
    navigate(next, {
      focus: !isBrand,
      restore: viewFor(route) === "detail" && next.region === route.region,
    });
    if (isBrand) window.scrollTo({ top: 0, behavior: "instant" });
  });

  function changedSearch() {
    if (composing) return;
    changeSearch(search.value, route.within, { replace: viewFor(route) === "search" });
  }

  search.addEventListener("compositionstart", () => { composing = true; });
  search.addEventListener("compositionend", () => {
    composing = false;
    changedSearch();
  });
  search.addEventListener("input", changedSearch);
  clear.addEventListener("click", clearSearch);
  document.querySelector("#search-form").addEventListener("submit", event => {
    event.preventDefault();
    if (composing) return;
    changeSearch(search.value, route.within, { replace: viewFor(route) === "search" });
    focusBrowse();
  });

  if (safeUrl(catalog.catalogUrl)) document.querySelector("#catalog-source").href = catalog.catalogUrl;
  syncLocation();
})();
