const assert = require("assert");
// Parity check, JavaScript side: the same inputs through fakepi.js.   node parity_js.js runs.json py.json
const path = require("path");
const {FakePi} = require(path.join(__dirname, "..", "fakepi.js"));
const runs = require(path.resolve(process.argv[2]));
const py = require(path.resolve(process.argv[3]));
const BASE = Object.assign({}, runs.config, {ollama_url: "http://192.168.1.150:11434"});
const CASES = [
  {"ollama_url": "192.168.1.150:11434", "model": "qwen2.5-coder:3b", "max_attempts": "5", "min_strength": "70"},
  {"ollama_url": "http://pi.local"}, {"ollama_url": "https://x.y:8080/"}, {"ollama_url": "bad url!"}, {"ollama_url": ""},
  {"ollama_url": "  10.0.0.5  "}, {"ollama_url": null}, {"ollama_url": 12345}, {"model": "   "}, {"model": null},
  {"max_attempts": "0"}, {"max_attempts": "11"}, {"max_attempts": "abc"}, {"max_attempts": "5.5"}, {"max_attempts": 7},
  {"max_attempts": 7.9}, {"max_attempts": null}, {"max_attempts": true}, {"max_attempts": " 3 "}, {"max_attempts": "1_0"},
  {"max_attempts": "_1"}, {"max_attempts": "+4"}, {"max_attempts": []},
  {"min_strength": "-1"}, {"min_strength": "101"}, {"min_strength": ""}, {"min_strength": " 80 "}, {"min_strength": 0}, {},
];
let ok = 0, bad = 0;
const check = (name, a, b) => { try { assert.deepStrictEqual(a, b); ok++; } catch (e) { bad++; console.log("DIFF", name, "\n  js:", JSON.stringify(a), "\n  py:", JSON.stringify(b)); } };
const pi = new FakePi(runs);
CASES.forEach((body, i) => {
  pi.config = Object.assign({}, BASE);
  const [code, res] = pi.setConfig(body);
  check(`config ${JSON.stringify(body)}`, [code, res], py.config[i]);
});
// lessons, from nothing, through the recorded jobs in order
pi.config = Object.assign({}, BASE); pi.lessons = {};
const strip = l => (l.lessons || []).forEach(x => delete x.last);
runs.scenarios.forEach((s, i) => {
  const used = pi.lessonsToUse();
  const job = JSON.parse(JSON.stringify(s.job)); job.lessons_used = used;
  const learned = pi.learnFrom(job);
  const api = pi.lessonsGet(); strip(api);
  check(`lessons step ${s.id}`, {used, learned, api}, py.lessons_seq[i]);
  check(`recorded lessons_used ${s.id}`, used, s.job.lessons_used);
  check(`recorded learned ${s.id}`, learned, s.job.learned);
});
const noLast = d => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).filter(([a]) => a !== "last"))]));
check("final lessons", noLast(pi.lessons), py.lessons_final);
check("final lessons = recorded", noLast(pi.lessons), noLast(runs.lessons_final));
[{"action": "enable", "enabled": false}, {"action": "enable", "enabled": true}, {"action": "forget", "kind": "math"},
 {"action": "forget", "kind": "nope"}, {"action": "huh"}, {"action": "forget_all"}].forEach((body, i) => {
  const [code, res] = pi.lessonsPost(body); strip(res);
  check(`lessons post ${JSON.stringify(body)}`, [code, res], py.lessons_posts[i]);
});
pi.config = Object.assign({}, BASE);
[{"mode": "x"}, {"mode": "build", "task": "abc"}, {"mode": "build", "task": "    hi    "}, {"mode": "fix", "code": "   "},
 {"mode": "fix"}, {"mode": null}].forEach((body, i) => check(`start ${JSON.stringify(body)}`, pi.start(body), py.starts[i]));
console.log(`${ok} same, ${bad} different`);
process.exit(bad ? 1 : 0);
