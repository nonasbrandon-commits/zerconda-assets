// Zerconda player accounts, for the home page. Same accounts as in the game (world-runtime zAccounts):
// email + password sign in to an account whose user ID is made once at sign-up and never changes.
// Email and password can both be changed; the ID and everything saved under it stay the same.
// Records live on public relays; everything private is encrypted with the account's own keys.
import {finalizeEvent, getPublicKey, verifyEvent} from "https://cdn.jsdelivr.net/npm/nostr-tools@2.10.4/+esm";

const RELAYS = ["wss://nos.lol", "wss://relay.primal.net", "wss://relay.ditto.pub", "wss://relay.nostr.net", "wss://relay.snort.social"];
export const SESSION_KEY = "zerconda.account.session.v1";
const enc = new TextEncoder(), dec = new TextDecoder();
const hx = t => Uint8Array.from(t.match(/../g), q => parseInt(q, 16));
const toHex = u => Array.from(u, b => b.toString(16).padStart(2, "0")).join("");
const norm = e => String(e || "").trim().toLowerCase();
const okEmail = e => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
const b64 = u8 => { let s = ""; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode(...u8.subarray(i, i + 8192)); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const sha = async s => new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s)));
const aes = raw => crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
const uuid = h => { h = h.slice(0, 16); h[6] = h[6] & 15 | 64; h[8] = h[8] & 63 | 128; const x = toHex(h); return x.slice(0, 8) + "-" + x.slice(8, 12) + "-" + x.slice(12, 16) + "-" + x.slice(16, 20) + "-" + x.slice(20); };
const ADMIN_USER_ID = "04470867-aa5c-4b24-b88b-309f85b9a6c1";
// The existing Admin login (support@zerconda.com), checked against the game's built-in Admin password verifier.
const ADMIN = {email: "support@zerconda.com", salt: "fdW3ivObOcrzohLXE05t3g==", verifier: "7p1wCuSQoauBtkeVHZK0/shSDtYYpzp9MW53LUxowuI="};
async function pbkdf2(password, salt, iterations, bits) {
  const base = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({name: "PBKDF2", salt, iterations, hash: "SHA-256"}, base, bits));
}
async function adminSignIn(password) {
  const v = b64(await pbkdf2(password, unb64(ADMIN.salt), 240000, 256));
  if (v !== ADMIN.verifier) throw Error("That email and password don't match.");
  // Admin's online-save key comes from the password (the game checks it before granting Admin).
  const akey = toHex(await pbkdf2(password, enc.encode("zerconda-admin-cloud-v1"), 250000, 512));
  keep({email: ADMIN.email, id: ADMIN_USER_ID, name: "Admin", admin: true, akey, since: Date.now()});
  return current();
}

function relay(msgs, onEvent, ms = 8000) {
  return new Promise(res => {
    const socks = []; let left = 0, end = false;
    const fin = () => { if (end) return; end = true; clearTimeout(tm); for (const w of socks) try { w.close(); } catch {} res(); };
    const tm = setTimeout(fin, ms), one = () => { --left <= 0 && fin(); };
    for (const url of RELAYS) {
      let w; try { w = new WebSocket(url); } catch { continue; }
      socks.push(w); left++;
      let gone = false; const out = () => { gone || (gone = true, one()); };
      w.onopen = () => { for (const q of msgs) w.send(JSON.stringify(q)); };
      w.onmessage = q => { try { const a = JSON.parse(q.data); a[0] === "EVENT" && a[2] && onEvent(a[2]); (a[0] === "EOSE" || a[0] === "OK") && out(); } catch {} };
      w.onerror = out; w.onclose = out;
    }
    left || fin();
  });
}

async function login(email, password) {
  const base = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({name: "PBKDF2", salt: enc.encode("zerconda-login:v2:" + email), iterations: 310000, hash: "SHA-256"}, base, 512));
  const sk = bits.slice(0, 32);
  return {sk, pk: getPublicKey(sk), aesRaw: bits.slice(32), tag: "zerconda-login-" + toHex(await sha("zerconda-email:v1:" + email))};
}
async function seal(raw, obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({name: "AES-GCM", iv}, await aes(raw), enc.encode(JSON.stringify(obj))));
  const all = new Uint8Array(12 + ct.length); all.set(iv); all.set(ct, 12); return b64(all);
}
async function unseal(raw, s) { const a = unb64(s); return JSON.parse(dec.decode(await crypto.subtle.decrypt({name: "AES-GCM", iv: a.slice(0, 12)}, await aes(raw), a.slice(12)))); }
async function fetchAll(filter) { const out = []; await relay([["REQ", "zacct", {kinds: [30078], limit: 30, ...filter}]], ev => { try { verifyEvent(ev) && out.push(ev); } catch {} }, 7000); return out; }
const latest = list => list.sort((a, b) => b.created_at - a.created_at)[0];
async function pointerOf(masterPk) { const p = latest(await fetchAll({authors: [masterPk], "#d": ["zerconda-login"]})); try { return p ? JSON.parse(p.content) : null; } catch { return null; } }
async function loginsFor(tag) { const recs = []; for (const ev of await fetchAll({"#d": [tag]})) { let body; try { body = JSON.parse(ev.content); } catch { continue; } if (body?.v === 2 && body.masterPk) recs.push({ev, body}); } return recs; }
async function liveLogin(tag) { for (const r of await loginsFor(tag)) { const p = await pointerOf(r.body.masterPk); if (p?.loginPk === r.ev.pubkey && p.tag === tag) return r; } return null; }
async function publishLogin(L, {id, masterSk, masterPk, name, vault}) {
  const now = Math.floor(Date.now() / 1000);
  const rec = finalizeEvent({kind: 30078, created_at: now, tags: [["d", L.tag], ["t", "zerconda-account"]], content: JSON.stringify({v: 2, id, masterPk, name, vault: await seal(L.aesRaw, vault)})}, L.sk);
  const ptr = finalizeEvent({kind: 30078, created_at: now, tags: [["d", "zerconda-login"]], content: JSON.stringify({loginPk: L.pk, tag: L.tag, id})}, masterSk);
  await relay([["EVENT", rec], ["EVENT", ptr]], () => {}, 7000);
}

