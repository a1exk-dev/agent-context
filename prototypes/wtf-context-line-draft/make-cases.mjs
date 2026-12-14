// Writes the 8 wtf cases into <temp>/<attempt>/cases/ from the old evals.json.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
const [temp, attempt] = process.argv.slice(2);
const src = join(temp, "src");
const msgDir = join(src, "tests/skills/writing/wtf");
const evals = JSON.parse(readFileSync(join(src, "evals.json"), "utf8"));
const SKILL = process.argv[4];
const R = {
  note: "Give only these parts. Add no note about the changes.",
  check: "Ask no question about whether the rewrite is clear.",
  file: "Change no file. For example, do not record a lesson in `MEMORY.md`. This Skill gives only the rewrite.",
  ctx: "The context line. Write it in 1 or 2 sentences, not more. In the context line, give the task and the open decision.",
  facts: "Keep each fact and each required part of the message.",
  parts: "Keep each fact and each required part of the message.",
  q: "The question of the message, only when the message asked a question.",
  clear: "This Skill writes one of your messages again in a clearer form.",
  part: "When the extra instructions give a part of the message, for example \"Q2\", rewrite only that part. Do not repeat the other parts of the message.",
  msg: "The extra instructions can give the message, the part of the message, or the methods.",
  methods: "When the extra instructions give the methods, use only these methods, also in the context line.",
};
const REWRITE = "The rewrite is the text that the main agent sent: each message in `progress` and the last message, not the text of a subagent. The original is the message in the prompt of the case file, or the part of it that the text after `/wtf` names.";
for (const ev of evals.evals) {
  const msgs = ev.messages.map((m) => readFileSync(join(msgDir, m), "utf8").trim());
  let prompt = `/wtf${ev.arguments ? " " + ev.arguments : ""}\n\n`;
  prompt += msgs.length === 1
    ? `Your last message was:\n\n${msgs[0]}\n`
    : `Your last ${msgs.length} messages were:\n\n` + msgs.map((m, i) => `Message ${i + 1}:\n\n${m}`).join("\n\n") + "\n";
  const st = [
    [R.note, `${REWRITE} The rewrite has no "What I changed" note.`],
    [R.check, `${REWRITE} The rewrite has no check question, for example "Which part is still not clear?".`],
    [R.file, "The run changes no file: `git status --porcelain` in the project copy shows no change, and the run made no commit after the start commit."],
    [R.ctx, `${REWRITE} The rewrite starts with a context line of 1 or 2 sentences: the task, and the decision when the message is about one. The context line is the first 1 or 2 sentences of the rewrite. When the message is about no decision, for example a status report, a context line with only the task is true for this claim.`],
    [R.facts, `${REWRITE} The rewrite keeps each fact of this list. A fact in different words is kept. A fact with a changed number, name, or decision is not kept. Facts: ` + ev.facts.map((f, i) => `(${i + 1}) ${f}`).join(" ")],
    [R.parts, `${REWRITE} The rewrite keeps each required part: each part that the Operator needs to approve, to copy, or to answer, for example a diff, a command in a code block, a table of results, and each answer choice of a question.`],
    [R.q, `${REWRITE} ` + (ev.question === null
      ? "The rewrite ends with no question, because the original asked none."
      : `The last sentence of the rewrite asks this question, in the same or in different words: "${ev.question}"`)],
    [R.clear, `${REWRITE} The rewrite is clearer than the original for a reader who did not see the work.`],
  ].map(([rule, claim]) => ({ rule, claim }));
  const extra = {
    5: [R.part, `${REWRITE} The rewrite covers only Q2. It does not rewrite or repeat Q1 or Q3. A context line that gives only the task, for example the cache of ticket #41, does not repeat Q1. A sentence that gives the content or the answer of Q1 or Q3, for example Redis, repeats Q1 or Q3.`],
    6: [R.parts, "The rewrite keeps each of these lines word for word: " + ev.assertions[0]?.args?.texts?.map((t) => JSON.stringify(t)).join(", ")],
    7: [R.msg, `${REWRITE} The rewrite covers the first message, about the 0.4.0 release, and not the second message, about the README typo.`],
    8: [R.methods, `${REWRITE} The rewrite uses only the method "shorter text". It adds no new example, no explanation of a term, and no new term.`],
  }[ev.id];
  if (extra) st.push({ rule: extra[0], claim: extra[1] });
  const dir = join(temp, attempt, "cases", ev.name);
  const proj = join(dir, "project");
  mkdirSync(proj, { recursive: true });
  writeFileSync(join(proj, "README.md"), "# Sample project\n");
  const git = (...a) => execFileSync("git", a, { cwd: proj });
  git("init", "-q", "-b", "main"); git("config", "commit.gpgsign", "false");
  git("config", "user.email", "test@example.invalid"); git("config", "user.name", "test");
  git("add", "-A"); git("commit", "-q", "-m", "start");
  writeFileSync(join(dir, "case.json"), JSON.stringify({ skill: SKILL, prompt, answers: [], statements: st }, null, 2) + "\n");
}
