"use strict";

const byId = (id) => document.getElementById(id);
const editor = byId("editor");
const form = byId("resource-form");
const description = byId("description");
const singlish = byId("singlish");
const search = byId("search");
const typeFilter = byId("type-filter");
const storageKey = "resource-library-v1";
const categoryKey = "resource-library-categories-v1";
const normalize = (value) => value.normalize("NFC").toLowerCase();
let selectedCategory = null;
let selectedSubcategory = null;
let savedCategories = [];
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

function readResources(unreadable = []) {
  const stored = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
  if (!Array.isArray(stored)) throw new Error("Invalid library");
  const records = [];
  for (const entry of stored) {
    if (!entry || typeof entry.title !== "string" || !openUrl(entry.url) ||
        !["string", "number"].includes(typeof entry.id)) {
      unreadable.push(entry);
      continue;
    }
    records.push({
      ...entry,
      id: String(entry.id),
      kind: /^video$/i.test(entry.kind ?? entry.type) ? "Video" : "Link",
      category: String(entry.category ?? ""),
      subcategory: String(entry.subcategory ?? ""),
      description: String(entry.description ?? "")
    });
  }
  byId("storage-error").textContent = unreadable.length
    ? "Some saved resources could not be displayed. Their data is still stored." : "";
  return records;
}

function readCategories() {
  const stored = JSON.parse(localStorage.getItem(categoryKey) ?? "[]");
  if (!Array.isArray(stored)) throw new Error("Invalid categories");
  return stored.filter((entry) => entry && typeof entry.category === "string" && typeof entry.subcategory === "string");
}

try {
  resources = readResources();
  savedCategories = readCategories();
  singlish.checked = localStorage.getItem("resource-library-singlish") === "on";
} catch {
  storageAvailable = false;
  byId("storage-error").textContent = "The saved library could not be loaded. Check your browser storage settings.";
}

function categoryTree(entries = [...savedCategories, ...resources]) {
  const tree = new Map();
  for (const { category, subcategory } of entries) {
    const key = normalize(category);
    if (!tree.has(key)) tree.set(key, { name: category, children: new Map() });
    const { children } = tree.get(key);
    if (category && subcategory && !children.has(normalize(subcategory))) {
      children.set(normalize(subcategory), subcategory);
    }
  }
  return tree;
}

const alphabetical = (a, b) => a.localeCompare(b);

function updateSubcategoryOptions() {
  const parent = categoryTree().get(normalize(byId("category").value.trim()));
  const names = [...(parent?.children.values() ?? [])].sort(alphabetical);
  byId("subcategory-options").replaceChildren(...names.map((name) => new Option(name, name)));
}

function saveResources(change) {
  try {
    if (!storageAvailable) throw new Error("Storage unavailable");
    const unreadable = [];
    const next = change(readResources(unreadable));
    const serialized = JSON.stringify([...next, ...unreadable]);
    localStorage.setItem(storageKey, serialized);
    if (localStorage.getItem(storageKey) !== serialized) throw new Error("Save failed");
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
  byId("subcategory").value = entry?.subcategory ?? selectedSubcategory ?? "";
  updateSubcategoryOptions();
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
  const category = [entry.category || "Uncategorized", entry.subcategory].filter(Boolean).join(" / ");
  card.append(element("small", [entry.kind, category, domain].join(" · ")));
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
    const text = normalize([entry.title, entry.description, entry.url, entry.category || "Uncategorized", entry.subcategory, entry.kind].join(" "));
    return (selectedCategory === null || normalize(entry.category) === normalize(selectedCategory)) &&
      (selectedSubcategory === null || normalize(entry.subcategory) === normalize(selectedSubcategory)) &&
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
      selectedSubcategory = null;
      render();
      search.focus();
    }) : button("Add your first resource", () => openEditor(), "primary")
  );
  results.append(empty);
}

