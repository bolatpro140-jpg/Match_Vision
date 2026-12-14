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
  let activeMatchStatus = "all";
  const countryFlags = {"Испания":"🇪🇸","Англия":"🇬🇧","Германия":"🇩🇪","Франция":"🇫🇷","Италия":"🇮🇹"};
  const leagueMarks = {"La Liga":"⚡","Premier League":"♛","Bundesliga":"◈","Ligue 1":"✦","Serie A":"▲"};
  const todayISO = () => new Date().toISOString().slice(0,10);
  function matchStatus(match) {
    return match.date > todayISO() ? "upcoming" : "finished";
  }
  function teamButton(id) {
    const t=teamById(id);
    return `<button class="club-link" type="button" data-team-open="${id}"><span class="club-crest">${t?.short || "FC"}</span><span>${teamName(id)}</span></button>`;
  }
  function renderMatches() {
    const query=$("#matchSearch").value.trim().toLowerCase(), team=$("#teamFilter").value, tournament=$("#tournamentFilter").value;
    const counts={all:matches.length,live:0,finished:0,upcoming:0};
    matches.forEach(m=>counts[matchStatus(m)]++);
    $("#countAll").textContent=counts.all; $("#countLive").textContent=counts.live;
    $("#countFinished").textContent=counts.finished; $("#countUpcoming").textContent=counts.upcoming;
    const filtered=sortedMatches().filter(m=>
      (activeMatchStatus==="all" || matchStatus(m)===activeMatchStatus) &&
      (!query||`${teamName(m.homeTeam)} ${teamName(m.awayTeam)} ${m.tournament}`.toLowerCase().includes(query)) &&
      (!team||m.homeTeam===team||m.awayTeam===team) && (!tournament||m.tournament===tournament)
    );
    const groups={};
    filtered.forEach(m=>(groups[m.tournament] ||= []).push(m));
    $("#matchGroups").innerHTML=Object.entries(groups).map(([league,list])=>{
      const first=teamById(list[0].homeTeam), country=first?.country || "Европа";
      return `<section class="league-card">
        <button class="league-heading" type="button" data-league-toggle="${league}">
          <span class="league-brand">${leagueMarks[league] || "⚽"}</span>
          <span class="league-title">${league}</span><span class="league-separator">·</span>
          <span class="league-country">${countryFlags[country] || "🌍"} ${country}</span>
          <span class="league-count">${list.length} ${list.length===1?"матч":list.length<5?"матча":"матчей"}</span>
          <span class="league-chevron">⌃</span>
        </button>
        <div class="league-matches">${list.map(m=>{
          const status=matchStatus(m), statusLabel=status==="upcoming"?"Предстоящий": "Завершён";
          return `<article class="fixture-row">
            <div class="fixture-status"><span class="${status==="live"?"live-dot":"status-star"}">${status==="live"?"":"☆"}</span><span>${status==="upcoming"?formatDate(m.date):statusLabel}</span></div>
            <div class="fixture-home">${teamButton(m.homeTeam)}</div>
            <div class="fixture-score ${status==="live"?"is-live":""}">${m.homeGoals} : ${m.awayGoals}</div>
            <div class="fixture-away">${teamButton(m.awayTeam)}</div>
            <div class="fixture-actions"><span class="fixture-date">${formatDate(m.date)}</span><button class="row-action" data-delete="${m.id}" title="Удалить матч" aria-label="Удалить матч">×</button></div>
          </article>`;
        }).join("")}</div>
      </section>`;
    }).join("");
    $("#matchesEmpty").classList.toggle("hidden",filtered.length>0);
  }
  function openTeamProfile(id) {
    const t=teamById(id); if(!t)return;
    const s=statsFor(id);
    const recent=sortedMatches().filter(m=>m.homeTeam===id||m.awayTeam===id).slice(0,5);
    const resultLabel={W:"П",D:"Н",L:"П"};
    $("#teamModalContent").innerHTML=`
      <div class="team-profile-head"><div class="profile-crest">${t.short}</div><div><span class="profile-kicker">ПРОФИЛЬ КЛУБА</span><h2 id="teamModalName">${t.name}</h2><p>${countryFlags[t.country]||"🌍"} ${t.country} <span>·</span> ${t.league}</p></div></div>
      <div class="profile-stat-grid">
        <div><b>${s.played}</b><span>Матчи</span></div><div><b>${s.wins}</b><span>Победы</span></div><div><b>${s.draws}</b><span>Ничьи</span></div><div><b>${s.losses}</b><span>Поражения</span></div>
        <div><b>${s.for}</b><span>Забито</span></div><div><b>${s.against}</b><span>Пропущено</span></div><div><b>${s.for-s.against>0?"+":""}${s.for-s.against}</b><span>Разница</span></div><div><b>${s.played?Math.round(s.wins/s.played*100):0}%</b><span>Побед</span></div>
      </div>
      <div class="profile-recent"><h3>Последние матчи</h3>${recent.length?recent.map(m=>{const home=m.homeTeam===id,r=resultFor(m,id);return `<div class="profile-match"><span>${teamName(m.homeTeam)} — ${teamName(m.awayTeam)}</span><b>${m.homeGoals}:${m.awayGoals}</b><small>${formatDate(m.date)}</small></div>`;}).join(""):'<p class="recent-meta">Матчей пока нет.</p>'}</div>
      <p class="profile-disclaimer">Статистика рассчитана по демонстрационным матчам MatchVision.</p>`;
    $("#teamModal").classList.remove("hidden");
  }
  function populateSelects() {
    const options=teams.map(t=>`<option value="${t.id}">${t.name}</option>`).join("");
    ["#teamFilter","#compareA","#compareB","#homeTeam","#awayTeam"].forEach(sel=>{const el=$(sel);if(el)el.innerHTML=(sel==="#teamFilter"?'<option value="">Все команды</option>':"")+options;});
    const tournaments=[...new Set(matches.map(m=>m.tournament))].sort();
    $("#tournamentFilter").innerHTML='<option value="">Все турниры</option>'+tournaments.map(t=>`<option value="${t}">${t}</option>`).join("");
    $("#compareB").value="barca";
  }
  function renderTeams() {
    $("#teamGrid").innerHTML=teams.map(t=>{const s=statsFor(t.id);return `<article class="team-card" data-team-card="${t.id}" tabindex="0" role="button"><div class="team-card-top"><div class="team-crest">${t.short}</div><div><h3>${t.name}</h3><small>${t.league} · ${t.country}</small></div></div><div class="team-metrics"><div><span>МАТЧИ</span><b>${s.played}</b></div><div><span>ПОБЕДЫ</span><b>${s.wins}</b></div><div><span>ГОЛЫ</span><b>${s.for}</b></div></div></article>`;}).join("");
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
  document.querySelectorAll("[data-match-status]").forEach(btn=>btn.addEventListener("click",()=>{
    activeMatchStatus=btn.dataset.matchStatus;
    document.querySelectorAll("[data-match-status]").forEach(item=>item.classList.toggle("active",item===btn));
    renderMatches();
  }));
  $("#matchGroups").addEventListener("click",event=>{
    const del=event.target.closest("[data-delete]");
    if(del){
      const match=matches.find(m=>m.id===del.dataset.delete); if(!match)return;
      if(!confirm(`Удалить матч ${teamName(match.homeTeam)} — ${teamName(match.awayTeam)}?`))return;
      matches=matches.filter(m=>m.id!==match.id); window.MatchVisionStorage.saveMatches(matches); populateSelects(); renderMatches(); renderStats(); toast("Матч удалён"); return;
    }
    const club=event.target.closest("[data-team-open]");
    if(club){openTeamProfile(club.dataset.teamOpen);return;}
    const toggle=event.target.closest("[data-league-toggle]");
    if(toggle){toggle.classList.toggle("collapsed");toggle.nextElementSibling.classList.toggle("collapsed");}
  });
  $("#teamGrid").addEventListener("click",event=>{
    const card=event.target.closest("[data-team-card]");
    if(card)openTeamProfile(card.dataset.teamCard);
  });
  $("#teamModal").addEventListener("click",event=>{
    if(event.target.closest("[data-close-modal]"))$("#teamModal").classList.add("hidden");
  });
  document.addEventListener("keydown",event=>{if(event.key==="Escape")$("#teamModal").classList.add("hidden");});
  $("#compareA").addEventListener("change",renderComparison); $("#compareB").addEventListener("change",renderComparison);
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