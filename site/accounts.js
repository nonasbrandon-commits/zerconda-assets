// Zerconda online accounts (Supabase). Used by the home page and the game.
// The existing Admin login is separate and untouched (see ADMIN-IDENTITY-CONTRACT.md).
import {SUPABASE_URL, SUPABASE_ANON_KEY} from "./zerconda-config.js?v=1";

export const accountsEnabled = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
const KEYS = {appearance: "zerconda-player-appearance-v1", settings: "zerconda-profile-settings-v1", account: "zerconda.account.v1"};

let clientPromise = null;
function client() {
  if (!accountsEnabled) return Promise.resolve(null);
  clientPromise ??= import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm")
    .then(({createClient}) => createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {auth: {persistSession: true, autoRefreshToken: true}}));
  return clientPromise;
}

const readLocal = key => { try { return JSON.parse(localStorage.getItem(key) || "null"); } catch { return null; } };
const writeLocal = (key, value) => { try { value == null ? localStorage.removeItem(key) : localStorage.setItem(key, JSON.stringify(value)); } catch {} };

export function cleanUsername(name) {
  return String(name || "").trim().replace(/[^A-Za-z0-9_. -]/g, "").slice(0, 24);
}

/** Create an account. Returns {ok, message, needsConfirmation}. */
export async function signUp({username, email, password}) {
  const sb = await client();
  if (!sb) return {ok: false, message: "Online accounts are not switched on yet."};
  username = cleanUsername(username);
  if (username.length < 3) return {ok: false, message: "Usernames need at least 3 letters or numbers."};
  if (!email) return {ok: false, message: "Please enter your email address."};
  if (!password || password.length < 8) return {ok: false, message: "Passwords need at least 8 characters."};
  const {data: taken} = await sb.from("profiles").select("id").ilike("username", username).maybeSingle();
  if (taken) return {ok: false, message: "That username is taken. Try another one."};
  const {data, error} = await sb.auth.signUp({email, password, options: {data: {username}, emailRedirectTo: location.origin + location.pathname}});
  if (error) return {ok: false, message: error.message};
  if (!data.session) return {ok: true, needsConfirmation: true, message: "Check your email to confirm your account, then log in."};
  await afterLogin(sb, data.user);
  return {ok: true, message: "Welcome, " + username + "!"};
}

/** Log in with email and password. */
export async function logIn({email, password}) {
  const sb = await client();
  if (!sb) return {ok: false, message: "Online accounts are not switched on yet."};
  const {data, error} = await sb.auth.signInWithPassword({email, password});
  if (error) return {ok: false, message: error.message === "Invalid login credentials" ? "That email and password don't match." : error.message};
  const username = await afterLogin(sb, data.user);
  return {ok: true, message: "Welcome back, " + username + "!"};
}

export async function logOut() {
  const sb = await client();
  await sb?.auth.signOut();
  writeLocal(KEYS.account, null);
}

export async function resetPassword(email) {
  const sb = await client();
  if (!sb) return {ok: false, message: "Online accounts are not switched on yet."};
  const {error} = await sb.auth.resetPasswordForEmail(email, {redirectTo: location.origin + location.pathname});
  return error ? {ok: false, message: error.message} : {ok: true, message: "If that email has an account, a reset link is on its way."};
}

/** Signed-in player's {id, username}, or null. */
export async function currentPlayer() {
  const sb = await client();
  if (!sb) return null;
  const {data: {session}} = await sb.auth.getSession();
  if (!session) return null;
  const {data} = await sb.from("profiles").select("username").eq("id", session.user.id).maybeSingle();
  return {id: session.user.id, username: data?.username || "Resident"};
}

// Bring the saved character down to this device, or (first login here) up from it.
async function afterLogin(sb, user) {
  const [{data: profile}, {data: save}] = await Promise.all([
    sb.from("profiles").select("username").eq("id", user.id).maybeSingle(),
    sb.from("player_saves").select("appearance,settings").eq("id", user.id).maybeSingle(),
  ]);
  const username = profile?.username || "Resident";
  writeLocal(KEYS.account, {provider: "supabase", ownerId: user.id, username});
  const settings = {...(save?.settings || readLocal(KEYS.settings) || {}), name: username};
  writeLocal(KEYS.settings, settings);
  localStorage.setItem("zerconda-shared-avatars", "1");
  if (save?.appearance) {
    writeLocal(KEYS.appearance, save.appearance);
    localStorage.setItem("zerconda-main-character-v180", "1");
  } else {
    await pushSave(sb, user.id);
  }
  return username;
}

async function pushSave(sb, id) {
  const appearance = readLocal(KEYS.appearance), settings = readLocal(KEYS.settings);
  await sb.from("player_saves").upsert({id, appearance, settings, updated_at: new Date().toISOString()});
}

/** Game page: keep the signed-in player's character saved online. */
export async function startCloudSave() {
  const sb = await client();
  if (!sb) return;
  const {data: {session}} = await sb.auth.getSession();
  if (!session) return;
  let last = "";
  const save = () => {
    const snapshot = (localStorage.getItem(KEYS.appearance) || "") + "|" + (localStorage.getItem(KEYS.settings) || "");
    if (snapshot === last) return;
    last = snapshot;
    pushSave(sb, session.user.id).catch(() => { last = ""; });
  };
  setInterval(save, 30000);
  addEventListener("pagehide", save);
  document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && save());
}

// ---- hand-off between the home page (zerconda.com via Airo) and the game (GitHub Pages) ----

/** "#zh=..." carrying the display name and, when signed in, the login session. */
export async function handoffHash(name) {
  const data = {};
  if (name) data.name = cleanUsername(name);
  const sb = await client();
  if (sb) {
    const {data: {session}} = await sb.auth.getSession();
    if (session) { data.at = session.access_token; data.rt = session.refresh_token; }
  }
  if (!Object.keys(data).length) return "";
  return "#zh=" + btoa(unescape(encodeURIComponent(JSON.stringify(data)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Game page: sign in with a handed-off session and bring the player's saved character to this device. */
export async function pickUpHandoff() {
  const sb = await client();
  if (!sb) return;
  let tokens = null;
  try { tokens = JSON.parse(sessionStorage.getItem("zerconda.handoff") || "null"); sessionStorage.removeItem("zerconda.handoff"); } catch {}
  if (tokens?.at && tokens?.rt) {
    const {data, error} = await sb.auth.setSession({access_token: tokens.at, refresh_token: tokens.rt});
    if (error || !data.session) return;
    const before = localStorage.getItem(KEYS.appearance);
    await afterLogin(sb, data.session.user);
    // the game read the old character at start-up: show the saved one
    if (localStorage.getItem(KEYS.appearance) !== before && !sessionStorage.getItem("zerconda.handoff.reloaded")) {
      sessionStorage.setItem("zerconda.handoff.reloaded", "1");
      location.reload();
    }
  }
}