let session = null, adminCode = null;   // the Admin code is only ever held in memory, to hand to the game once
try { session = JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); if (session && !session.msk && !session.akey) session = null; } catch {}
function keep(s) { session = s; try { s ? localStorage.setItem(SESSION_KEY, JSON.stringify(s)) : localStorage.removeItem(SESSION_KEY); } catch {} }
export const current = () => session ? {email: session.email, id: session.id, name: session.name, admin: !!session.admin} : null;

export async function signUp(email, password, name, {code} = {}) {
  email = norm(email);
  if (!okEmail(email)) throw Error("Please enter a valid email address.");
  if (email === ADMIN.email) return adminSignIn(password);
  if (String(password).length < 8) throw Error("Passwords need at least 8 characters.");
  if (code != null && !/^\d{5}$/.test(code)) throw Error("The Admin code has five digits.");
  const L = await login(email, password);
  if (await liveLogin(L.tag)) throw Error("That email already has an account. Log in instead.");
  const msk = crypto.getRandomValues(new Uint8Array(32)), masterPk = getPublicKey(msk);
  const id = code ? ADMIN_USER_ID : uuid(await sha("zerconda-user-id:v2:" + masterPk));
  name = code ? "Admin" : (String(name || "").trim().slice(0, 32) || "Resident");
  const vault = {masterSk: toHex(msk), email, name, ...(code ? {adminCode: code} : {})};
  await publishLogin(L, {id, masterSk: msk, masterPk, name, vault});
  adminCode = code || null;
  keep({email, id, name, admin: !!code, msk: vault.masterSk, since: Date.now()});
  return current();
}

export async function signIn(email, password) {
  email = norm(email);
  if (!okEmail(email)) throw Error("Please enter a valid email address.");
  if (email === ADMIN.email) return adminSignIn(password);
  const L = await login(email, password), recs = await loginsFor(L.tag), mine = latest(recs.filter(r => r.ev.pubkey === L.pk));
  if (!mine) throw Error(recs.length ? "That email and password don't match." : "No account found for that email. Create one first.");
  const p = await pointerOf(mine.body.masterPk);
  if (p && p.loginPk !== L.pk) throw Error(p.tag === L.tag ? "That password was changed. Use your new password." : "This account now logs in with a different email.");
  let v; try { v = await unseal(L.aesRaw, mine.body.vault); } catch { throw Error("That email and password don't match."); }
  adminCode = v.adminCode || null;
  keep({email, id: v.adminCode ? ADMIN_USER_ID : mine.body.id, name: v.adminCode ? "Admin" : (mine.body.name || v.name || "Resident"), admin: !!v.adminCode, msk: v.masterSk, since: Date.now()});
  return current();
}

export async function changeLogin({currentPassword, newEmail, newPassword}) {
  if (!session) throw Error("Log in first.");
  if (session.akey) throw Error("The Admin email and password are built into the game. Ask Claude to change them.");
  const oldEmail = session.email; newEmail = norm(newEmail || oldEmail);
  if (!okEmail(newEmail)) throw Error("Please enter a valid email address.");
  newPassword = newPassword || currentPassword;
  if (String(newPassword).length < 8) throw Error("Passwords need at least 8 characters.");
  const old = await login(oldEmail, currentPassword), mine = latest((await loginsFor(old.tag)).filter(r => r.ev.pubkey === old.pk));
  if (!mine) throw Error("Current password is wrong.");
  let v; try { v = await unseal(old.aesRaw, mine.body.vault); } catch { throw Error("Current password is wrong."); }
  const L = await login(newEmail, newPassword);
  if (newEmail !== oldEmail) { const taken = await liveLogin(L.tag); if (taken && taken.body.masterPk !== mine.body.masterPk) throw Error("That email already belongs to another account."); }
  v = {...v, email: newEmail};
  await publishLogin(L, {id: mine.body.id, masterSk: hx(v.masterSk), masterPk: mine.body.masterPk, name: mine.body.name, vault: v});
  keep({...session, email: newEmail});
  return current();
}

export function signOut() { adminCode = null; keep(null); }

/** The link into the game carries the signed-in account (the game is on another site, so storage isn't shared). */
export function handoff() {
  if (!session) return "";
  const data = {v: 2, email: session.email, id: session.id, name: session.name, admin: !!session.admin, ...(session.akey ? {akey: session.akey} : {msk: session.msk}), ...(adminCode ? {code: adminCode} : {})};
  const s = btoa(unescape(encodeURIComponent(JSON.stringify(data)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return "#za=" + s;
}
