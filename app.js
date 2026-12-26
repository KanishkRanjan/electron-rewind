"use strict";

const $ = (id) => document.getElementById(id);
const snapshot = window.rewindSnapshot;
const number = new Intl.NumberFormat("en");
const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const dateLabel = (date) => new Intl.DateTimeFormat("en", {
  dateStyle: "medium", timeZone: "UTC",
}).format(new Date(date + "T00:00:00Z"));
const monthOf = (date) => Number(date.slice(5, 7)) - 1;
const format = () => document.querySelector('input[name="format"]:checked').value;
const repo = "https://github.com/electron/electron";
document.documentElement.style.setProperty("--sky", "url(" + window.rewindArt + ")");
const authors = new Map();
const handles = new Map();
const reviewersByLogin = new Map();
const maintainers = new Set(snapshot?.governance?.members);
const isMaintainer = login => maintainers.has(login.toLowerCase());
const reviewLabel = count => number.format(count) + (count === 1 ? " review" : " reviews");
const totals = Array(12).fill(0);
let selected = null;

for (const [pr, title, date, id, login, type] of snapshot?.pulls ?? []) {
  totals[monthOf(date)] += 1;
  if (!id || type !== "User" || !login) continue;
  if (!authors.has(id)) authors.set(id, { pulls: [], months: Array(12).fill(0), days: new Set() });
  const author = authors.get(id);
  author.login = login;
  author.pulls.push({ pr, title, date });
  author.months[monthOf(date)] += 1;
  author.days.add(date);
  handles.set(login.toLowerCase(), author);
}

// Index reviews once so the story, leaderboard and export use the same totals.
for (const [pr, title, date, , login, type] of snapshot?.pulls ?? []) {
  const details = snapshot.details?.[pr];
  if (!details) continue;
  const [, , reviewers, , counts] = details;
  for (const [index, name] of reviewers.entries()) {
    const key = name.toLowerCase();
    if (key === login?.toLowerCase() || key.endsWith("[bot]")) continue;
    if (!reviewersByLogin.has(key)) {
      const person = handles.get(key) ?? {login: name, pulls: [], months: Array(12).fill(0), days: new Set()};
      person.reviews = [];
      person.given = 0;
      reviewersByLogin.set(key, person);
      handles.set(key, person);
    }
    const person = reviewersByLogin.get(key);
    const count = counts?.[index] ?? 1;
    person.given += count;
    person.reviews.push({pr, title, date, login, type, count});
    if (!person.pulls.length) {
      person.months[monthOf(date)]++;
      person.days.add(date);
    }
  }
}

function rankPeople(people, score, key) {
  const ordered = [...people].sort((a, b) => score(b) - score(a) || a.login.localeCompare(b.login));
  let rank = 0;
  for (const [index, person] of ordered.entries()) {
    if (!index || score(person) !== score(ordered[index - 1])) rank = index + 1;
    person[key] = rank;
  }
  return ordered;
}

const mergeLeaders = rankPeople(authors.values(), person => person.pulls.length, "rank");
const reviewLeaders = rankPeople(reviewersByLogin.values(), person => person.given, "reviewRank");

if (snapshot) {
  $("cutoff").textContent = "Through " + dateLabel(snapshot.cutoff) + " · UTC";
  $("pr-count").textContent = number.format(snapshot.pulls.length);
  $("author-count").textContent = number.format(authors.size);
  const max = Math.max(1, ...totals);
  for (const [month, count] of totals.entries()) {
    const row = document.createElement("li");
    row.innerHTML = "<span></span><span class='track' aria-hidden='true'><i></i></span><span></span>";
    row.firstElementChild.textContent = months[month];
    row.lastElementChild.textContent = number.format(count);
    row.querySelector("i").style.width = (100 * count / max) + "%";
    row.classList.toggle("peak", count === max);
    $("activity").append(row);
  }

  if (snapshot.governance) $("roster").href += "/tree/" + snapshot.governance.revision;
  if (mergeLeaders.length) $("examples").append("Try ");
  for (const [index, author] of mergeLeaders.slice(0, 2).entries()) {
    if (index) $("examples").append(" · ");
    const link = rewindLink(author);
    link.textContent = "@" + author.login;
    $("examples").append(link);
  }
} else {
  $("cutoff").textContent = "Contribution snapshot unavailable";
}

function cardURL(login) {
  const url = new URL(location.href);
  url.search = new URLSearchParams({ user: login }).toString();
  url.hash = "contributor";
  return url;
}

function rewindLink(person) {
  const link = element("a");
  link.href = cardURL(person.login);
  link.addEventListener("click", event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    lookup(person.login, true);
  });
  return link;
}

