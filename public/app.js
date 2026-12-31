import { analyze, toMarkdown } from "./analyzer.js";

const $ = id => document.getElementById(id);
const KEY = "meetmind-v1";
let state = { lines: [], speakers: ["Speaker 1", "Speaker 2"], elapsed: 0, summary: "" };
try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  if (saved && Array.isArray(saved.lines)) state = { ...state, ...saved };
} catch {}

let listening = false, recognition = null, startedAt = 0;
let session = 0; // changes on clear/demo so a late AI reply is ignored

const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} };
const el = (tag, text, cls) => {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  if (cls) e.className = cls;
  return e;
};
const notice = msg => { $("notice").textContent = msg; $("notice").hidden = !msg; };
const elapsed = () => state.elapsed + (listening ? Date.now() - startedAt : 0);
const clock = ms => {
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600);
  return (h ? h + ":" : "") + [Math.floor(s / 60) % 60, s % 60].map(n => String(n).padStart(2, "0")).join(":");
};

function addLine(text, speaker = $("speaker").value) {
  text = text.trim();
  if (!text) return;
  state.lines.push({ speaker, text, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) });
  save();
  render();
}

function renderList(id, items, extra) {
  const list = $(id);
  list.replaceChildren(...items.map(item => {
    const li = el("li", item.text);
    if (extra) li.append(el("span", extra(item), "tag"));
    return li;
  }));
  if (!items.length) list.append(el("li", "Nothing yet", "empty"));
}

function renderSpeakers() {
  const current = $("speaker").value;
  $("speaker").replaceChildren(...state.speakers.map(s => el("option", s)));
  if (state.speakers.includes(current)) $("speaker").value = current;
}

function render() {
  const a = analyze(state.lines);
  $("transcript").replaceChildren(...state.lines.map((line, i) => {
    const row = el("div", undefined, "row");
    const body = el("div");
    body.append(el("b", line.speaker), el("span", line.text));
    const del = el("button", "✕");
    del.title = "Delete line";
    del.onclick = () => { state.lines.splice(i, 1); save(); render(); };
    row.append(el("small", line.time), body, del);
    return row;
  }));
  $("transcript").scrollTop = $("transcript").scrollHeight;
  $("sWords").textContent = a.words;
  $("sActions").textContent = a.actions.length;
  $("sDecisions").textContent = a.decisions.length;
  $("sQuestions").textContent = a.questions.length;
  renderList("actions", a.actions, x => x.owner + (x.due ? " · " + x.due : ""));
  renderList("decisions", a.decisions);
  renderList("questions", a.questions);
  renderList("risks", a.risks);
  $("keywords").replaceChildren(...a.keywords.map(([w, n]) => el("span", `${w} ×${n}`)));
  $("share").replaceChildren(...Object.entries(a.speakers).flatMap(([name, n]) => {
    const pct = Math.round((n / a.words) * 100) || 0;
    const bar = el("div", undefined, "bar");
    bar.style.width = pct + "%";
    return [el("div", `${name} — ${pct}%`), bar];
  }));
  $("summary").textContent = state.summary;
}

function setListening(on) {
  if (on && !listening) startedAt = Date.now();
  if (!on && listening) { state.elapsed += Date.now() - startedAt; save(); }
  listening = on;
  document.body.classList.toggle("live", on);
  $("status").textContent = on ? "Listening" : "Stopped";
  $("start").disabled = on;
  $("stop").disabled = !on;
  $("lang").disabled = on;
}