function categoryButton(label, category, subcategory = null) {
  const option = button(label, () => {
    selectedCategory = category;
    selectedSubcategory = subcategory;
    render();
    byId("categories").querySelector('[aria-pressed="true"]').focus();
  });
  const key = (name) => name === null ? null : normalize(name);
  option.setAttribute("aria-pressed", String(
    key(category) === key(selectedCategory) && key(subcategory) === key(selectedSubcategory)
  ));
  return option;
}

function render() {
  const tree = categoryTree();
  const selected = selectedCategory === null ? null : tree.get(normalize(selectedCategory));
  if (!selected) selectedCategory = null;
  if (selectedSubcategory !== null && !selected?.children.has(normalize(selectedSubcategory))) selectedSubcategory = null;

  const groups = [...tree.values()].sort((a, b) => alphabetical(a.name, b.name));
  byId("category-options").replaceChildren(...groups.filter(({ name }) => name).map(({ name }) => new Option(name, name)));
  updateSubcategoryOptions();
  const navigation = byId("categories");
  navigation.replaceChildren(categoryButton("All categories", null));
  for (const { name, children } of groups) {
    const group = element("div", "", "category-group");
    group.append(categoryButton(name || "Uncategorized", name));
    for (const child of [...children.values()].sort(alphabetical)) {
      const option = categoryButton(child, name, child);
      option.classList.add("subcategory");
      option.setAttribute("aria-label", name + " / " + child);
      group.append(option);
    }
    navigation.append(group);
  }
  renderResults();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = byId("title").value.trim();
  const url = openUrl(byId("url").value.trim());
  const category = byId("category").value.trim();
  const subcategory = byId("subcategory").value.trim();
  if (!title || !url) {
    byId("form-error").textContent = "Enter a title and a URL beginning with https:// or http://.";
    return;
  }
  if (subcategory && !category) {
    byId("form-error").textContent = "Enter a category for this subcategory.";
    byId("category").focus();
    return;
  }
  const entry = {
    id: editingId ?? (globalThis.crypto?.randomUUID?.() ?? String(Date.now()) + Math.random()),
    title,
    url: url.href,
    category,
    subcategory,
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
  selectedSubcategory = null;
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

byId("category").addEventListener("input", () => {
  byId("subcategory").value = "";
  updateSubcategoryOptions();
});

const categoryEditor = byId("category-editor");
const categoryForm = byId("category-form");
const parentCategory = byId("parent-category");
const categoryError = byId("category-error");

byId("add-category").addEventListener("click", () => {
  categoryForm.reset();
  categoryError.textContent = "";
  const names = [...categoryTree().values()].map(({ name }) => name).filter(Boolean).sort(alphabetical);
  parentCategory.replaceChildren(new Option("None (top-level category)", ""), ...names.map((name) => new Option(name, name)));
  parentCategory.value = names.find((name) => selectedCategory && normalize(name) === normalize(selectedCategory)) ?? "";
  categoryEditor.showModal();
});

byId("cancel-category").addEventListener("click", () => categoryEditor.close());
categoryForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = byId("category-name").value.trim();
  if (!name) {
    categoryError.textContent = "Enter a category name.";
    return;
  }
  const parent = parentCategory.value;
  try {
    const current = readCategories();
    const tree = categoryTree([...current, ...readResources()]);
    const duplicate = parent ? tree.get(normalize(parent))?.children.has(normalize(name)) : tree.has(normalize(name));
    if (duplicate) {
      categoryError.textContent = "This name already exists at this level.";
      return;
    }
    const next = [...current, { category: parent || name, subcategory: parent ? name : "" }];
    localStorage.setItem(categoryKey, JSON.stringify(next));
    savedCategories = next;
    categoryEditor.close();
    render();
  } catch {
    categoryError.textContent = "The category could not be saved. Check your browser storage settings.";
  }
});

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
  if (event.key !== storageKey && event.key !== categoryKey && event.key !== null) return;
  try {
    resources = readResources();
    savedCategories = readCategories();
    render();
  } catch {
    byId("storage-error").textContent = "The saved library could not be refreshed.";
  }
});

window.addEventListener("pageshow", (event) => {
  if (!event.persisted) {
    search.value = "";
    typeFilter.value = "";
    renderResults();
  }
});
render();