let sortReviews = false;
let visibleRanks = 10;
let matchCount = 0;
function showLeaders() {
  const query = $("find-person").value.trim().replace(/^@/, "").toLowerCase();
  const people = sortReviews ? reviewLeaders : mergeLeaders;
  const matches = people.filter(person => person.login.toLowerCase().includes(query));
  matchCount = matches.length;
  $("by-merges").setAttribute("aria-pressed", !sortReviews);
  $("by-reviews").setAttribute("aria-pressed", sortReviews);
  $("leaderboard").classList.toggle("reviews", sortReviews);
  const list = $("leaders");
  list.replaceChildren();
  for (const person of matches.slice(0, visibleRanks)) {
    const rank = sortReviews ? person.reviewRank : person.rank;
    const item = element("li");
    const link = rewindLink(person);
    link.className = "board-row";
    link.setAttribute("aria-label", "Play @" + person.login + "’s Rewind, rank " + rank + ", " +
      person.pulls.length + " merged PRs, " + reviewLabel(person.given ?? 0) + " given");
    if (rank <= 3) link.classList.add("place-" + rank);
    const arrow = element("span", "▶");
    arrow.setAttribute("aria-hidden", "true");
    link.append(element("span", "#" + rank), element("strong", "@" + person.login),
      element("span", number.format(person.pulls.length)), element("span", number.format(person.given ?? 0)), arrow);
    item.append(link);
    list.append(item);
  }
  const noun = sortReviews ? "reviewer" : "author";
  const status = matches.length ? list.childElementCount + " of " + matches.length + " " + noun +
    (matches.length === 1 ? "" : "s") + " · Bots excluded" : "No matching " + noun + "s.";
  $("board-status").textContent = status;
  $("show-more").hidden = matches.length <= 10;
  $("show-more").textContent = visibleRanks >= matches.length ? "Show fewer ↑" : "Show more ↓";
}

function resetBoard(reviews) {
  visibleRanks = 10;
  sortReviews = reviews;
  showLeaders();
}
$("by-merges").onclick = () => resetBoard(false);
$("by-reviews").onclick = () => resetBoard(true);
$("find-person").oninput = () => resetBoard(sortReviews);
$("show-more").onclick = () => {
  const previous = visibleRanks;
  visibleRanks = visibleRanks >= matchCount ? 10 : visibleRanks + 10;
  showLeaders();
  const next = $("leaders").children[visibleRanks === 10 ? 0 : previous];
  next?.firstElementChild.focus();
};
showLeaders();