function startListening() {
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Speech) return notice("This browser has no live speech recognition. Use Chrome or Edge, or type lines below.");
  notice("");
  const rec = new Speech();
  recognition = rec;
  rec.lang = $("lang").value;
  rec.continuous = true;
  rec.interimResults = true;
  let failures = 0;
  rec.onresult = event => {
    failures = 0;
    let interim = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      if (result.isFinal) addLine(result[0].transcript);
      else interim += result[0].transcript;
    }
    $("interim").textContent = interim;
  };
  rec.onerror = event => {
    if (event.error === "no-speech" || event.error === "aborted") return;
    const messages = {
      "not-allowed": "Microphone access was blocked. Allow it in your browser's site settings.",
      "audio-capture": "No microphone found.",
      "network": "Speech service unreachable. Check your internet connection."
    };
    notice(messages[event.error] || "Speech recognition error: " + event.error);
    if (event.error !== "network" || ++failures > 3) setListening(false);
  };
  rec.onend = () => {
    $("interim").textContent = "";
    if (rec !== recognition) return;
    if (!listening) { recognition = null; return; }
    // browsers end recognition after silence, so restart it
    setTimeout(() => {
      if (listening && rec === recognition) try { rec.start(); } catch {}
    }, 300);
  };
  try { rec.start(); setListening(true); }
  catch (e) { notice("Could not start the microphone: " + e.message); }
}

function reset(lines, speakers) {
  if (recognition) { const rec = recognition; recognition = null; rec.abort(); }
  setListening(false);
  session++;
  state = { lines, speakers, elapsed: 0, summary: "" };
  $("interim").textContent = "";
  $("status").textContent = "Ready";
  notice("");
  save(); renderSpeakers(); render();
}

$("start").onclick = startListening;
$("stop").onclick = () => { setListening(false); recognition?.stop(); };
$("manual").onsubmit = e => { e.preventDefault(); addLine($("manualText").value); $("manualText").value = ""; };
$("addSpeaker").onclick = () => {
  const name = prompt("Speaker name")?.trim();
  if (!name) return;
  if (!state.speakers.includes(name)) state.speakers.push(name);
  save(); renderSpeakers(); $("speaker").value = name;
};
$("clear").onclick = () => {
  if (confirm("Delete this meeting's transcript?")) reset([], ["Speaker 1", "Speaker 2"]);
};
$("demo").onclick = () => {
  if (state.lines.length && !confirm("Replace the current transcript with the demo?")) return;
  const demo = [
    ["Priya", "Let's review the launch plan for the mobile app."],
    ["Rahul", "The payment bug is still a blocker for the launch."],
    ["Priya", "Can you fix the payment bug by Friday?"],
    ["Rahul", "Yes, I will fix it by Friday."],
    ["Anita", "We decided to launch the app in January."],
    ["Anita", "I'll prepare the launch emails next week."],
    ["Priya", "Who is handling customer support after launch?"]
  ];
  reset(demo.map(([speaker, text], i) => ({ speaker, text, time: "10:0" + i })), ["Priya", "Rahul", "Anita"]);
};
$("export").onclick = () => {
  if (!state.lines.length) return notice("Nothing to export yet.");
  const url = URL.createObjectURL(new Blob([toMarkdown(state.lines, analyze(state.lines), state.summary)], { type: "text/markdown" }));
  const link = Object.assign(el("a"), { href: url, download: `meetmind-${new Date().toISOString().slice(0, 10)}.md` });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
$("summarize").onclick = async () => {
  if (!state.lines.length) return notice("Add some transcript first.");
  const mine = session, button = $("summarize");
  button.disabled = true;
  $("summary").textContent = "Thinking…";
  try {
    const res = await fetch("/api/summarize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        accessCode: $("code").value,
        transcript: state.lines.map(l => `${l.speaker}: ${l.text}`).join("\n")
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `AI summary is unavailable (HTTP ${res.status}).`);
    if (mine !== session) return;
    state.summary = data.summary;
    notice("");
    save();
  } catch (e) {
    if (mine === session) notice(e.message);
  } finally {
    button.disabled = false;
    $("summary").textContent = state.summary;
  }
};

setInterval(() => { $("timer").textContent = clock(elapsed()); }, 500);
window.addEventListener("pagehide", () => { if (listening) setListening(false); });
renderSpeakers();
render();
