(() => {
  const teams = window.MatchVisionData.teams;
  let matches = window.MatchVisionStorage.getMatches();
  const $ = (selector) => document.querySelector(selector);
  const teamById = (id) => teams.find(team => team.id === id);
  const teamName = (id) => teamById(id)?.name || "Неизвестная команда";
  const formatDate = (date) => new Date(`${date}T12:00:00`).toLocaleDateString("ru-RU",{day:"2-digit",month:"short",year:"numeric"});
  const sortedMatches = () => [...matches].sort((a,b) => b.date.localeCompare(a.date));
  const resultFor = (match, teamId) => {
    const isHome = match.homeTeam === teamId;
    const scored = isHome ? match.homeGoals : match.awayGoals;
    const conceded = isHome ? match.awayGoals : match.homeGoals;
    return {scored,conceded,result:scored>conceded?"W":scored===conceded?"D":"L"};
  };
  function statsFor(teamId) {
    const played = matches.filter(m => m.homeTeam===teamId || m.awayTeam===teamId);
    const stats = {played:played.length,wins:0,draws:0,losses:0,for:0,against:0};
    played.forEach(m => {
      const r=resultFor(m,teamId); stats.for+=r.scored; stats.against+=r.conceded;
      if(r.result==="W")stats.wins++; else if(r.result==="D")stats.draws++; else stats.losses++;
    });
    return stats;
  }
  function toast(message) {
    const node=$("#toast"); node.textContent=message; node.classList.remove("hidden");
    clearTimeout(toast.timer); toast.timer=setTimeout(()=>node.classList.add("hidden"),2600);
  }
  function renderStats() {
    const goals=matches.reduce((sum,m)=>sum+m.homeGoals+m.awayGoals,0);
    const cards=[
      ["Всего матчей",matches.length,"В локальной базе","◷"],
      ["Команд",teams.length,"В клубном справочнике","♧"],
      ["Забито голов",goals,"Суммарно в матчах","⚽"],
      ["Голов за матч",matches.length?(goals/matches.length).toFixed(1):"0.0","Средняя результативность","↗"]
    ];
    $("#statsGrid").innerHTML=cards.map(([label,value,foot,icon])=>`<article class="stat-card"><div class="stat-top"><span>${label}</span><span class="stat-icon">${icon}</span></div><div class="stat-value">${value}</div><div class="stat-foot"><span class="stat-accent">●</span> ${foot}</div></article>`).join("");
    const totals=teams.map(t=>({name:t.name,goals:statsFor(t.id).for})).sort((a,b)=>b.goals-a.goals).slice(0,5);
    const max=Math.max(1,...totals.map(t=>t.goals));
    $("#scoringChart").innerHTML=totals.map(t=>`<div class="bar-row"><span class="bar-name">${t.name}</span><div class="bar-track"><div class="bar-fill" style="width:${t.goals/max*100}%"></div></div><b class="bar-value">${t.goals}</b></div>`).join("") || '<p class="recent-meta">Пока нет данных.</p>';
    $("#recentMatches").innerHTML=sortedMatches().slice(0,4).map(m=>`<div class="recent-item"><div><div class="recent-teams">${teamName(m.homeTeam)} — ${teamName(m.awayTeam)}</div><div class="recent-meta">${m.tournament} · ${formatDate(m.date)}</div></div><div class="recent-score">${m.homeGoals}:${m.awayGoals}</div></div>`).join("") || '<p class="recent-meta">Матчи ещё не добавлены.</p>';
    $("#insightText").textContent=matches.length?`В базе ${matches.length} матчей. Самая результативная команда в демо-наборе — ${totals[0]?.name || "пока не определена"}.`:"Добавьте первый матч, чтобы увидеть аналитическую сводку.";
  }
  function renderMatches() {
    const query=$("#matchSearch").value.trim().toLowerCase(), team=$("#teamFilter").value, tournament=$("#tournamentFilter").value;
    const filtered=sortedMatches().filter(m=>(!query||`${teamName(m.homeTeam)} ${teamName(m.awayTeam)} ${m.tournament}`.toLowerCase().includes(query))&&(!team||m.homeTeam===team||m.awayTeam===team)&&(!tournament||m.tournament===tournament));
    $("#matchesTable").innerHTML=filtered.map(m=>`<tr><td>${formatDate(m.date)}</td><td>${m.tournament}</td><td class="match-teams">${teamName(m.homeTeam)} <span style="color:#647784">vs</span> ${teamName(m.awayTeam)}</td><td><span class="score-chip">${m.homeGoals} : ${m.awayGoals}</span></td><td><span class="demo-status">● Демо-запись</span></td><td><button class="row-action" data-delete="${m.id}" title="Удалить матч" aria-label="Удалить матч">×</button></td></tr>`).join("");
    $("#matchesEmpty").classList.toggle("hidden",filtered.length>0);
  }
  function populateSelects() {
    const options=teams.map(t=>`<option value="${t.id}">${t.name}</option>`).join("");
    ["#teamFilter","#compareA","#compareB","#homeTeam","#awayTeam"].forEach(sel=>{const el=$(sel);if(el)el.innerHTML=(sel==="#teamFilter"?'<option value="">Все команды</option>':"")+options;});
    const tournaments=[...new Set(matches.map(m=>m.tournament))].sort();
    $("#tournamentFilter").innerHTML='<option value="">Все турниры</option>'+tournaments.map(t=>`<option value="${t}">${t}</option>`).join("");
    $("#compareB").value="barca";
  }
  function renderTeams() {
    $("#teamGrid").innerHTML=teams.map(t=>{const s=statsFor(t.id);return `<article class="team-card"><div class="team-card-top"><div class="team-crest">${t.short}</div><div><h3>${t.name}</h3><small>${t.league} · ${t.country}</small></div></div><div class="team-metrics"><div><span>МАТЧИ</span><b>${s.played}</b></div><div><span>ПОБЕДЫ</span><b>${s.wins}</b></div><div><span>ГОЛЫ</span><b>${s.for}</b></div></div></article>`;}).join("");
  }
  function renderComparison() {
    const a=$("#compareA").value,b=$("#compareB").value;
    const sa=statsFor(a),sb=statsFor(b);
    const metrics=[["Матчи","played"],["Победы","wins"],["Ничьи","draws"],["Поражения","losses"],["Забито","for"],["Пропущено","against"]];
    const card=(id,s)=>`<article class="panel comparison-card"><h3>${teamName(id)}</h3>${metrics.map(([label,key])=>`<div class="comparison-metric"><span>${label}</span><b class="${s[key]> (id===a?sb[key]:sa[key])?'winner':''}">${s[key]}</b><b class="${s[key]< (id===a?sb[key]:sa[key])?'winner':''}">${id===a?sb[key]:sa[key]}</b></div>`).join("")}</article>`;
    $("#comparisonResult").innerHTML=`<div class="comparison-grid">${card(a,sa)}${card(b,sb)}</div><p class="recent-meta" style="margin:12px 3px">В каждой строке слева показан показатель выбранной команды, справа — её соперника. Данные демонстрационные.</p>`;
    // Явно подписываем колонки значений, чтобы сравнение было понятно.
    $("#comparisonResult").querySelectorAll(".comparison-card").forEach((el,i)=>{const name=teamName(i===0?a:b);el.querySelector("h3").insertAdjacentHTML("afterend",`<div class="recent-meta">Показатели команды: ${name}</div>`);});
  }
  function navigate(page) {
    document.querySelectorAll(".page").forEach(p=>p.classList.add("hidden"));
    $(`#page-${page}`).classList.remove("hidden");
    document.querySelectorAll(".nav-link").forEach(n=>n.classList.toggle("active",n.dataset.page===page));
    const names={overview:"Обзор",matches:"Матчи",compare:"Сравнение команд",teams:"Команды",manage:"Управление"};
    $("#pageName").textContent=names[page]||"Обзор";
    if(page==="overview")renderStats(); if(page==="matches")renderMatches(); if(page==="teams")renderTeams(); if(page==="compare")renderComparison();
  }
  document.querySelectorAll(".nav-link").forEach(btn=>btn.addEventListener("click",()=>navigate(btn.dataset.page)));
  document.querySelectorAll("[data-go]").forEach(btn=>btn.addEventListener("click",()=>navigate(btn.dataset.go)));
  ["#matchSearch","#teamFilter","#tournamentFilter"].forEach(sel=>$(sel).addEventListener(sel==="#matchSearch"?"input":"change",renderMatches));
  $("#compareA").addEventListener("change",renderComparison); $("#compareB").addEventListener("change",renderComparison);
  $("#matchesTable").addEventListener("click",event=>{
    const button=event.target.closest("[data-delete]"); if(!button)return;
    const match=matches.find(m=>m.id===button.dataset.delete); if(!match)return;
    if(!confirm(`Удалить матч ${teamName(match.homeTeam)} — ${teamName(match.awayTeam)}?`))return;
    matches=matches.filter(m=>m.id!==match.id); window.MatchVisionStorage.saveMatches(matches); populateSelects(); renderMatches(); renderStats(); toast("Матч удалён");
  });
  $("#matchForm").addEventListener("submit",event=>{
    event.preventDefault(); const form=event.currentTarget, data=new FormData(form);
    const date=data.get("date"),tournament=data.get("tournament").trim(),home=data.get("homeTeam"),away=data.get("awayTeam");
    const hg=Number(data.get("homeGoals")),ag=Number(data.get("awayGoals")); let error="";
    if(!date||!tournament||!home||!away||data.get("homeGoals")===""||data.get("awayGoals")==="")error="Заполните все обязательные поля.";
    else if(home===away)error="Выберите две разные команды.";
    else if(!Number.isInteger(hg)||!Number.isInteger(ag)||hg<0||ag<0||hg>30||ag>30)error="Голы должны быть целыми числами от 0 до 30.";
    else if(new Date(`${date}T00:00:00`)>new Date())error="Дата матча не может быть в будущем.";
    $("#formError").textContent=error; $("#formError").classList.toggle("hidden",!error); if(error)return;
    matches.push({id:`m${Date.now()}`,date,tournament,homeTeam:home,awayTeam:away,homeGoals:hg,awayGoals:ag});
    if(!window.MatchVisionStorage.saveMatches(matches)){matches.pop();$("#formError").textContent="Не удалось сохранить данные. Проверьте настройки браузера.";$("#formError").classList.remove("hidden");return;}
    form.reset(); $("#formError").classList.add("hidden"); populateSelects(); renderStats(); toast("Матч успешно сохранён"); navigate("matches");
  });
  $("#todayLabel").textContent=new Date().toLocaleDateString("ru-RU",{day:"numeric",month:"long",year:"numeric"});
  $("#matchDate").max=new Date().toISOString().slice(0,10);
  populateSelects(); renderStats(); renderMatches(); renderTeams(); renderComparison();
})();