function parseHandle(raw) {
  let value = raw.trim().replace(/^@/, "");
  if (value.includes("/") || /^github\.com$/i.test(value)) {
    try {
      const url = new URL(/^github\.com\//i.test(value) ? "https://" + value : value);
      if (url.hostname.toLowerCase() !== "github.com" || !/^https?:$/.test(url.protocol)) return null;
      value = decodeURIComponent(url.pathname.replace(/^\//, "").replace(/\/$/, ""));
    } catch {
      return null;
    }
  }
  return /^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i.test(value) ? value : null;
}

function summarize(author) {
  if (!snapshot.details) return null;
  const result = {
    added: 0, deleted: 0, fixes: new Set(),
    filed: snapshot.filed[author.login.toLowerCase()] ?? [],
    given: author.given ?? 0, received: 0, maintained: 0, reviewed: author.reviews?.length ?? 0,
    incoming: new Map(), outgoing: new Map(),
  };
  const bump = (map, login) => map.set(login, (map.get(login) ?? 0) + 1);
  for (const pull of author.pulls) {
    const [added, deleted, reviewers, issues, counts] = snapshot.details[pull.pr];
    result.added += added;
    result.deleted += deleted;
    if (added > (result.largest?.lines ?? 0)) result.largest = {pull, lines: added};
    if (deleted > (result.cleanup?.lines ?? 0)) result.cleanup = {pull, lines: deleted};
    for (const issue of issues) result.fixes.add(issue);
    let maintainerReviewed = false;
    for (const [i, reviewer] of reviewers.entries()) {
      if (reviewer.toLowerCase() === author.login.toLowerCase()) continue;
      bump(result.incoming, reviewer);
      result.received += counts?.[i] ?? 1;
      if (isMaintainer(reviewer)) maintainerReviewed = true;
    }
    if (maintainerReviewed) result.maintained++;
  }
  for (const {login, type} of author.reviews ?? []) {
    if (type === "User" && login) bump(result.outgoing, login);
  }
  return result;
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function lineCounts(added, deleted, className) {
  const row = element("span", undefined, className);
  row.append(element("span", "+" + number.format(added), "plus"), "  ",
             element("span", "−" + number.format(deleted), "minus"));
  return row;
}

function topFour(counts) {
  return [...counts].sort(([a, x], [b, y]) => y - x || a.localeCompare(b)).slice(0, 4);
}

function showMetrics(author) {
  const stats = author.stats;
  const standing = $("standing");
  standing.replaceChildren();
  const reviewOnly = !author.pulls.length;
  const measures = reviewOnly ? [["#" + author.reviewRank, "Review rank of " + reviewLeaders.length],
    [stats.reviewed, "PRs reviewed"]] : [["#" + author.rank, "Merge rank of " + authors.size],
    [author.pulls.length, "PRs merged"]];
  if (stats) measures.push([stats.given, "Reviews given"]);
  if (stats && !reviewOnly) measures.push([stats.received, "Reviews received"]);
  for (const [value, name] of measures) {
    const block = element("div");
    block.append(element("strong", value), element("span", name));
    standing.append(block);
  }
  const panel = $("impact");
  const summary = $("line-summary");
  panel.replaceChildren();
  summary.replaceChildren();
  summary.hidden = reviewOnly;
  if (!stats) return;
  if (!reviewOnly) showChanges(summary, stats);
  showReviewsAndIssues(panel, author, reviewOnly);
}

function showChanges(summary, stats) {
  summary.append(element("h3", number.format(stats.added + stats.deleted) + " lines changed"),
    lineCounts(stats.added, stats.deleted, "change"));
  summary.querySelector(".plus").append(" added");
  summary.querySelector(".minus").append(" deleted");
  const highlights = element("div", undefined, "spread");
  for (const [title, record, action] of [["Biggest PR", stats.largest, "added"], ["Biggest cleanup", stats.cleanup, "deleted"]]) {
    const block = element("div");
    block.append(element("h4", title));
    if (record) {
      const link = element("a", "#" + record.pull.pr + " · " + record.pull.title);
      link.href = repo + "/pull/" + record.pull.pr;
      block.append(link, element("p", number.format(record.lines) + (record.lines === 1 ? " line " : " lines ") + action, "hint"));
    } else {
      block.append("No lines " + action + ".");
    }
    highlights.append(block);
  }
  summary.append(highlights);
}

function showReviewsAndIssues(panel, author, reviewOnly) {
  const stats = author.stats;
  const people = element("div", undefined, "spread");
  for (const [title, counts] of [["Who reviewed your PRs", stats.incoming], ["Whose PRs you reviewed", stats.outgoing]]) {
    if (reviewOnly && counts === stats.incoming) continue;
    const column = element("div");
    column.append(element("h4", title));
    const list = element("ol");
    const ranked = topFour(counts);
    if (!ranked.length) column.append(element("p", "No matching reviews in this snapshot.", "hint"));
    for (const [login, count] of ranked) {
      const item = element("li");
      const link = element("a", "@" + login);
      link.href = "https://github.com/" + login;
      if (isMaintainer(login)) link.append(element("small", "Maintainer"));
      item.append(link, element("span", number.format(count) + (count === 1 ? " PR" : " PRs")));
      list.append(item);
    }
    column.append(list);
    people.append(column);
  }
  const issues = element("div", undefined, "spread");
  for (const [title, ids] of [["filed", stats.filed], ["fixed by your PRs", [...stats.fixes]]]) {
    if (reviewOnly && title !== "filed") continue;
    const column = element("div");
    const label = number.format(ids.length) + (ids.length === 1 ? " issue " : " issues ") + title;
    if (ids.length) {
      const disclosure = element("details");
      disclosure.append(element("summary", label));
      for (const id of ids) {
        const link = element("a", "#" + id);
        link.href = repo + "/issues/" + id;
        disclosure.append(link);
      }
      column.append(disclosure);
    } else column.append(element("h4", label));
    issues.append(column);
  }
  const coverage = stats.reviewed ? " on " + stats.reviewed + (stats.reviewed === 1 ? " PR" : " PRs") : "";
  const reviewTotals = element("p", reviewLabel(stats.given) + " given" + coverage +
    (reviewOnly ? "" : " · " + reviewLabel(stats.received) + " received"));
  panel.append(element("h3", "Code reviews"), reviewTotals);
  if (!reviewOnly && maintainers.size) panel.append(element("p", stats.maintained + " of " + author.pulls.length +
    (author.pulls.length === 1 ? " PR" : " PRs") + " reviewed by a maintainer", "hint"));
  panel.append(people, element("h3", "Issues"), issues);
}

function lookup(raw, navigate = false) {
  const status = $("lookup-status");
  const login = parseHandle(raw);
  selected = login ? handles.get(login.toLowerCase()) : null;
  $("contributor").hidden = !selected;
  $("share-status").textContent = "";
  if (navigate) {
    const url = login ? cardURL(selected?.login ?? login) : new URL(location.href);
    if (!selected) url.hash = "";
    if (!login) url.searchParams.delete("user");
    if (url.href !== location.href) history.pushState(null, "", url);
  }
  if (!selected) {
    status.textContent = !snapshot ? "The contribution snapshot could not be loaded."
      : !login ? "Enter a GitHub username or a GitHub profile URL."
      : "No merged PRs or reviews for @" + login + " in this snapshot. See what counts below.";
    return;
  }

  status.textContent = "";
  $("user").value = selected.login;
  $("contributor-title").textContent = "@" + selected.login;
  $("profile").href = "https://github.com/" + selected.login;
  $("pull-heading").textContent = number.format(selected.pulls.length) + " merged pull " +
    (selected.pulls.length === 1 ? "request" : "requests");
  if (!selected.pulls.length) $("pull-heading").textContent = "PRs reviewed · by merge date";
  selected.stats = summarize(selected);
  showMetrics(selected);
  const list = $("pull-list");
  list.replaceChildren();
  const historyItems = selected.pulls.length ? selected.pulls : selected.reviews;
  for (const pull of [...historyItems].reverse()) {
    const entry = document.createElement("li");
    const link = document.createElement("a");
    const date = document.createElement("time");
    link.href = repo + "/pull/" + pull.pr;
    link.textContent = "#" + pull.pr + " · " + pull.title;
    date.dateTime = pull.date;
    date.textContent = dateLabel(pull.date);
    entry.append(link, date);
    if (pull.count) {
      entry.append(element("span", reviewLabel(pull.count), "delta"));
    } else if (selected.stats) {
      const [added, deleted] = snapshot.details[pull.pr];
      entry.append(lineCounts(added, deleted, "delta"));
    }
    list.append(entry);
  }
  renderCard();
  if (navigate) {
    play(selected);
  }
}

$("lookup").addEventListener("submit", (event) => {
  event.preventDefault();
  lookup($("user").value, true);
});
document.querySelectorAll('input[name="format"]').forEach((radio) => radio.addEventListener("change", renderCard));
let typeReady = false;
Promise.allSettled([
  document.fonts.load("800 60px Barlow"),
  document.fonts.load("400 60px Anton"),
]).then(() => {
  typeReady = true;
  renderCard();
});

$("download").addEventListener("click", () => {
  if (!selected) return;
  const file = ["electron-rewind-2026", selected.login, motifs[cover].toLowerCase(), format()].join("-") + ".png";
  $("card").toBlob((blob) => {
    if (!blob) {
      $("share-status").textContent = "Could not export the card. Try again.";
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = file;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    $("share-status").textContent = "PNG ready.";
  }, "image/png");
});
$("copy").addEventListener("click", async () => {
  if (!selected) return;
  const url = cardURL(selected.login);
  url.searchParams.set("cover", motifs[cover].toLowerCase());
  url.searchParams.set("format", format());
  const local = url.protocol === "file:" || ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  try {
    await navigator.clipboard.writeText(url.href);
    $("share-status").textContent = local ? "Local link copied. Host the site for a public link." : "Link copied.";
  } catch {
    const input = document.createElement("input");
    input.readOnly = true;
    input.value = url.href;
    input.setAttribute("aria-label", "Recap link");
    $("share-status").replaceChildren(document.createTextNode(local ? "Copy this local link: " : "Copy this link: "), input);
    input.select();
  }
});
function restore() {
  const params = new URLSearchParams(location.search);
  const user = params.get("user");
  const choice = motifs.findIndex(name => name.toLowerCase() === params.get("cover"));
  cover = choice < 0 ? 0 : choice;
  const size = params.get("format") === "story" ? "story" : "feed";
  document.querySelector('input[name="format"][value="' + size + '"]').checked = true;
  if ($("movie").open) $("movie").close();
  if (story.open) story.close();
  if ($("preview").open) $("preview").close();
  if (user) {
    $("user").value = user;
    lookup(user);
    if (selected && location.hash === "#contributor") $("contributor").scrollIntoView();
  } else {
    selected = null;
    $("contributor").hidden = true;
    $("user").value = "";
    $("lookup-status").textContent = "";
  }
}
window.addEventListener("popstate", restore);

const gold = "#ffce8d";
const paper = "#fff3dc";
const lilac = "#dcafe5";
const tau = Math.PI * 2;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const story = $("story");
const ink = $("orbit").getContext("2d");

function point(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, tau);
  ctx.fillStyle = color;
  ctx.fill();
}

function star(ctx, x, y, radius, color, rays = 4) {
  ctx.beginPath();
  for (let i = 0; i < rays * 2; i++) {
    const angle = Math.PI * i / rays;
    const length = i % 2 ? radius * .3 : radius;
    ctx.lineTo(x + length * Math.cos(angle), y + length * Math.sin(angle));
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function atom(time) {
  ink.clearRect(0, 0, 780, 380);
  ink.save();
  ink.translate(390, 190);
  for (const [i, x] of [-276, -217, 222, 283].entries()) {
    star(ink, x, [45, -94, 74, -53][i], 15 + 7 * Math.sin(time / 630 + i * 2), i % 2 ? lilac : gold);
  }
  for (const [index, color] of [gold, "#f990ac", lilac].entries()) {
    const phase = time / 2700 + index * 2.1;
    ink.save();
    ink.rotate(index * Math.PI / 3 - .22);
    ink.lineWidth = 8;
    ink.lineCap = "round";
    ink.strokeStyle = color;
    ink.beginPath();
    ink.ellipse(0, 0, 178, 65, 0, phase + .19, phase + tau - .19);
    ink.stroke();
    point(ink, 178 * Math.cos(phase), 65 * Math.sin(phase), 15, color);
    ink.restore();
  }
  star(ink, 0, 0, 44, paper, 8);
  ink.restore();
}

const observer = new IntersectionObserver(([entry]) => {
  cancelAnimationFrame(orbitFrame);
  if (entry.isIntersecting) {
    orbitStart = performance.now();
    animateAtom(orbitStart);
  }
});
let orbitFrame, orbitStart;
function animateAtom(time) {
  atom(time);
  if (!reduced.matches && time - orbitStart < 4800) orbitFrame = requestAnimationFrame(animateAtom);
}
atom(0);
observer.observe($("orbit"));

const motifs = ["Orbit", "Launch", "Summit", "Desktop", "Fireworks", "Station", "Cleanup", "Repairs", "Crew"];
let cover = 0;
const illustrations = [];
function setIllustration(index, src) {
  const image = new Image();
  illustrations[index] = image;
  image.onload = () => {
    $("covers").children[index].style.backgroundImage = "url(" + src + ")";
    if (cover === index) renderCard();
    if (story.open && paused) paintScene();
  };
  image.onerror = () => unavailableCover(index);
  image.src = src;
}

function unavailableCover(index) {
  $("covers").children[index].disabled = true;
  if (cover !== index) return;
  cover = 0;
  $("share-status").textContent = "Illustration unavailable. Reload to try again.";
  if (index !== 0) renderCard();
}

// Defer the extra artwork until the editor or a story opens. Embedded WebPs
// keep the canvas exportable even when opening the offline copy via file://.
let requestedArt;
function loadPanoramas() {
  if (requestedArt) return requestedArt;
  requestedArt = new Promise(resolve => {
    const script = document.createElement("script");
    script.src = "panoramas.js";
    script.onload = script.onerror = () => {
      for (let i = 1; i < motifs.length; i++) {
        const src = window.rewindPanoramas?.[motifs[i]];
        if (src) setIllustration(i, src);
        else unavailableCover(i);
      }
      resolve();
    };
    document.head.append(script);
  });
  return requestedArt;
}

for (const [index, name] of motifs.entries()) {
  const button = document.createElement("button");
  button.append(element("span", name));
  button.title = name;
  button.setAttribute("aria-label", name);
  button.onclick = () => {
    cover = index;
    renderCard();
  };
  $("covers").append(button);
}
setIllustration(0, window.orbitCover);

function renderCard() {
  if (!selected) return;
  loadPanoramas();
  if ($("covers").children[cover].disabled) cover = 0;
  [...$("covers").children].forEach((button, i) => button.setAttribute("aria-pressed", i === cover));
  const canvas = $("card");
  const tall = format() === "story";
  $("chosen").textContent = motifs[cover];
  $("dimensions").textContent = tall ? "1080 × 1920 px" : "1080 × 1350 px";
  const illustration = illustrations[cover];
  const ready = typeReady && illustration?.naturalWidth > 0;
  $("download").disabled = !ready;
  $("enlarge").disabled = !ready;
  if (!ready) {
    $("chosen").textContent += " …";
    return;
  }
  drawPoster(canvas, selected, tall, illustration, motifs[cover]);
}

$("enlarge").onclick = () => {
  $("proof").src = $("card").toDataURL();
  $("proof").alt = $("card").getAttribute("aria-label");
  $("preview").showModal();
};
$("close-preview").onclick = () => $("preview").close();
$("preview").onclick = event => {
  if (event.target !== $("close-preview")) $("preview").close();
};

function makeScenes(author, {video = false} = {}) {
  if (author && !author.pulls.length) {
    const {given, reviewed, outgoing} = author.stats;
    const first = author.reviews[0];
    const team = video ? [] : topFour(outgoing);
    return [
      {artIndex: 0, label: "Your year in review", title: reviewLabel(given),
        description: "You reviewed " + reviewed + (reviewed === 1 ? " PR that merged" : " PRs that merged") + " into Electron in 2026."},
      {artIndex: 8, label: "First reviewed PR to merge", title: "#" + first.pr,
        description: dateLabel(first.date) + " · " + first.title},
      ...(team.length ? [{artIndex: 7, label: "Your review crew", title: "Whose PRs you reviewed", reviewers: team, description: ""}] : []),
      {artIndex: 3, label: "Thank you, @" + author.login, title: "#" + author.reviewRank + " in reviews",
        description: "You were one of " + reviewLeaders.length + " people who reviewed merged PRs."},
    ];
  }
  const counts = author ? author.months : totals;
  const peak = Math.max(...counts);
  const leaders = counts.flatMap((value, i) => value === peak ? [new Date(2026, i, 1).toLocaleString("en", {month:"long"})] : []);
  const peakNames = leaders.length <= 2 ? leaders.join(" and ") : leaders.length + " months";
  const count = author ? author.pulls.length : snapshot.pulls.length;
  const first = author?.pulls[0];
  const latest = author?.pulls.at(-1);
  const clean = title => title.replace(/\x60/g, "");
  const opening = author
    ? ["Your first merge of 2026", "#" + first.pr, dateLabel(first.date) + " · " + clean(first.title)]
    : ["January 15, 2026", "Electron 40", "The first of six major releases this year shipped with Chromium 144 and Node.js 24."];
  const busiest = count === 1
    ? ["The month you joined in", leaders[0], "Your PR was one of " + totals[monthOf(first.date)] + " merged into main that month."]
    : ["Peak activity", peakNames, leaders.length === 1 ? peak + " pull requests merged that month." : "Tied for the lead with " + peak + (peak === 1 ? " merge each." : " merges each.")];
  let detail = count === 1 || !author
    ? ["Behind the code", authors.size + " people", author ? "You were one of the people whose work landed in Electron this year." : "Each opened at least one pull request that merged into main."]
    : ["Your latest merge · #" + latest.pr, dateLabel(latest.date), clean(latest.title)];
  if (author?.stats && count > 1) {
    const { added, deleted } = author.stats;
    detail = ["Across your merged PRs", number.format(added + deleted) + " lines changed",
      number.format(added) + " added and " + number.format(deleted) + " deleted."];
  }
  const finale = author
    ? ["Thank you, @" + author.login, count + (count === 1 ? " merged PR" : " merged PRs"), count === 1 ? "Your change is part of Electron. Pick an illustration for your card." : "You landed changes on " + author.days.size + (author.days.size === 1 ? " day" : " different days") + " this year."]
    : ["Electron · 2026", number.format(count) + " merges", "Six major releases, from Electron 40 to 45. Thank you for being part of this year."];
  const chapters = [opening, busiest, detail].map(([label, title, description], artIndex) =>
    ({ label, title, description, artIndex }));
  if (author?.stats) {
    const { largest, cleanup, fixes, incoming, given, received, reviewed, maintained } = author.stats;
    finale[2] = "You ranked #" + author.rank + " of " + authors.size + " contributors by merged PRs, with " +
      author.days.size + (author.days.size === 1 ? " active day." : " active days.");
    const change = (record, addition) => {
      const direction = addition ? "added" : "deleted";
      const repeat = !addition && record && largest?.pull.pr === record.pull.pr;
      return {
        artIndex: addition ? 4 : 5,
        label: addition ? "Your biggest PR" : "Your biggest cleanup",
        title: record ? number.format(record.lines) + (record.lines === 1 ? " line " : " lines ") + direction
          : "No lines " + direction,
        description: record ? (repeat ? "The same PR, #" : "#") + record.pull.pr + " · " + clean(record.pull.title)
          : "Your merged PRs recorded no " + (addition ? "additions." : "deletions."),
      };
    };
    const fixed = [...fixes].sort((a, b) => a - b);
    const names = fixed.slice(0, 4).map(id => "#" + id).join(", ");
    let reviewCaption = "You submitted no reviews on other merged PRs.";
    if (given) {
      reviewCaption = "You reviewed " + reviewed + (reviewed === 1 ? " PR" : " PRs") +
        (video ? " that merged into Electron." : " and received " + reviewLabel(received) + " on your own.");
    } else if (maintained) {
      reviewCaption = count === 1 ? "An Electron maintainer reviewed your PR." :
        "Electron maintainers reviewed " + (maintained === count ? "all " + count : maintained + " of your " + count) + " merged PRs.";
    }
    chapters.push(change(largest, true), change(cleanup, false), {
      artIndex: 6,
      label: "Issues closed by your PRs",
      title: fixed.length + (fixed.length === 1 ? " issue fixed" : " issues fixed"),
      description: names ? names + (fixed.length > 4 ? " and " + (fixed.length - 4) + " more" : "")
        : "GitHub linked no closed issues to these merges.",
    });
    if (given || !video) {
      chapters.push({
        artIndex: 8,
        label: "Code reviews",
        title: given ? reviewLabel(given) + " given" : reviewLabel(received) + " received",
        description: reviewCaption,
      });
    }
    if (!video) {
      const reviewers = topFour(incoming);
      chapters.push({
        artIndex: 7,
        label: "Your review crew",
        title: reviewers.length ? "Who helped you land it" : "No linked reviewers",
        description: reviewers.length ? "" : "No teammate submitted a review before these PRs merged.",
        reviewers,
      });
    }
  }
  chapters.push({label: finale[0], title: finale[1], description: finale[2], artIndex: 3});
  return chapters;

}

let slides, current, elapsed, frame, lastTime, paused, personal;
const duration = 5200;
const introDuration = 1650;
const waveDuration = 720;
const chapterTime = duration + waveDuration / 2;
const finaleTime = 6400;

function syncStorySound() {
  if (!story.open || paused || document.hidden) return soundtrack.stop();
  const switching = transition && current !== transition.index;
  const offset = switching
    ? transition.index * chapterTime + performance.now() - transition.start - waveDuration / 2
    : current * chapterTime + elapsed;
  soundtrack.sync(slides.length, Math.max(0, introDuration + offset) / 1000);
}
const bars = document.querySelector(".progress");
const drawStage = storyStage($("sky-stage"), $("visual"));
for (const image of backdrops.values()) image.onload = () => {
  if (story.open && paused) paintScene();
};
const tide = $("tide");
let transition;
let tideFrame;

function stopTide() {
  cancelAnimationFrame(tideFrame);
  transition = null;
  tide.hidden = true;
}

function goTo(index) {
  if (index < 0 || index >= slides.length) return;
  if (index === current) {
    stopTide();
    refreshStage();
    return;
  }
  if (paused || reduced.matches || elapsed < 0) {
    stopTide();
    showSlide(index);
    return;
  }
  stopTide();
  cancelAnimationFrame(frame);
  transition = {index, start: performance.now(), backwards: index < current};
  tide.hidden = false;
  syncStorySound();
  sweepScene(transition.start);
}

function sweepScene(now) {
  if (!transition || !story.open) return;
  const {index, start, backwards} = transition;
  const progress = (now - start) / waveDuration;
  if (progress >= .5 && current !== index) showSlide(index);
  if (progress >= 1) return stopTide();
  drawTide(tide, palettes[slides[index].artIndex], progress, backwards);
  tideFrame = requestAnimationFrame(sweepScene);
}

function updatePauseButton() {
  $("pause").dataset.paused = paused;
  $("pause").textContent = paused ? "Play" : "Pause";
  $("pause").setAttribute("aria-label", $("pause").textContent);
}

function play(author) {
  stopTide();
  loadPanoramas();
  personal = Boolean(author);
  slides = makeScenes(author);
  bars.replaceChildren(...slides.map(() => document.createElement("i")));
  paused = reduced.matches;
  soundtrack.stop();
  if (!paused) soundtrack.unlock();
  if (!story.open) story.showModal();
  showSlide(0, true);
}

function showSlide(index, opening = false) {
  cancelAnimationFrame(frame);
  if (index >= slides.length) return finish();
  current = index;
  elapsed = opening && !reduced.matches ? -introDuration : 0;
  $("aperture").hidden = elapsed >= 0;
  lastTime = performance.now();
  const final = current === slides.length - 1;

  for (const animation of $("scene").getAnimations({ subtree: true })) animation.cancel();
  const { label: chapter, title: headline, description: caption, artIndex, reviewers } = slides[index];
  story.dataset.page = artIndex;
  story.classList.toggle("pr-number", artIndex === 0 && headline.startsWith("#"));
  story.style.setProperty("--sky-color", palettes[artIndex][0]);
  story.style.setProperty("--accent", palettes[artIndex][1]);
  $("crew").replaceChildren();
  for (const [name, count] of reviewers ?? []) {
    const row = element("li");
    row.append(element("strong", "@" + name), element("span", count + (count === 1 ? " PR" : " PRs")));
    $("crew").append(row);
    if (!reduced.matches && !paused) {
      row.animate([{ opacity: .35, transform: "translateX(-10px)" }, { opacity: 1, transform: "none" }],
        {duration: 360, delay: ($("crew").childElementCount - 1) * 300, fill: "backwards"});
    }
  }
  $("chapter").textContent = chapter;
  $("headline").textContent = headline;
  $("caption").textContent = caption;
  $("moment").textContent = personal ? "@" + selected.login : "Electron 2026";
  $("position").textContent = (index + 1) + " / " + slides.length;
  $("prev").disabled = index === 0;
  $("final-video").hidden = !final || !personal;
  $("position").hidden = final;
  $("next").textContent = final ? (personal ? "Make my card →" : "Explore recap →") : "Next →";
  $("skip").textContent = final ? "Replay ↻" : personal ? "Skip to card ↗" : "Skip to recap ↗";
  updatePauseButton();
  $("scene").scrollTop = 0;
  if (!reduced.matches && !paused && elapsed >= 0) {
    for (const [i, id] of ["chapter", "headline", "caption"].entries()) {
      $(id).animate([{opacity:0, translate:"0 25px"}, {opacity:1, translate:"0 0"}],
        {duration:620, delay:100 + i * 100, easing:"cubic-bezier(.2,.7,.26,1)", fill:"backwards"});
    }
  }
  tick(lastTime);
}

function tick(now) {
  if (!story.open) return;
  const final = current === slides.length - 1;
  if (!paused && !document.hidden) elapsed += Math.min(now - lastTime, 100);
  lastTime = now;
  syncStorySound();
  if (elapsed < 0) {
    drawStage(0, 0, false);
    telescopeIntro($("aperture"), $("visual"), 1 + elapsed / introDuration);
    if (!paused) frame = requestAnimationFrame(tick);
    return;
  }
  $("aperture").hidden = true;
  if (!paused && !final && elapsed >= duration) return goTo(current + 1);
  [...bars.children].forEach((bar, index) => {
    const percent = index < current || final ? 100 : index === current ? elapsed / duration * 100 : 0;
    bar.style.setProperty("--done", percent + "%");
  });
  paintScene();
  if (!paused && !document.hidden && !(final && reduced.matches)) frame = requestAnimationFrame(tick);
}

function paintScene() {
  const still = reduced.matches || (paused && elapsed === 0);
  drawStage(slides[current].artIndex, Math.max(0, elapsed), still);
}

function refreshStage() {
  if (!story.open || document.hidden) return;
  cancelAnimationFrame(frame);
  if (transition && current !== transition.index) return;
  lastTime = performance.now();
  tick(lastTime);
}
window.addEventListener("resize", refreshStage);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) soundtrack.stop();
  else refreshStage();
});
window.addEventListener("pagehide", soundtrack.stop);
$("scene").addEventListener("scroll", () => {
  if (story.open && paused) paintScene();
});

function finish() {
  soundtrack.stop();
  stopTide();
  cancelAnimationFrame(frame);
  const destination = personal ? $("contributor") : $("community");
  story.close();
  $("aperture").hidden = true;
  destination.scrollIntoView();
  destination.querySelector("h2").focus({preventScroll:true});
  if (personal && !reduced.matches) {
    $("card").animate([{opacity:.4, transform:"translateY(18px)"},{opacity:1,transform:"none"}],
      {duration:600,easing:"ease-out"});
  }
}
story.onclose = () => {
  if (story.open) return;
  soundtrack.stop();
  stopTide();
  cancelAnimationFrame(frame);
};
story.oncancel = event => { event.preventDefault(); finish(); };
$("pause").onclick = () => {
  stopTide();
  if (elapsed < 0) elapsed = 0;
  paused = !paused;
  if (!paused) soundtrack.unlock();
  updatePauseButton();
  if (paused) {
    // Keep the text readable even when paused during its entrance.
    for (const animation of $("scene").getAnimations({ subtree: true })) animation.finish();
  }
  cancelAnimationFrame(frame);
  lastTime = performance.now();
  tick(lastTime);
};
$("skip").onclick = () => current === slides.length - 1 ? play(personal ? selected : null) : finish();
function move(direction) {
  const index = (transition?.index ?? current) + direction;
  if (index === slides.length && current === slides.length - 1) finish();
  else goTo(index);
}
$("next").onclick = () => move(1);
$("prev").onclick = () => move(-1);
story.onkeydown = event => {
  if (event.key === "ArrowRight") move(1);
  if (event.key === "ArrowLeft") move(-1);
};
$("replay").onclick = () => play(selected);
$("watch").onclick = $("community-play").onclick = () => play(null);
restore();
