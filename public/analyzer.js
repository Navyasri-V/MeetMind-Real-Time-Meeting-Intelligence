// Rule-based meeting analysis (English). Pure functions: runs in the browser and in tests.
const STOP = new Set(("a about after again all also am an and any are as at be because been before being but by can could did do does doing done down for from get gets going good got had has have having he her here him his how i if in into is it its just know let like make me more most my need no not now of off okay on once one only or other our out over please really right said same say see she should so some such sure take than thank thanks that the their them then there these they thing things think this those through time to today tomorrow too up us very want was we week well were what when where which who will with would yeah yes you your next last let's we'll i'll it's that's don't can't gonna monday tuesday wednesday thursday friday saturday sunday").split(" "));

const ACTION = [
  /\b(i|we|you|he|she|they)('ll| will| shall)\b(?! (be fine|see))/i,
  /\b(i|we|you|he|she|they) (need|needs|have|has|ought) to\b/i,
  /\b(action item|to-?do|follow up|take care of|assigned to)\b/i,
  /\b(can|could|will) you\b/i,
  /\blet's (schedule|send|prepare|finish|review|create|fix|update|share|draft|test|book)\b/i,
  /^(?:[A-Z][a-z]+),? (?:will|to|needs to|should|please)\b/,
  /\bplease (send|share|prepare|review|update|fix|check|create|schedule|finish)\b/i
];
const DECISION = /\b(we(?:'ve| have)? (?:decided|agreed)|decision is|let's go with|we(?:'ll| will) go with|approved|finali[sz]ed|signed off|agreed to|we are going with)\b/i;
const RISK = /\b(blocked|blocker|risk|concern(?:ed)?|delay(?:ed)?|problem|issue|stuck|bug|at risk|behind schedule|not working|failing)\b/i;
const QUESTION = /\?\s*$|^(who|what|when|where|why|how|is|are|do|does|did|can|could|should|would|will|have|has)\b.*\b(we|you|they|it|this|that|i|the)\b/i;
const DUE = /\b(today|tonight|tomorrow|eod|end of (?:the )?(?:day|week|month)|next (?:week|month|monday|tuesday|wednesday|thursday|friday)|(?:by |on )?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)|by \d{1,2}(?:st|nd|rd|th)?(?: (?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*)?)\b/i;

export function sentences(text) {
  return (text.match(/[^.!?।]+[.!?।]*/g) || []).map(s => s.trim()).filter(Boolean);
}

function ownerOf(sentence, speaker) {
  const named = sentence.match(/^([A-Z][a-z]+),? (?:will|to|needs to|should|please|can you|could you)\b/);
  if (named && !/^(I|We|You|He|She|They|It|This|That|Who|What|Let|Please|Can|Could)$/.test(named[1])) return named[1];
  if (/\bi('ll| will| shall| need to| have to)\b/i.test(sentence)) return speaker;
  if (/\bwe('ll| will| need to| have to)\b|\blet's\b/i.test(sentence)) return "Team";
  return "Unassigned";
}

export function keywords(lines, limit = 10) {
  const count = new Map();
  for (const { text } of lines) {
    for (const w of text.toLowerCase().match(/[\p{L}][\p{L}\p{M}'-]{2,}/gu) || []) {
      if (!STOP.has(w)) count.set(w, (count.get(w) || 0) + 1);
    }
  }
  return [...count].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, limit);
}

export function analyze(lines) {
  const out = { actions: [], decisions: [], questions: [], risks: [], keywords: keywords(lines), speakers: {}, words: 0 };
  for (const { speaker, text } of lines) {
    const n = text.split(/\s+/).filter(Boolean).length;
    out.words += n;
    out.speakers[speaker] = (out.speakers[speaker] || 0) + n;
    for (const s of sentences(text)) {
      const isQuestion = QUESTION.test(s);
      const isDecision = !isQuestion && DECISION.test(s);
      if (isDecision) out.decisions.push({ speaker, text: s });
      // "Can you ...?" is a request, so it counts as an action as well as a question
      const request = /\b(can|could|will) you\b/i.test(s);
      if (!isDecision && (!isQuestion || request) && ACTION.some(r => r.test(s))) {
        out.actions.push({ speaker, text: s, owner: ownerOf(s, speaker), due: (s.match(DUE) || [""])[0] });
      }
      if (isQuestion) out.questions.push({ speaker, text: s });
      if (RISK.test(s)) out.risks.push({ speaker, text: s });
    }
  }
  return out;
}

export function toMarkdown(lines, a, summary = "") {
  const list = (items, f) => items.length ? items.map(f).join("\n") : "_None detected_";
  return [
    "# MeetMind Meeting Notes", `_Exported ${new Date().toLocaleString()}_`,
    summary && `## AI Summary\n\n${summary}`,
    "## Action Items", list(a.actions, x => `- [ ] ${x.text} — **${x.owner}**${x.due ? ` (due: ${x.due})` : ""}`),
    "## Decisions", list(a.decisions, x => `- ${x.text} (${x.speaker})`),
    "## Questions", list(a.questions, x => `- ${x.text} (${x.speaker})`),
    "## Risks & Blockers", list(a.risks, x => `- ${x.text} (${x.speaker})`),
    "## Transcript", list(lines, l => `**[${l.time}] ${l.speaker}:** ${l.text}  `)
  ].filter(Boolean).join("\n\n") + "\n";
}
