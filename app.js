"use strict";

const byId = (id) => document.getElementById(id);
const editor = byId("editor");
const form = byId("resource-form");
const description = byId("description");
const singlish = byId("singlish");
const search = byId("search");
const typeFilter = byId("type-filter");
const storageKey = "resource-library-v1";
const normalize = (value) => value.normalize("NFC").toLowerCase();
let selectedCategory = null;
let editingId = null;
let resources = [];
let storageAvailable = true;

function openUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol === "https:" || url.protocol === "http:") return url;
  } catch {
    return null;
  }
  return null;
}

function readResources() {
  const stored = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
  if (!Array.isArray(stored)) throw new Error("Invalid library");
  return stored.filter((entry) => entry &&
    ["id", "title", "url", "description", "category"].every((key) => typeof entry[key] === "string") &&
    ["Link", "Video"].includes(entry.kind) && openUrl(entry.url));
}

try {
  resources = readResources();
  singlish.checked = localStorage.getItem("resource-library-singlish") === "on";
} catch {
  storageAvailable = false;
  byId("storage-error").textContent = "The saved library could not be loaded. Check your browser storage settings.";
}

function saveResources(change) {
  try {
    if (!storageAvailable) throw new Error("Storage unavailable");
    const next = change(readResources());
    localStorage.setItem(storageKey, JSON.stringify(next));
    resources = next;
    return true;
  } catch {
    byId("form-error").textContent = "Changes could not be saved. Check your browser storage settings.";
    return false;
  }
}

function element(tag, label, className) {
  const node = document.createElement(tag);
  if (label) node.textContent = label;
  if (className) node.className = className;
  return node;
}

function button(label, action, className = "quiet") {
  const node = element("button", label, className);
  node.type = "button";
  node.addEventListener("click", action);
  return node;
}

function openEditor(entry) {
  form.reset();
  try {
    singlish.checked = localStorage.getItem("resource-library-singlish") === "on";
  } catch {
    singlish.checked = false;
  }
  updateTypingControls();
  editingId = entry?.id ?? null;
  byId("editor-title").textContent = entry ? "Edit resource" : "Add resource";
  byId("title").value = entry?.title ?? "";
  byId("url").value = entry?.url ?? "";
  byId("category").value = entry?.category ?? selectedCategory ?? "";
  byId("kind").value = entry?.kind ?? (typeFilter.value || "Link");
  description.value = entry?.description ?? "";
  byId("delete").hidden = !entry;
  byId("form-error").textContent = "";
  editor.showModal();
}

function renderCard(entry) {
  const card = element("article", "", "card");
  const heading = element("div", "", "card-head");
  const title = element("h3");
  const link = element("a", entry.title);
  link.href = entry.url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  title.append(link);
  const edit = button("Edit", () => openEditor(entry));
  edit.setAttribute("aria-label", "Edit " + entry.title);
  heading.append(title, edit);
  card.append(heading);

  const domain = openUrl(entry.url).hostname;
  card.append(element("small", [entry.kind, entry.category || "Uncategorized", domain].join(" · ")));
  if (entry.description) {
    const note = element("p", entry.description);
    if (/[\u0d80-\u0dff]/.test(entry.description)) note.lang = "si";
    card.append(note);
  }
  return card;
}

function renderResults() {
  const terms = normalize(search.value).trim().split(/\s+/).filter(Boolean);
  const visible = resources.filter((entry) => {
    const text = normalize([entry.title, entry.description, entry.url, entry.category || "Uncategorized", entry.kind].join(" "));
    return (selectedCategory === null || normalize(entry.category) === normalize(selectedCategory)) &&
      (!typeFilter.value || entry.kind === typeFilter.value) &&
      terms.every((term) => text.includes(term));
  });
  byId("count").textContent = visible.length + (visible.length === 1 ? " resource" : " resources");
  const results = byId("results");
  results.replaceChildren(...visible.map(renderCard));
  if (visible.length) return;

  const empty = element("div", "", "empty");
  const hasResources = resources.length > 0;
  empty.append(
    element("h2", hasResources ? "No matching resources" : "Your library is empty"),
    element("p", hasResources ? "Try a different search or clear the filters." : "Add a link or video to get started."),
    hasResources ? button("Clear filters", () => {
      search.value = "";
      typeFilter.value = "";
      selectedCategory = null;
      render();
      search.focus();
    }) : button("Add your first resource", () => openEditor(), "primary")
  );
  results.append(empty);
}

