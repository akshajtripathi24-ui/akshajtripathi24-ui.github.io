// A chat is a tree: editing a question or retrying an answer makes a new branch, and nothing is lost.
export const newChat = (id, account, extra = {}) => ({ id, account, title: "New chat", created: Date.now(), updated: Date.now(), nodes: {}, roots: [], leaf: null, ...extra });
export function add(chat, parent, node) {
  const id = "n" + (Object.keys(chat.nodes).length + 1);
  chat.nodes[id] = { ...node, id, parent, children: [], at: Date.now() };
  (parent ? chat.nodes[parent].children : chat.roots).push(id);
  chat.leaf = id; chat.updated = Date.now();
  return chat.nodes[id];
}
export function path(chat, leaf = chat.leaf) {
  const out = [];
  for (let n = chat.nodes[leaf]; n; n = chat.nodes[n.parent]) out.unshift(n);
  return out;
}
export const siblings = (chat, id) => { const p = chat.nodes[id].parent; return p ? chat.nodes[p].children : chat.roots; };
export function switchTo(chat, id) {   // show this version, then follow its newest replies down
  let n = chat.nodes[id];
  while (n.children.length) n = chat.nodes[n.children.at(-1)];
  chat.leaf = n.id;
}
export function titleFrom(text) {
  const t = text.replace(/```[\s\S]*?```/g, " ").replace(/\s+/g, " ").trim().replace(/^(please|can you|could you|hey|hi)[, ]+/i, "");
  if (!t) return "New chat";
  const cut = t.length <= 44 ? t : t.slice(0, 44).replace(/\s+\S*$/, "") + "…";
  return cut[0].toUpperCase() + cut.slice(1);
}
export function toMarkdown(chat) {
  return `# ${chat.title}\n\n` + path(chat).map((n) => `**${n.role === "user" ? "You" : "Akshaj Chatbot"}:**\n\n${n.content}`).join("\n\n---\n\n") + "\n";
}
export function matches(chat, q) {
  q = q.toLowerCase();
  return chat.title.toLowerCase().includes(q) || Object.values(chat.nodes).some((n) => n.content.toLowerCase().includes(q));
}
