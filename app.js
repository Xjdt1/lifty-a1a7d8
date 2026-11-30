(function () {
  "use strict";

  var LIFTS = window.LIFTS || [];
  var VERSION = "30.11.2026";
  var byId = {};
  LIFTS.forEach(function (l) { byId[l.id] = l; });

  var GROUPS = [
    { id: "schindler", icon: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0-0-20z M2 12h20", title: "Schindler", ids: ["schindler3300", "schindler5500", "schindler-hydro"] },
    { id: "otis", icon: "M4 5h16v14H4z M8 9h8 M8 13h5", title: "Otis", ids: ["otis-premier", "otis-prs2", "otis-compass"] },
    { id: "uel-ul", icon: "M3 4h18v16H3z M7 8h10v8H7z M10 8v8", title: "УЭЛ / УЛ", ids: ["uel", "ul", "ukl"] },
    { id: "domestic", icon: "M3 21h18 M4 21V10l5 3V9l5 3V7h4l2 14", title: "Отечественные системы", ids: ["shk6000", "shulm", "nku-mppl", "mel", "metrolift"] },
    { id: "kone", icon: "M4 4h16v16H4z M8 8h8v8H8z", title: "KONE", ids: ["kone-lce", "kone-kce"] },
    { id: "hidral", icon: "M5 10h14v11H5z M10 10V3h4v7 M8 3h8", title: "Hidral / гидравлика", ids: ["hidral", "hidral-mih", "hidral-eh", "hidral-hydraulics", "doppler-hydraulics", "monitor-hydraulics"] },
    { id: "other", icon: "M4 4h16v16H4z M8 8h8v8H8z", title: "Другие системы управления", ids: ["arkel", "arkel-arcode", "doppler", "hyundai", "igv", "kleemann", "liftmaterial", "mitsubishi", "monitor", "ob", "orona", "sigma", "sodimas", "ssl", "step", "sword", "tke", "wittur", "xizi"] },
    { id: "drives", icon: "M3 4h18v16H3z M5 13c3 0 3-7 7-2s4 5 7 0", title: "Приводы и преобразователи", ids: ["abb-acsm1", "schindler-fc", "otis-drive", "otis-glide", "varidor-15", "buad-4-25", "hivd900", "n700", "frenic", "as320", "yaskawa-l1000v"] },
    { id: "winches", icon: "M5 4v10m14-10v10 M5 6h14M5 12h14", title: "Лебёдки и тяговые машины", ids: ["otis-machines", "otis-13vtr", "otis-bomco", "xaf", "getm-hf", "dab450", "dab530", "daf210", "daf270", "daf290", "daf330", "daf380"] },
    { id: "sensors", icon: "M4 4h16v16H4z M6 12h3l2-5 3 10 2-5h2", title: "Датчики и контроль загрузки", ids: ["heidenhain-1300", "micelect-cab800"] }
  ];
  var families = [
    ["schindler3300", "schindler5500", "schindler-hydro"],
    ["otis-gen2", "otis-premier", "otis2000vf"],
    ["hidral", "hidral-mih", "hidral-eh", "hidral-hydraulics"],
    ["kone-lce", "kone-kce"],
    ["dab450", "dab530", "daf210", "daf270", "daf290", "daf330", "daf380"]
  ];

  function modelPicker(lift) {
    var family = families.find(function (ids) { return ids.includes(lift.id); });
    if (!family) return "";
    return '<label class="model-choice">Модель или исполнение<select id="model-choice">' +
      family.map(function (id) {
        return '<option value="' + id + '"' + (id === lift.id ? " selected" : "") + '>' + esc(byId[id].name) + '</option>';
      }).join("") + '</select></label>';
  }
  var BADGE = {
    schindler3300: "Sch", "otis-gen2": "Otis", "otis-drive": "Otis", "nku-mppl": "НКУ",
    "abb-acsm1": "ABB", "schindler-fc": "FC", "varidor-15": "V15", "buad-4-25": "БУАД",
    hivd900: "HIVD", n700: "N700", frenic: "Fuji", as320: "AS320", shk6000: "ШК"
  };
  var app = document.getElementById("app");
  var state = { liftId: null, query: "", homeScroll: 0, liftScroll: 0, findWords: null, offline: false };

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  var LOOK = { "а": "a", "в": "b", "б": "b", "ь": "b", "с": "c", "д": "d", "е": "e", "ё": "e", "о": "0", "o": "0", "○": "0" };
  function normCode(s) {
    return String(s).toLowerCase().replace(/\s+/g, "").replace(/[авбьсдеёоo○]/g, function (c) { return LOOK[c]; });
  }
  function normText(s) { return String(s).toLowerCase().replace(/ё/g, "е"); }
  /* текст раздела для поиска и превью: пункты списков и строки таблиц разделены «·», ключ и пояснение — «—» */
  function stripHtml(h) {
    return h.replace(/<\/b>\s*<span>/g, " — ").replace(/<\/td>\s*<td[^>]*>/g, " — ")
      .replace(/<\/(li|tr|p|h3|div)>/gi, " · ")
      .replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, " ")
      .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/\s+/g, " ")
      .replace(/(\s*·\s*)+/g, " · ").replace(/^[\s·]+|[\s·]+$/g, "");
  }
  /* грубая основа слова: «ловители» найдёт «ловителей», «двери» — «дверей» */
  function stem(w) {
    if (w.length < 5) return w;
    var s = w.replace(/[аеиоуыэюяйь]{1,2}$/, "");
    return s.length >= 4 ? s : w;
  }
  function reEsc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  function highlight(text, words) {
    var safe = esc(text);
    if (!words.length) return safe;
    var re = new RegExp("(" + words.map(function (w) { return reEsc(esc(w)); }).join("|") + ")", "gi");
    return safe.replace(re, "<mark>$1</mark>");
  }
  function snippet(plain, word) {
    var i = normText(plain).indexOf(word);
    if (i < 0) return plain.slice(0, 140) + (plain.length > 140 ? "…" : "");
    var a = Math.max(0, i - 50), b = Math.min(plain.length, i + 110);
    return (a > 0 ? "…" : "") + plain.slice(a, b) + (b < plain.length ? "…" : "");
  }
  function codeAnchor(gi, code) { return "c-" + gi + "-" + encodeURIComponent(normCode(code)); }
  function store(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k);
      localStorage.setItem(k, v);
      return v;
    } catch (e) {
      return null;
    }
  }

  /* Разделы с явной пометкой привода можно исключить из общей карточки.
     Старые записи не имеют этой метки, поэтому по умолчанию ничего не скрываем. */
  function isDriveSection(section) {
    return Boolean(section && (section.driveOnly === true || section.kind === "drive"));
  }

  var ICON_SEARCH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg>';
  var ICON_BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
  var CHEV = '<svg class="chev" viewBox="0 0 10 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 2l6 6-6 6"/></svg>';

  function bar(left, title) {
    return '<header class="bar">' + (left || '<span class="bar-btn"></span>') +
      '<div class="bar-title">' + esc(title || "") + '</div>' +
      '<button class="bar-btn right" id="sizeBtn" aria-label="Размер текста">Аа</button></header>';
  }
  /* modal для детальной информации о коде ошибки */
  function createModal() {
    var modal = document.createElement("div");
    modal.className = "modal-overlay";
    modal.id = "codeModal";
    modal.innerHTML = '<div class="modal-box">' +
      '<header class="bar"><button class="modal-close" id="modalClose" aria-label="Закрыть">✕</button>' +
      '<div class="bar-title" id="modalTitle">Код ошибки</div></header>' +
      '<div class="modal-content" id="modalContent"></div>' +
      '</div>';
    return modal;
  }

  function footer() {
    var st = state.offline
      ? '<span class="status ready">✓ Сохранено — работает без интернета</span>'
      : '<span class="status">Сохраняю для работы без интернета…</span>';
    return '<div class="foot">' + st + '<br>Версия ' + VERSION +
      '. Собрано по открытым руководствам. Если что-то расходится с документацией на ваш лифт, верьте документации.</div>';
  }

  /* ---------- search ---------- */
  /* only — искать только в одном лифте (строка поиска на странице лифта) */
  function search(q, only) {
    var qt = normText(q.trim());
    if (!qt) return [];
    var qc = normCode(q);
    var qn = /^\d+$/.test(qc) ? qc.replace(/^0+(?=\d)/, "") : "";
    var words = qt.split(/\s+/).filter(Boolean).map(stem);
    var textOk = qt.length >= 3 || /\d/.test(qt);
    var out = [];
    (only ? [only] : LIFTS).forEach(function (l) {
      var liftText = normText([l.name, l.brand, l.board].concat(l.tags).join(" "));
      var tagHit = l.tags.indexOf(qt) >= 0 || normText(l.name).indexOf(qt) === 0;
      if (!only && ((qt.length >= 3 && liftText.indexOf(qt) >= 0) || tagHit)) out.push({ rank: 2, kind: "lift", lift: l });
      l.codeGroups.forEach(function (g, gi) {
        if (isDriveSection(g)) return;
        g.items.forEach(function (it) {
          var cn = normCode(it[0]);
          var rank = -1;
          var rg = /^(\d+)[–-](\d+)$/.exec(cn);
          if (cn === qc) rank = 0;
          /* ведущие нули не важны: «301» найдёт 0301; диапазон «2200–2205» найдётся по 2203 */
          else if (qn && cn.replace(/^0+(?=\d)/, "") === qn) rank = 0;
          else if (qn && rg && +qn >= +rg[1] && +qn <= +rg[2]) rank = 0;
          else if (qc.length >= 2 && cn.indexOf(qc) === 0) rank = 1;
          else if (textOk) {
            var tn = normText(it[1]);
            if (words.every(function (w) { return tn.indexOf(w) >= 0; })) rank = 3;
          }
          if (rank >= 0) out.push({ rank: rank, kind: "code", lift: l, gi: gi, code: it[0], text: it[1] });
        });
      });
      if (qt.length >= 3) {
        l.sections.forEach(function (s) {
          if (isDriveSection(s)) return;
          var plain = stripHtml(s.html);
          var pn = normText(s.title + " " + plain);
          if (words.every(function (w) { return pn.indexOf(w) >= 0; })) {
            out.push({ rank: 4, kind: "sec", lift: l, sec: s, text: snippet(plain, words[0]) });
          }
        });
      }
    });
    out.sort(function (a, b) { return a.rank - b.rank; });
    return out;
  }

  function renderResults(q) {
    var box = document.getElementById("results");
    var listBox = document.getElementById("homeList");
    if (!box) return;
    var res = search(q);
    if (!q.trim()) { box.innerHTML = ""; listBox.hidden = false; return; }
    listBox.hidden = true;
    var words = queryWords(q);
    if (!res.length) {
      box.innerHTML = '<p class="res-count">Ничего не нашлось. Попробуйте код без пробелов (например <code>44</code>, <code>A0</code>, <code>0204</code>) или одно слово (<code>двери</code>, <code>ловители</code>).</p>';
      return;
    }
    var shown = res.slice(0, 150);
    box.innerHTML = '<p class="res-count">Найдено: ' + res.length + (res.length > shown.length ? ", показаны первые " + shown.length : "") + "</p>" +
      shown.map(function (r) { return resHtml(r, words, false); }).join("");
  }

  /* слова запроса для подсветки (как в поиске, без однобуквенных) */
  function queryWords(q) {
    return normText(q.trim()).split(/\s+/).filter(function (w) { return w.length >= 2; }).map(stem);
  }

  function resHtml(r, words, inLift) {
    var who;
    if (!inLift) who = '<span class="who">' + esc(r.lift.name) + "</span>";
    else if (r.kind === "sec") who = '<span class="who">раздел</span>';
    else who = r.lift.codeGroups.length > 1 ? '<span class="who">' + esc(r.lift.codeGroups[r.gi].title.split(" (")[0]) + "</span>" : "";
    if (r.kind === "code") {
      return '<a class="res" href="#/l/' + r.lift.id + "/" + codeAnchor(r.gi, r.code) + '"><div class="top"><span class="c">' + esc(r.code) + "</span>" + who +
        '</div><div class="txt">' + highlight(r.text, words) + "</div></a>";
    }
    if (r.kind === "sec") {
      return '<a class="res" href="#/l/' + r.lift.id + "/s-" + r.sec.id + '"><div class="top"><b>' + esc(r.sec.title) + "</b>" + who +
        '</div><div class="txt">' + highlight(r.text, words) + "</div></a>";
    }
    return '<a class="res" href="#/l/' + r.lift.id + '"><div class="top"><b>' + esc(r.lift.name) + '</b><span class="who">система</span></div><div class="txt">' + esc(r.lift.board) + "</div></a>";
  }

  function renderLiftResults(l, q, box) {
    var res = search(q, l);
    var words = queryWords(q);
    var all = '<p class="res-count"><a href="#/" data-all="1">Искать во всех лифтах →</a></p>';
    if (!res.length) {
      box.innerHTML = '<p class="res-count">В ' + esc(l.name) + ' ничего не нашлось. Попробуйте код без пробелов или одно слово.</p>' + all;
      return;
    }
    box.innerHTML = '<p class="res-count">Найдено в ' + esc(l.name) + ": " + res.length + "</p>" +
      res.map(function (r) { return resHtml(r, words, true); }).join("") + all;
  }

  /* ---------- pages ---------- */
  function bindGroups() {
    app.querySelectorAll(".group-toggle").forEach(function (button) {
      button.addEventListener("click", function () {
        var open = button.getAttribute("aria-expanded") !== "true";
        var panel = document.getElementById(button.getAttribute("aria-controls"));
        button.setAttribute("aria-expanded", String(open));
        panel.classList.toggle("open", open);
        panel.inert = !open;
      });
    });
  }

  function renderNotes() {
    state.liftId = null;
    document.title = "Заметки";
    var saved = store("lift-notes") || "";
    app.innerHTML = bar('<a class="bar-btn" href="#/">' + ICON_BACK + "Лифты</a>", "Заметки") +
      '<main class="wrap notes-page"><section class="card notes-card"><h1>Заметки механика</h1>' +
      '<p class="subtitle">Записывайте ошибки приложения, неточности в расшифровках и пожелания. Текст сохраняется на этом устройстве.</p>' +
      '<textarea id="app-notes" class="notes-area" placeholder="Например:\n• Код 0301 расшифрован неточно\n• Не хватает модели...">' + esc(saved) + '</textarea>' +
      '<div class="notes-actions"><button type="button" class="save-profile" id="notes-copy">Скопировать</button><button type="button" class="notes-download" id="notes-download">Скачать заметки</button><span id="notes-status" class="profile-status"></span></div>' +
      '</section><div class="callout info">Чтобы я исправил эти ошибки в следующем обращении, скачайте заметки и приложите файл или вставьте его содержимое в чат.</div></main>';
    var area = document.getElementById("app-notes");
    var status = document.getElementById("notes-status");
    var save = function () { store("lift-notes", area.value); status.textContent = "Сохранено"; window.clearTimeout(area._statusTimer); area._statusTimer = window.setTimeout(function () { status.textContent = ""; }, 1400); };
    area.addEventListener("input", save);
    document.getElementById("notes-copy").addEventListener("click", function () {
      save();
      if (navigator.clipboard) navigator.clipboard.writeText(area.value).then(function () { status.textContent = "Скопировано"; });
    });
    document.getElementById("notes-download").addEventListener("click", function () {
      save();
      var link = document.createElement("a");
      link.href = URL.createObjectURL(new Blob([area.value], { type: "text/plain;charset=utf-8" }));
      link.download = "lift-notes.txt";
      link.click();
      URL.revokeObjectURL(link.href);
      status.textContent = "Файл подготовлен";
    });
    area.focus();
  }

  function renderHome() {
    state.liftId = null;
    document.title = "Лифты";
    var html = bar("", "") + '<main class="wrap">' +
      '<h1 class="large-title">Лифты</h1><p class="subtitle">Выберите оборудование или воспользуйтесь поиском по справочнику.</p>' +
      '<a class="notes-link" href="#/notes">📝 Заметки об ошибках приложения</a>' +
      '<div class="sticky-search"><label class="search">' + ICON_SEARCH +
      '<input id="q" type="search" placeholder="Код ошибки или слово" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" value="' + esc(state.query) + '">' +
      '<button class="clear" id="qClear" aria-label="Очистить"' + (state.query ? "" : " hidden") + '>✕</button></label></div>' +
      '<div id="results"></div><div id="homeList">';

    if (window.navigator.standalone === false) {
      html += '<div class="callout info"><b>Поставьте значок на экран.</b> Внизу Safari нажмите «Поделиться» (квадрат со стрелкой) → «На экран „Домой“». Потом один раз откройте значок с интернетом — дальше справочник работает и без связи.</div>';
    }

    GROUPS.forEach(function (g) {
      html += '<section class="station-group"><button type="button" class="group-toggle" aria-expanded="false" aria-controls="models-' + g.id + '"><svg class="group-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="' + g.icon + '"/></svg><span>' + esc(g.title) + '</span><small>' + g.ids.length + '</small></button><div class="group-panel" inert id="models-' + g.id + '">';
      if (!g.ids.length) {
        html += '<p class="res-count">' + esc(g.empty) + "</p></div></section>";
        return;
      }
      html += '<nav class="list">';
      g.ids.forEach(function (id) {
        var l = byId[id];
        if (!l) {
          html += '<p class="res-count">Карточка модели ещё не загружена. Обновите приложение с интернетом.</p>';
          return;
        }
        var b = BADGE[id] || l.name.split(" ")[0].slice(0, 4);
        html += '<a class="row" href="#/l/' + id + '"><span class="ico" aria-hidden="true"' + (b.length >= 4 ? ' style="font-size:.62rem"' : "") + ">" + esc(b) + '</span><span class="main"><span class="t">' +
          esc(l.name) + '</span><span class="s">' + esc(l.board) + "</span></span>" + CHEV + "</a>";
      });
      html += "</nav></div></section>";
    });

    html += "</div>" + footer() + "</main>";
    app.innerHTML = html;

    bindGroups();
    var q = document.getElementById("q");
    var clr = document.getElementById("qClear");
    q.addEventListener("input", function () {
      state.query = q.value;
      clr.hidden = !q.value;
      renderResults(q.value);
    });
    q.addEventListener("keydown", function (e) { if (e.key === "Enter") q.blur(); });
    clr.addEventListener("click", function (e) {
      e.preventDefault();
      q.value = ""; state.query = ""; clr.hidden = true; renderResults(""); q.focus();
    });
    document.getElementById("results").addEventListener("click", function (e) {
      if (e.target.closest("a.res")) state.findWords = queryWords(state.query);
    });
    if (state.query) renderResults(state.query);
    window.scrollTo(0, state.homeScroll || 0);
  }

  function mechanicSections(lift) {
    var symptoms = [
      ["Лифт не едет", "Оградите зону. Считайте код и журнал, проверьте режим, STOP и цепь безопасности. Затем проверьте двери и положение кабины. Не сбрасывайте ошибку до записи данных."],
      ["Двери не закрываются", "Проверьте препятствие, фотозавесу, индикацию замков и привод двери. Сравните состояние передней и задней двери. Не шунтируйте контакты дверей."],
      ["Кабина не видит этаж", "Запишите положение на дисплее. Проверьте зону двери, датчики позиционирования и последние события журнала. Не выполняйте обучающую поездку без документации этой версии."],
      ["Сработала цепь безопасности", "Проверьте STOP, крышу кабины, приямок, двери и концевики по схеме. Ищите причину по месту, а не повторяйте сброс."],
      ["Ошибка после пропадания питания", "Зафиксируйте код и время. Проверьте питание только по схеме и допуску, затем проверьте журнал восстановления."],
      ["Не работают вызовы", "Проверьте, затронуты ли все этажи или один. Сравните вызов из кабины и с этажа, состояние связи и входов. Запишите плату и адрес узла."]
    ];
    var symptomHtml = '<section class="card lift-group"><h2><button type="button" class="group-toggle" aria-expanded="false" aria-controls="panel-symptoms">Диагностика по симптому</button></h2><div class="group-panel" id="panel-symptoms" inert><div class="section-clip"><div class="section-content"><p>Выберите жалобу — точные коды и режимы берите из карточки ' + esc(lift.name) + '.</p>' + symptoms.map(function (s) { return '<details class="symptom"><summary>' + esc(s[0]) + '</summary><p>' + esc(s[1]) + '</p><p><b>Запишите:</b> код, фото индикации и результат каждой проверки.</p></details>'; }).join('') + '</div></div></div></section>';
    var checklist = '<section class="card lift-group"><h2><button type="button" class="group-toggle" aria-expanded="false" aria-controls="panel-mechanic">Общие вкладки механика</button></h2><div class="group-panel" id="panel-mechanic" inert><div class="section-clip"><div class="section-content">' +
      '<h3>Краткий паспорт</h3><ul><li><b>Система:</b> ' + esc(lift.name) + '</li><li><b>Плата/контроллер:</b> ' + esc(lift.board || "уточнить по маркировке") + '</li><li><b>Расположение:</b> ' + esc(lift.where || "уточнить на объекте") + '</li><li><b>Перед работой:</b> сверить маркировку, ревизию ПО и схему с фактическим лифтом.</li></ul>' +
      '<h3>Кнопки и органы управления</h3><ul><li>Откройте вкладку «Кнопки» именно этой системы.</li><li><b>ESC / Выход / CLEAR</b> обычно возвращает назад; <b>стрелки / UP / DOWN</b> листают меню.</li><li><b>OK / ENTER</b> подтверждает действие. Проверьте, не запускает ли пункт движение.</li><li>Не использовать сброс, запись параметров и специальные режимы без допуска.</li></ul>' +
      '<h3>Безопасность перед работой</h3><ul><li>Оградить опасную зону, предупредить пользователей, проверить STOP и отсутствие людей в шахте.</li><li>Не шунтировать замки, ловители, ограничитель скорости и концевики.</li><li>Работы под напряжением и испытания — только по допуску и инструкции конкретного лифта.</li></ul>' +
      '<h3>ТО и журнал объекта</h3><ul><li>Дата, дефект, работа, заменённая деталь и результат проверки.</li><li>Сохраняйте код и фотографию индикации до сброса.</li></ul>' +
      '</div></div></div></section>';
    var schindlerTimeline = "";
    if (/schindler/i.test(lift.brand || lift.name)) {
      schindlerTimeline = '<section class="card lift-group"><h2><button type="button" class="group-toggle" aria-expanded="false" aria-controls="panel-timeline">Хронология неисправностей Schindler</button></h2><div class="group-panel" id="panel-timeline" inert><div class="section-clip"><div class="section-content"><p>Введите события из журнала по одному на строку. Можно указать время: <code>14:32 0301</code> или <code>0301</code>. Сначала сохраните исходный журнал и не очищайте его.</p><label>Коды событий<textarea id="schindler-events" rows="7" placeholder="14:32 0301&#10;14:33 0316&#10;14:34 0401"></textarea></label><button type="button" class="save-profile" id="analyze-schindler">Построить хронологию</button><button type="button" class="clear-timeline" id="clear-schindler">Очистить хронологию</button><div id="schindler-analysis" class="analysis-result"></div></div></div></div></section>';
    }
    var identification = '<section class="card lift-group"><h2><button type="button" class="group-toggle" aria-expanded="false" aria-controls="panel-identification">Идентификация объекта</button></h2><div class="group-panel" id="panel-identification" inert><div class="section-clip"><div class="section-content"><p>Заполните один раз на телефоне. Данные сохраняются только в этом браузере.</p><form id="lift-profile"><label>Адрес/объект<input name="site" autocomplete="street-address" placeholder="Например: ул. Ленина, 10"></label><label>Номер лифта<input name="number" placeholder="Лифт №"></label><label>Маркировка платы или контроллера<input name="controller" placeholder="Перепишите с таблички"></label><label>Ревизия ПО<input name="software" placeholder="Если видна на экране"></label><label>Фото таблички или шкафа<input name="photo" type="file" accept="image/*" capture="environment"></label><img id="profile-photo" class="profile-photo" alt="Фото объекта" hidden><button class="save-profile" type="submit">Сохранить карточку</button><span id="profile-status" class="profile-status"></span></form></div></div></div></section>';
    var docs = window.DRIVE_LIBRARY ? '<section class="card lift-group"><h2><button type="button" class="group-toggle" aria-expanded="false" aria-controls="panel-library">Библиотека документации</button></h2><div class="group-panel" id="panel-library" inert><div class="section-clip"><div class="section-content"><p>Материалы сгруппированы по назначению. Сверяйте ревизию документа с вашим лифтом.</p>' + window.DRIVE_LIBRARY.map(function (g) { return '<h3>' + esc(g.group) + '</h3><ul>' + g.files.map(function (file) { return '<li>' + esc(file) + '</li>'; }).join('') + '</ul>'; }).join('') + '<p><a href="' + esc(window.DRIVE_FOLDER_URL) + '" target="_blank" rel="noopener">Открыть общую папку Drive →</a></p></div></div></div></section>' : '';
    return schindlerTimeline;
  }

  function renderLift(l) {
    state.liftId = l.id;
    document.title = l.name;
    var back = '<a class="bar-btn" href="#/">' + ICON_BACK + "Лифты</a>";
    var html = bar(back, l.name) + '<main class="wrap">' +
      '<div class="lift-head"><h1>' + esc(l.name) + "</h1><p>" + esc(l.board) + " · " + esc(l.where) + "</p></div>" +
      '<div class="lift-tools"><label class="search">' + ICON_SEARCH +
      '<input id="lq" type="search" placeholder="Найти в ' + esc(l.name.split(" (")[0]) + ': код или слово" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">' +
      '<button class="clear" id="lqClear" aria-label="Очистить" hidden>✕</button></label>' +
      '</div>' +
      '<div id="liftResults" hidden></div><div id="liftBody">' +
      '<div class="callout safety">Смотреть экран и журнал — безопасно. Сброс, настройку и особые режимы делает только электромеханик с допуском к этому лифту.</div>' +
      (l.note ? '<div class="callout info">' + esc(l.note) + "</div>" : "") +
      mechanicSections(l);

    function section(id, title, content, expanded) {
      return '<section class="card lift-group" id="' + id + '"><h2><button type="button" class="group-toggle" aria-expanded="' + Boolean(expanded) + '" aria-controls="panel-' + id + '">' +
        esc(title) + '</button></h2><div class="group-panel" id="panel-' + id + '"' + (expanded ? '' : ' inert') + '><div class="section-clip"><div class="section-content">' +
        content + '</div></div></div></section>';
    }
    l.sections.forEach(function (s) {
      if (isDriveSection(s)) return;
      html += section("s-" + s.id, s.title, s.html, (s.id === "display" && (l.id === "schindler5500" || l.id === "schindler-hydro")) || (l.sections.length === 1 && !l.codeGroups.length));
    });
    l.codeGroups.forEach(function (g, gi) {
      if (isDriveSection(g)) return;
      var rows = g.items.map(function (it) {
        return '<div class="code-row" id="' + codeAnchor(gi, it[0]) + '"><span class="c">' + esc(it[0]) + "</span><span>" + esc(it[1]) + "</span></div>";
      }).join("");
      html += section("g-" + gi, g.title, (g.note ? '<p class="group-note">' + esc(g.note) + "</p>" : "") +
        '<div class="codes" id="codes-' + gi + '">' + rows + "</div>");
    });
    var manuals = l.sources.filter(function (source) { return source.file; });
    if (manuals.length) {
      html += section("manuals", "Руководства", manuals.map(function (source) {
        return '<details class="manual"><summary>' + esc(source.t) + '</summary><div data-file="' + esc(source.file) + '"></div></details>';
      }).join(""));
    }
    var references = l.sources.filter(function (source) { return source.u; });
    if (references.length) {
      html += section("sources", "Источники", "<ul>" + references.map(function (s) {
        return '<li><a href="' + esc(s.u) + '" target="_blank" rel="noopener">' + esc(s.t) + "</a></li>";
      }).join("") + "</ul>");
    }
    app.innerHTML = html + "</div>" + footer() + "</main>";
    bindGroups();
    var profile = document.getElementById("lift-profile");
    if (profile) {
      var profileKey = "lift-profile-" + l.id;
      var savedProfile = null;
      try { savedProfile = JSON.parse(localStorage.getItem(profileKey) || "null"); } catch (e) {}
      if (savedProfile) Object.keys(savedProfile).forEach(function (key) { var field = profile.elements[key]; if (field && field.type !== "file") field.value = savedProfile[key] || ""; });
      var photo = document.getElementById("profile-photo");
      if (savedProfile && savedProfile.photo) { photo.src = savedProfile.photo; photo.hidden = false; }
      profile.elements.photo.addEventListener("change", function () {
        var file = profile.elements.photo.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () { photo.src = reader.result; photo.hidden = false; profile.dataset.photo = reader.result; };
        reader.readAsDataURL(file);
      });
      profile.addEventListener("submit", function (event) {
        event.preventDefault();
        var record = {};
        ["site", "number", "controller", "software"].forEach(function (key) { record[key] = profile.elements[key].value.trim(); });
        record.photo = profile.dataset.photo || (savedProfile && savedProfile.photo) || "";
        try { localStorage.setItem(profileKey, JSON.stringify(record)); savedProfile = record; document.getElementById("profile-status").textContent = "Сохранено на этом устройстве"; } catch (e) { document.getElementById("profile-status").textContent = "Не удалось сохранить фото: уменьшите размер файла"; }
      });
    }
    var timelineButton = document.getElementById("analyze-schindler");
    if (timelineButton) timelineButton.addEventListener("click", function () {
      var input = document.getElementById("schindler-events").value;
      var lines = input.split(/\n+/).map(function (line) { return line.trim(); }).filter(Boolean);
      var resultBox = document.getElementById("schindler-analysis");
      if (lines.length < 3 || lines.length > 20) {
        resultBox.innerHTML = '<h3>Нужно от 3 до 20 событий</h3><p>Сейчас введено: <b>' + lines.length + '</b>. Введите события журнала по одному на строку, например <code>14:32 0301</code>.</p>';
        return;
      }
      var events = lines.map(function (line, index) {
        var m = line.match(/^(?:(\d{1,2}:\d{2}(?::\d{2})?)\s+)?([A-Za-zА-Яа-я0-9][A-Za-zА-Яа-я0-9–-]*)/);
        return m ? { time: m[1] || ("Запись " + (index + 1)), code: m[2].toUpperCase(), index: index } : null;
      }).filter(Boolean);
      if (events.length < 3) {
        resultBox.innerHTML = '<h3>Не удалось распознать события</h3><p>Нужно минимум 3 строки с кодами, например <code>0301</code> или <code>14:32 0301</code>.</p>';
        return;
      }
      var known = {}, all = [];
      (l.codeGroups || []).forEach(function (g) { (g.items || []).forEach(function (item) { known[normCode(item[0]).toUpperCase()] = item[1]; }); });
      events.forEach(function (e) { e.description = known[normCode(e.code).toUpperCase()] || "Код не найден в выбранной карточке"; all.push(e); });
      var counts = {};
      events.forEach(function (e) { counts[e.code] = (counts[e.code] || 0) + 1; });
      var patterns = [
        { name: "Двери и замки", codes: /^(03|31|33|34|35|36|37)/, where: "двери кабины и шахты, замки, фотозавеса, привод дверей", base: 0 },
        { name: "Цепь безопасности и остановы", codes: /^(00?0?2|04?0?1|80|81|82|88|95)/, where: "STOP, цепь безопасности, концевики, приямок и крыша кабины", base: 0 },
        { name: "Связь плат / контроллера", codes: /^(00?3[678]|23|27|40)/, where: "питание плат, CAN/шина, разъёмы и связь контроллера", base: 0 },
        { name: "Позиционирование и датчики", codes: /^(02|04|05|06|07|09)/, where: "датчики положения, зона двери, энкодер и магнитные метки", base: 0 },
        { name: "Питание и восстановление", codes: /^(00?5|62|63|64|65|70|72|74|83)/, where: "питание, автоматы, аккумулятор и события после восстановления", base: 0 }
      ];
      patterns.forEach(function (p) { p.base = events.filter(function (e) { return p.codes.test(e.code); }).length; });
      var matched = patterns.filter(function (p) { return p.base > 0; }).sort(function (a, b) { return b.base - a.base; });
      var total = matched.reduce(function (sum, p) { return sum + p.base; }, 0);
      var firstCause = null;
      for (var ei = 0; ei < events.length && !firstCause; ei++) {
        firstCause = patterns.find(function (p) { return p.codes.test(events[ei].code); });
        if (firstCause) firstCause = { pattern: firstCause, event: events[ei] };
      }
      var html = '<h3>Результат</h3><p>Событий: <b>' + events.length + '</b>. Порядок строк сохранён как хронология. Вывод ориентировочный — это не диагноз и не замена руководству.</p>';
      html += '<ol class="timeline">' + all.map(function (e) { return '<li><b>' + esc(e.time) + '</b> <code>' + esc(e.code) + '</code> — ' + esc(e.description) + '</li>'; }).join('') + '</ol>';
      if (firstCause) html += '<div class="callout info"><b>Возможное первичное событие:</b> ' + esc(firstCause.event.code) + ' (' + esc(firstCause.event.time) + '). Сначала проверьте: ' + esc(firstCause.pattern.where) + '.</div>';
      if (!matched.length) {
        html += '<div class="callout info"><b>Группа не определена.</b> Коды не попали в известные диапазоны этой карточки. Ищите полную расшифровку в журнале Schindler и сверяйте ревизию платы.</div>';
      } else {
        html += '<h3>Где искать в первую очередь</h3><ol class="diagnosis">' + matched.map(function (p) {
          return '<li><b>' + esc(p.name) + '</b> — ' + Math.round(p.base / total * 100) + '% событий (' + p.base + ').<br><span>' + esc(p.where) + '.</span></li>';
        }).join('') + '</ol>';
      }
      var repeated = Object.keys(counts).filter(function (code) { return counts[code] > 1; });
      if (repeated.length) html += '<p class="tip"><b>Повторяются:</b> ' + repeated.map(function (code) { return '<code>' + esc(code) + '</code> × ' + counts[code]; }).join(', ') + '. Ищите первичное событие до повторов.</p>';
      html += '<p class="callout safety">Не сбрасывайте ошибки и не шунтируйте цепи только по этому расчёту. Сначала сохраните журнал, фото индикации и состояние лифта, затем проверяйте причину по официальному руководству конкретной ревизии.</p>';
      resultBox.innerHTML = html;
      try { localStorage.setItem("schindler-timeline-" + l.id, input); } catch (e) {}
    });
    var timelineInput = document.getElementById("schindler-events");
    if (timelineInput) { try { timelineInput.value = localStorage.getItem("schindler-timeline-" + l.id) || ""; } catch (e) {} }
    var clearTimelineButton = document.getElementById("clear-schindler");
    if (clearTimelineButton) clearTimelineButton.addEventListener("click", function () {
      var timelineInput = document.getElementById("schindler-events");
      var resultBox = document.getElementById("schindler-analysis");
      if (timelineInput) timelineInput.value = "";
      if (resultBox) resultBox.innerHTML = "";
      try { localStorage.removeItem("schindler-timeline-" + l.id); } catch (e) {}
    });
    var picker = document.getElementById("model-choice");
    if (picker) picker.addEventListener("change", function () { location.hash = "/l/" + picker.value; });
    app.querySelectorAll(".manual").forEach(function (entry) {
      entry.addEventListener("toggle", function () {
        var box = entry.querySelector("[data-file]");
        if (!entry.open || box.firstChild) return;
        var frame = document.createElement("iframe");
        frame.title = entry.querySelector("summary").textContent;
        frame.src = "reader.html#" + box.dataset.file;
        box.appendChild(frame);
      });
    });

    /* поиск внутри лифта: результаты вместо содержимого, нажатие — переход к месту */
    var lq = document.getElementById("lq");
    var lclr = document.getElementById("lqClear");
    var body = document.getElementById("liftBody");
    var rbox = document.getElementById("liftResults");
    function showBody() {
      rbox.hidden = true; rbox.innerHTML = ""; body.hidden = false;
    }
    lq.addEventListener("input", function () {
      var v = lq.value;
      lclr.hidden = !v;
      if (!v.trim()) { showBody(); window.scrollTo(0, state.liftScroll || 0); return; }
      if (!body.hidden) { state.liftScroll = window.scrollY; body.hidden = true; rbox.hidden = false; window.scrollTo(0, 0); }
      renderLiftResults(l, v, rbox);
    });
    lq.addEventListener("keydown", function (e) { if (e.key === "Enter") lq.blur(); });
    lclr.addEventListener("click", function (e) {
      e.preventDefault();
      lq.value = ""; lclr.hidden = true; showBody(); window.scrollTo(0, state.liftScroll || 0); lq.focus();
    });
    rbox.addEventListener("click", function (e) {
      if (e.target.closest("[data-all]")) { state.query = lq.value; return; }
      if (!e.target.closest("a.res")) return;
      state.findWords = queryWords(lq.value);
      lq.value = ""; lclr.hidden = true; lq.blur();
      showBody();
    });
    window.scrollTo(0, 0);
  }

  /* подсветка найденных слов внутри раздела */
  function clearFind() {
    Array.prototype.forEach.call(app.querySelectorAll("mark.find"), function (m) {
      var p = m.parentNode;
      p.replaceChild(document.createTextNode(m.textContent), m);
      p.normalize();
    });
  }
  function markFind(root, words) {
    var re = new RegExp(words.map(function (w) { return reEsc(w).replace(/е/g, "[её]"); }).join("|"), "gi");
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var nodes = [], first = null;
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (n) {
      var t = n.nodeValue, m, last = 0;
      re.lastIndex = 0;
      if (!re.test(t)) return;
      re.lastIndex = 0;
      var frag = document.createDocumentFragment();
      while ((m = re.exec(t))) {
        if (!m[0]) { re.lastIndex++; continue; }
        frag.appendChild(document.createTextNode(t.slice(last, m.index)));
        var mk = document.createElement("mark");
        mk.className = "find"; mk.textContent = m[0];
        frag.appendChild(mk);
        if (!first) first = mk;
        last = m.index + m[0].length;
      }
      frag.appendChild(document.createTextNode(t.slice(last)));
      n.parentNode.replaceChild(frag, n);
    });
    return first;
  }

  function goAnchor(anchor) {
    Array.prototype.forEach.call(app.querySelectorAll(".code-row.hit"), function (el) { el.classList.remove("hit"); });
    clearFind();
    var words = state.findWords;
    state.findWords = null;
    if (!anchor) return;
    var el = document.getElementById(anchor);
    if (!el) return;
    var group = el.closest(".lift-group");
    if (group) {
      var button = group.querySelector(".group-toggle");
      var panel = document.getElementById(button.getAttribute("aria-controls"));
      panel.style.transition = "none";
      button.setAttribute("aria-expanded", "true");
      panel.classList.add("open");
      panel.inert = false;
      panel.getBoundingClientRect();
      panel.style.transition = "";
    }
    var target = el, block = "start";
    if (el.classList.contains("code-row")) { el.classList.add("hit"); block = "center"; }
    else if (words && words.length) {
      var f = markFind(el, words);
      if (f) { target = f; block = "center"; }
    }
    requestAnimationFrame(function () { target.scrollIntoView({ block: block }); });
  }

  /* ---------- router ---------- */
  function route(force) {
    var h = decodeURIComponent(location.hash.replace(/^#\/?/, ""));
    var m = h.match(/^l\/([^/]+)(?:\/(.+))?$/);
    if (h === "notes") {
      renderNotes();
    } else if (h === "schindler") {
      state.liftId = null;
      document.title = "Schindler";
      app.innerHTML = bar('<a class="bar-btn" href="#/">' + ICON_BACK + 'Лифты</a>', "Schindler") +
        '<main class="wrap"><h1>Schindler</h1><h2>Выберите серию лифта</h2><nav class="list">' +
        families[0].map(function (id) {
          var item = byId[id];
          return '<a class="row" href="#/l/' + id + '"><span class="main"><span class="t">' + esc(item.name) + '</span><span class="s">' + esc(item.board) + '</span></span>' + CHEV + '</a>';
        }).join("") + '</nav></main>';
      window.scrollTo(0, 0);
    } else if (m && byId[m[1]]) {
      var anchor = m[2] ? (m[2].indexOf("c-") === 0 ? "c-" + m[2].slice(2).replace(/^(\d+)-(.*)$/, function (_, g, c) { return g + "-" + encodeURIComponent(c); }) : m[2]) : "";
      if (state.liftId !== m[1]) {
        if (state.liftId === null) state.homeScroll = window.scrollY;
        renderLift(byId[m[1]]);
      }
      goAnchor(anchor);
    } else {
      if (state.liftId !== null || !document.getElementById("q")) renderHome();
    }
    bindSize();
  }

  function bindSize() {
    var b = document.getElementById("sizeBtn");
    if (b && !b._bound) {
      b._bound = true;
      b.addEventListener("click", function () {
        var big = document.documentElement.classList.toggle("big");
        store("lift-big", big ? "1" : "0");
      });
    }
  }

  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href^=\"#\"]");
    if (a && a.getAttribute("href") === location.hash) { e.preventDefault(); route(true); }
  });
  if (store("lift-big") === "1") document.documentElement.classList.add("big");
  window.addEventListener("hashchange", route);
  route();

  /* ---------- modal для кодов ошибок ---------- */
  var modal = createModal();
  document.body.appendChild(modal);

  /* обработка клика на код ошибки (.code-row) */
  document.addEventListener("click", function (e) {
    var codeRow = e.target.closest && e.target.closest(".code-row");
    if (!codeRow) return;
    var codeEl = codeRow.querySelector(".c");
    if (!codeEl) return;
    var codeText = codeEl.textContent.trim();
    var codeDescSpan = codeRow.querySelector("span:last-child");
    var codeDesc = codeDescSpan ? codeDescSpan.textContent.trim() : "";

    var content = document.getElementById("modalContent");
    var title = document.getElementById("modalTitle");
    title.textContent = byId[state.liftId].name + " · " + codeText;

    /* основное описание + доп. детали из CODE_DETAILS */
    var html = '<div class="code-modal-header">' +
      '<span class="code-modal-code">' + esc(codeText) + '</span>' +
      '</div>' +
      '<div class="code-modal-section">' +
      '<h3>Расшифровка</h3>' +
      '<p>' + esc(codeDesc) + '</p>' +
      '</div>';

    /* расширенные данные из PDF (если загружены) */
    var detailTable = state.liftId === "schindler3300" ? window.CODE_DETAILS : byId[state.liftId].codeDetails;
    var details = detailTable && detailTable[codeText];
    if (details) {
      if (details.causes && details.causes.length) {
        html += '<div class="code-modal-section"><h3>Причины</h3><ul>' +
          details.causes.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join("") +
          '</ul></div>';
      }
      if (details.checks) {
        html += '<div class="code-modal-section"><h3>Что проверить</h3><ul>' +
          details.checks.map(function (check) { return '<li>' + esc(check) + '</li>'; }).join("") + '</ul></div>';
      }
      if (details.actions && details.actions.length) {
        html += '<div class="code-modal-section"><h3>Действия для устранения</h3><ul>' +
          details.actions.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join("") +
          '</ul></div>';
      }
    }

    content.innerHTML = html;
    modal.classList.add("open");
    modal.scrollTop = 0;
  });

  /* закрытие модала по нажатию на кнопку или overlay */
  document.getElementById("modalClose").addEventListener("click", function (e) {
    e.preventDefault();
    modal.classList.remove("open");
  });
  modal.addEventListener("click", function (e) {
    if (e.target === modal) {
      modal.classList.remove("open");
    }
  });

  /* ---------- offline ---------- */
  function setOffline() {
    state.offline = true;
    var st = document.querySelector(".foot .status");
    if (st) { st.className = "status ready"; st.textContent = "✓ Сохранено — работает без интернета"; }
  }
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").then(function () {
      return navigator.serviceWorker.ready;
    }).then(setOffline).catch(function () {
      var st = document.querySelector(".foot .status");
      if (st) st.textContent = "Без интернета пока не работает: откройте с интернетом ещё раз";
    });
  }
})();