function render() {
  const categories = new Map();
  for (const { category } of resources) categories.set(normalize(category), category);
  if (selectedCategory !== null && !categories.has(normalize(selectedCategory))) selectedCategory = null;

  const names = [...categories.values()].sort((a, b) => a.localeCompare(b));
  byId("category-options").replaceChildren(...names.filter(Boolean).map((name) => new Option(name, name)));
  byId("categories").replaceChildren(...[null, ...names].map((name) => {
    const option = button(name === null ? "All categories" : name || "Uncategorized", () => {
      selectedCategory = name;
      render();
      byId("categories").querySelector('[aria-pressed="true"]').focus();
    });
    option.setAttribute("aria-pressed", String(
      name === null || selectedCategory === null ? name === selectedCategory : normalize(name) === normalize(selectedCategory)
    ));
    return option;
  }));
  renderResults();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = byId("title").value.trim();
  const url = openUrl(byId("url").value.trim());
  if (!title || !url) {
    byId("form-error").textContent = "Enter a title and a URL beginning with https:// or http://.";
    return;
  }
  const entry = {
    id: editingId ?? (globalThis.crypto?.randomUUID?.() ?? String(Date.now()) + Math.random()),
    title,
    url: url.href,
    category: byId("category").value.trim(),
    kind: byId("kind").value,
    description: description.value.trim()
  };
  if (!saveResources((current) => editingId
    ? current.map((item) => item.id === editingId ? entry : item)
    : [entry, ...current])) return;
  editor.close();
  search.value = "";
  typeFilter.value = "";
  selectedCategory = null;
  render();
});

byId("delete").addEventListener("click", () => {
  if (!confirm("Delete this resource?")) return;
  if (!saveResources((current) => current.filter((entry) => entry.id !== editingId))) return;
  editor.close();
  render();
  byId("add").focus();
});

byId("add").addEventListener("click", () => openEditor());
byId("cancel").addEventListener("click", () => editor.close());
search.addEventListener("input", renderResults);
typeFilter.addEventListener("change", renderResults);

function updateTypingControls() {
  byId("sinhala-help").hidden = !singlish.checked;
  byId("convert").hidden = !singlish.checked;
}

singlish.addEventListener("change", () => {
  updateTypingControls();
  try {
    localStorage.setItem("resource-library-singlish", singlish.checked ? "on" : "off");
  } catch {
    // The toggle still works for the open editor.
  }
});

description.addEventListener("beforeinput", (event) => {
  if (!singlish.checked || event.isComposing || !event.cancelable) return;
  const newline = event.inputType === "insertLineBreak";
  if (!newline && (event.inputType !== "insertText" || !/^[ .,!?;:]$/.test(event.data ?? ""))) return;
  const { value, selectionStart: end, selectionEnd } = description;
  if (end !== selectionEnd) return;
  const word = value.slice(0, end).match(/(?:^|[\s([{“"'])([A-Za-z]+)$/)?.[1];
  if (!word) return;
  const converted = toSinhala(word);
  if (converted === word) return;
  const replacement = converted + (newline ? "\n" : event.data);
  if (value.length - word.length + replacement.length > description.maxLength) return;
  event.preventDefault();
  description.setRangeText(replacement, end - word.length, end, "end");
});

byId("convert").addEventListener("click", () => {
  let { selectionStart: start, selectionEnd: end, value } = description;
  if (start === end) {
    start -= value.slice(0, start).match(/[A-Za-z]+$/)?.[0].length ?? 0;
    end += value.slice(end).match(/^[A-Za-z]+/)?.[0].length ?? 0;
  }
  const converted = toSinhala(value.slice(start, end));
  if (value.length - (end - start) + converted.length <= description.maxLength) {
    description.setRangeText(converted, start, end, "end");
  }
  description.focus();
});

window.addEventListener("storage", (event) => {
  if (event.key !== storageKey && event.key !== null) return;
  try {
    resources = readResources();
    render();
  } catch {
    byId("storage-error").textContent = "The saved library could not be refreshed.";
  }
});

render();
