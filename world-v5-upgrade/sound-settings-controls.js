const soundOptions = [
 {key:'beachSoundVolume', label:'Beach sounds', fallback:.55, hint:'Surf, coastal wind and occasional gulls near the beach. Set volume to 0 to mute.'},
 {key:'vehicleSoundVolume', label:'Vehicle sounds', fallback:.65, hint:'Nearby car, motorcycle and ATV engines. Set to 0 to mute.'},
 {key:'hospitalSoundVolume', label:'Hospital ambience', fallback:.35, hint:'Soft instrumental music and ventilation inside the hospital. Set to 0 to mute the background.'},
];

let nextSoundGroup = 0;

function installSoundStyles() {
 if (document.getElementById('z-sound-settings-style')) return;
 const style = document.createElement('style');
 style.id = 'z-sound-settings-style';
 style.textContent = `
  #zerconda-admin-dashboard .z-sound-settings{display:grid;gap:12px;max-width:640px}
  #zerconda-admin-dashboard .z-sound-field{padding:14px 16px;border:1px solid #315b73;border-radius:9px;background:#102d42}
  #zerconda-admin-dashboard .z-sound-field label{display:block;font-weight:650}
  #zerconda-admin-dashboard .z-sound-field output{float:right;color:#a5ddf5;font-variant-numeric:tabular-nums}
  #zerconda-admin-dashboard .z-sound-field input{display:block;min-height:44px;padding:0;border:0;background:transparent;accent-color:#52cafa}
  #zerconda-admin-dashboard .z-sound-field p{margin:0;color:#c5dce9;font-size:14px}
 `;
 document.head.append(style);
}

export function writeSoundVolume(settings, key, volume, save) {
 if (!soundOptions.some(sound => sound.key === key) || !Number.isFinite(volume)) return false;
 settings[key] = Math.max(0, Math.min(1, volume));
 save();
 return true;
}

export function mountSoundSettings(container, {getVolumes, setVolume, onCommit}) {
 installSoundStyles();
 const group = document.createElement('div');
 group.className = 'z-sound-settings';
 const groupId = ++nextSoundGroup;
 const volumes = getVolumes();

 for (const {key, label, fallback, hint} of soundOptions) {
  const field = document.createElement('div');
  field.className = 'z-sound-field';
  const title = document.createElement('label');
  const slider = document.createElement('input');
  const value = document.createElement('output');
  const description = document.createElement('p');
  slider.type = 'range';
  slider.min = '0';
  slider.max = '1';
  slider.step = '.05';
  slider.value = Number.isFinite(volumes[key]) ? volumes[key] : fallback;
  slider.id = 'z-sound-' + groupId + '-' + key;
  slider.setAttribute('aria-label', label + ' volume');
  slider.setAttribute('aria-describedby', slider.id + '-help');
  slider.style.width = '100%';
  description.id = slider.id + '-help';
  description.textContent = hint;
  title.htmlFor = slider.id;
  title.textContent = label + ' ';
  title.append(value, slider);
  const refreshValue = () => { value.textContent = Math.round(Number(slider.value) * 100) + '%'; };
  refreshValue();
  slider.addEventListener('input', () => {
   if (setVolume(key, Number(slider.value))) refreshValue();
  });
  if (onCommit) slider.addEventListener('change', () => onCommit(key, Number(slider.value), label));
  field.append(title, description);
  group.append(field);
 }
 container.append(group);
 return group;
}
