"use strict";

const statusLine = byId("sync-status");
const config = window.libraryConfig;
const db = config?.url && config.publishableKey && window.supabase?.createClient(
  config.url, config.publishableKey, { auth: { storageKey: "resource-library-auth" } }
);
const table = () => db.from("resource_libraries");
let busy = false;
let account = null;

function showBrowserSummary() {
  const summary = byId("browser-summary");
  try {
    const count = readResources().length;
    const categories = readCategories().length;
    summary.hidden = !count && !categories;
    summary.textContent = `This browser has ${count} resources and ${categories} saved categories. ` +
      (account ? "Choose Import from this browser to copy missing items to your account."
        : "Sign in or create an account here, then choose Import from this browser.");
  } catch {
    summary.hidden = false;
    summary.textContent = "Could not read this browser’s library. Keep your browser data intact.";
  }
}
showBrowserSummary();

function display(row) {
  cloud = row;
  resources = row.resources;
  savedCategories = row.categories;
  singlish.checked = row.singlish;
  byId("library").hidden = false;
  statusLine.textContent = account.email + " · Saved in database";
  render();
}

async function run(action) {
  if (busy) throw Error("Operation in progress");
  busy = true;
  const dialog = document.querySelector("dialog[open]");
  const main = document.querySelector("main");
  main.inert = true;
  if (dialog) dialog.inert = true;
  statusLine.textContent = "Connecting…";
  try {
    await action();
  } catch (error) {
    statusLine.textContent = account
      ? "Database request failed. Refresh to check the latest saved version before retrying."
      : "Sign-in failed. Check your email, password and network.";
    throw error;
  } finally {
    busy = false;
    main.inert = false;
    if (dialog) dialog.inert = false;
  }
}

async function loadLibrary() {
  const { data, error } = await db.auth.getSession();
  if (error) throw error;
  account = data.session?.user;
  showBrowserSummary();
  byId("connect").hidden = Boolean(account);
  byId("connected").hidden = !account;
  byId("library").hidden = !account || cloud?.owner !== account.id;
  if (!account) {
    statusLine.textContent = creatingAccount ? "Create your Resource Library account" : "Sign in to access your library on any device";
    return;
  }
  const owner = account.id;
  const result = await table().select().eq("owner", owner).maybeSingle();
  if (result.error) throw result.error;
  if (result.data) return display(result.data);
  const created = await table().insert({ owner }).select().single();
  if (created.error) throw created.error;
  display(created.data);
}

function writeCloud(next, categories, singlish = cloud.singlish) {
  return run(async () => {
    const { data, error } = await table().update({
      resources: next, categories, singlish, revision: cloud.revision + 1
    }).eq("owner", account.id).eq("revision", cloud.revision).select().single();
    if (error || !data) throw error || Error("Version conflict");
    display(data);
  });
}

const refresh = () => run(loadLibrary).catch(() => {});
let creatingAccount = false;
function setAuthMode(signup) {
  creatingAccount = signup;
  byId("auth-submit").textContent = signup ? "Create account" : "Sign in";
  byId("signup").textContent = signup ? "Already registered? Sign in" : "New here? Create account";
  byId("password").autocomplete = signup ? "new-password" : "current-password";
  byId("password").minLength = signup ? 6 : 0;
  byId("password-help").hidden = !signup;
  statusLine.textContent = signup ? "Create your Resource Library account" : "Sign in to your library";
}
byId("signup").onclick = () => setAuthMode(!creatingAccount);
setAuthMode(location.hash === "#signup");
byId("connect").onsubmit = event => {
  event.preventDefault();
  const signup = creatingAccount;
  if (signup && byId("password").value.length < 6) {
    statusLine.textContent = "Choose a password with at least 6 characters.";
    return;
  }
  run(async () => {
    statusLine.textContent = signup ? "Creating account…" : "Signing in…";
    const credentials = { email: byId("email").value.trim(), password: byId("password").value };
    byId("password").value = "";
    const result = signup ? await db.auth.signUp({
      ...credentials, options: { emailRedirectTo: "https://isuruhndit.github.io/resource/" }
    }) : await db.auth.signInWithPassword(credentials);
    if (result.error) {
      statusLine.textContent = result.error.code === "invalid_credentials"
        ? "Email or password incorrect. If you’re new, choose Create account below."
        : result.error.message;
      return;
    }
    if (!result.data.session) {
      setAuthMode(false);
      statusLine.textContent = "Check your email to confirm your account, then sign in.";
      return;
    }
    await loadLibrary();
  }).catch(() => {});
};
byId("refresh").onclick = refresh;
byId("disconnect").onclick = () => run(async () => {
  const { error } = await db.auth.signOut({ scope: "local" });
  if (error) throw error;
  location.reload();
}).catch(() => {});

byId("import").onclick = async () => {
  if (!cloud || !confirm("Import missing records and the local typing preference into " + account.email + "? Previously deleted items may return.")) return;
  try {
    const ids = new Set(resources.map(item => item.id));
    const missing = readResources().filter(item => {
      if (ids.has(item.id)) return false;
      ids.add(item.id);
      return true;
    });
    const key = item => JSON.stringify([normalize(item.category), normalize(item.subcategory)]);
    const existing = new Set(savedCategories.map(key));
    const extra = readCategories().filter(item => {
      if (existing.has(key(item))) return false;
      existing.add(key(item));
      return true;
    });
    const pref = localStorage.getItem("resource-library-singlish");
    const preference = pref === null ? cloud.singlish : pref === "on";
    if (missing.length || extra.length || preference !== cloud.singlish) {
      await writeCloud([...missing, ...resources], [...savedCategories, ...extra], preference);
    }
    byId("browser-summary").hidden = true;
    statusLine.textContent = "Imported " + missing.length + " resources and " + extra.length + " categories";
  } catch {
    statusLine.textContent = "Import failed. Check browser storage and refresh.";
  }
};

if (db) {
  db.auth.onAuthStateChange((event, session) => {
    if (account && account.id !== session?.user.id) location.reload();
  });
  window.addEventListener("focus", () => {
    if (account && !busy && !document.querySelector("dialog[open]")) refresh();
  });
  refresh();
} else {
  statusLine.textContent = "Database unavailable. Check the site configuration and connection.";
}
