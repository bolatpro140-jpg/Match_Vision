(() => {
  const teams = window.MatchVisionData.teams;
  let matches = window.MatchVisionStorage.getMatches();
  let sortDesc = true;
  let lastFocus = null;
  const $ = (s) => document.querySelector(s);
  const esc = (v) => String(v).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const teamById = (id) => teams.find(t => t.id === id);
  const teamName = (id) => teamById(id)?.name || "Неизвестная команда";
  const formatDate = (d) => new Date(`${d}T12:00:00`).toLocaleDateString("ru-RU", {day:"2-digit", month:"short", year:"numeric"});
  const sortedMatches = (desc = true) => [...matches].sort((a, b) => desc ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date));
  const outcome = (m) => m.homeGoals > m.awayGoals ? "home" : m.homeGoals < m.awayGoals ? "away" : "draw";
  const LABEL = {W:"В", D:"Н", L:"П"};

  function resultFor(m, id) {
    const home = m.homeTeam === id;
    const scored = home ? m.homeGoals : m.awayGoals, conceded = home ? m.awayGoals : m.homeGoals;
    return {scored, conceded, result: scored > conceded ? "W" : scored === conceded ? "D" : "L"};
  }
  function statsFor(id) {
    const played = matches.filter(m => m.homeTeam === id || m.awayTeam === id);
    const s = {played: played.length, wins:0, draws:0, losses:0, for:0, against:0};
    played.forEach(m => {
      const r = resultFor(m, id); s.for += r.scored; s.against += r.conceded;
      if (r.result === "W") s.wins++; else if (r.result === "D") s.draws++; else s.losses++;
    });
    s.points = s.wins * 3 + s.draws; s.diff = s.for - s.against;
    s.rate = s.played ? Math.round(s.wins / s.played * 100) : 0;
    return s;
  }
  function toast(msg) {
    const n = $("#toast"); n.textContent = msg; n.classList.remove("hidden");
    clearTimeout(toast.t); toast.t = setTimeout(() => n.classList.add("hidden"), 2600);
  }
  const teamLink = (id) => `<button type="button" class="team-link" data-team="${id}">${esc(teamName(id))}</button>`;

  function renderStats() {
    const goals = matches.reduce((s, m) => s + m.homeGoals + m.awayGoals, 0);
    const cards = [
      ["Всего матчей", matches.length, "В локальной базе", "◷"],
      ["Команд", teams.length, "В клубном справочнике", "♧"],
      ["Забито голов", goals, "Суммарно в матчах", "⚽"],
      ["Голов за матч", matches.length ? (goals / matches.length).toFixed(1) : "0.0", "Средняя результативность", "↗"]
    ];
    $("#statsGrid").innerHTML = cards.map(([l, v, f, i]) => `<article class="stat-card"><div class="stat-top"><span>${l}</span><span class="stat-icon">${i}</span></div><div class="stat-value">${v}</div><div class="stat-foot"><span class="stat-accent">●</span> ${f}</div></article>`).join("");
    const totals = teams.map(t => ({id:t.id, name:t.name, goals:statsFor(t.id).for})).sort((a, b) => b.goals - a.goals).slice(0, 5);
    const max = Math.max(1, ...totals.map(t => t.goals));
    $("#scoringChart").innerHTML = totals.map(t => `<div class="bar-row"><button type="button" class="bar-name team-link" data-team="${t.id}">${esc(t.name)}</button><div class="bar-track"><div class="bar-fill" style="width:${t.goals / max * 100}%"></div></div><b class="bar-value">${t.goals}</b></div>`).join("");
    $("#recentMatches").innerHTML = sortedMatches().slice(0, 4).map(m => `<div class="recent-item"><div><div class="recent-teams">${esc(teamName(m.homeTeam))} — ${esc(teamName(m.awayTeam))}</div><div class="recent-meta">${esc(m.tournament)} · ${formatDate(m.date)}</div></div><div class="recent-score">${m.homeGoals}:${m.awayGoals}</div></div>`).join("") || '<p class="recent-meta">Матчи ещё не добавлены.</p>';
    $("#insightText").textContent = matches.length ? `В базе ${matches.length} матчей. Самая результативная команда — ${totals[0].name} (${totals[0].goals} голов). Нажмите на команду, чтобы открыть её профиль.` : "Добавьте первый матч, чтобы увидеть аналитическую сводку.";
  }

  function renderMatches() {
    const q = $("#matchSearch").value.trim().toLowerCase(), team = $("#teamFilter").value, tour = $("#tournamentFilter").value, res = $("#resultFilter").value;
    const list = sortedMatches(sortDesc).filter(m =>
      (!q || `${teamName(m.homeTeam)} ${teamName(m.awayTeam)} ${m.tournament}`.toLowerCase().includes(q)) &&
      (!team || m.homeTeam === team || m.awayTeam === team) && (!tour || m.tournament === tour) && (!res || outcome(m) === res));
    const names = {home:"Победа хозяев", draw:"Ничья", away:"Победа гостей"};
    $("#matchesTable").innerHTML = list.map(m => {
      const o = outcome(m);
      return `<tr><td>${formatDate(m.date)}</td><td>${esc(m.tournament)}</td><td class="match-teams${o === "home" ? " home-win" : o === "away" ? " away-win" : ""}">${teamLink(m.homeTeam)} <span class="vs">vs</span> ${teamLink(m.awayTeam)}</td><td><span class="score-chip">${m.homeGoals} : ${m.awayGoals}</span></td><td><span class="result-badge ${o}">${names[o]}</span></td><td><button class="row-action" data-delete="${m.id}" title="Удалить матч" aria-label="Удалить матч">×</button></td></tr>`;
    }).join("");
    $("#matchesEmpty").classList.toggle("hidden", list.length > 0);
    const goals = list.reduce((s, m) => s + m.homeGoals + m.awayGoals, 0);
    $("#matchesMeta").innerHTML = `Показано <b>${list.length}</b> из ${matches.length} · голов: <b>${goals}</b>${list.length ? ` · в среднем ${(goals / list.length).toFixed(1)} за матч` : ""}`;
    $("#sortArrow").textContent = sortDesc ? "↓" : "↑";
  }

  function populateSelects() {
    const keep = {}; ["#teamFilter", "#compareA", "#compareB", "#homeTeam", "#awayTeam", "#tournamentFilter"].forEach(s => keep[s] = $(s).value);
    const options = teams.map(t => `<option value="${t.id}">${t.name}</option>`).join("");
    ["#teamFilter", "#compareA", "#compareB", "#homeTeam", "#awayTeam"].forEach(s => { $(s).innerHTML = (s === "#teamFilter" ? '<option value="">Все команды</option>' : "") + options; });
    const tours = [...new Set(matches.map(m => m.tournament))].sort();
    $("#tournamentFilter").innerHTML = '<option value="">Все турниры</option>' + tours.map(t => `<option value="${esc(t)}">${esc(t)}</option>`).join("");
    Object.entries(keep).forEach(([s, v]) => { if (v && [...$(s).options].some(o => o.value === v)) $(s).value = v; });
    if (!keep["#compareB"]) $("#compareB").value = "barca";
    if (!keep["#awayTeam"]) $("#awayTeam").value = "barca";
  }

  function renderTeams() {
    $("#teamGrid").innerHTML = teams.map(t => {
      const s = statsFor(t.id);
      return `<article class="team-card" tabindex="0" role="button" data-team="${t.id}" aria-label="Открыть профиль: ${t.name}"><div class="team-card-top"><div class="team-crest">${t.short}</div><div><h3>${t.name}</h3><small>${t.league} · ${t.country}</small></div></div><div class="team-metrics"><div><span>МАТЧИ</span><b>${s.played}</b></div><div><span>ПОБЕДЫ</span><b>${s.wins}</b></div><div><span>ГОЛЫ</span><b>${s.for}</b></div></div><div class="team-more">Подробнее →</div></article>`;
    }).join("");
  }

  function renderComparison() {
    const a = $("#compareA").value, b = $("#compareB").value, box = $("#comparisonResult");
    if (a === b) { box.innerHTML = '<div class="panel empty-state">Выберите две разные команды для сравнения.</div>'; return; }
    const sa = statsFor(a), sb = statsFor(b);
    const metrics = [["Матчи","played",0],["Победы","wins",1],["Ничьи","draws",0],["Поражения","losses",-1],["Забито","for",1],["Пропущено","against",-1],["Разница мячей","diff",1],["Очки","points",1]];
    const cls = (x, y, d) => d && x !== y && (d === 1 ? x > y : x < y) ? "winner" : "";
    const rows = metrics.map(([l, k, d]) => `<div class="vs-row"><b class="${cls(sa[k], sb[k], d)}">${sa[k]}</b><span>${l}</span><b class="${cls(sb[k], sa[k], d)}">${sb[k]}</b></div>`).join("");
    const h2h = matches.filter(m => (m.homeTeam === a && m.awayTeam === b) || (m.homeTeam === b && m.awayTeam === a));
    let wa = 0, wb = 0, dr = 0; h2h.forEach(m => { const r = resultFor(m, a).result; r === "W" ? wa++ : r === "L" ? wb++ : dr++; });
    box.innerHTML = `<div class="panel vs-panel"><div class="vs-head"><h3>${teamLink(a)}</h3><span></span><h3>${teamLink(b)}</h3></div>${rows}</div><div class="panel h2h"><b>Личные встречи:</b> ${h2h.length ? `${h2h.length} матч. — ${esc(teamName(a))}: ${wa} поб., ничьих: ${dr}, ${esc(teamName(b))}: ${wb} поб.` : "в базе пока нет игр между этими командами."}<small>Зелёным выделено лучшее значение. Данные демонстрационные.</small></div>`;
  }

  function openTeam(id) {
    const t = teamById(id); if (!t) return;
    const s = statsFor(id), list = sortedMatches().filter(m => m.homeTeam === id || m.awayTeam === id);
    const form = list.slice(0, 5).map(m => { const r = resultFor(m, id).result; return `<span class="form-dot ${r}" title="${esc(teamName(m.homeTeam))} ${m.homeGoals}:${m.awayGoals} ${esc(teamName(m.awayTeam))}">${LABEL[r]}</span>`; }).join("") || '<span class="muted">нет матчей</span>';
    const facts = [["Город", t.city], ["Основан", t.founded], ["Стадион", t.stadium], ["Вместимость", `≈ ${t.capacity.toLocaleString("ru-RU")}`], ["Прозвище", t.nickname], ["Лига", t.league]];
    const figs = [["Матчи", s.played], ["Победы", s.wins], ["Ничьи", s.draws], ["Поражения", s.losses], ["Забито", s.for], ["Пропущено", s.against], ["Разница", (s.diff > 0 ? "+" : "") + s.diff], ["Очки", s.points]];
    const recent = list.slice(0, 6).map(m => { const home = m.homeTeam === id, r = resultFor(m, id), opp = home ? m.awayTeam : m.homeTeam;
      return `<li><span class="form-dot ${r.result}">${LABEL[r.result]}</span><div><b>${home ? "дома" : "в гостях"} · ${teamLink(opp)}</b><small>${esc(m.tournament)} · ${formatDate(m.date)}</small></div><strong>${m.homeGoals}:${m.awayGoals}</strong></li>`; }).join("") || '<li class="muted">Матчей этой команды пока нет.</li>';
    $("#modalCard").innerHTML = `<button type="button" class="modal-close" id="modalClose" aria-label="Закрыть">×</button>
      <div class="modal-head"><div class="team-crest big">${t.short}</div><div><h2 id="modalTitle">${t.name}</h2><p>${t.league} · ${t.country}</p></div></div>
      <div class="modal-section"><h4>О клубе</h4><div class="facts">${facts.map(([k, v]) => `<div><span>${k}</span><b>${esc(v)}</b></div>`).join("")}</div></div>
      <div class="modal-section"><h4>Статистика в базе <small>· процент побед ${s.rate}%</small></h4><div class="figs">${figs.map(([k, v]) => `<div><b>${v}</b><span>${k}</span></div>`).join("")}</div><div class="win-track"><div style="width:${s.rate}%"></div></div></div>
      <div class="modal-section"><h4>Форма (последние 5)</h4><div class="form-row">${form}</div></div>
      <div class="modal-section"><h4>Последние матчи</h4><ul class="recent-modal">${recent}</ul></div>
      <div class="modal-actions"><button type="button" class="secondary-button" data-filter-team="${id}">Все матчи клуба</button><button type="button" class="primary-button" data-compare="${id}">Сравнить с другой командой</button></div>
      <p class="demo-hint">Статистика посчитана по демонстрационным матчам проекта; справочные данные приблизительные.</p>`;
    lastFocus = document.activeElement;
    $("#teamModal").classList.remove("hidden"); document.body.style.overflow = "hidden"; $("#modalClose").focus();
  }
  function closeModal() {
    if ($("#teamModal").classList.contains("hidden")) return;
    $("#teamModal").classList.add("hidden"); document.body.style.overflow = "";
    lastFocus?.focus?.();
  }

  function navigate(page) {
    closeModal();
    document.querySelectorAll(".page").forEach(p => p.classList.add("hidden"));
    $(`#page-${page}`).classList.remove("hidden");
    document.querySelectorAll(".nav-link").forEach(n => n.classList.toggle("active", n.dataset.page === page));
    $("#pageName").textContent = {overview:"Обзор", matches:"Матчи", compare:"Сравнение команд", teams:"Команды", manage:"Управление"}[page] || "Обзор";
    if (page === "overview") renderStats(); if (page === "matches") renderMatches(); if (page === "teams") renderTeams(); if (page === "compare") renderComparison();
  }

  document.querySelectorAll(".nav-link").forEach(b => b.addEventListener("click", () => navigate(b.dataset.page)));
  document.querySelectorAll("[data-go]").forEach(b => b.addEventListener("click", () => navigate(b.dataset.go)));
  ["#matchSearch", "#teamFilter", "#tournamentFilter", "#resultFilter"].forEach(s => $(s).addEventListener(s === "#matchSearch" ? "input" : "change", renderMatches));
  $("#resetFilters").addEventListener("click", () => { ["#matchSearch", "#teamFilter", "#tournamentFilter", "#resultFilter"].forEach(s => $(s).value = ""); renderMatches(); });
  $("#sortDate").addEventListener("click", () => { sortDesc = !sortDesc; renderMatches(); });
  $("#compareA").addEventListener("change", renderComparison); $("#compareB").addEventListener("change", renderComparison);

  // Открытие профиля команды: карточки, ссылки в таблице, диаграмме и сравнении
  document.addEventListener("click", e => {
    const t = e.target.closest("[data-team]");
    if (t && !e.target.closest("#modalCard .modal-close")) { openTeam(t.dataset.team); return; }
  });
  $("#teamGrid").addEventListener("keydown", e => { const c = e.target.closest("[data-team]"); if (c && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openTeam(c.dataset.team); } });
  $("#teamModal").addEventListener("click", e => {
    if (e.target.id === "teamModal" || e.target.closest("#modalClose")) return closeModal();
    const f = e.target.closest("[data-filter-team]"), c = e.target.closest("[data-compare]");
    if (f) { const id = f.dataset.filterTeam; navigate("matches"); $("#teamFilter").value = id; renderMatches(); }
    if (c) { const id = c.dataset.compare; navigate("compare"); $("#compareA").value = id; if ($("#compareB").value === id) $("#compareB").value = teams.find(x => x.id !== id).id; renderComparison(); }
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });

  $("#matchesTable").addEventListener("click", e => {
    const b = e.target.closest("[data-delete]"); if (!b) return;
    const m = matches.find(x => x.id === b.dataset.delete); if (!m) return;
    if (!confirm(`Удалить матч ${teamName(m.homeTeam)} — ${teamName(m.awayTeam)}?`)) return;
    matches = matches.filter(x => x.id !== m.id); window.MatchVisionStorage.saveMatches(matches); populateSelects(); renderMatches(); renderStats(); toast("Матч удалён");
  });
  $("#resetData").addEventListener("click", () => {
    if (!confirm("Заменить все записи исходным демо-набором?")) return;
    window.MatchVisionStorage.resetMatches(); matches = window.MatchVisionStorage.getMatches();
    populateSelects(); renderStats(); renderMatches(); renderTeams(); renderComparison(); toast("Демо-данные восстановлены");
  });

  $("#matchForm").addEventListener("submit", e => {
    e.preventDefault(); const form = e.currentTarget, d = new FormData(form);
    const date = d.get("date"), tournament = d.get("tournament").trim(), home = d.get("homeTeam"), away = d.get("awayTeam");
    const hg = Number(d.get("homeGoals")), ag = Number(d.get("awayGoals")); let error = "";
    if (!date || !tournament || !home || !away || d.get("homeGoals") === "" || d.get("awayGoals") === "") error = "Заполните все обязательные поля.";
    else if (home === away) error = "Выберите две разные команды.";
    else if (!Number.isInteger(hg) || !Number.isInteger(ag) || hg < 0 || ag < 0 || hg > 30 || ag > 30) error = "Голы должны быть целыми числами от 0 до 30.";
    else if (new Date(`${date}T00:00:00`) > new Date()) error = "Дата матча не может быть в будущем.";
    $("#formError").textContent = error; $("#formError").classList.toggle("hidden", !error); if (error) return;
    matches.push({id:`m${Date.now()}`, date, tournament, homeTeam:home, awayTeam:away, homeGoals:hg, awayGoals:ag});
    if (!window.MatchVisionStorage.saveMatches(matches)) { matches.pop(); $("#formError").textContent = "Не удалось сохранить данные. Проверьте настройки браузера."; $("#formError").classList.remove("hidden"); return; }
    form.reset(); $("#formError").classList.add("hidden"); populateSelects(); renderStats(); toast("Матч успешно сохранён"); navigate("matches");
  });

  const now = new Date();
  $("#todayLabel").textContent = now.toLocaleDateString("ru-RU", {day:"numeric", month:"long", year:"numeric"});
  $("#matchDate").max = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  populateSelects(); renderStats(); renderMatches(); renderTeams(); renderComparison();
})();
