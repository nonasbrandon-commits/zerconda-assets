const browserResidentKey = 'zerconda-starter-resident-v1';

export function createStarterHomeAccess({isAdmin, getAuthenticatedAccount = () => null, storage = globalThis.localStorage}) {
 let browserResident;
 const records = new Map();
 function identity() {
  if (isAdmin()) return {id: 'admin', name: 'Admin', provider: 'existing-admin'};
  const account = getAuthenticatedAccount();
  if (account?.verified && account.provider === 'server' && account.id) {
   return {id: String(account.id), name: String(account.username || 'Resident'), provider: 'server', buildingId: account.starterBuildingId};
  }
  if (!browserResident) {
   try { browserResident = storage.getItem(browserResidentKey); } catch {}
   if (!browserResident) {
    const newId = 'browser-' + crypto.randomUUID();
    try { storage.setItem(browserResidentKey, newId); } catch {}
    browserResident = newId;
   }
  }
  return {id: browserResident, name: 'Resident', provider: 'browser'};
 }
 function provision() {
  const user = identity();
  const key = 'zerconda-starter-home-v1:' + encodeURIComponent(user.id);
  if (records.has(user.id)) return records.get(user.id);
  let saved;
  try { saved = JSON.parse(storage.getItem(key)); } catch {}
  const buildingId = user.provider === 'existing-admin' ? 'brick-south' :
   user.buildingId ?? saved?.buildingId ??
   (user.provider === 'browser' ? ['brick-south','brick-north','brick-east'][parseInt(user.id.slice(-8),16)%3] || 'brick-south' : 'brick-south');
  if (saved?.ownerId === user.id && saved.buildingId === buildingId) {
   records.set(user.id, saved);
   return saved;
  }
  const record = Object.freeze({schema: 1, homeId: 'starter/' + user.id, ownerId: user.id,
   ownerName: user.name, layout: 'one-bedroom-v1', buildingId,
   createdAt: saved?.createdAt ?? new Date().toISOString()});
  try { storage.setItem(key, JSON.stringify(record)); } catch {}
  records.set(user.id, record);
  return record;
 }
 return {identity, provision};
}
