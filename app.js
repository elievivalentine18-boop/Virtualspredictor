(() => {
  const $ = (selector) => document.querySelector(selector);
  const STORE = {
    profile: "vp_profile_v1",
    stats: "vp_stats_v1",
    custom: "vp_custom_questions_v1"
  };
  const defaultProfile = { name: "Guest player" };
  let profile = read(STORE.profile, defaultProfile);
  let stats = read(STORE.stats, { points: 0, played: 0, correct: 0, total: 0, bestStreak: 0, rounds: [] });
  let customQuestions = read(STORE.custom, []);
  let questions = [];
  let round = [];
  let index = 0;
  let roundPoints = 0;
  let correctCount = 0;
  let currentStreak = 0;
  let bestRoundStreak = 0;
  let seconds = 15;
  let timerId = null;
  let locked = false;
  let toastId = null;

  function read(key, fallback) {
    try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback; }
    catch { return fallback; }
  }
  function save() {
    localStorage.setItem(STORE.profile, JSON.stringify(profile));
    localStorage.setItem(STORE.stats, JSON.stringify(stats));
    localStorage.setItem(STORE.custom, JSON.stringify(customQuestions));
  }
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  }
  function notify(message) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastId);
    toastId = setTimeout(() => toast.classList.remove("show"), 2300);
  }
  function setProfile() {
    if (!profile.name || profile.name === "Guest player") {
      const entered = window.prompt("Choose a player name (saved only on this device):", "Football fan");
      if (entered && entered.trim()) profile.name = entered.trim().slice(0, 22);
      save();
    }
    $("#header-name").textContent = profile.name;
    $("#avatar").textContent = profile.name.charAt(0).toUpperCase();
  }
  function showView(name) {
    document.querySelectorAll(".view").forEach((view) => view.classList.toggle("active", view.id === "view-" + name));
    document.querySelectorAll("[data-view].nav-link").forEach((button) => button.classList.toggle("active", button.dataset.view === name));
    if (name === "home") renderStats();
    if (name === "leaderboard") renderLeaderboard();
    if (name === "teams") renderTeams($("#team-search")?.value || "");
    if (name === "admin") renderCustomQuestions();
    if (name === "play") $("#play-points").textContent = stats.points;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  async function loadQuestions() {
    try {
      const response = await fetch("/api/questions");
      if (!response.ok) throw new Error("API unavailable");
      const data = await response.json();
      questions = data.questions || [];
    } catch {
      questions = fallbackQuestions();
    }
    questions = questions.concat(customQuestions);
    populateCategories();
  }
  function fallbackQuestions() {
    return [
      {id:1,category:"Rules",difficulty:"Easy",question:"How many players start for one team in a standard football match?",options:["9","10","11","12"],answer:2,explanation:"A standard team starts with 11 players."},
      {id:2,category:"Africa",difficulty:"Easy",question:"What is Ghana's national football team nickname?",options:["The Elephants","The Black Stars","The Lions","The Atlas Lions"],answer:1,explanation:"Ghana's team is known as the Black Stars."}
    ];
  }
  function populateCategories() {
    const select = $("#category-select");
    const selected = select.value || "All";
    const categories = [...new Set(questions.map((q) => q.category))].sort();
    select.innerHTML = '<option value="All">All categories</option>' + categories.map((c) => '<option value="' + escapeHtml(c) + '">' + escapeHtml(c) + '</option>').join("");
    select.value = categories.includes(selected) ? selected : "All";
  }

  const teams = [
    {name:"Manchester United",country:"England",league:"Premier League",stadium:"Old Trafford",tag:"MU"},
    {name:"Liverpool",country:"England",league:"Premier League",stadium:"Anfield",tag:"LFC"},
    {name:"Arsenal",country:"England",league:"Premier League",stadium:"Emirates Stadium",tag:"AFC"},
    {name:"Chelsea",country:"England",league:"Premier League",stadium:"Stamford Bridge",tag:"CFC"},
    {name:"Manchester City",country:"England",league:"Premier League",stadium:"Etihad Stadium",tag:"MC"},
    {name:"Real Madrid",country:"Spain",league:"La Liga",stadium:"Santiago Bernabéu",tag:"RM"},
    {name:"Atlético Madrid",country:"Spain",league:"La Liga",stadium:"Riyadh Air Metropolitano",tag:"ATM"},
    {name:"Bayern Munich",country:"Germany",league:"Bundesliga",stadium:"Allianz Arena",tag:"FCB"},
    {name:"Borussia Dortmund",country:"Germany",league:"Bundesliga",stadium:"Signal Iduna Park",tag:"BVB"},
    {name:"Paris Saint-Germain",country:"France",league:"Ligue 1",stadium:"Parc des Princes",tag:"PSG"},
    {name:"Juventus",country:"Italy",league:"Serie A",stadium:"Allianz Stadium",tag:"JUV"},
    {name:"Inter Milan",country:"Italy",league:"Serie A",stadium:"San Siro",tag:"INT"}
  ];
  function renderTeams(query = "") {
    const grid = $("#team-grid");
    if (!grid) return;
    const term = query.trim().toLowerCase();
    const filtered = teams.filter((team) => [team.name, team.country, team.league, team.stadium].some((value) => value.toLowerCase().includes(term)));
    $("#team-count").textContent = filtered.length;
    grid.innerHTML = filtered.length ? filtered.map((team) => '<article class="team-card"><div class="team-mark">' + escapeHtml(team.tag) + '</div><div class="team-info"><h2>' + escapeHtml(team.name) + '</h2><p>' + escapeHtml(team.league) + ' · ' + escapeHtml(team.country) + '</p><small>Home ground: ' + escapeHtml(team.stadium) + '</small></div></article>').join("") : '<div class="empty-state">No teams match that search. Try another club or league.</div>';
  }

  function renderStats() {
    $("#stat-points").textContent = stats.points;
    $("#stat-played").textContent = stats.played;
    $("#stat-accuracy").textContent = stats.total ? Math.round(stats.correct / stats.total * 100) + "%" : "0%";
    $("#stat-streak").textContent = stats.bestStreak;
    $("#play-points").textContent = stats.points;
  }
  function startQuiz() {
    const category = $("#category-select").value;
    const difficulty = $("#difficulty-select").value;
    const pool = questions.filter((q) => (category === "All" || q.category === category) && (difficulty === "All" || q.difficulty === difficulty));
    if (!pool.length) return notify("No questions in that selection yet.");
    round = [...pool].sort(() => Math.random() - .5).slice(0, Math.min(10, pool.length));
    index = 0; roundPoints = 0; correctCount = 0; currentStreak = 0; bestRoundStreak = 0;
    $("#quiz-setup").classList.add("hidden");
    $("#quiz-result").classList.add("hidden");
    $("#quiz-stage").classList.remove("hidden");
    renderQuestion();
  }
  function renderQuestion() {
    clearInterval(timerId);
    locked = false;
    seconds = 15;
    const q = round[index];
    $("#question-counter").textContent = "QUESTION " + String(index + 1).padStart(2, "0") + " / " + String(round.length).padStart(2, "0");
    $("#progress-fill").style.width = (index / round.length * 100) + "%";
    $("#question-category").textContent = q.category.toUpperCase();
    $("#question-difficulty").textContent = q.difficulty.toUpperCase();
    $("#question-text").textContent = q.question;
    $("#round-score").textContent = "Round points: " + roundPoints;
    $("#feedback").className = "feedback hidden";
    $("#next-question").disabled = true;
    $("#next-question").textContent = index === round.length - 1 ? "See results →" : "Next question →";
    $("#answer-list").innerHTML = q.options.map((option, i) => '<button class="answer-option" data-answer="' + i + '"><span class="letter">' + "ABCD"[i] + '</span>' + escapeHtml(option) + '</button>').join("");
    $("#answer-list").querySelectorAll("button").forEach((button) => button.addEventListener("click", () => chooseAnswer(Number(button.dataset.answer))));
    updateTimer();
    timerId = setInterval(() => {
      seconds--;
      updateTimer();
      if (seconds <= 0) chooseAnswer(-1);
    }, 1000);
  }
  function updateTimer() {
    $("#timer").textContent = "00:" + String(seconds).padStart(2, "0");
    $("#timer").classList.toggle("urgent", seconds <= 5);
  }
  function chooseAnswer(choice) {
    if (locked) return;
    locked = true;
    clearInterval(timerId);
    const q = round[index];
    const correct = choice === q.answer;
    const buttons = [...$("#answer-list").querySelectorAll("button")];
    buttons.forEach((button, i) => {
      button.disabled = true;
      if (i === q.answer) button.classList.add("correct");
      else if (i === choice) button.classList.add("wrong");
    });
    if (correct) {
      correctCount++;
      roundPoints += 10;
      currentStreak++;
      bestRoundStreak = Math.max(bestRoundStreak, currentStreak);
    } else currentStreak = 0;
    const feedback = $("#feedback");
    feedback.className = "feedback" + (correct ? "" : " bad");
    feedback.textContent = (correct ? "Correct! +10 points. " : (choice === -1 ? "Time is up. " : "Not quite. ")) + (q.explanation || "Keep learning and try the next one.");
    $("#round-score").textContent = "Round points: " + roundPoints;
    $("#next-question").disabled = false;
    $("#progress-fill").style.width = ((index + 1) / round.length * 100) + "%";
  }
  function nextQuestion() {
    if (!locked) return;
    if (index < round.length - 1) { index++; renderQuestion(); }
    else finishQuiz();
  }
  function finishQuiz() {
    clearInterval(timerId);
    stats.points += roundPoints;
    stats.played++;
    stats.correct += correctCount;
    stats.total += round.length;
    stats.bestStreak = Math.max(stats.bestStreak, bestRoundStreak);
    stats.rounds.unshift({ date: new Date().toISOString(), points: roundPoints, correct: correctCount, total: round.length });
    stats.rounds = stats.rounds.slice(0, 30);
    save();
    $("#quiz-stage").classList.add("hidden");
    $("#quiz-result").classList.remove("hidden");
    $("#result-title").textContent = correctCount === round.length ? "Perfect performance!" : correctCount >= round.length * .7 ? "Strong football IQ!" : "Good effort. Keep learning!";
    $("#result-message").textContent = "You answered " + correctCount + " out of " + round.length + " questions correctly.";
    $("#result-points").textContent = roundPoints;
    $("#result-correct").textContent = correctCount + "/" + round.length;
    $("#result-accuracy").textContent = Math.round(correctCount / round.length * 100) + "%";
    $("#result-best").textContent = bestRoundStreak;
    renderStats();
    notify("Quiz complete — " + roundPoints + " points added!");
  }
  function renderLeaderboard() {
    const list = $("#leaderboard-list");
    const empty = $("#leaderboard-empty");
    if (!stats.played) {
      list.innerHTML = "";
      empty.classList.remove("hidden");
      $("#my-rank").textContent = "—";
      return;
    }
    empty.classList.add("hidden");
    const accuracy = stats.total ? Math.round(stats.correct / stats.total * 100) : 0;
    const row = '<div class="leader-row"><div class="player-name"><span class="rank-number">01</span><span class="leader-avatar">' + escapeHtml(profile.name.charAt(0).toUpperCase()) + '</span><span>' + escapeHtml(profile.name) + '</span></div><span>' + stats.played + '</span><span>' + accuracy + '%</span><span class="leader-points">' + stats.points + '</span></div>';
    list.innerHTML = row;
    $("#my-rank").textContent = "#1";
  }
  function renderCustomQuestions() {
    $("#custom-count").textContent = customQuestions.length + (customQuestions.length === 1 ? " question added" : " questions added");
    $("#custom-question-list").innerHTML = customQuestions.length ? customQuestions.map((q) => '<div class="custom-question"><div><b>' + escapeHtml(q.question) + '</b><small>' + escapeHtml(q.category) + ' · ' + escapeHtml(q.difficulty) + '</small></div><button class="delete-question" data-delete="' + q.id + '">Remove</button></div>').join("") : '<div class="empty-state">Your custom questions will appear here.</div>';
    $("#custom-question-list").querySelectorAll("[data-delete]").forEach((button) => button.addEventListener("click", () => {
      customQuestions = customQuestions.filter((q) => q.id !== Number(button.dataset.delete));
      save(); loadQuestions(); renderCustomQuestions(); notify("Question removed.");
    }));
  }
  function addCustomQuestion(event) {
    event.preventDefault();
    const options = [0,1,2,3].map((i) => $("#option-" + i).value.trim());
    const question = $("#new-question").value.trim();
    if (!question || options.some((option) => !option)) return;
    customQuestions.push({
      id: Date.now(), category: $("#new-category").value, difficulty: $("#new-difficulty").value,
      question, options, answer: Number($("#correct-option").value),
      explanation: $("#new-explanation").value.trim() || "Review the options and remember this fact."
    });
    save();
    $("#question-form").reset();
    $("#admin-message").textContent = "Question added to your local quiz library.";
    loadQuestions(); renderCustomQuestions();
  }
  document.addEventListener("click", (event) => {
    const nav = event.target.closest("[data-view]");
    if (nav) showView(nav.dataset.view);
    const category = event.target.closest("[data-category]");
    if (category) {
      $("#category-select").value = category.dataset.category;
      showView("play");
      $("#quiz-setup").classList.remove("hidden");
      $("#quiz-stage").classList.add("hidden");
      $("#quiz-result").classList.add("hidden");
    }
  });
  $("#team-search").addEventListener("input", (event) => renderTeams(event.target.value));
  $("#start-quiz").addEventListener("click", startQuiz);
  $("#next-question").addEventListener("click", nextQuestion);
  $("#play-again").addEventListener("click", () => {
    $("#quiz-result").classList.add("hidden");
    $("#quiz-setup").classList.remove("hidden");
    showView("play");
  });
  $("#question-form").addEventListener("submit", addCustomQuestion);
  $("#clear-custom").addEventListener("click", () => {
    if (!customQuestions.length || !window.confirm("Remove all custom questions from this browser?")) return;
    customQuestions = []; save(); loadQuestions(); renderCustomQuestions(); notify("Custom questions cleared.");
  });
  renderTeams();
  setProfile();
  loadQuestions().then(renderStats);
  renderStats();
})();
