/* Better Decisions, Every Day — web edition: navigation, search and fill-in templates. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var T = window.I18N || {};
  var LANG = window.LANG || "en";
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage unavailable */ } },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) { /* storage unavailable */ } }
  };

  /* ---------------- Menu (small screens) ---------------- */
  var menuBtn = $(".menu-btn"), scrim = $(".scrim"), sidebar = $("#sidebar");
  function setMenu(open) {
    document.body.classList.toggle("menu-open", open);
    if (menuBtn) menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    if (scrim) scrim.hidden = !open;
  }
  if (menuBtn) menuBtn.addEventListener("click", function () { setMenu(!document.body.classList.contains("menu-open")); });
  if (scrim) scrim.addEventListener("click", function () { setMenu(false); });
  if (sidebar) sidebar.addEventListener("click", function (e) {
    if (e.target.closest("ul a") && window.innerWidth <= 1180) setMenu(false);
  });

  /* ---------------- Language switch: keep the current section ---------------- */
  document.addEventListener("click", function (e) {
    $$("details.lang-switch[open]").forEach(function (d) { if (!d.contains(e.target)) d.open = false; });
  });
  $$(".lang-switch a").forEach(function (a) {
    a.addEventListener("click", function () {
      if (location.hash) a.href = a.href.split("#")[0] + location.hash;
    });
  });

  /* ---------------- Sidebar: highlight the section in view ---------------- */
  var sideLinks = {};
  $$(".sb-ch.current ul a[data-id]").forEach(function (a) { sideLinks[a.getAttribute("data-id")] = a; });
  var heads = $$("main h2[id]").filter(function (h) { return sideLinks[h.id]; });
  if (heads.length && "IntersectionObserver" in window) {
    var visible = {};
    var setActive = function (id) {
      Object.keys(sideLinks).forEach(function (k) { sideLinks[k].classList.toggle("active", k === id); });
    };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { visible[en.target.id] = en.isIntersecting; });
      var current = null;
      for (var i = 0; i < heads.length; i++) {
        if (heads[i].getBoundingClientRect().top < window.innerHeight * 0.35) current = heads[i].id;
      }
      setActive(current);
    }, { rootMargin: "0px 0px -55% 0px" });
    heads.forEach(function (h) { io.observe(h); });
    window.addEventListener("scroll", function () {
      var current = null;
      for (var i = 0; i < heads.length; i++) {
        if (heads[i].getBoundingClientRect().top < window.innerHeight * 0.35) current = heads[i].id;
      }
      setActive(current);
    }, { passive: true });
  }
  var cur = $(".sb-ch.current");
  if (cur && sidebar && cur.offsetTop > sidebar.clientHeight * 0.6) sidebar.scrollTop = cur.offsetTop - 80;

  /* ---------------- Search ---------------- */
  var modal = $(".search-modal"), input = modal && $("input", modal), list = modal && $(".sm-results", modal);
  var INDEX = (window.SEARCH_INDEX || []).map(function (e) {
    return { e: e, nt: norm(e.t), nx: norm(e.x) };
  });
  var COLORS = ["#2E7D74", "#3B6EA8", "#5A4E9C", "#27496D", "#B06B1E", "#B04A4A", "#8A4378", "#4A5560", "#6B7A4B"];
  var sel = -1, lastFocus = null;

  function norm(s) {
    return (s || "").toLocaleLowerCase(LANG).normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/ı/g, "i").replace(/ё/g, "е");
  }
  function esc(s) {
    return s.replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }
  // normalised copy of s plus a map back to original character positions
  function mapNorm(s) {
    var out = "", map = [];
    for (var i = 0; i < s.length; i++) {
      var n = norm(s[i]);
      for (var j = 0; j < n.length; j++) { out += n[j]; map.push(i); }
    }
    map.push(s.length);
    return { s: out, map: map };
  }
  function highlight(text, terms, maxLen) {
    var m = mapNorm(text), ranges = [];
    terms.forEach(function (t) {
      var from = 0, idx;
      while ((idx = m.s.indexOf(t, from)) >= 0) {
        ranges.push([m.map[idx], m.map[idx + t.length - 1] + 1]);
        from = idx + t.length;
      }
    });
    ranges.sort(function (a, b) { return a[0] - b[0]; });
    var start = 0, end = text.length;
    if (maxLen && text.length > maxLen) {
      var first = ranges.length ? ranges[0][0] : 0;
      start = Math.max(0, first - 60);
      end = Math.min(text.length, start + maxLen);
    }
    var out = start > 0 ? "… " : "", pos = start;
    ranges.forEach(function (r) {
      if (r[0] < pos || r[0] >= end) return;
      out += esc(text.slice(pos, r[0])) + "<mark>" + esc(text.slice(r[0], Math.min(r[1], end))) + "</mark>";
      pos = Math.min(r[1], end);
    });
    out += esc(text.slice(pos, end)) + (end < text.length ? " …" : "");
    return out;
  }
  function runSearch(q) {
    var terms = norm(q).split(/[\s,.;:!?«»"“”()]+/).filter(function (t) { return t.length > 1 || /\d/.test(t); });
    list.innerHTML = "";
    sel = -1;
    if (!terms.length) return;
    var hits = [];
    INDEX.forEach(function (it) {
      var score = 0;
      for (var i = 0; i < terms.length; i++) {
        var t = terms[i], inT = it.nt.indexOf(t), inX = it.nx.indexOf(t);
        if (inT < 0 && inX < 0) return;
        if (inT >= 0) score += 10 + (inT === 0 || /[\s·]/.test(it.nt[inT - 1]) ? 4 : 0);
        if (inX >= 0) score += 1 + Math.min(it.nx.split(t).length - 1, 6) * 0.4;
      }
      if (it.e.s) score += 1;
      hits.push({ it: it, score: score });
    });
    hits.sort(function (a, b) { return b.score - a.score; });
    if (!hits.length) {
      list.innerHTML = '<li class="empty">' + esc(T.no_results || "No results") + "</li>";
      return;
    }
    hits.slice(0, 25).forEach(function (h) {
      var e = h.it.e, li = document.createElement("li");
      var color = e.c >= 0 ? COLORS[e.c] : "#2A3439";
      li.innerHTML = '<a href="' + e.u + '" style="--c:' + color + '"><span class="r-t">' + highlight(e.t, terms) +
        '</span><span class="r-x">' + highlight(e.x, terms, 170) + "</span></a>";
      list.appendChild(li);
    });
  }
  function openSearch() {
    if (!modal) return;
    lastFocus = document.activeElement;
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    input.focus();
    input.select();
  }
  function closeSearch() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.style.overflow = "";
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function move(d) {
    var items = $$("a", list);
    if (!items.length) return;
    sel = (sel + d + items.length) % items.length;
    items.forEach(function (a, i) { a.classList.toggle("sel", i === sel); });
    items[sel].scrollIntoView({ block: "nearest" });
  }
  if (modal) {
    $$(".search-btn").forEach(function (b) { b.addEventListener("click", openSearch); });
    $(".sm-close", modal).addEventListener("click", closeSearch);
    modal.addEventListener("click", function (e) { if (e.target === modal) closeSearch(); });
    list.addEventListener("click", function (e) { if (e.target.closest("a")) closeSearch(); });
    var timer;
    input.addEventListener("input", function () {
      clearTimeout(timer);
      timer = setTimeout(function () { runSearch(input.value); }, 90);
    });
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
      else if (e.key === "Enter") {
        var items = $$("a", list), a = items[sel >= 0 ? sel : 0];
        if (a) { e.preventDefault(); closeSearch(); location.href = a.href; }
      }
    });
  }
  document.addEventListener("keydown", function (e) {
    var tag = (e.target.tagName || "").toLowerCase();
    var typing = tag === "input" || tag === "textarea" || e.target.isContentEditable;
    if (e.key === "Escape") { closeSearch(); setMenu(false); return; }
    if (!typing && (e.key === "/" || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k"))) {
      e.preventDefault();
      openSearch();
    }
  });

  /* ---------------- Toolkit: fill-in templates ---------------- */
  if (document.body.classList.contains("page-toolkit")) $$("section.tpl").forEach(initTemplate);

  function autosize(ta) {
    var base = parseInt(ta.getAttribute("data-rows"), 10) || ta.rows;
    ta.style.height = "auto";
    ta.style.height = Math.max(ta.scrollHeight + 2, 34) + "px";
    // keep the rows attribute in step with the text so printouts show everything typed
    var lines = (ta.value.match(/\n/g) || []).length + 1;
    ta.rows = Math.max(base, lines + Math.floor(ta.value.length / 70));
  }

  function initTemplate(sec) {
    var h2 = $("h2", sec);
    var key = "bd-" + LANG + "-" + h2.id;
    var saved = {};
    try { saved = JSON.parse(store.get(key) || "{}") || {}; } catch (e) { saved = {}; }
    var fields = [], n = 0;
    function reg(el, k) { el.setAttribute("data-k", k || ("f" + (n++))); fields.push(el); return el; }

    var bar = document.createElement("div");
    bar.className = "tpl-bar";
    bar.innerHTML = '<span class="tpl-saved">' + esc(T.saved || "") + '</span>' +
      '<button type="button" class="tpl-print">' + esc(T.print_tpl || "Print") + '</button>' +
      '<button type="button" class="tpl-clear">' + esc(T.clear || "Clear") + "</button>";
    h2.insertAdjacentElement("afterend", bar);

    // checklists
    $$(".checklist li", sec).forEach(function (li) {
      var cb = document.createElement("input");
      cb.type = "checkbox";
      li.insertBefore(cb, li.firstChild);
      reg(cb);
    });
    // inline ☐ boxes
    var walker = document.createTreeWalker(sec, NodeFilter.SHOW_TEXT, null), nodes = [];
    while (walker.nextNode()) if (walker.currentNode.nodeValue.indexOf("☐") >= 0) nodes.push(walker.currentNode);
    nodes.forEach(function (node) {
      var parts = node.nodeValue.split("☐"), frag = document.createDocumentFragment();
      parts.forEach(function (p, i) {
        if (i > 0) {
          var cb = document.createElement("input");
          cb.type = "checkbox";
          frag.appendChild(reg(cb));
        }
        if (p) frag.appendChild(document.createTextNode(p));
      });
      node.parentNode.replaceChild(frag, node);
    });
    // writing areas
    $$(".write", sec).forEach(function (w) {
      var rows = 2;
      ["s1", "s2", "s3", "s4", "s5", "s6"].forEach(function (c, i) { if (w.classList.contains(c)) rows = i + 1; });
      var ta = document.createElement("textarea");
      ta.className = "write-ta";
      ta.rows = rows;
      var label = w.getAttribute("data-label");
      if (label) {
        rows = 6;
        ta.rows = rows;
        var lab = document.createElement("p");
        lab.className = "write-label";
        lab.textContent = label;
        w.parentNode.insertBefore(lab, w);
        ta.setAttribute("aria-label", label);
      } else {
        var prev = w.previousElementSibling;
        if (prev) ta.setAttribute("aria-label", prev.textContent.trim().slice(0, 120));
      }
      ta.style.minHeight = (rows * 32 + 2) + "px";
      ta.setAttribute("data-rows", rows);
      w.parentNode.replaceChild(ta, w);
      reg(ta);
    });
    // one-line blanks
    $$(".fill", sec).forEach(function (f) {
      var i = document.createElement("input");
      i.type = "text";
      i.className = "fill-in" + (f.classList.contains("wide") ? " wide" : "");
      var lab = f.parentNode && f.parentNode.textContent ? f.parentNode.textContent.trim().slice(0, 80) : "";
      if (lab) i.setAttribute("aria-label", lab);
      f.parentNode.replaceChild(i, f);
      reg(i);
    });
    // tables
    var matrix = null;
    $$("table.blank", sec).forEach(function (t) {
      if (t.classList.contains("matrix")) { matrix = initMatrix(t, sec, saved, reg); return; }
      $$("td", t).forEach(function (td) {
        if (td.textContent.trim()) return;
        var ta = document.createElement("textarea");
        ta.className = "cell";
        ta.rows = 2;
        ta.setAttribute("data-rows", 2);
        td.appendChild(ta);
        reg(ta);
      });
    });

    function restore() {
      fields.forEach(function (el) {
        var v = saved[el.getAttribute("data-k")];
        if (el.type === "checkbox") el.checked = !!v;
        else el.value = v === undefined ? "" : v;
        if (el.tagName === "TEXTAREA") autosize(el);
      });
      if (matrix) matrix.compute();
    }
    var saveTimer;
    function save() {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(function () {
        var data = {};
        fields.forEach(function (el) {
          var k = el.getAttribute("data-k");
          if (el.type === "checkbox") { if (el.checked) data[k] = 1; }
          else if (el.value) data[k] = el.value;
        });
        if (matrix) data._rows = matrix.rows();
        if (Object.keys(data).length > (matrix ? 1 : 0)) store.set(key, JSON.stringify(data));
        else store.del(key);
      }, 250);
    }
    sec.addEventListener("input", function (e) {
      if (e.target.tagName === "TEXTAREA") autosize(e.target);
      if (matrix) matrix.compute();
      save();
    });
    sec.addEventListener("change", save);
    $(".tpl-clear", bar).addEventListener("click", function () {
      if (!window.confirm(T.clear_confirm || "Clear?")) return;
      saved = {};
      store.del(key);
      restore();
    });
    $(".tpl-print", bar).addEventListener("click", function () {
      document.documentElement.classList.add("print-tpl");
      sec.classList.add("printing");
      window.print();
    });
    restore();
    window.addEventListener("resize", function () { $$("textarea", sec).forEach(autosize); });
  }

  window.addEventListener("afterprint", function () {
    document.documentElement.classList.remove("print-tpl");
    $$("section.printing").forEach(function (s) { s.classList.remove("printing"); });
  });

  function initMatrix(table, sec, saved, reg) {
    var heads = $$("thead tr:first-child th", table).map(function (th) { return th.textContent.trim(); });
    var optRow = $("tr.opt", table);
    var tbody = $("tbody", table);
    var totalRow = $("tr.total", tbody);
    var nOpt = heads.length - 2;
    // option name inputs
    $$("td", optRow).forEach(function (td, i) {
      td.textContent = "";
      if (i < 2) return;
      var inp = document.createElement("input");
      inp.type = "text";
      inp.placeholder = heads[i];
      inp.setAttribute("aria-label", heads[i]);
      td.appendChild(reg(inp, "o" + i));
    });
    function fillRow(tr, r) {
      $$("td", tr).forEach(function (td, c) {
        td.textContent = "";
        var inp = document.createElement("input");
        if (c === 0) { inp.type = "text"; inp.setAttribute("aria-label", heads[0] + " " + (r + 1)); }
        else {
          inp.type = "number"; inp.min = "0"; inp.max = "5"; inp.step = "1"; inp.inputMode = "numeric";
          inp.placeholder = "–";
          inp.setAttribute("aria-label", heads[c] + " " + (r + 1));
        }
        td.appendChild(reg(inp, "m" + r + "-" + c));
      });
    }
    function bodyRows() { return $$("tr", tbody).filter(function (tr) { return !tr.classList.contains("total"); }); }
    function addRow() {
      var tr = document.createElement("tr");
      for (var c = 0; c < heads.length; c++) tr.appendChild(document.createElement("td"));
      tbody.insertBefore(tr, totalRow);
      fillRow(tr, bodyRows().length - 1);
      return tr;
    }
    bodyRows().forEach(fillRow);
    var want = parseInt(saved._rows, 10) || 0;
    while (bodyRows().length < Math.min(want, 30)) addRow();
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "add-row";
    btn.textContent = "+ " + (T.add_row || "Add");
    var wrap = table.closest(".table-wrap") || table;
    wrap.insertAdjacentElement("afterend", btn);
    btn.addEventListener("click", function () {
      var tr = addRow();
      $("input", tr).focus();
      sec.dispatchEvent(new Event("change"));
    });
    var totals = $$("td", totalRow);
    function compute() {
      var sums = [], any = [];
      for (var j = 0; j < nOpt; j++) { sums.push(0); any.push(false); }
      bodyRows().forEach(function (tr) {
        var ins = $$("input", tr), w = parseFloat(ins[1].value);
        if (isNaN(w)) return;
        for (var j = 0; j < nOpt; j++) {
          var s = parseFloat(ins[j + 2].value);
          if (!isNaN(s)) { sums[j] += w * s; any[j] = true; }
        }
      });
      var max = -Infinity, lead = -1, tie = false;
      sums.forEach(function (s, j) {
        if (!any[j]) return;
        if (s > max) { max = s; lead = j; tie = false; } else if (s === max) tie = true;
      });
      for (var j = 0; j < nOpt; j++) {
        var td = totals[j + 2];
        td.textContent = any[j] ? String(Math.round(sums[j] * 10) / 10) : "";
        var isLead = j === lead && !tie && any.filter(Boolean).length > 1;
        td.classList.toggle("lead", isLead);
        if (isLead) td.setAttribute("data-lead", T.leading || "Leading"); else td.removeAttribute("data-lead");
      }
    }
    return { compute: compute, rows: function () { return bodyRows().length; } };
  }
})();
