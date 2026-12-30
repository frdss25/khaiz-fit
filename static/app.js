let APP = {
  user: null,
  dashboard: null,
  activeTab: 'overview',
  selectedRunId: null,
  selectedRunDetail: null,
  routeMode3D: true,
  activeSession: 'strength_a',
  equipMode: localStorage.getItem('kf_equip_mode') || 'bodyweight', // 'bodyweight' | 'dumbbell'
  workoutState: { completed_sets: {}, weights: {}, warmups: [] },
  authMode: 'login',
  timerHandle: null,
  timerLeft: 75,
  saveDebounce: null,
};

const WORKOUT_PLANS = {
  strength_a: {
    title: 'Senin · Upper Body (Dada, Punggung, Bahu, Lengan)',
    warmups: ['Putar bahu & lengan 1 mnt', 'Arm swing depan-belakang 1 mnt', '10 Push-Up tembok santai'],
    exercises: [
      {
        id: 'pushup', sets: 4, reps: '8–15 rep', muscle: 'Dada & Trisep', kind: 'bodyweight',
        bwName: 'Push-Up', dbName: 'Push-Up / DB Floor Press',
        bwGuide: 'Badan lurus dari kepala sampai tumit, siku agak masuk 45° (jangan melebar). Turun pelan 2 detik lalu dorong kuat. Kalau berat, tangan boleh di pinggir kasur/meja.',
        dbGuide: 'Bisa Push-Up biasa atau Dumbbell Floor Press (berbaring di matras, dorong 2 dumbbell lurus ke atas dada, turunkan sampai siku menyentuh matras).',
        img: '/static/exercises/pushup.png',
      },
      {
        id: 'pullup', sets: 4, reps: '5–10 rep', muscle: 'Punggung Atas (Lats)', kind: 'bodyweight',
        bwName: 'Towel Row / Superman Pull', dbName: 'Pull-Up / Negative Pull-Up',
        bwGuide: 'Belum ada pull-up bar: tengkurap di matras, angkat dada sedikit, lalu tarik kedua siku ke belakang arah pinggang sambil jepit punggung (tahan 2 detik tiap repetisi).',
        dbGuide: 'Pegang bar sedikit lebih lebar dari bahu. Belum kuat narik penuh? Loncat ke posisi dagu di atas bar, lalu tahan turun pelan 4–5 detik (Negative Pull-Up).',
        img: '/static/exercises/pullup.png',
      },
      {
        id: 'shoulder_press', sets: 3, reps: '10–12 rep', muscle: 'Bahu Depan & Samping', kind: 'weighted',
        bwName: 'Pike Push-Up', dbName: 'Dumbbell Shoulder Press',
        bwGuide: 'Posisi push-up lalu angkat pinggul tinggi membentuk huruf V terbalik. Tekuk siku turunkan kepala ke arah lantai di antara tangan, lalu dorong naik lagi.',
        dbGuide: 'Berdiri tegak, perut dikencangkan. Dorong kedua dumbbell lurus ke atas kepala, lalu turunkan perlahan sampai sejajar telinga.',
        img: '/static/exercises/shoulder_press.png',
      },
      {
        id: 'db_row', sets: 3, reps: '10–12 / sisi', muscle: 'Punggung Tengah & Bisep', kind: 'weighted',
        bwName: 'One-Arm Backpack Row', dbName: 'One-Arm Dumbbell Row',
        bwGuide: 'Isi tas ransel pakai 3–4 buku/botol air. Tumpu 1 tangan di kursi, punggung lurus, tarik tas lurus ke arah pinggang (bukan ke ketiak) sambil jepit tulang belikat.',
        dbGuide: 'Tumpu 1 tangan di kursi/bench kokoh, punggung rata. Tarik dumbbell ke arah pinggul (bukan ketiak), tahan sebentar di atas lalu turunkan pelan.',
        img: '/static/exercises/db_row.png',
      },
      {
        id: 'lateral_raise', sets: 3, reps: '12–15 rep', muscle: 'Bahu Samping (Bikin Bidang)', kind: 'weighted',
        bwName: 'Lateral Raise (Botol 1,5 L)', dbName: 'Dumbbell Lateral Raise',
        bwGuide: 'Pegang 2 botol air 1,5 L di samping badan. Angkat kedua lengan ke samping sampai sejajar bahu dengan siku sedikit menekuk, turunkan pelan 2–3 detik.',
        dbGuide: 'Pakai beban ringan-sedang. Angkat dumbbell ke samping sampai sejajar bahu (jangan mengayun pinggang atau mengangkat bahu ke kuping), turun pelan.',
        img: '/static/exercises/lateral_raise.png',
      },
      {
        id: 'bicep_curl', sets: 3, reps: '10–12 rep', muscle: 'Lengan Depan (Bisep)', kind: 'weighted',
        bwName: 'Backpack Bicep Curl', dbName: 'Standing Bicep Curl',
        bwGuide: 'Pegang tali tas ransel isi beban, tempelkan siku di samping rusuk. Tekuk lengan ke atas tanpa mengayun badan, lalu turunkan perlahan.',
        dbGuide: 'Tempelkan siku rapat di samping badan, tekuk lengan naik penuh ke arah bahu, remas bisep 1 detik di atas lalu turunkan terkontrol.',
        img: '/static/exercises/bicep_curl.png',
      },
    ],
  },
  strength_b: {
    title: 'Rabu · Lower Body & Core (Kaki Kuat & Anti Cedera Lari)',
    warmups: ['Ayun kaki depan-belakang 10×/kaki', 'Putar pinggul & engkel 1 mnt', '10 Bodyweight Squat santai'],
    exercises: [
      {
        id: 'goblet_squat', sets: 4, reps: '10–15 rep', muscle: 'Paha Depan & Bokong', kind: 'weighted',
        bwName: 'Slow Bodyweight Squat', dbName: 'Goblet Squat',
        bwGuide: 'Kaki selebar bahu, dada tegak. Turun pelan 3 detik seperti duduk ke kursi sampai paha sejajar lantai, lalu dorong lewat tumit untuk berdiri.',
        dbGuide: 'Pegang 1 dumbbell vertikal rapat di depan dada. Turun sampai paha sejajar lantai, jaga lutut searah ujung kaki dan dada tetap tegak.',
        img: '/static/exercises/goblet_squat.png',
      },
      {
        id: 'reverse_lunge', sets: 3, reps: '10 / kaki', muscle: 'Paha & Stabilitas Lari', kind: 'weighted',
        bwName: 'Reverse Lunges', dbName: 'Dumbbell Reverse Lunges',
        bwGuide: 'Langkahkan 1 kaki ke belakang, turunkan lutut belakang hampir menyentuh lantai (kedua lutut 90°), badan tegak. Dorong balik pakai tumit kaki depan.',
        dbGuide: 'Sama seperti Reverse Lunges biasa sambil pegang 2 dumbbell di samping paha. Jauh lebih aman untuk lutut pelari daripada lunge maju.',
        img: '/static/exercises/reverse_lunge.png',
      },
      {
        id: 'rdl', sets: 3, reps: '10–12 rep', muscle: 'Hamstring & Bokong', kind: 'weighted',
        bwName: 'Single-Leg / Backpack RDL', dbName: 'Dumbbell Romanian Deadlift',
        bwGuide: 'Pegang tas isi beban di depan paha. Tekuk lutut tipis, dorong pinggul lurus ke belakang dengan punggung rata sampai paha belakang terasa tertarik, lalu berdiri tegak.',
        dbGuide: 'Kunci lutut sedikit menekuk, dorong bokong ke belakang dan biarkan dumbbell meluncur rapat di depan paha/tulang kering. Jaga punggung selalu lurus.',
        img: '/static/exercises/rdl.png',
      },
      {
        id: 'calf_raise', sets: 3, reps: '15–20 rep', muscle: 'Betis & Engkel (Vital Lari)', kind: 'bodyweight',
        bwName: 'Standing Calf Raise', dbName: 'Standing Calf Raise',
        bwGuide: 'Berdiri di pinggir anak tangga atau lantai datar. Jinjit setinggi mungkin, tahan 1 detik di atas, lalu turunkan tumit pelan. Kalau ringan, coba 1 kaki bergantian.',
        dbGuide: 'Sama seperti versi biasa, boleh pegang 1 dumbbell di tangan sambil tangan satunya pegangan dinding/kursi buat keseimbangan.',
        img: '/static/exercises/calf_raise.png',
      },
      {
        id: 'plank', sets: 3, reps: '40 detik', holdSec: 40, muscle: 'Core & Postur Lari', kind: 'timed',
        bwName: 'Forearm Plank', dbName: 'Forearm Plank',
        bwGuide: 'Siku tepat di bawah bahu, kencangkan perut & bokong. Jaga badan lurus rata seperti papan (jangan pinggul melorot) dan tetap bernapas teratur.',
        dbGuide: 'Siku tepat di bawah bahu, kencangkan perut & bokong. Jaga badan lurus rata seperti papan (jangan pinggul melorot) dan tetap bernapas teratur.',
        img: '/static/exercises/plank.png',
      },
      {
        id: 'dead_bug', sets: 3, reps: '10–12 rep', muscle: 'Core Dalam & Pinggang', kind: 'bodyweight',
        bwName: 'Dead Bug', dbName: 'Dead Bug',
        bwGuide: 'Berbaring telentang, tempelkan punggung bawah rapat ke matras (tanpa celah). Luruskan tangan kanan & kaki kiri bersamaan pelan-pelan mendekati lantai, lalu ganti sisi.',
        dbGuide: 'Berbaring telentang, tempelkan punggung bawah rapat ke matras (tanpa celah). Luruskan tangan kanan & kaki kiri bersamaan pelan-pelan mendekati lantai, lalu ganti sisi.',
        img: '/static/exercises/dead_bug.png',
      },
    ],
  },
  strength_c: {
    title: 'Jumat · Full Body (Stimulus Tambahan)',
    warmups: ['Putar bahu & pinggul 2 mnt', '10 Jumping Jack / March di tempat', '10 Squat + 5 Push-Up santai'],
    exercises: [
      {
        id: 'pushup_c', sets: 3, reps: '10–15 rep', muscle: 'Dada & Bahu Depan', kind: 'bodyweight',
        bwName: 'Regular / Incline Push-Up', dbName: 'Push-Up Tempo Pelan',
        bwGuide: 'Fokus turun pelan 2–3 detik, dorong kuat 1 detik. Sisakan tenaga 1–2 rep sebelum gagal total biar form tetap rapi.',
        dbGuide: 'Fokus turun pelan 2–3 detik, dorong kuat 1 detik. Boleh pakai beban tambahan di tas ransel kalau sudah terasa ringan.',
        img: '/static/exercises/pushup.png',
      },
      {
        id: 'chinup_c', sets: 3, reps: '8–12 rep', muscle: 'Punggung & Bisep', kind: 'bodyweight',
        bwName: 'Backpack Row / Superman Pull', dbName: 'Chin-Up / DB Row',
        bwGuide: 'Tarik tas isi beban ke arah pinggang (10–12×/sisi) atau lakukan Superman Pull di matras sambil jepit punggung atas.',
        dbGuide: 'Pegang pull-up bar dengan telapak menghadap wajah (Chin-Up — lebih mudah dari Pull-Up dan sangat kena bisep). Atau ganti DB Row.',
        img: '/static/exercises/pullup.png',
      },
      {
        id: 'bulgarian', sets: 3, reps: '8–10 / kaki', muscle: 'Paha & Keseimbangan 1 Kaki', kind: 'weighted',
        bwName: 'Bulgarian Split Squat', dbName: 'DB Bulgarian Split Squat',
        bwGuide: 'Letakkan punggung kaki belakang di atas kursi/kasur, kaki depan agak maju. Turunkan pinggul lurus ke bawah dengan badan sedikit condong ke depan.',
        dbGuide: 'Pegang 2 dumbbell di samping paha, kaki belakang di kursi/bench. Gerakan paling efektif memperkuat kaki pelari satu per satu.',
        img: '/static/exercises/bulgarian_split_squat.png',
      },
      {
        id: 'lat_c', sets: 3, reps: '12–15 rep', muscle: 'Bahu Samping', kind: 'weighted',
        bwName: 'Lateral Raise (Botol 1,5 L)', dbName: 'Dumbbell Lateral Raise',
        bwGuide: 'Angkat botol ke samping sejajar bahu dengan kontrol halus. Melatih bahu samping 2× seminggu bikin proporsi badan atas cepat bagus.',
        dbGuide: 'Angkat dumbbell ringan ke samping sejajar bahu tanpa menghentak pinggang. Turun pelan 2 detik.',
        img: '/static/exercises/lateral_raise.png',
      },
      {
        id: 'mountain', sets: 3, reps: '35 detik', holdSec: 35, muscle: 'Core Dinamis & Kardio', kind: 'timed',
        bwName: 'Mountain Climbers', dbName: 'Mountain Climbers',
        bwGuide: 'Mulai dari posisi push-up atas, tarik lutut kanan & kiri bergantian ke arah dada dengan ritme stabil. Jaga pinggul rata (jangan naik-turun).',
        dbGuide: 'Mulai dari posisi push-up atas, tarik lutut kanan & kiri bergantian ke arah dada dengan ritme stabil. Jaga pinggul rata (jangan naik-turun).',
        img: '/static/exercises/mountain_climbers.png',
      },
    ],
  },
};

const WEEKLY_AGENDA = [
  { day: 'Minggu', type: 'Rest Total & Recovery', desc: 'Pemulihan otot, tidur cukup 7–8 jam, hidrasi, dan peregangan ringan.', action: null },
  { day: 'Senin', type: 'Strength A — Upper Body', desc: 'Dada, punggung, bahu, dan lengan di rumah sekitar 40–45 menit.', action: 'strength_a' },
  { day: 'Selasa', type: 'Easy Run · 30–35 mnt', desc: 'Lari santai jaga HR 140–155 bpm, ayun siku ke belakang, langkah pendek.', action: 'runs' },
  { day: 'Rabu', type: 'Strength B — Lower + Core', desc: 'Squat, lunges, RDL, betis, dan core untuk fondasi kaki pelari.', action: 'strength_b' },
  { day: 'Kamis', type: 'Easy Run Ringan / Jalan Cepat', desc: '25–30 menit jogging santai atau jalan cepat 40 menit sebagai recovery aktif.', action: 'runs' },
  { day: 'Jumat', type: 'Strength C — Full Body', desc: 'Stimulus tambahan badan atas, Bulgarian split squat, dan core dinamis.', action: 'strength_c' },
  { day: 'Sabtu', type: 'Long Easy Run · 40–50 mnt', desc: 'Jarak jauh pace santai dengan pola run–walk ringan dan hidrasi cukup.', action: 'runs' },
];

const ICONS = {
  dl: '<svg class="icon icon-sm" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
  trash: '<svg class="icon icon-sm" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>',
  check: '<svg class="icon icon-sm c-mint" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>',
  heart: '<svg class="icon icon-sm c-coral" viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>',
  cube3d: '<svg class="icon icon-sm" viewBox="0 0 24 24"><path d="M12 2 3 7v10l9 5 9-5V7l-9-5Z"/><path d="M3 7l9 5 9-5"/><path d="M12 22V12"/></svg>',
  ig: '<svg class="icon icon-sm" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>',
  send: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M15.387 17.944l-2.089-4.116h-3.065L15.387 24l5.15-10.172h-3.066l-2.084 4.116z" fill="currentColor" opacity="0.65"/><path d="M10.233 0L3.463 13.828h4.09l2.68-5.324 2.68 5.324h4.09L10.233 0z" fill="currentColor"/></svg>',
  ext: '<svg class="icon icon-sm" viewBox="0 0 24 24"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>',
};

// ==================== THEME ENGINE (SAPPHIRE FROST LIGHT <-> MIDNIGHT GLASS DARK) ====================
function isDarkTheme() {
  return document.documentElement.getAttribute('data-theme') === 'dark';
}
function syncThemeButtons() {
  const dark = isDarkTheme();
  const moonPath = '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
  const sunPath = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>';
  const topIco = document.getElementById('theme-ico-top');
  const sideIco = document.getElementById('theme-ico-side');
  const sideLbl = document.getElementById('theme-lbl-side');
  if (topIco) topIco.innerHTML = dark ? sunPath : moonPath;
  if (sideIco) sideIco.innerHTML = dark ? sunPath : moonPath;
  if (sideLbl) sideLbl.textContent = dark ? 'Mode Terang' : 'Mode Gelap';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', dark ? '#070D19' : '#E8F0FA');
}
function toggleTheme() {
  const nextDark = !isDarkTheme();
  if (nextDark) {
    document.documentElement.setAttribute('data-theme', 'dark');
    localStorage.setItem('khaizfit_theme', 'dark');
  } else {
    document.documentElement.removeAttribute('data-theme');
    localStorage.setItem('khaizfit_theme', 'light');
  }
  syncThemeButtons();
  redrawActiveCharts();
}
document.getElementById('btn-theme-top')?.addEventListener('click', toggleTheme);
document.getElementById('btn-theme-side')?.addEventListener('click', toggleTheme);
syncThemeButtons();

function getGreetingID() {
  const h = new Date().getHours();
  if (h < 11) return 'Selamat pagi,';
  if (h < 15) return 'Selamat siang,';
  if (h < 19) return 'Selamat sore,';
  return 'Selamat malam,';
}

// ==================== FORMATTERS ====================
function fmtPace(sec) {
  if (!sec || sec <= 0) return '—';
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}/km`;
}
function fmtDur(sec) {
  if (!sec || sec <= 0) return '00:00';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.round(sec % 60);
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}
function fmtSleep(mins) {
  if (mins == null) return '—';
  return `${Math.floor(mins / 60)}j ${mins % 60}m`;
}
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.add('hidden'), 3200);
}

// Calm liquid glass transitions are pure CSS (no dizzying 3D wobble)
function bind3DTilt() {}

function buildRingSVG(pct, colorA, colorB, centerLabel, uid) {
  const clamped = Math.max(0, Math.min(100, pct || 0));
  const r = 23;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - clamped / 100);
  return `
    <div class="ring-wrap">
      <svg viewBox="0 0 58 58">
        <defs>
          <linearGradient id="rg-${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${colorA}" />
            <stop offset="100%" stop-color="${colorB}" />
          </linearGradient>
        </defs>
        <circle cx="29" cy="29" r="${r}" fill="none" stroke="rgba(255,255,255,0.09)" stroke-width="5.5" />
        <circle cx="29" cy="29" r="${r}" fill="none" stroke="url(#rg-${uid})" stroke-width="5.5"
          stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}" />
      </svg>
      <span class="ring-pct mono">${centerLabel}</span>
    </div>
  `;
}

// ==================== API HELPER ====================
async function api(url, opts = {}) {
  const res = await fetch(url, { cache: 'no-store', ...opts });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Error ${res.status}`);
  return data;
}

// ==================== AUTH ====================
async function checkAuth() {
  const res = await api('/api/me');
  if (res.authenticated) {
    APP.user = res.user;
    document.getElementById('auth-screen').classList.add('hidden');
    document.getElementById('app-shell').classList.remove('hidden');
    await loadDashboard();
  } else {
    document.getElementById('app-shell').classList.add('hidden');
    document.getElementById('auth-screen').classList.remove('hidden');
    bind3DTilt();
  }
}

document.getElementById('tab-login').addEventListener('click', () => {
  APP.authMode = 'login';
  document.getElementById('tab-login').classList.add('active');
  document.getElementById('tab-register').classList.remove('active');
  document.getElementById('reg-name-wrap').classList.add('hidden');
  document.getElementById('auth-submit').textContent = 'Masuk ke Dashboard';
  document.getElementById('auth-error').textContent = '';
});
document.getElementById('tab-register').addEventListener('click', () => {
  APP.authMode = 'register';
  document.getElementById('tab-register').classList.add('active');
  document.getElementById('tab-login').classList.remove('active');
  document.getElementById('reg-name-wrap').classList.remove('hidden');
  document.getElementById('auth-submit').textContent = 'Buat Akun Baru';
  document.getElementById('auth-error').textContent = '';
});

document.getElementById('auth-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const errEl = document.getElementById('auth-error');
  errEl.textContent = '';
  const username = document.getElementById('auth-user').value.trim();
  const password = document.getElementById('auth-pass').value;
  const display_name = document.getElementById('auth-name').value.trim();
  try {
    const endpoint = APP.authMode === 'login' ? '/api/login' : '/api/register';
    await api(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password, display_name }),
    });
    await checkAuth();
    toast('Berhasil masuk ke dashboard.');
  } catch (err) {
    errEl.textContent = err.message;
  }
});

async function doLogout() {
  await api('/api/logout', { method: 'POST' });
  document.getElementById('settings-modal').classList.add('hidden');
  APP.user = null;
  await checkAuth();
}
document.getElementById('btn-logout-side').addEventListener('click', doLogout);
document.getElementById('btn-logout-modal').addEventListener('click', doLogout);

// ==================== NAVIGATION ====================
const TAB_META = {
  overview: ['Beranda', 'Ringkasan performa lari, nutrisi & pemulihan'],
  runs: ['Lari & Aolon GPX', 'Impor GPX Aolon, rute 3D, analitik & Strava'],
  workouts: ['Latihan & Stretching', 'Program kekuatan rumah & stretching 5 menit'],
  body: ['Nutrisi & Tubuh', 'Tracker kalori & protein, berat badan & tidur Aolon'],
};

function updateHeaderTitle(tab) {
  if (tab === 'overview' && APP.user) {
    document.getElementById('page-sub').textContent = getGreetingID();
    document.getElementById('page-title').textContent = APP.user.display_name || 'Khaiz Firdaus';
  } else {
    document.getElementById('page-sub').textContent = TAB_META[tab][1];
    document.getElementById('page-title').textContent = TAB_META[tab][0];
  }
}

function switchTab(tab) {
  APP.activeTab = tab;
  ['overview', 'runs', 'workouts', 'body'].forEach((t) => {
    const el = document.getElementById(`view-${t}`);
    const isMatch = t === tab;
    el.classList.toggle('hidden', !isMatch);
    if (isMatch) {
      el.classList.remove('view-animate');
      void el.offsetWidth;
      el.classList.add('view-animate');
    }
  });
  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
  updateHeaderTitle(tab);
  syncIronManGuardian(false);
  setTimeout(() => { redrawActiveCharts(); }, 40);
}
window.switchTab = switchTab;

function goQuickMeal() {
  switchTab('body');
  setTimeout(() => {
    document.getElementById('nutrition-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 60);
}
window.goQuickMeal = goQuickMeal;

function openStretchTab() {
  switchTab('workouts');
  startStretchingPlayer();
}
window.openStretchTab = openStretchTab;

function openQuickIG() {
  const r = APP.dashboard?.featured_run || APP.dashboard?.runs?.[0];
  if (!r) {
    toast('Upload file GPX dulu untuk bikin stiker IG Story.');
    switchTab('runs');
    return;
  }
  openIGStudio(r.id);
}
window.openQuickIG = openQuickIG;

function openActivityModal() {
  const inp = document.getElementById('act-date');
  if (inp) inp.value = APP.dashboard?.today || new Date().toISOString().slice(0, 10);
  const st = document.getElementById('act-img-status');
  if (st) st.textContent = 'Otomatis baca durasi, kalori & HR dari share gambar Aolon.';
  const chk = document.getElementById('act-push-strava');
  if (chk) chk.checked = Boolean(APP.user?.strava_connected);
  document.getElementById('activity-modal').classList.remove('hidden');
}
window.openActivityModal = openActivityModal;

document.getElementById('btn-close-activity')?.addEventListener('click', () => {
  document.getElementById('activity-modal').classList.add('hidden');
});
document.getElementById('activity-modal')?.addEventListener('click', (e) => {
  if (e.target === e.currentTarget) document.getElementById('activity-modal').classList.add('hidden');
});

document.getElementById('act-img-input')?.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  const st = document.getElementById('act-img-status');
  if (st) st.textContent = 'Memindai gambar Aolon & mengirim ke Strava...';
  try {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('push_strava', document.getElementById('act-push-strava')?.checked ? '1' : '0');
    const res = await api('/api/activities/upload-image', { method: 'POST', body: fd });
    const a = res.activity || {};
    document.getElementById('activity-modal').classList.add('hidden');
    let msg = `${a.activity_type || 'Aktivitas'} ${a.duration_min || 0} mnt (${a.calories || 0} kkal) tersimpan!`;
    if (res.strava?.ok) {
      msg += res.strava.duplicate ? ' · Link Strava ditautkan!' : ' · Terkirim ke Strava!';
    } else if (res.strava && !res.strava.ok) {
      msg += ` (Strava: ${res.strava.error})`;
    }
    toast(msg);
    await loadDashboard();
  } catch (err) {
    if (st) st.textContent = `Gagal: ${err.message}`;
    toast(err.message);
  }
});

document.getElementById('activity-form')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const calRaw = document.getElementById('act-cal')?.value?.trim();
    const avgHrRaw = document.getElementById('act-avghr')?.value?.trim();
    const maxHrRaw = document.getElementById('act-maxhr')?.value?.trim();
    const pushStrava = Boolean(document.getElementById('act-push-strava')?.checked);
    const res = await api('/api/activities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        log_date: document.getElementById('act-date').value,
        activity_type: document.getElementById('act-type').value,
        duration_min: parseInt(document.getElementById('act-dur').value || '45', 10),
        intensity: document.getElementById('act-int').value,
        calories: calRaw ? parseInt(calRaw, 10) : null,
        avg_hr: avgHrRaw ? parseInt(avgHrRaw, 10) : null,
        max_hr: maxHrRaw ? parseInt(maxHrRaw, 10) : null,
        notes: document.getElementById('act-notes').value.trim(),
        push_strava: pushStrava,
      }),
    });
    document.getElementById('activity-modal').classList.add('hidden');
    ['act-notes', 'act-cal', 'act-avghr', 'act-maxhr'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    if (res.strava?.ok) {
      toast('Aktivitas tersimpan & berhasil dikirim ke Strava!');
    } else if (res.strava && !res.strava.ok) {
      toast(`Tersimpan di Khaiz Fit (Strava: ${res.strava.error})`);
    } else {
      toast('Aktivitas tersimpan & Heatmap diperbarui!');
    }
    await loadDashboard();
  } catch (err) {
    toast(err.message);
  }
});

async function pushActivityToStrava(id, btn) {
  if (btn) { btn.disabled = true; btn.textContent = '...'; }
  try {
    const res = await api(`/api/activities/${id}/push-strava`, { method: 'POST' });
    toast(res.message || 'Terkirim ke Strava!');
    await loadDashboard();
  } catch (err) {
    toast(err.message);
    if (btn) { btn.disabled = false; btn.textContent = 'Strava'; }
  }
}
window.pushActivityToStrava = pushActivityToStrava;

async function deleteActivity(id) {
  if (!confirm('Hapus catatan aktivitas ini?')) return;
  await api(`/api/activities/${id}`, { method: 'DELETE' });
  toast('Aktivitas dihapus.');
  await loadDashboard();
}
window.deleteActivity = deleteActivity;

document.querySelectorAll('[data-tab]').forEach((btn) => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

// ==================== DASHBOARD LOAD ====================
async function loadDashboard() {
  const data = await api('/api/dashboard');
  APP.dashboard = data;
  APP.user = data.user;

  const initials = (data.user.display_name || data.user.username)
    .split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() || '').join('') || 'KF';
  document.getElementById('user-initials').textContent = initials;
  document.getElementById('sidebar-name').textContent = data.user.display_name;
  document.getElementById('sidebar-handle').textContent = `@${data.user.username}`;
  updateHeaderTitle(APP.activeTab);

  // Sync topbar official Strava status pill
  const sDot = document.getElementById('topbar-strava-dot');
  const sTxt = document.getElementById('topbar-strava-text');
  if (sDot && sTxt) {
    sDot.className = `dot ${data.user.strava_connected ? 'dot-mint' : 'dot-amber'}`;
    sTxt.textContent = data.user.strava_connected ? 'Strava' : 'Connect';
  }

  renderOverview();
  renderRunsList();
  if (data.featured_run && (!APP.selectedRunId || !data.runs.some((r) => r.id === APP.selectedRunId))) {
    APP.selectedRunId = data.featured_run.id;
    APP.selectedRunDetail = data.featured_run;
  } else if (APP.selectedRunId) {
    APP.selectedRunDetail = await api(`/api/runs/${APP.selectedRunId}`);
  }
  renderRunDetail();
  loadWorkoutSession(APP.activeSession);
  renderWorkoutHistory();
  renderBodyTab();
  setTimeout(() => { bind3DTilt(); redrawActiveCharts(); }, 60);
}

// ==================== TAB 1: OVERVIEW (REFERENCE LUXURY LAYOUT) ====================
function renderOverview() {
  const { kpis, user, featured_run, nutrition_today, recovery, heatmap, timeline } = APP.dashboard;
  const nut = nutrition_today || { total_cal: 0, deficit_target: 1900, total_protein: 0, protein_target: 115, verdict_code: 'empty', verdict_title: 'Belum ada log' };
  const rec = recovery || { status: 'fresh', label: 'Kaki Segar', note: '', streak_days: 0, active_days_7d: 0 };
  const wCur = kpis.latest_weight ?? 75;
  const wTarget = user.target_weight_kg || 68;

  // 1. Hero Midnight Navy Glass Card: Stark Edition (Arc Reactor + J.A.R.V.I.S. HUD) OR 60fps Runner
  const heroEl = document.getElementById('overview-hero-card');
  const starkOn = isStarkMode();
  if (heroEl) {
    const recDot = rec.status === 'high' ? 'dot-coral' : (rec.status === 'moderate' ? 'dot-amber' : 'dot-mint');
    const jarvisHud = starkOn ? `
      <div class="jarvis-hud-overlay" aria-hidden="true">
        <span class="hud-corner hud-tl"></span>
        <span class="hud-corner hud-tr"></span>
        <span class="hud-corner hud-bl"></span>
        <span class="hud-corner hud-br"></span>
        <div class="jarvis-scan-beam"></div>
      </div>` : '';

    const rightVisual = (hrPulseSec) => starkOn ? `
      <button type="button" class="arc-reactor-btn" onclick="triggerIronManBoost(event)" title="Tap Arc Reactor untuk Iron Man Boost!" aria-label="Arc Reactor Core">
        <svg viewBox="0 0 100 100" style="width:100%;height:100%;display:block;">
          <defs>
            <radialGradient id="kfArcCore" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#FFFFFF"/>
              <stop offset="45%" stop-color="#7DD3FC"/>
              <stop offset="100%" stop-color="#38BDF8" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <circle cx="50" cy="50" r="44" fill="none" stroke="rgba(186,230,253,0.24)" stroke-width="1.5"/>
          <g class="arc-spin-cw">
            <circle cx="50" cy="50" r="40" fill="none" stroke="#7DD3FC" stroke-width="3" stroke-dasharray="14 7 4 7" stroke-linecap="round"/>
            <circle cx="50" cy="50" r="33" fill="none" stroke="rgba(224,242,254,0.45)" stroke-width="1.5" stroke-dasharray="5 9"/>
          </g>
          <g class="arc-spin-ccw">
            <circle cx="50" cy="50" r="26" fill="none" stroke="#BAE6FD" stroke-width="2.4" stroke-dasharray="10 6" stroke-linecap="round"/>
            <polygon points="50,31 66,59 34,59" fill="none" stroke="#E0F2FE" stroke-width="1.8" opacity="0.88"/>
          </g>
          <circle class="arc-core-glow" style="animation-duration:${hrPulseSec}s;" cx="50" cy="50" r="21" fill="url(#kfArcCore)"/>
          <circle cx="50" cy="50" r="8" fill="#FFFFFF"/>
        </svg>
      </button>` : `<canvas id="hero-runner-canvas" class="hero-runner-canvas" width="96" height="96" aria-hidden="true"></canvas>`;

    if (featured_run) {
      const hrDur = featured_run.avg_hr ? Math.max(1.6, Math.min(3.2, 400 / featured_run.avg_hr)).toFixed(2) : '2.6';
      const corePulseDur = featured_run.avg_hr ? Math.max(0.95, Math.min(1.9, 220 / featured_run.avg_hr)).toFixed(2) : '1.5';
      heroEl.innerHTML = `
        ${jarvisHud}
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
          <div style="min-width:0;flex:1;">
            <div class="hero-kicker">
              <span class="hero-rec-pill"><span class="dot ${recDot}"></span>${starkOn ? `MARK 85 · ${rec.label}` : rec.label}</span>
              <span>${featured_run.run_date}</span>
            </div>
            <div class="hero-big mono"><span id="hero-dist-odo">${featured_run.distance_km.toFixed(2)}</span> <span>km &middot; ${fmtPace(featured_run.avg_pace_s)}</span></div>
            <div class="hero-sub">
              <span>${featured_run.avg_hr ? `HR ${featured_run.avg_hr} bpm` : featured_run.source}</span>
              <span style="opacity:0.45;">&bull;</span>
              <span>Total ${kpis.total_km.toFixed(1)} km (${kpis.total_runs} sesi)</span>
            </div>
          </div>
          ${rightVisual(corePulseDur)}
        </div>
        <div class="hero-ecg-row">
          <svg viewBox="0 0 220 24" style="width:168px;height:22px;overflow:visible;" aria-hidden="true">
            <path d="M0 13 L52 13 L60 13 L66 4 L72 21 L78 9 L84 13 L142 13 L150 13 L156 5 L162 20 L168 10 L174 13 L220 13"
                  fill="none" stroke="rgba(186,214,255,0.24)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
            <path class="ecg-trace" style="animation-duration:${hrDur}s;" d="M0 13 L52 13 L60 13 L66 4 L72 21 L78 9 L84 13 L142 13 L150 13 L156 5 L162 20 L168 10 L174 13 L220 13"
                  fill="none" stroke="#93C5FD" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          <span style="display:inline-flex;align-items:center;gap:6px;font-size:11.5px;font-weight:600;color:rgba(240,247,255,0.88);">
            Analitik Lari
            <span class="hero-arrow" style="width:28px;height:28px;" aria-hidden="true">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
            </span>
          </span>
        </div>
      `;
      if (!starkOn) startHeroRunner(featured_run.run_cadence || featured_run.avg_cadence || 156);
      animateOdometer('hero-dist-odo', featured_run.distance_km, 2);
    } else {
      heroEl.innerHTML = `
        ${jarvisHud}
        <div style="display:flex;align-items:center;justify-content:space-between;gap:14px;">
          <div>
            <div class="hero-kicker"><span class="hero-rec-pill"><span class="dot ${recDot}"></span>${rec.label}</span></div>
            <div class="hero-big">Siap Mulai Lari</div>
            <div class="hero-sub">Upload file GPX dari Aolon Navi R5 untuk mulai analitik lengkap.</div>
          </div>
          ${rightVisual('1.5')}
        </div>
      `;
      if (!starkOn) startHeroRunner(155);
    }
  }
  syncIronManGuardian(!window._ironManEnteredOnce);
  window._ironManEnteredOnce = true;

  // 2. Ringkasan Hari Ini — 3 Unified Monochrome Frosted Tiles (Phosphor Duotone Icons)
  const vBadge = document.getElementById('ov-verdict-badge');
  if (vBadge) {
    vBadge.className = `tag ${nut.verdict_code === 'good' ? 'tag-mint' : (nut.verdict_code === 'warn' ? 'tag-amber' : (nut.verdict_code === 'high' ? 'tag-coral' : 'tag-azure'))}`;
    vBadge.textContent = nut.verdict_title;
  }

  document.getElementById('kpi-grid').innerHTML = `
    <div class="metric-tile" onclick="goQuickMeal()">
      <div class="metric-tile-ico">
        <svg width="19" height="19" viewBox="0 0 256 256" fill="currentColor">
          <path opacity="0.2" d="M208,144a80,80,0,0,1-160,0c0-30.57,14.42-58.26,31-80a8,8,0,0,1,12.6,0L112,92,140.4,34.4a8,8,0,0,1,13.68-.69C182.16,64.86,208,101.47,208,144Z"/>
          <path d="M173.79,51.48a221.25,221.25,0,0,0-41.67-34.34,8,8,0,0,0-8.24,0A221.25,221.25,0,0,0,82.21,51.48C54.59,80.48,40,112.47,40,144a88,88,0,0,0,176,0C216,112.47,201.41,80.48,173.79,51.48ZM128,216a72.08,72.08,0,0,1-72-72c0-57.23,55.47-105,72-118,16.53,13,72,60.75,72,118A72.08,72.08,0,0,1,128,216Z"/>
        </svg>
      </div>
      <div class="metric-tile-val mono">${nut.total_cal.toLocaleString('id-ID')}</div>
      <div class="metric-tile-sub">/ ${nut.deficit_target.toLocaleString('id-ID')} kkal</div>
    </div>

    <div class="metric-tile" onclick="goQuickMeal()">
      <div class="metric-tile-ico">
        <svg width="19" height="19" viewBox="0 0 256 256" fill="currentColor">
          <circle cx="128" cy="128" r="88" opacity="0.2"/>
          <path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Zm0-144a56,56,0,1,0,56,56A56.06,56.06,0,0,0,128,72Zm0,96a40,40,0,1,1,40-40A40,40,0,0,1,128,168Zm0-56a16,16,0,1,0,16,16A16,16,0,0,0,128,112Z"/>
        </svg>
      </div>
      <div class="metric-tile-val mono">${Math.round(nut.total_protein)}g</div>
      <div class="metric-tile-sub">/ ${nut.protein_target}g protein</div>
    </div>

    <div class="metric-tile" onclick="switchTab('body')">
      <div class="metric-tile-ico">
        <svg width="19" height="19" viewBox="0 0 256 256" fill="currentColor">
          <path opacity="0.2" d="M232,102c0,66-104,122-104,122S24,168,24,102A54,54,0,0,1,78,48c22.59,0,41.94,12.31,50,32,8.06-19.69,27.41-32,50-32A54,54,0,0,1,232,102Z"/>
          <path d="M178,40c-20.65,0-38.73,8.88-50,23.89C116.73,48.88,98.65,40,78,40a62.07,62.07,0,0,0-62,62c0,70,103.79,126.66,108.21,129a8,8,0,0,0,7.58,0C136.21,228.66,240,172,240,102A62.07,62.07,0,0,0,178,40ZM128,214.8C109.74,204.16,32,155.69,32,102A46.06,46.06,0,0,1,78,56c19.45,0,35.78,10.36,42.6,27a8,8,0,0,0,14.8,0c6.82-16.67,23.15-27,42.6-27a46.06,46.06,0,0,1,46,46C224,155.61,146.24,204.15,128,214.8Z"/>
        </svg>
      </div>
      <div class="metric-tile-val mono">${wCur} kg</div>
      <div class="metric-tile-sub">Target ${wTarget} &middot; ${fmtSleep(kpis.latest_sleep_min)}</div>
    </div>
  `;

  // 3. Consistency Heatmap (84 days = 12 weeks) + Recovery Radar
  const sBadge = document.getElementById('streak-badge');
  if (sBadge) sBadge.textContent = `${rec.active_days_7d}x minggu ini · ${rec.streak_days}h streak`;
  const recBox = document.getElementById('recovery-note-box');
  if (recBox) {
    const dCls = rec.status === 'high' ? 'dot-coral' : (rec.status === 'moderate' ? 'dot-amber' : 'dot-mint');
    recBox.innerHTML = `<div style="display:flex;align-items:center;gap:7px;font-weight:700;color:var(--text-strong);margin-bottom:2px;"><span class="dot ${dCls}"></span>${rec.label}</div><div class="soft">${rec.note}</div>`;
  }
  const hmGrid = document.getElementById('heatmap-grid');
  if (hmGrid && heatmap) {
    hmGrid.innerHTML = heatmap.map((cell, idx) => `
      <div class="hm-cell lv-${cell.level}" data-hm-idx="${idx}" title="${cell.date}: ${cell.items.length ? cell.items.join(', ') : 'Rest'}"></div>
    `).join('');
    hmGrid.querySelectorAll('.hm-cell').forEach((el) => {
      el.addEventListener('click', () => {
        hmGrid.querySelectorAll('.hm-cell.selected').forEach((x) => x.classList.remove('selected'));
        el.classList.add('selected');
        const c = heatmap[Number(el.dataset.hmIdx)];
        const det = document.getElementById('heatmap-detail');
        if (det && c) {
          det.innerHTML = `<strong style="color:var(--text-strong);">${c.date}</strong> &middot; ${c.items.length ? c.items.join(' &middot; ') : 'Hari istirahat (Rest)'}`;
        }
      });
    });
  }

  // 4. Unified Timeline (Runs + Optional Non-GPS Activities)
  const tlEl = document.getElementById('overview-timeline');
  if (tlEl) {
    const items = (timeline || []).slice(0, 4);
    if (!items.length) {
      tlEl.innerHTML = '';
    } else {
      tlEl.innerHTML = `<div class="micro-label" style="margin-top:2px;">Aktivitas Terakhir</div>` + items.map((it) => `
        <div class="timeline-row">
          <div style="min-width:0;">
            <div style="font-weight:700;font-size:12.5px;color:var(--text-strong);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${it.title}</div>
            <div class="muted" style="font-size:11.5px;">${it.date} &middot; ${it.meta}</div>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
            <span class="mono soft" style="font-size:11.5px;font-weight:600;">${it.calories} kkal</span>
            ${it.kind === 'activity' ? (
              it.strava_activity_id
                ? `<a class="btn btn-coral btn-sm" style="padding:3px 7px;font-size:10.5px;" href="https://www.strava.com/activities/${it.strava_activity_id}" target="_blank" title="Lihat di Strava">Strava &#8599;</a>`
                : (APP.user?.strava_connected
                  ? `<button type="button" class="btn btn-coral btn-sm" style="padding:3px 7px;font-size:10.5px;" onclick="pushActivityToStrava(${it.id}, this)" title="Kirim ke Strava">Strava</button>`
                  : '')
            ) : ''}
            ${it.kind === 'activity' ? `<button type="button" class="btn btn-sm btn-ghost" style="padding:4px 7px;" onclick="deleteActivity(${it.id})" title="Hapus">&times;</button>` : ''}
          </div>
        </div>
      `).join('');
    }
  }

  // 5. Today's Agenda
  const dow = new Date().getDay();
  const ag = WEEKLY_AGENDA[dow];
  document.getElementById('today-badge').textContent = ag.day;
  let btnHtml = '';
  if (ag.action === 'runs') {
    btnHtml = `<button class="btn btn-primary btn-sm" style="margin-top:10px;" onclick="switchTab('runs')">Upload GPX Habis Lari</button>`;
  } else if (ag.action) {
    btnHtml = `<button class="btn btn-primary btn-sm" style="margin-top:10px;" onclick="switchTab('workouts');startGuidedSession('${ag.action}')">Buka Sesi Latihan</button>`;
  }
  document.getElementById('today-plan').innerHTML = `
    <div style="font-size:15px;font-weight:700;letter-spacing:-0.015em;color:var(--text-strong);">${ag.type}</div>
    <div class="soft" style="font-size:12.5px;margin-top:4px;">${ag.desc}</div>
    ${btnHtml}
  `;

  // 6. PR Strip
  document.getElementById('pr-strip').innerHTML = `
    <div class="stat-mini" style="text-align:center;">
      <div class="micro-label" style="justify-content:center;">5K Terbaik</div>
      <div class="mono stat-mini-val">${kpis.best_5k_time_s ? fmtDur(kpis.best_5k_time_s) : '—'}</div>
    </div>
    <div class="stat-mini" style="text-align:center;">
      <div class="micro-label" style="justify-content:center;">1K Tercepat</div>
      <div class="mono stat-mini-val">${kpis.fastest_1k_s ? fmtPace(kpis.fastest_1k_s).replace('/km', '') : '—'}</div>
    </div>
    <div class="stat-mini" style="text-align:center;">
      <div class="micro-label" style="justify-content:center;">Terjauh</div>
      <div class="mono stat-mini-val">${kpis.longest_km.toFixed(2)} km</div>
    </div>
  `;

  // 7. Latest run preview with 3D route
  const ovRun = document.getElementById('overview-latest-run');
  if (!featured_run) {
    ovRun.innerHTML = `<div class="muted">Belum ada data lari. Impor file .gpx dari Aolon untuk mulai.</div>`;
  } else {
    ovRun.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:12px;flex-wrap:wrap;">
        <div>
          <div style="font-weight:700;font-size:15px;color:var(--text-strong);">${featured_run.title}</div>
          <div class="muted" style="font-size:12px;margin-top:2px;">${featured_run.run_date} &middot; ${featured_run.source}</div>
        </div>
        <div style="display:flex;gap:7px;flex-wrap:wrap;">
          <button class="btn btn-sm" onclick="openIGStudio(${featured_run.id})">${ICONS.ig} Stiker IG</button>
          ${featured_run.strava_activity_id
            ? `<a class="btn btn-coral btn-sm" href="https://www.strava.com/activities/${featured_run.strava_activity_id}" target="_blank">${ICONS.send} Lihat Strava</a>`
            : (featured_run.has_strava_gpx
              ? `<button class="btn btn-coral btn-sm" onclick="pushRunToStrava(${featured_run.id}, this)">${ICONS.send} Kirim Strava</button>`
              : '')}
        </div>
      </div>
      <div class="grid-3" style="margin-bottom:12px;">
        <div class="stat-mini">
          <div class="micro-label">Jarak</div>
          <div class="mono stat-mini-val">${featured_run.distance_km.toFixed(2)} km</div>
        </div>
        <div class="stat-mini">
          <div class="micro-label">Avg Pace</div>
          <div class="mono stat-mini-val">${fmtPace(featured_run.avg_pace_s)}</div>
        </div>
        <div class="stat-mini">
          <div class="micro-label">Heart Rate</div>
          <div class="mono stat-mini-val">${featured_run.avg_hr ? `${featured_run.avg_hr} bpm` : '—'}</div>
        </div>
      </div>
      ${featured_run.route_points && featured_run.route_points.length > 2 ? `<div class="stage-well"><canvas id="ov-route-canvas" height="190"></canvas></div>` : ''}
    `;
  }
}

// ==================== TAB 2: RUNS & GPX ====================
function renderRunsList() {
  const runs = APP.dashboard.runs || [];
  document.getElementById('runs-count').textContent = `${runs.length} sesi`;
  const container = document.getElementById('runs-list');
  if (!runs.length) {
    container.innerHTML = `<div class="muted">Belum ada aktivitas tersimpan.</div>`;
    return;
  }
  container.innerHTML = runs.map((r) => `
    <div class="run-item ${r.id === APP.selectedRunId ? 'active' : ''}" onclick="selectRun(${r.id})">
      <div style="min-width:0;">
        <div style="font-weight:700;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${r.title}</div>
        <div class="muted" style="font-size:11.5px;margin-top:2px;">${r.run_date}${r.avg_hr ? ` &middot; ${r.avg_hr} bpm` : ''} &middot; ${r.source}</div>
      </div>
      <div style="text-align:right;flex-shrink:0;">
        <div class="mono" style="font-weight:600;font-size:14px;color:var(--text-strong);">${r.distance_km.toFixed(2)} <span style="font-size:11px;color:var(--unit);">km</span></div>
        <div class="mono muted" style="font-size:11.5px;">${fmtPace(r.avg_pace_s)}</div>
      </div>
    </div>
  `).join('');
}

async function selectRun(id) {
  APP.selectedRunId = id;
  renderRunsList();
  APP.selectedRunDetail = await api(`/api/runs/${id}`);
  renderRunDetail();
  setTimeout(redrawActiveCharts, 40);
}
window.selectRun = selectRun;

function toggleRoute3D() {
  APP.routeMode3D = !APP.routeMode3D;
  const btn = document.getElementById('btn-route-mode');
  if (btn) btn.innerHTML = `${ICONS.cube3d} ${APP.routeMode3D ? 'Mode 3D' : 'Mode 2D'}`;
  redrawActiveCharts();
}
window.toggleRoute3D = toggleRoute3D;

function renderRunDetail() {
  const r = APP.selectedRunDetail;
  const el = document.getElementById('run-detail-card');
  if (!r) {
    el.innerHTML = `<div class="muted">Pilih aktivitas lari di daftar untuk melihat analisis lengkap.</div>`;
    return;
  }

  const totalRW = (r.run_time_s || 0) + (r.walk_time_s || 0);
  const runPct = totalRW > 0 ? Math.round((r.run_time_s / totalRW) * 100) : 0;

  const zoneColors = ['#64748b', '#34f5a5', '#38bdf8', '#fbbf24', '#ff5e3a'];
  const zonesHtml = (r.hr_zones && r.hr_zones.length && r.avg_hr) ? `
    <div>
      <div class="card-head" style="margin-bottom:10px;">
        <div class="card-title">${ICONS.heart} Distribusi Zona Heart Rate</div>
      </div>
      ${r.hr_zones.map((z, i) => `
        <div class="zone-row">
          <span class="soft">${z.zone} ${z.label}</span>
          <div class="zone-track"><div class="zone-fill" style="width:${z.pct}%;background:${zoneColors[i]};color:${zoneColors[i]};"></div></div>
          <span class="mono" style="text-align:right;font-weight:700;">${z.pct}%</span>
        </div>
      `).join('')}
    </div>
  ` : '';

  const splitsHtml = (r.splits && r.splits.length) ? `
    <div style="overflow-x:auto;">
      <div class="card-head" style="margin-bottom:8px;">
        <div class="card-title">Splits per Kilometer</div>
      </div>
      <table>
        <thead><tr><th>KM</th><th>Pace</th><th>HR Avg</th><th>Cadence</th><th>Elevasi</th></tr></thead>
        <tbody>
          ${r.splits.map((s) => `
            <tr>
              <td class="mono val-strong">KM ${s.km}</td>
              <td class="mono val-strong">${fmtPace(s.pace_s)}</td>
              <td class="mono">${s.hr_avg ? Math.round(s.hr_avg) + ' bpm' : '—'}</td>
              <td class="mono">${s.cad_avg ? s.cad_avg + ' spm' : '—'}</td>
              <td class="mono">${s.elev_net != null ? (s.elev_net > 0 ? '+' : '') + s.elev_net + ' m' : '—'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  ` : '';

  el.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">
      <div>
        <div style="font-size:18px;font-weight:800;letter-spacing:-0.02em;">${r.title}</div>
        <div class="muted" style="font-size:12px;margin-top:2px;">${r.run_date} &middot; ${r.source} &middot; Elevasi +${r.elev_gain_m || 0} m</div>
      </div>
      <div style="display:flex;gap:7px;flex-wrap:wrap;">
        <button class="btn btn-primary btn-sm" onclick="openIGStudio(${r.id})">${ICONS.ig} Stiker IG PNG</button>
        ${r.strava_activity_id
          ? `<a class="btn btn-coral btn-sm" href="https://www.strava.com/activities/${r.strava_activity_id}" target="_blank">${ICONS.ext} Lihat di Strava</a>`
          : (r.has_strava_gpx
            ? `<button class="btn btn-coral btn-sm" onclick="pushRunToStrava(${r.id}, this)">${ICONS.send} Kirim ke Strava</button>`
            : '')}
        ${r.has_strava_gpx ? `<a class="btn btn-sm" href="/api/runs/${r.id}/strava-gpx" title="Download file GPX standar Strava">${ICONS.dl} GPX</a>` : ''}
        <button class="btn btn-danger btn-sm" onclick="deleteRun(${r.id})">${ICONS.trash} Hapus</button>
      </div>
    </div>

    <div class="grid-3">
      <div class="glass-well" style="padding:12px 14px;">
        <div class="micro-label"><span class="dot dot-mint"></span>Jarak &amp; Durasi</div>
        <div class="mono metric-val">${r.distance_km.toFixed(2)}<span class="metric-unit">km</span></div>
        <div class="mono muted" style="font-size:11px;margin-top:2px;">Moving ${fmtDur(r.moving_time_s)} / Total ${fmtDur(r.elapsed_time_s)}</div>
      </div>
      <div class="glass-well" style="padding:12px 14px;">
        <div class="micro-label"><span class="dot dot-coral"></span>Pace &amp; Detak Jantung</div>
        <div class="mono metric-val">${fmtPace(r.avg_pace_s).replace('/km', '')}<span class="metric-unit">/km</span></div>
        <div class="mono muted" style="font-size:11px;margin-top:2px;">HR ${r.avg_hr ? `${r.avg_hr} avg / ${r.max_hr} max` : 'Tidak tersedia'}</div>
      </div>
      <div class="glass-well" style="padding:12px 14px;">
        <div class="micro-label"><span class="dot dot-azure"></span>Cadence Lari</div>
        <div class="mono metric-val">${r.run_cadence ? `${r.run_cadence}<span class="metric-unit">spm</span>` : '—'}</div>
        <div class="mono muted" style="font-size:11px;margin-top:2px;">${totalRW > 0 ? `Lari ${runPct}% / Jalan ${100 - runPct}%` : 'Belum ada data cadence'}</div>
      </div>
    </div>

    ${r.route_points && r.route_points.length > 2 ? `
      <div>
        <div class="card-head" style="margin-bottom:8px;">
          <div class="card-title">Peta Rute GPS</div>
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn btn-sm btn-primary" onclick="replayDetailRoute()">&#9654; Putar Rute</button>
            <button id="btn-route-mode" class="btn btn-sm" onclick="toggleRoute3D()">${ICONS.cube3d} ${APP.routeMode3D ? 'Mode 3D' : 'Mode 2D'}</button>
          </div>
        </div>
        <div class="stage-well"><canvas id="detail-route-canvas" height="225"></canvas></div>
      </div>
    ` : ''}

    ${r.hr_series && r.hr_series.length > 2 ? `
      <div>
        <div class="card-head" style="margin-bottom:8px;">
          <div class="card-title">Kurva Detak Jantung (bpm)</div>
          <span class="tag tag-coral">Avg ${r.avg_hr} bpm</span>
        </div>
        <div class="stage-well"><canvas id="detail-hr-canvas" height="135"></canvas></div>
      </div>
    ` : ''}

    ${r.cad_series && r.cad_series.length > 2 ? `
      <div>
        <div class="card-head" style="margin-bottom:8px;">
          <div class="card-title">Kurva Cadence (spm)</div>
          <span class="tag tag-azure">Batas Lari 140 spm</span>
        </div>
        <div class="stage-well"><canvas id="detail-cad-canvas" height="130"></canvas></div>
      </div>
    ` : ''}

    ${zonesHtml}
    ${splitsHtml}
  `;
}

async function deleteRun(id) {
  if (!confirm('Hapus aktivitas lari ini dari database?')) return;
  await api(`/api/runs/${id}`, { method: 'DELETE' });
  APP.selectedRunId = null;
  APP.selectedRunDetail = null;
  toast('Aktivitas lari dihapus.');
  await loadDashboard();
}
window.deleteRun = deleteRun;

// GPX Drag & Drop / File Upload (native <label> handles click cleanly on iOS Safari)
const dropzone = document.getElementById('gpx-dropzone');
const gpxInput = document.getElementById('gpx-file-input');
dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('dragover'); });
dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
dropzone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropzone.classList.remove('dragover');
  if (e.dataTransfer.files[0]) uploadGpxFile(e.dataTransfer.files[0]);
});
gpxInput.addEventListener('change', () => {
  if (gpxInput.files[0]) uploadGpxFile(gpxInput.files[0]);
  gpxInput.value = '';
});

async function uploadGpxFile(file) {
  switchTab('runs');
  const statusEl = document.getElementById('gpx-upload-status');
  statusEl.textContent = `Memproses dan memperbaiki format GPX "${file.name}"...`;
  const fd = new FormData();
  fd.append('file', file);
  try {
    const res = await api('/api/runs/upload-gpx', { method: 'POST', body: fd });
    let extra = '';
    if (res.strava && res.strava.ok) {
      extra = ` &middot; <span class="c-mint">Auto-terkirim ke Strava!</span>`;
    } else if (res.strava && res.strava.error) {
      extra = ` &middot; <span class="c-amber">Strava: ${res.strava.error}</span>`;
    }
    statusEl.innerHTML = `<span class="c-mint">Tersimpan permanen: ${res.run.distance_km.toFixed(2)} km &middot; ${fmtPace(res.run.avg_pace_s)} &middot; HR ${res.run.avg_hr || '—'} bpm</span>${extra}`;
    APP.selectedRunId = res.run.id;
    APP.selectedRunDetail = res.run;
    await loadDashboard();
    toast(res.strava?.ok ? 'GPX tersimpan & langsung terkirim ke Strava!' : 'File GPX berhasil disimpan.');
  } catch (err) {
    statusEl.innerHTML = `<span class="c-rose">${err.message}</span>`;
  }
}

async function pushRunToStrava(runId, btnEl) {
  if (!APP.user?.strava_connected) {
    openSettings(true);
    toast('Hubungkan akun Strava dulu sekali di Pengaturan.');
    return;
  }
  const origHtml = btnEl ? btnEl.innerHTML : '';
  if (btnEl) {
    btnEl.disabled = true;
    btnEl.textContent = 'Mengirim ke Strava...';
  }
  try {
    const res = await api(`/api/runs/${runId}/push-strava`, { method: 'POST' });
    toast(res.message || 'Berhasil terkirim ke Strava!');
    await loadDashboard();
  } catch (err) {
    toast(err.message);
    if (btnEl) {
      btnEl.disabled = false;
      btnEl.innerHTML = origHtml;
    }
  }
}
window.pushRunToStrava = pushRunToStrava;

// ==================== TAB 3: GUIDED WORKOUT HUB & 1-MOVEMENT-PER-SCREEN PLAYER ====================
const PLAYER = {
  view: 'hub',        // 'hub' | 'strength' | 'stretching'
  stepIdx: 0,         // -1 = quick warm-up, 0..N-1 = exercise, N = done celebration
  resting: false,
  restLeft: 60,
  restHandle: null,
  restNextLabel: '',
  pendingNextStep: null,
  holdRunning: false,
  holdLeft: 40,
  holdHandle: null,
};

if (APP.equipMode !== 'bodyweight' && APP.equipMode !== 'dumbbell') {
  APP.equipMode = 'bodyweight';
}

document.querySelectorAll('.equip-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    APP.equipMode = btn.dataset.equip;
    localStorage.setItem('kf_equip_mode', APP.equipMode);
    renderWorkoutUI();
  });
});

function clearPlayerTimers() {
  if (PLAYER.restHandle) { clearInterval(PLAYER.restHandle); PLAYER.restHandle = null; }
  if (PLAYER.holdHandle) { clearInterval(PLAYER.holdHandle); PLAYER.holdHandle = null; }
  PLAYER.resting = false;
  PLAYER.holdRunning = false;
}

function loadWorkoutSession(sessionKey) {
  APP.activeSession = sessionKey;
  const today = APP.dashboard?.today;
  const allW = APP.dashboard?.workouts || [];
  const todayW = allW.find((w) => w.log_date === today && w.session_key === sessionKey);
  const lastW = allW.find((w) => w.session_key === sessionKey);

  APP.workoutState = {
    completed_sets: todayW ? JSON.parse(JSON.stringify(todayW.completed_sets || {})) : {},
    weights: todayW ? { ...(todayW.weights || {}) } : (lastW ? { ...(lastW.weights || {}) } : {}),
    warmups: [],
  };
  renderWorkoutUI();
}
window.loadWorkoutSession = loadWorkoutSession;

function startGuidedSession(sessionKey) {
  clearPlayerTimers();
  stopStretchTimer();
  APP.activeSession = sessionKey;
  const today = APP.dashboard?.today;
  const allW = APP.dashboard?.workouts || [];
  const todayW = allW.find((w) => w.log_date === today && w.session_key === sessionKey);
  const lastW = allW.find((w) => w.session_key === sessionKey);

  APP.workoutState = {
    completed_sets: todayW ? JSON.parse(JSON.stringify(todayW.completed_sets || {})) : {},
    weights: todayW ? { ...(todayW.weights || {}) } : (lastW ? { ...(lastW.weights || {}) } : {}),
    warmups: [],
  };

  // Smart resume: if any set already done today, jump directly to first incomplete exercise; otherwise start at quick warm-up (-1)
  const plan = WORKOUT_PLANS[sessionKey];
  const anyDone = Object.values(APP.workoutState.completed_sets).some((a) => a && a.length > 0);
  if (anyDone) {
    const firstUnfinished = plan.exercises.findIndex((ex) => (APP.workoutState.completed_sets[ex.id] || []).length < ex.sets);
    PLAYER.stepIdx = firstUnfinished >= 0 ? firstUnfinished : plan.exercises.length;
  } else {
    PLAYER.stepIdx = -1;
  }
  PLAYER.view = 'strength';
  renderWorkoutUI();
}
window.startGuidedSession = startGuidedSession;

function startStretchingPlayer() {
  clearPlayerTimers();
  PLAYER.view = 'stretching';
  renderWorkoutUI();
}
window.startStretchingPlayer = startStretchingPlayer;

function exitWorkoutPlayer() {
  clearPlayerTimers();
  stopStretchTimer();
  PLAYER.view = 'hub';
  renderWorkoutUI();
}
window.exitWorkoutPlayer = exitWorkoutPlayer;

function getSessionProgressInfo(sessionKey) {
  const plan = WORKOUT_PLANS[sessionKey];
  const today = APP.dashboard?.today;
  const todayW = (APP.dashboard?.workouts || []).find((w) => w.log_date === today && w.session_key === sessionKey);
  const map = (PLAYER.view === 'strength' && APP.activeSession === sessionKey)
    ? APP.workoutState.completed_sets
    : (todayW?.completed_sets || {});
  const total = plan.exercises.reduce((s, ex) => s + ex.sets, 0);
  const done = plan.exercises.reduce((s, ex) => s + ((map[ex.id] || []).length), 0);
  return { total, done, pct: total ? Math.round((done / total) * 100) : 0 };
}

function updateWorkoutProgress() {
  const plan = WORKOUT_PLANS[APP.activeSession];
  if (!plan) return;
  const totalSets = plan.exercises.reduce((sum, ex) => sum + ex.sets, 0);
  const doneSets = plan.exercises.reduce((sum, ex) => sum + ((APP.workoutState.completed_sets[ex.id] || []).length), 0);
  const pct = totalSets > 0 ? Math.round((doneSets / totalSets) * 100) : 0;
  const fill = document.getElementById('workout-progress-fill');
  if (fill) fill.style.width = `${pct}%`;

  const badge = document.getElementById('workout-autosave-badge');
  if (badge) {
    if (doneSets === totalSets && totalSets > 0) {
      badge.className = 'tag tag-mint';
      badge.textContent = 'Selesai 100%';
    } else if (doneSets > 0) {
      badge.className = 'tag tag-azure';
      badge.textContent = `${doneSets}/${totalSets} set`;
    } else {
      badge.className = 'tag';
      badge.textContent = 'Siap mulai';
    }
  }
}

function renderWorkoutHub() {
  const rec = APP.dashboard?.recovery || { status: 'fresh' };
  const dow = new Date().getDay();
  const ag = WEEKLY_AGENDA[dow];
  const heroEl = document.getElementById('workout-hero-rec');
  if (heroEl) {
    let recTitle, recSub, recAction, recTag;
    if (rec.status === 'high') {
      recTag = 'Rekomendasi Hari Ini · Recovery';
      recTitle = 'Stretching 5 Menit';
      recSub = 'Kaki kerja berat beberapa hari ini — lemesin betis, paha & pinggul dulu.';
      recAction = 'startStretchingPlayer()';
    } else if (ag.action && WORKOUT_PLANS[ag.action]) {
      recTag = `Rekomendasi ${ag.day}`;
      recTitle = WORKOUT_PLANS[ag.action].title.replace(/^[^·]+·\s*/, '');
      recSub = `${WORKOUT_PLANS[ag.action].exercises.length} gerakan terpandu 1-per-1 · ~25 menit.`;
      recAction = `startGuidedSession('${ag.action}')`;
    } else {
      recTag = 'Rekomendasi Ringan';
      recTitle = 'Upper Body · 25 Menit';
      recSub = 'Latihan dada, punggung & lengan biar kaki tetap fresh buat lari berikutnya.';
      recAction = `startGuidedSession('strength_a')`;
    }
    heroEl.setAttribute('onclick', recAction);
    heroEl.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:14px;">
        <div>
          <div class="hero-kicker"><span class="hero-rec-pill">${recTag}</span></div>
          <div class="hero-big" style="font-size:23px;">${recTitle}</div>
          <div class="hero-sub">${recSub}</div>
        </div>
        <div class="hero-arrow" aria-hidden="true">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
        </div>
      </div>
    `;
  }

  const progGrid = document.getElementById('workout-program-grid');
  if (progGrid) {
    const progDefs = [
      {
        key: 'strength_a',
        title: 'Upper Body',
        desc: 'Dada, punggung, bahu & lengan',
        meta: '6 gerakan · ~25 mnt',
        ico: '<svg width="20" height="20" viewBox="0 0 256 256" fill="currentColor"><path d="M248,120h-8V88a16,16,0,0,0-16-16H208V64a16,16,0,0,0-16-16H168a16,16,0,0,0-16,16v56H104V64a16,16,0,0,0-16-16H64A16,16,0,0,0,48,64v8H32A16,16,0,0,0,16,88v32H8a8,8,0,0,0,0,16h8v32a16,16,0,0,0,16,16H48v8a16,16,0,0,0,16,16H88a16,16,0,0,0,16-16V136h48v56a16,16,0,0,0,16,16h24a16,16,0,0,0,16-16v-8h16a16,16,0,0,0,16-16V136h8a8,8,0,0,0,0-16Z"/></svg>',
        click: `startGuidedSession('strength_a')`,
      },
      {
        key: 'strength_b',
        title: 'Lower + Core',
        desc: 'Kaki pelari, lutut & perut kencang',
        meta: '6 gerakan · ~25 mnt',
        ico: '<svg width="20" height="20" viewBox="0 0 256 256" fill="currentColor"><path opacity="0.2" d="M208,144a80,80,0,0,1-160,0c0-30.57,14.42-58.26,31-80a8,8,0,0,1,12.6,0L112,92,140.4,34.4a8,8,0,0,1,13.68-.69C182.16,64.86,208,101.47,208,144Z"/><path d="M173.79,51.48a221.25,221.25,0,0,0-41.67-34.34,8,8,0,0,0-8.24,0A221.25,221.25,0,0,0,82.21,51.48C54.59,80.48,40,112.47,40,144a88,88,0,0,0,176,0C216,112.47,201.41,80.48,173.79,51.48ZM128,216a72.08,72.08,0,0,1-72-72c0-57.23,55.47-105,72-118,16.53,13,72,60.75,72,118A72.08,72.08,0,0,1,128,216Z"/></svg>',
        click: `startGuidedSession('strength_b')`,
      },
      {
        key: 'strength_c',
        title: 'Full Body',
        desc: 'Kombinasi seluruh tubuh & bakar lemak',
        meta: '6 gerakan · ~30 mnt',
        ico: '<svg width="20" height="20" viewBox="0 0 256 256" fill="currentColor"><circle cx="128" cy="128" r="88" opacity="0.2"/><path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Zm0-144a56,56,0,1,0,56,56A56.06,56.06,0,0,0,128,72Zm0,96a40,40,0,1,1,40-40A40,40,0,0,1,128,168Zm0-56a16,16,0,1,0,16,16A16,16,0,0,0,128,112Z"/></svg>',
        click: `startGuidedSession('strength_c')`,
      },
      {
        key: 'stretching',
        title: 'Stretching 5 Menit',
        desc: 'Betis, paha & pinggul habis lari/futsal',
        meta: '5 pose · Timer 30 dtk',
        ico: '<svg width="20" height="20" viewBox="0 0 256 256" fill="currentColor"><circle cx="128" cy="136" r="80" opacity="0.18"/><path d="M128,40a96,96,0,1,0,96,96A96.11,96.11,0,0,0,128,40Zm0,176a80,80,0,1,1,80-80A80.09,80.09,0,0,1,128,216ZM173.66,90.34a8,8,0,0,1,0,11.32l-40,40a8,8,0,0,1-11.32-11.32l40-40A8,8,0,0,1,173.66,90.34ZM96,16a8,8,0,0,1,8-8h48a8,8,0,0,1,0,16H104A8,8,0,0,1,96,16Z"/></svg>',
        click: 'startStretchingPlayer()',
      },
    ];

    progGrid.innerHTML = progDefs.map((p) => {
      const prog = p.key !== 'stretching' ? getSessionProgressInfo(p.key) : null;
      const statusTag = prog && prog.done > 0
        ? `<span class="tag ${prog.pct === 100 ? 'tag-mint' : 'tag-azure'}">${prog.pct === 100 ? 'Selesai hari ini' : `Lanjut (${prog.pct}%)`}</span>`
        : `<span class="muted" style="font-size:11.5px;">${p.meta}</span>`;
      return `
        <button type="button" class="program-card" onclick="${p.click}">
          <div class="program-top">
            <div class="program-ico">${p.ico}</div>
            <div class="program-arrow">&rarr;</div>
          </div>
          <div>
            <div style="font-weight:700;font-size:15.5px;color:var(--text-strong);letter-spacing:-0.015em;">${p.title}</div>
            <div class="soft" style="font-size:12px;margin-top:2px;">${p.desc}</div>
          </div>
          <div>${statusTag}</div>
        </button>
      `;
    }).join('');
  }
}

function renderGuidedPlayer() {
  const plan = WORKOUT_PLANS[APP.activeSession];
  const isDB = APP.equipMode === 'dumbbell';
  const totalEx = plan.exercises.length;

  document.getElementById('wp-title').textContent = `${plan.title.replace(/^[^·]+·\s*/, '')} (${isDB ? 'Dumbbell' : 'Tanpa Alat'})`;

  // Render Step Dots (Warmup + 1..6)
  const dotsEl = document.getElementById('wp-step-dots');
  const dotBtns = [
    `<button type="button" class="step-dot ${PLAYER.stepIdx === -1 ? 'active' : (PLAYER.stepIdx >= 0 ? 'done' : '')}" onclick="jumpPlayerStep(-1)">Pemanasan</button>`,
    ...plan.exercises.map((ex, i) => {
      const doneCount = (APP.workoutState.completed_sets[ex.id] || []).length;
      const isComplete = doneCount >= ex.sets;
      const cls = PLAYER.stepIdx === i ? 'active' : (isComplete ? 'done' : '');
      return `<button type="button" class="step-dot mono ${cls}" onclick="jumpPlayerStep(${i})">${isComplete && PLAYER.stepIdx !== i ? '✓' : (i + 1)}</button>`;
    }),
  ];
  dotsEl.innerHTML = dotBtns.join('');

  const stage = document.getElementById('wp-stage');
  const subEl = document.getElementById('wp-step-sub');
  const prevBtn = document.getElementById('wp-btn-prev');
  const nextBtn = document.getElementById('wp-btn-next');

  // Screen 1: In-Card Rest Countdown
  if (PLAYER.resting) {
    subEl.textContent = 'Istirahat Antar Set';
    prevBtn.style.visibility = 'hidden';
    nextBtn.style.visibility = 'hidden';
    stage.innerHTML = `
      <div class="player-rest-screen">
        <div class="hero-kicker"><span class="hero-rec-pill">Istirahat · Tarik Napas Pelan</span></div>
        <div id="wp-rest-clock" class="player-rest-clock mono">00:${String(PLAYER.restLeft).padStart(2, '0')}</div>
        <div style="font-size:13.5px;color:var(--hero-muted);">Berikutnya: <strong style="color:#fff;">${PLAYER.restNextLabel}</strong></div>
        <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;justify-content:center;">
          <button type="button" class="btn btn-sm" style="background:rgba(255,255,255,0.16);color:#fff;border-color:rgba(255,255,255,0.28);" onclick="addPlayerRest(15)">+15 dtk</button>
          <button type="button" class="btn btn-sm" style="background:#ffffff;color:#132746;border-color:transparent;" onclick="skipPlayerRest()">Lanjut Sekarang &rarr;</button>
        </div>
      </div>
    `;
    updateWorkoutProgress();
    return;
  }

  prevBtn.style.visibility = PLAYER.stepIdx > -1 ? 'visible' : 'hidden';
  nextBtn.style.visibility = PLAYER.stepIdx < totalEx ? 'visible' : 'hidden';

  // Screen 2: Step 0 Quick Warm-Up Intro
  if (PLAYER.stepIdx === -1) {
    subEl.textContent = 'Langkah 0 · Pemanasan 3 Menit';
    stage.innerHTML = `
      <div class="glass-well" style="padding:18px;display:flex;flex-direction:column;gap:14px;">
        <div>
          <div class="micro-label"><span class="dot dot-azure"></span>Pemanasan Singkat (Biar Sendi Siap)</div>
          <div style="font-size:15px;font-weight:700;color:var(--text-strong);margin-top:4px;">Lakuin sebentar sebelum mulai gerakan pertama:</div>
        </div>
        <div class="warmup-list" style="margin-top:0;">
          ${plan.warmups.map((wText, idx) => {
            const done = APP.workoutState.warmups.includes(idx);
            return `<button type="button" class="warmup-chip ${done ? 'done' : ''}" onclick="toggleWarmup(${idx})">${done ? ICONS.check : '<span class="dot dot-azure"></span>'}${wText}</button>`;
          }).join('')}
        </div>
        <button type="button" class="btn btn-primary player-cta" onclick="jumpPlayerStep(0)">Mulai Gerakan 1 &rarr;</button>
      </div>
    `;
    updateWorkoutProgress();
    return;
  }

  // Screen 3: Completion Celebration
  if (PLAYER.stepIdx >= totalEx) {
    subEl.textContent = 'Sesi Selesai';
    prevBtn.style.visibility = 'visible';
    nextBtn.style.visibility = 'hidden';
    const info = getSessionProgressInfo(APP.activeSession);
    stage.innerHTML = `
      <div class="player-rest-screen">
        <div class="hero-kicker"><span class="hero-rec-pill">Latihan Selesai</span></div>
        <div style="font-size:26px;font-weight:800;letter-spacing:-0.025em;color:#fff;">Mantap, Khaiz!</div>
        <div style="font-size:13.5px;color:var(--hero-muted);">Kamu menyelesaikan <strong style="color:#fff;">${info.done} dari ${info.total} set</strong> — progres otomatis masuk riwayat &amp; Heatmap.</div>
        <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;justify-content:center;">
          <button type="button" class="btn" style="background:#ffffff;color:#132746;border-color:transparent;" onclick="startStretchingPlayer()">Lanjut Stretching 5 Menit &rarr;</button>
          <button type="button" class="btn" style="background:rgba(255,255,255,0.16);color:#fff;border-color:rgba(255,255,255,0.28);" onclick="exitWorkoutPlayer()">Selesai</button>
        </div>
      </div>
    `;
    updateWorkoutProgress();
    return;
  }

  // Screen 4: ACTIVE SINGLE EXERCISE (Crystal Clear 1-Movement-Per-Screen!)
  const ex = plan.exercises[PLAYER.stepIdx];
  const displayName = isDB ? ex.dbName : ex.bwName;
  const guideText = isDB ? ex.dbGuide : ex.bwGuide;
  const doneArr = APP.workoutState.completed_sets[ex.id] || [];
  const nextSetNum = Math.min(ex.sets, doneArr.length + 1);
  const allDone = doneArr.length >= ex.sets;
  const showWeight = isDB && ex.kind === 'weighted';
  const curWeight = parseFloat(APP.workoutState.weights[ex.id]) || 5;

  subEl.textContent = `Gerakan ${PLAYER.stepIdx + 1} dari ${totalEx}`;

  const setPills = Array.from({ length: ex.sets }, (_, sIdx) => {
    const n = sIdx + 1;
    const isDone = doneArr.includes(n);
    return `<button type="button" class="set-chip ${isDone ? 'done' : ''}" onclick="toggleSetInPlayer('${ex.id}', ${n})">${isDone ? '✓ ' : ''}Set ${n}</button>`;
  }).join('');

  let ctaHtml = '';
  if (allDone) {
    const nextLbl = PLAYER.stepIdx + 1 < totalEx
      ? `Lanjut Gerakan ${PLAYER.stepIdx + 2} &rarr;`
      : 'Selesaikan Latihan &rarr;';
    ctaHtml = `<button type="button" class="btn btn-primary player-cta" onclick="jumpPlayerStep(${PLAYER.stepIdx + 1})">${nextLbl}</button>`;
  } else if (ex.kind === 'timed') {
    const holdSec = ex.holdSec || 40;
    ctaHtml = PLAYER.holdRunning
      ? `<div style="display:flex;gap:8px;"><button type="button" class="btn btn-primary player-cta" style="flex:1;" onclick="completeActiveSet('${ex.id}', ${nextSetNum})">Tahan: <span id="wp-hold-clock" class="mono">00:${String(PLAYER.holdLeft).padStart(2, '0')}</span> &middot; Selesai</button></div>`
      : `<div style="display:flex;gap:8px;"><button type="button" class="btn btn-primary player-cta" style="flex:1;" onclick="startPlayerHold(${holdSec}, '${ex.id}', ${nextSetNum})">Mulai Tahan ${holdSec} Detik (Set ${nextSetNum})</button><button type="button" class="btn" onclick="completeActiveSet('${ex.id}', ${nextSetNum})">✓</button></div>`;
  } else {
    ctaHtml = `<button type="button" class="btn btn-primary player-cta" onclick="completeActiveSet('${ex.id}', ${nextSetNum})">Selesai Set ${nextSetNum} &rarr; Istirahat 60 dtk</button>`;
  }

  stage.innerHTML = `
    <div class="player-stage">
      <div class="player-img-stage">
        <img src="${ex.img}" alt="${displayName}" />
      </div>
      <div class="player-info">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <span class="tag tag-azure">${ex.muscle}</span>
          ${showWeight ? `
            <div class="weight-stepper" title="Atur beban dumbbell">
              <button type="button" class="step-btn" onclick="stepWeight('${ex.id}', -1)">&minus;</button>
              <span class="step-val mono" id="wval-${ex.id}">${curWeight} kg</span>
              <button type="button" class="step-btn" onclick="stepWeight('${ex.id}', 1)">+</button>
            </div>
          ` : ''}
        </div>
        <div style="font-size:20px;font-weight:800;letter-spacing:-0.02em;color:var(--text-strong);line-height:1.2;">${displayName}</div>
        <div class="player-target-big mono">
          ${allDone ? 'Semua Set Selesai' : `Set ${nextSetNum} dari ${ex.sets}`}
          <span style="font-size:14px;font-weight:600;color:var(--muted);margin-left:6px;">&middot; ${ex.reps}</span>
        </div>
        <div class="ex-guide" style="margin-top:0;">${guideText}</div>
        <div class="set-chips">${setPills}</div>
        ${ctaHtml}
      </div>
    </div>
  `;
  updateWorkoutProgress();
}

function renderWorkoutUI() {
  document.querySelectorAll('.equip-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.equip === APP.equipMode);
  });

  document.getElementById('workout-hub-view')?.classList.toggle('hidden', PLAYER.view !== 'hub');
  document.getElementById('workout-player-view')?.classList.toggle('hidden', PLAYER.view !== 'strength');
  document.getElementById('stretching-player-view')?.classList.toggle('hidden', PLAYER.view !== 'stretching');

  if (PLAYER.view === 'hub') {
    renderWorkoutHub();
  } else if (PLAYER.view === 'strength') {
    renderGuidedPlayer();
  } else if (PLAYER.view === 'stretching') {
    renderStretchStudio();
  }
}

function jumpPlayerStep(idx) {
  clearPlayerTimers();
  const plan = WORKOUT_PLANS[APP.activeSession];
  PLAYER.stepIdx = Math.max(-1, Math.min(plan.exercises.length, idx));
  renderGuidedPlayer();
}
window.jumpPlayerStep = jumpPlayerStep;

function movePlayerStep(delta) {
  jumpPlayerStep(PLAYER.stepIdx + delta);
}
window.movePlayerStep = movePlayerStep;

function startPlayerHold(sec, exId, setNum) {
  clearPlayerTimers();
  PLAYER.holdRunning = true;
  PLAYER.holdLeft = sec;
  renderGuidedPlayer();
  PLAYER.holdHandle = setInterval(() => {
    PLAYER.holdLeft -= 1;
    const el = document.getElementById('wp-hold-clock');
    if (el) el.textContent = `00:${String(Math.max(0, PLAYER.holdLeft)).padStart(2, '0')}`;
    if (PLAYER.holdLeft <= 0) {
      clearPlayerTimers();
      playBeep();
      completeActiveSet(exId, setNum);
    }
  }, 1000);
}
window.startPlayerHold = startPlayerHold;

function completeActiveSet(exId, setNum) {
  clearPlayerTimers();
  const plan = WORKOUT_PLANS[APP.activeSession];
  const ex = plan.exercises[PLAYER.stepIdx];
  const arr = APP.workoutState.completed_sets[exId] || [];
  if (!arr.includes(setNum)) arr.push(setNum);
  APP.workoutState.completed_sets[exId] = arr;
  scheduleAutoSaveWorkout();

  const isDB = APP.equipMode === 'dumbbell';
  const allExDone = plan.exercises.every((e) => (APP.workoutState.completed_sets[e.id] || []).length >= e.sets);
  if (allExDone) {
    playBeep();
    launchCelebrationSparkle();
    PLAYER.stepIdx = plan.exercises.length;
    renderGuidedPlayer();
    return;
  }

  let nextStep = PLAYER.stepIdx;
  let nextLabel = '';
  if (arr.length < ex.sets) {
    nextLabel = `Set ${arr.length + 1} dari ${ex.sets} · ${isDB ? ex.dbName : ex.bwName}`;
  } else if (PLAYER.stepIdx + 1 < plan.exercises.length) {
    nextStep = PLAYER.stepIdx + 1;
    const nx = plan.exercises[nextStep];
    nextLabel = `Gerakan ${nextStep + 1}: ${isDB ? nx.dbName : nx.bwName}`;
  } else {
    nextStep = plan.exercises.length;
    nextLabel = 'Sesi Selesai';
  }

  PLAYER.resting = true;
  PLAYER.restLeft = 60;
  PLAYER.restNextLabel = nextLabel;
  PLAYER.pendingNextStep = nextStep;
  renderGuidedPlayer();

  PLAYER.restHandle = setInterval(() => {
    PLAYER.restLeft -= 1;
    const clk = document.getElementById('wp-rest-clock');
    if (clk) clk.textContent = `00:${String(Math.max(0, PLAYER.restLeft)).padStart(2, '0')}`;
    if (PLAYER.restLeft <= 0) {
      playBeep();
      skipPlayerRest();
    }
  }, 1000);
}
window.completeActiveSet = completeActiveSet;

function addPlayerRest(delta) {
  PLAYER.restLeft = Math.min(180, PLAYER.restLeft + delta);
  const clk = document.getElementById('wp-rest-clock');
  if (clk) clk.textContent = `00:${String(PLAYER.restLeft).padStart(2, '0')}`;
}
window.addPlayerRest = addPlayerRest;

function skipPlayerRest() {
  const nextStep = PLAYER.pendingNextStep != null ? PLAYER.pendingNextStep : PLAYER.stepIdx;
  clearPlayerTimers();
  PLAYER.stepIdx = nextStep;
  renderGuidedPlayer();
}
window.skipPlayerRest = skipPlayerRest;

function toggleSetInPlayer(exId, setNum) {
  const arr = APP.workoutState.completed_sets[exId] || [];
  const idx = arr.indexOf(setNum);
  if (idx >= 0) {
    arr.splice(idx, 1);
    APP.workoutState.completed_sets[exId] = arr;
    scheduleAutoSaveWorkout();
    renderGuidedPlayer();
  } else {
    completeActiveSet(exId, setNum);
  }
}
window.toggleSetInPlayer = toggleSetInPlayer;

function toggleWarmup(idx) {
  const pos = APP.workoutState.warmups.indexOf(idx);
  if (pos >= 0) APP.workoutState.warmups.splice(pos, 1);
  else APP.workoutState.warmups.push(idx);
  renderGuidedPlayer();
}
window.toggleWarmup = toggleWarmup;

function stepWeight(exId, delta) {
  const cur = parseFloat(APP.workoutState.weights[exId]) || 5;
  const next = Math.max(1, Math.min(60, cur + delta));
  APP.workoutState.weights[exId] = String(next);
  const el = document.getElementById(`wval-${exId}`);
  if (el) el.textContent = `${next} kg`;
  scheduleAutoSaveWorkout();
}
window.stepWeight = stepWeight;

function scheduleAutoSaveWorkout() {
  const badge = document.getElementById('workout-autosave-badge');
  if (badge) {
    badge.className = 'tag';
    badge.textContent = 'Menyimpan...';
  }
  clearTimeout(APP.saveDebounce);
  APP.saveDebounce = setTimeout(async () => {
    try {
      await api('/api/workouts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          log_date: APP.dashboard.today,
          session_key: APP.activeSession,
          completed_sets: APP.workoutState.completed_sets,
          weights: APP.workoutState.weights,
        }),
      });
      const fresh = await api('/api/dashboard');
      APP.dashboard.workouts = fresh.workouts;
      APP.dashboard.heatmap = fresh.heatmap;
      APP.dashboard.recovery = fresh.recovery;
      renderWorkoutHistory();
      updateWorkoutProgress();
    } catch (err) {
      toast(err.message);
    }
  }, 350);
}

document.getElementById('btn-reset-workout')?.addEventListener('click', () => {
  if (!confirm('Reset semua progres set untuk sesi hari ini?')) return;
  clearPlayerTimers();
  APP.workoutState.completed_sets = {};
  APP.workoutState.warmups = [];
  PLAYER.stepIdx = -1;
  renderGuidedPlayer();
  scheduleAutoSaveWorkout();
  toast('Progres sesi hari ini direset.');
});

function renderWorkoutHistory() {
  const list = APP.dashboard.workouts || [];
  const el = document.getElementById('workout-history');
  if (!list.length) {
    el.innerHTML = `<div class="muted" style="font-size:13px;">Belum ada sesi latihan rumah yang tersimpan.</div>`;
    return;
  }
  el.innerHTML = `
    <table>
      <thead><tr><th>Tanggal</th><th>Sesi</th><th>Set Selesai</th></tr></thead>
      <tbody>
        ${list.map((w) => {
          const totalDone = Object.values(w.completed_sets || {}).reduce((acc, a) => acc + a.length, 0);
          return `<tr>
            <td class="mono">${w.log_date}</td>
            <td class="val-strong">${WORKOUT_PLANS[w.session_key]?.title || w.session_key}</td>
            <td class="mono val-strong">${totalDone} set</td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>
  `;
}

// Floating Liquid Glass Rest / Hold Timer
function updateTimerDisplay() {
  const m = Math.floor(APP.timerLeft / 60);
  const s = APP.timerLeft % 60;
  document.getElementById('floating-timer-time').textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
function playBeep() {
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.value = 880;
    g.gain.value = 0.08;
    osc.connect(g); g.connect(ac.destination);
    osc.start(); osc.stop(ac.currentTime + 0.18);
  } catch (_) {}
}
function startRestTimer(sec, label = 'Istirahat Antar Set') {
  if (APP.timerHandle) clearInterval(APP.timerHandle);
  APP.timerLeft = sec;
  document.getElementById('floating-timer-label').textContent = label;
  document.getElementById('floating-timer').classList.remove('hidden');
  updateTimerDisplay();
  APP.timerHandle = setInterval(() => {
    APP.timerLeft -= 1;
    updateTimerDisplay();
    if (APP.timerLeft <= 0) {
      stopRestTimer();
      playBeep();
      toast(`${label} selesai — gas set berikutnya.`);
    }
  }, 1000);
}
function adjustRestTimer(delta) {
  APP.timerLeft = Math.max(5, APP.timerLeft + delta);
  updateTimerDisplay();
}
function stopRestTimer() {
  if (APP.timerHandle) clearInterval(APP.timerHandle);
  APP.timerHandle = null;
  document.getElementById('floating-timer').classList.add('hidden');
}
window.startRestTimer = startRestTimer;
window.adjustRestTimer = adjustRestTimer;
window.stopRestTimer = stopRestTimer;

// ==================== STRETCHING 5 MENIT STUDIO ====================
const STRETCH_POSES = [
  {
    short: '1. Betis',
    title: 'Betis (Dorong Tembok)',
    target: 'Betis',
    cues: [
      'Kaki belakang <strong>lurus penuh</strong> &amp; tumit wajib nempel lantai.',
      'Kaki depan ditekuk, dorong pinggul pelan ke arah tembok.',
      'Tahan diam 30 detik sambil napas pelan sampai betis ketarik enak.',
    ],
    svg: `<svg viewBox="0 0 360 198" style="width:100%;height:auto;display:block;">
      <defs><marker id="stA1" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="var(--azure)"/></marker></defs>
      <line x1="28" y1="176" x2="320" y2="176" stroke="var(--muted)" stroke-width="2" opacity="0.4" stroke-linecap="round"/>
      <rect x="292" y="18" width="14" height="158" rx="3" fill="var(--muted)" opacity="0.22"/>
      <line x1="292" y1="18" x2="292" y2="176" stroke="var(--muted)" stroke-width="2" opacity="0.5"/>
      <ellipse class="muscle-glow" cx="122" cy="147" rx="10" ry="20" transform="rotate(33 122 147)" fill="var(--amber)"/>
      <path d="M 176 92 L 142 132 L 108 172 L 130 172" fill="none" stroke="var(--text-strong)" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M 176 92 L 222 126 L 210 172 L 234 172" fill="none" stroke="var(--text-strong)" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" opacity="0.55"/>
      <line x1="176" y1="92" x2="224" y2="54" stroke="var(--text-strong)" stroke-width="13" stroke-linecap="round"/>
      <circle cx="240" cy="37" r="13" fill="var(--text-strong)"/>
      <path d="M 222 57 L 256 64 L 289 60" fill="none" stroke="var(--text-strong)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
      <line x1="234" y1="92" x2="274" y2="92" stroke="var(--azure)" stroke-width="2.5" marker-end="url(#stA1)"/>
      <text x="220" y="110" font-size="12" font-weight="600" fill="var(--azure)">Dorong pelan</text>
      <line x1="88" y1="138" x2="112" y2="145" stroke="var(--amber)" stroke-width="1.8"/>
      <text x="14" y="135" font-size="12" font-weight="600" fill="var(--amber)">Betis ketarik</text>
      <text x="66" y="193" font-size="11.5" fill="var(--muted)">Tumit nempel lantai</text>
    </svg>`,
  },
  {
    short: '2. Paha Depan',
    title: 'Paha Depan (Tarik Tumit)',
    target: 'Paha Depan',
    cues: [
      'Satu tangan pegangan tembok/kursi biar stabil.',
      'Tarik tumit pelan ke arah pantat, <strong>kedua lutut rapat</strong>.',
      'Badan tetap tegak, jangan condong ke depan.',
    ],
    svg: `<svg viewBox="0 0 360 198" style="width:100%;height:auto;display:block;">
      <defs><marker id="stA2" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="var(--azure)"/></marker></defs>
      <line x1="48" y1="176" x2="316" y2="176" stroke="var(--muted)" stroke-width="2" opacity="0.4" stroke-linecap="round"/>
      <rect x="66" y="18" width="14" height="158" rx="3" fill="var(--muted)" opacity="0.22"/>
      <line x1="80" y1="18" x2="80" y2="176" stroke="var(--muted)" stroke-width="2" opacity="0.5"/>
      <ellipse class="muscle-glow" cx="171" cy="126" rx="10" ry="20" fill="var(--amber)"/>
      <path d="M 164 102 L 164 142 L 166 172 L 146 172" fill="none" stroke="var(--text-strong)" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" opacity="0.5"/>
      <path d="M 172 102 L 176 144 L 220 116" fill="none" stroke="var(--text-strong)" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
      <line x1="168" y1="102" x2="168" y2="58" stroke="var(--text-strong)" stroke-width="13" stroke-linecap="round"/>
      <circle cx="166" cy="36" r="13" fill="var(--text-strong)"/>
      <path d="M 164 62 L 122 72 L 84 70" fill="none" stroke="var(--text-strong)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" opacity="0.65"/>
      <path d="M 173 62 L 194 96 L 220 116" fill="none" stroke="var(--text-strong)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M 236 128 Q 242 104 222 92" fill="none" stroke="var(--azure)" stroke-width="2.5" marker-end="url(#stA2)"/>
      <text x="242" y="102" font-size="12" font-weight="600" fill="var(--azure)">Tarik pelan</text>
      <text x="88" y="54" font-size="11.5" fill="var(--muted)">Pegangan</text>
      <line x1="184" y1="130" x2="210" y2="152" stroke="var(--amber)" stroke-width="1.8"/>
      <text x="214" y="158" font-size="12" font-weight="600" fill="var(--amber)">Paha depan ketarik</text>
    </svg>`,
  },
  {
    short: '3. Paha Blkg',
    title: 'Paha Belakang (Duduk)',
    target: 'Hamstring',
    cues: [
      '1 kaki lurus ke depan, 1 kaki ditekuk santai ke dalam.',
      'Condongkan dada pelan ke arah lutut — <strong>nggak perlu maksa nyentuh jari kaki</strong>.',
      'Punggung rileks agak lurus sambil napas dalam.',
    ],
    svg: `<svg viewBox="0 0 360 198" style="width:100%;height:auto;display:block;">
      <defs><marker id="stA3" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="var(--azure)"/></marker></defs>
      <line x1="36" y1="176" x2="324" y2="176" stroke="var(--muted)" stroke-width="3" opacity="0.4" stroke-linecap="round"/>
      <ellipse class="muscle-glow" cx="154" cy="170" rx="28" ry="8" fill="var(--amber)"/>
      <path d="M 104 166 L 140 150 L 160 166" fill="none" stroke="var(--text-strong)" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" opacity="0.42"/>
      <path d="M 104 166 L 184 166 L 260 166 L 264 146" fill="none" stroke="var(--text-strong)" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
      <line x1="104" y1="164" x2="148" y2="104" stroke="var(--text-strong)" stroke-width="13" stroke-linecap="round"/>
      <circle cx="164" cy="86" r="13" fill="var(--text-strong)"/>
      <path d="M 148 106 L 194 128 L 238 152" fill="none" stroke="var(--text-strong)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M 184 68 Q 214 78 228 102" fill="none" stroke="var(--azure)" stroke-width="2.5" marker-end="url(#stA3)"/>
      <text x="206" y="68" font-size="12" font-weight="600" fill="var(--azure)">Condong pelan</text>
      <text x="102" y="194" font-size="12" font-weight="600" fill="var(--amber)">Paha belakang ketarik</text>
    </svg>`,
  },
  {
    short: '4. Pinggul',
    title: 'Pinggul (Posisi Melamar)',
    target: 'Hip Flexor',
    cues: [
      'Kasih alas handuk/bantal di bawah lutut belakang biar empuk.',
      'Kaki depan ditekuk 90°, badan tetap tegak.',
      'Dorong pinggul pelan ke depan — <strong>ampuh buat pegel lari &amp; futsal</strong>.',
    ],
    svg: `<svg viewBox="0 0 360 198" style="width:100%;height:auto;display:block;">
      <defs><marker id="stA4" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="var(--azure)"/></marker></defs>
      <line x1="36" y1="176" x2="324" y2="176" stroke="var(--muted)" stroke-width="2" opacity="0.4" stroke-linecap="round"/>
      <rect x="108" y="166" width="44" height="10" rx="5" fill="var(--azure)" opacity="0.28"/>
      <ellipse class="muscle-glow" cx="163" cy="126" rx="11" ry="18" transform="rotate(24 163 126)" fill="var(--amber)"/>
      <path d="M 170 112 L 130 164 L 68 170" fill="none" stroke="var(--text-strong)" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M 170 112 L 230 116 L 232 172 L 254 172" fill="none" stroke="var(--text-strong)" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" opacity="0.65"/>
      <line x1="170" y1="112" x2="172" y2="58" stroke="var(--text-strong)" stroke-width="13" stroke-linecap="round"/>
      <circle cx="174" cy="36" r="13" fill="var(--text-strong)"/>
      <path d="M 174 62 L 196 92 L 226 110" fill="none" stroke="var(--text-strong)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
      <line x1="186" y1="88" x2="226" y2="88" stroke="var(--azure)" stroke-width="2.5" marker-end="url(#stA4)"/>
      <text x="198" y="76" font-size="12" font-weight="600" fill="var(--azure)">Dorong pinggul</text>
      <line x1="118" y1="120" x2="152" y2="126" stroke="var(--amber)" stroke-width="1.8"/>
      <text x="18" y="114" font-size="12" font-weight="600" fill="var(--amber)">Pangkal paha</text>
      <text x="18" y="129" font-size="12" font-weight="600" fill="var(--amber)">ketarik</text>
      <text x="98" y="193" font-size="11.5" fill="var(--muted)">Alas bantal</text>
    </svg>`,
  },
  {
    short: '5. Angka 4',
    title: 'Bokong & Pinggang (Angka 4)',
    target: 'Glute',
    cues: [
      'Tiduran telentang, kepala &amp; punggung rileks nempel matras/kasur.',
      'Tumpangkan engkel kanan di atas lutut kiri (bentuk angka 4).',
      'Pegang belakang paha kiri, <strong>tarik pelan ke arah dada</strong>.',
    ],
    svg: `<svg viewBox="0 0 360 198" style="width:100%;height:auto;display:block;">
      <defs><marker id="stA5" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="var(--azure)"/></marker></defs>
      <line x1="28" y1="176" x2="328" y2="176" stroke="var(--muted)" stroke-width="3" opacity="0.4" stroke-linecap="round"/>
      <ellipse class="muscle-glow" cx="206" cy="154" rx="16" ry="11" transform="rotate(-18 206 154)" fill="var(--amber)"/>
      <circle cx="68" cy="158" r="13" fill="var(--text-strong)"/>
      <line x1="88" y1="166" x2="186" y2="166" stroke="var(--text-strong)" stroke-width="13" stroke-linecap="round"/>
      <path d="M 186 164 L 176 92 L 238 88 L 248 78" fill="none" stroke="var(--text-strong)" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" opacity="0.52"/>
      <path d="M 188 164 L 236 128 L 178 106" fill="none" stroke="var(--text-strong)" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M 96 162 L 138 140 L 176 124" fill="none" stroke="var(--text-strong)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
      <line x1="162" y1="88" x2="122" y2="104" stroke="var(--azure)" stroke-width="2.5" marker-end="url(#stA5)"/>
      <text x="64" y="84" font-size="12" font-weight="600" fill="var(--azure)">Tarik ke dada</text>
      <text x="242" y="122" font-size="11.5" fill="var(--muted)">Silang angka 4</text>
      <line x1="222" y1="154" x2="246" y2="156" stroke="var(--amber)" stroke-width="1.8"/>
      <text x="250" y="160" font-size="12" font-weight="600" fill="var(--amber)">Bokong ketarik</text>
    </svg>`,
  },
];

const STRETCH = { idx: 0, side: 'left', sec: 30, handle: null };

function stopStretchTimer() {
  if (STRETCH.handle) {
    clearInterval(STRETCH.handle);
    STRETCH.handle = null;
  }
  const btn = document.getElementById('st-btn-toggle');
  if (btn) btn.textContent = STRETCH.sec === 0 ? 'Ulangi 30 dtk' : (STRETCH.sec < 30 ? 'Lanjutkan' : 'Mulai 30 dtk');
}
function updateStretchTimerUI() {
  const tv = document.getElementById('st-timer-val');
  const tb = document.getElementById('st-timer-bar');
  const bl = document.getElementById('st-side-left');
  const br = document.getElementById('st-side-right');
  if (tv) tv.textContent = `00:${String(STRETCH.sec).padStart(2, '0')}`;
  if (tb) tb.style.width = `${(STRETCH.sec / 30) * 100}%`;
  if (bl) bl.className = `btn btn-sm ${STRETCH.side === 'left' ? 'btn-primary' : ''}`;
  if (br) br.className = `btn btn-sm ${STRETCH.side === 'right' ? 'btn-primary' : ''}`;
}
function resetStretchTimer() {
  stopStretchTimer();
  STRETCH.sec = 30;
  const btn = document.getElementById('st-btn-toggle');
  if (btn) btn.textContent = 'Mulai 30 dtk';
  updateStretchTimerUI();
}
function renderStretchStudio() {
  const p = STRETCH_POSES[STRETCH.idx];
  const tabs = document.getElementById('stretch-pose-tabs');
  if (tabs) {
    tabs.innerHTML = STRETCH_POSES.map((item, i) => `
      <button type="button" class="session-tab-btn ${i === STRETCH.idx ? 'active' : ''}" data-st-idx="${i}">${item.short}</button>
    `).join('');
    tabs.querySelectorAll('button').forEach((b) => {
      b.addEventListener('click', () => {
        STRETCH.idx = Number(b.dataset.stIdx);
        STRETCH.side = 'left';
        resetStretchTimer();
        renderStretchStudio();
      });
    });
  }
  const svgStage = document.getElementById('stretch-svg-stage');
  if (svgStage) svgStage.innerHTML = p.svg;
  const titleEl = document.getElementById('stretch-title');
  if (titleEl) titleEl.textContent = p.title;
  const targetEl = document.getElementById('stretch-target');
  if (targetEl) targetEl.textContent = p.target;
  const cntEl = document.getElementById('stretch-counter');
  if (cntEl) cntEl.textContent = `${STRETCH.idx + 1} / ${STRETCH_POSES.length}`;
  const cuesEl = document.getElementById('stretch-cues');
  if (cuesEl) cuesEl.innerHTML = p.cues.map((c) => `<li>${c}</li>`).join('');
  updateStretchTimerUI();
}

document.getElementById('st-btn-toggle')?.addEventListener('click', () => {
  if (STRETCH.handle) { stopStretchTimer(); return; }
  if (STRETCH.sec <= 0) STRETCH.sec = 30;
  document.getElementById('st-btn-toggle').textContent = 'Jeda';
  updateStretchTimerUI();
  STRETCH.handle = setInterval(() => {
    STRETCH.sec -= 1;
    updateStretchTimerUI();
    if (STRETCH.sec <= 0) {
      stopStretchTimer();
      playBeep();
      if (STRETCH.side === 'left') {
        STRETCH.side = 'right';
        STRETCH.sec = 30;
        document.getElementById('st-btn-toggle').textContent = 'Lanjut Kanan (30 dtk)';
        updateStretchTimerUI();
        toast('Sisi kiri selesai — pindah ke kaki kanan!');
      } else {
        document.getElementById('st-btn-toggle').textContent = 'Selesai! Ganti gerakan';
        toast('Mantap! Lanjut ke gerakan berikutnya.');
      }
    }
  }, 1000);
});
document.getElementById('st-btn-reset')?.addEventListener('click', resetStretchTimer);
document.getElementById('st-btn-next')?.addEventListener('click', () => {
  STRETCH.idx = (STRETCH.idx + 1) % STRETCH_POSES.length;
  STRETCH.side = 'left';
  resetStretchTimer();
  renderStretchStudio();
});
document.getElementById('st-side-left')?.addEventListener('click', () => { STRETCH.side = 'left'; resetStretchTimer(); });
document.getElementById('st-side-right')?.addEventListener('click', () => { STRETCH.side = 'right'; resetStretchTimer(); });

// ==================== QUICK NUTRITION & INDONESIAN MEAL ESTIMATOR ====================
const MEAL_PRESETS = [
  { name: 'Nasi 1 Porsi', cal: 260, prot: 5 },
  { name: 'Nasi ½ Porsi', cal: 130, prot: 2.5 },
  { name: 'Ayam Bakar (1 ptg)', cal: 240, prot: 27 },
  { name: 'Ayam Geprek (lauk)', cal: 310, prot: 25 },
  { name: 'Ayam Madura (lauk)', cal: 340, prot: 26 },
  { name: 'Telur Rebus/Ceplok', cal: 85, prot: 7 },
  { name: 'Tahu + Tempe (2 ptg)', cal: 165, prot: 12 },
  { name: 'Ikan Bandeng / Gurame', cal: 250, prot: 28 },
  { name: 'Nasi Rames + Sop + Telur', cal: 520, prot: 18 },
  { name: 'Mie Instan + 1 Telur', cal: 460, prot: 15 },
  { name: 'Minuman Manis / Kopi Susu', cal: 180, prot: 2 },
  { name: 'Pisang / Buah', cal: 95, prot: 1.5 },
];

const INDO_FOOD_DB = [
  ['soto ayam', 380, 22], ['soto daging', 440, 26], ['bakso', 390, 20],
  ['mie ayam', 450, 18], ['nasi padang', 680, 28], ['rendang', 290, 22],
  ['sate ayam', 380, 30], ['pecel lele', 540, 26], ['lele', 240, 21],
  ['nasi goreng', 560, 16], ['bubur ayam', 360, 16], ['gado', 420, 15],
  ['ketoprak', 460, 15], ['warteg', 520, 20], ['rames', 520, 18],
  ['geprek', 560, 27], ['madura', 580, 28], ['ayam bakar', 240, 27],
  ['ayam goreng', 280, 25], ['dada ayam', 200, 32], ['ikan', 240, 26],
  ['bandeng', 260, 27], ['gurame', 260, 28], ['telur', 85, 7],
  ['tahu', 75, 6], ['tempe', 95, 7], ['gorengan', 140, 2],
  ['martabak', 320, 6], ['nasi uduk', 460, 12], ['nasi kuning', 480, 14],
  ['roti', 210, 6], ['oat', 220, 8], ['susu', 150, 8], ['whey', 120, 24],
  ['kopi susu', 190, 3], ['es teh manis', 120, 0], ['boba', 340, 2],
  ['pisang', 95, 1.5], ['apel', 80, 0.5], ['alpukat', 230, 3],
  ['indomie', 380, 8], ['mie', 390, 9], ['seblak', 420, 10],
  ['siomay', 340, 15], ['batagor', 420, 14], ['rawon', 450, 25],
  ['gudeg', 520, 15], ['opor', 310, 22], ['sop', 210, 12], ['nasi', 260, 5],
];

function renderNutritionSection() {
  const nut = APP.dashboard.nutrition_today;
  const meals = APP.dashboard.meals_today || [];
  if (!nut) return;

  const bonusEl = document.getElementById('nut-bonus-badge');
  if (bonusEl) {
    bonusEl.textContent = nut.exercise_bonus_cal > 0
      ? `Bonus Olahraga +${nut.exercise_bonus_cal} kkal`
      : 'Hari Rest · Tanpa Bonus';
  }

  const vBox = document.getElementById('nut-verdict-box');
  if (vBox) {
    vBox.className = `verdict-banner v-${nut.verdict_code || 'empty'}`;
    document.getElementById('nut-verdict-title').textContent = nut.verdict_title;
    document.getElementById('nut-verdict-note').textContent = nut.verdict_note;
  }

  const calPct = Math.min(100, Math.round((nut.total_cal / Math.max(1, nut.deficit_target)) * 100));
  const protPct = Math.min(100, Math.round((nut.total_protein / Math.max(1, nut.protein_target)) * 100));
  document.getElementById('nut-cal-text').textContent = `${nut.total_cal.toLocaleString('id-ID')} / ${nut.deficit_target.toLocaleString('id-ID')} kkal`;
  document.getElementById('nut-cal-sub').textContent = `Batas impas: ${nut.maintenance_target.toLocaleString('id-ID')} kkal`;
  const calBar = document.getElementById('nut-cal-bar');
  calBar.style.width = `${calPct}%`;
  calBar.style.background = nut.total_cal > nut.maintenance_target ? 'var(--coral)' : (nut.total_cal > nut.deficit_target ? 'var(--amber)' : 'linear-gradient(90deg, var(--navy-mid), var(--mint))');

  document.getElementById('nut-prot-text').textContent = `${Math.round(nut.total_protein)} / ${nut.protein_target} g`;
  document.getElementById('nut-prot-bar').style.width = `${protPct}%`;

  const chipsEl = document.getElementById('meal-preset-chips');
  if (chipsEl && !chipsEl.dataset.ready) {
    chipsEl.dataset.ready = '1';
    chipsEl.innerHTML = MEAL_PRESETS.map((m, idx) => `
      <button type="button" class="meal-chip" data-preset-idx="${idx}">
        + ${m.name} <span>${m.cal} kkal · ${m.prot}g</span>
      </button>
    `).join('');
    chipsEl.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const m = MEAL_PRESETS[Number(btn.dataset.presetIdx)];
        await addMealEntry(m.name, m.cal, m.prot);
      });
    });
  }

  document.getElementById('meal-count-badge').textContent = `${meals.length} item`;
  const listEl = document.getElementById('meals-today-list');
  if (!meals.length) {
    listEl.innerHTML = `<div class="muted" style="font-size:12.5px;">Belum ada makanan dicatat hari ini — tap chip di atas atau ketik di form.</div>`;
  } else {
    listEl.innerHTML = meals.map((m) => `
      <div class="meal-log-row">
        <div style="min-width:0;">
          <strong style="color:var(--text-strong);">${m.meal_name}</strong>
          <span class="muted" style="margin-left:8px;font-size:11.5px;">${m.calories} kkal &middot; ${m.protein_g}g protein</span>
        </div>
        <button type="button" class="btn btn-sm btn-ghost" style="padding:4px 8px;" onclick="deleteMealEntry(${m.id})" title="Hapus">&times;</button>
      </div>
    `).join('');
  }
}

async function addMealEntry(meal_name, calories, protein_g) {
  const prevProt = APP.dashboard?.nutrition_today?.total_protein || 0;
  try {
    await api('/api/meals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        log_date: APP.dashboard?.today,
        meal_name,
        calories,
        protein_g,
      }),
    });
    toast(`${meal_name} dicatat (+${calories} kkal).`);
    await loadDashboard();
    const newProt = APP.dashboard?.nutrition_today?.total_protein || 0;
    if (prevProt < 100 && newProt >= 100) {
      launchCelebrationSparkle();
      toast('Target Protein harian tercapai! Mantap!');
    }
  } catch (err) {
    toast(err.message);
  }
}

async function deleteMealEntry(id) {
  await api(`/api/meals/${id}`, { method: 'DELETE' });
  toast('Catatan makan dihapus.');
  await loadDashboard();
}
window.deleteMealEntry = deleteMealEntry;

document.getElementById('meal-name-in')?.addEventListener('input', (e) => {
  const q = e.target.value.trim().toLowerCase();
  if (q.length < 3) return;
  const hit = INDO_FOOD_DB.find(([kw]) => q.includes(kw));
  if (hit) {
    document.getElementById('meal-cal-in').value = hit[1];
    document.getElementById('meal-prot-in').value = hit[2];
  }
});

document.getElementById('meal-custom-form')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = document.getElementById('meal-name-in').value.trim();
  const cal = parseInt(document.getElementById('meal-cal-in').value || '0', 10);
  const prot = parseFloat(document.getElementById('meal-prot-in').value || '0');
  if (!name) return;
  await addMealEntry(name, cal, prot);
  document.getElementById('meal-name-in').value = '';
  document.getElementById('meal-cal-in').value = '';
  document.getElementById('meal-prot-in').value = '';
});

// ==================== TAB 4: BODY, SLEEP & HABIT ====================
function renderBodyTab() {
  renderNutritionSection();
  const logs = APP.dashboard.daily_logs || [];
  const today = APP.dashboard.today;
  document.getElementById('dl-date').value = today;

  const existing = logs.find((l) => l.log_date === today);
  if (existing) {
    document.getElementById('dl-weight').value = existing.weight_kg ?? '';
    document.getElementById('dl-waist').value = existing.waist_cm ?? '';
    document.getElementById('dl-vo2').value = existing.vo2max ?? '';
    if (existing.sleep_minutes != null) {
      document.getElementById('dl-sleep-h').value = Math.floor(existing.sleep_minutes / 60);
      document.getElementById('dl-sleep-m').value = existing.sleep_minutes % 60;
    }
    document.getElementById('dl-cigs').value = existing.cigarettes ?? '';
    document.getElementById('dl-protein').checked = !!existing.protein_ok;
    document.getElementById('dl-notes').value = existing.notes || '';
  }

  const tblEl = document.getElementById('daily-logs-table');
  if (!logs.length) {
    tblEl.innerHTML = `<div class="muted">Belum ada catatan harian.</div>`;
    return;
  }
  tblEl.innerHTML = `
    <table>
      <thead><tr><th>Tanggal</th><th>BB</th><th>Perut</th><th>Tidur</th><th>VO2max</th><th>Rokok</th><th>Protein</th><th>Catatan</th></tr></thead>
      <tbody>
        ${logs.map((l) => `
          <tr>
            <td class="mono" style="white-space:nowrap;">${l.log_date}</td>
            <td class="mono" style="font-weight:700;">${l.weight_kg != null ? l.weight_kg + ' kg' : '—'}</td>
            <td class="mono">${l.waist_cm != null ? l.waist_cm + ' cm' : '—'}</td>
            <td class="mono c-azure">${fmtSleep(l.sleep_minutes)}</td>
            <td class="mono">${l.vo2max ?? '—'}</td>
            <td class="mono ${l.cigarettes != null && l.cigarettes <= APP.user.smoke_quota ? 'c-mint' : 'c-coral'}">${l.cigarettes != null ? l.cigarettes + ' btg' : '—'}</td>
            <td>${l.protein_ok ? ICONS.check : '—'}</td>
            <td class="muted" style="font-size:12px;">${l.notes || ''}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

document.getElementById('daily-log-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const sh = document.getElementById('dl-sleep-h').value;
  const sm = document.getElementById('dl-sleep-m').value;
  const sleep_minutes = (sh !== '' || sm !== '') ? (parseInt(sh || '0', 10) * 60 + parseInt(sm || '0', 10)) : null;

  await api('/api/daily-logs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      log_date: document.getElementById('dl-date').value,
      weight_kg: document.getElementById('dl-weight').value,
      waist_cm: document.getElementById('dl-waist').value,
      vo2max: document.getElementById('dl-vo2').value,
      sleep_minutes,
      cigarettes: document.getElementById('dl-cigs').value,
      protein_ok: document.getElementById('dl-protein').checked,
      notes: document.getElementById('dl-notes').value,
    }),
  });
  toast('Catatan harian tersimpan.');
  await loadDashboard();
});

// ==================== SETTINGS MODAL (3-TAB iOS DESIGN) ====================
function switchSettingsTab(tabName) {
  document.querySelectorAll('.settings-tab-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.setTab === tabName);
  });
  ['profil', 'integrasi', 'tampilan'].forEach((t) => {
    document.getElementById(`set-pane-${t}`)?.classList.toggle('hidden', t !== tabName);
  });
}
document.querySelectorAll('.settings-tab-btn').forEach((b) => {
  b.addEventListener('click', () => switchSettingsTab(b.dataset.setTab));
});

document.getElementById('set-dark-mode')?.addEventListener('change', (e) => {
  if (e.target.checked !== isDarkTheme()) toggleTheme();
});

document.getElementById('strava-auto')?.addEventListener('change', async (e) => {
  if (!APP.user?.strava_connected) return;
  try {
    await api('/api/strava/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: APP.user.strava_client_id || document.getElementById('strava-cid').value.trim(),
        client_secret: '',
        auto_upload: e.target.checked,
      }),
    });
    APP.user.strava_auto_upload = e.target.checked;
    toast(e.target.checked ? 'Auto-Upload Strava diaktifkan.' : 'Auto-Upload Strava dimatikan.');
  } catch (err) {
    toast(err.message);
  }
});

// Close modals cleanly when clicking backdrop
document.getElementById('settings-modal')?.addEventListener('click', (e) => {
  if (e.target.id === 'settings-modal') e.target.classList.add('hidden');
});
document.getElementById('activity-modal')?.addEventListener('click', (e) => {
  if (e.target.id === 'activity-modal') e.target.classList.add('hidden');
});

function openSettings(focusStrava = false) {
  const u = APP.user;
  if (!u) return;
  document.getElementById('set-name').value = u.display_name;
  document.getElementById('set-height').value = u.height_cm;
  document.getElementById('set-target-w').value = u.target_weight_kg;
  document.getElementById('set-maxhr').value = u.max_hr;
  document.getElementById('set-quota').value = u.smoke_quota;
  document.getElementById('set-newpw').value = '';

  const stChk = document.getElementById('set-stark-mode');
  if (stChk) stChk.checked = isStarkMode();
  const dkChk = document.getElementById('set-dark-mode');
  if (dkChk) dkChk.checked = isDarkTheme();

  // Populate Strava section (fold credentials neatly if already connected!)
  const domEl = document.getElementById('strava-domain-hint');
  if (domEl) domEl.textContent = window.location.hostname || 'localhost';
  document.getElementById('strava-cid').value = u.strava_client_id || '';
  document.getElementById('strava-secret').value = '';
  document.getElementById('strava-secret').placeholder = u.strava_has_secret ? 'Tersimpan' : 'Client Secret Strava';
  document.getElementById('strava-auto').checked = !!u.strava_auto_upload;
  const sBadge = document.getElementById('strava-status-badge');
  const sBtn = document.getElementById('btn-strava-connect');
  const dBtn = document.getElementById('btn-strava-disconnect');
  const credsDet = document.getElementById('strava-creds-details');
  if (u.strava_connected) {
    sBadge.className = 'tag tag-mint';
    sBadge.textContent = `Terhubung · ${u.strava_athlete_name || 'Strava'}`;
    sBtn.textContent = 'Hubungkan Ulang';
    dBtn.classList.remove('hidden');
    if (credsDet) credsDet.open = false;
  } else {
    sBadge.className = 'tag';
    sBadge.textContent = 'Belum terhubung';
    sBtn.textContent = 'Simpan & Hubungkan';
    dBtn.classList.add('hidden');
    if (credsDet) credsDet.open = true;
  }

  // Populate Apple Shortcuts URL
  const scInput = document.getElementById('shortcut-url-input');
  if (scInput && u.shortcut_token) {
    scInput.value = `${window.location.origin}/api/shortcut/upload/${u.shortcut_token}`;
  }

  switchSettingsTab(focusStrava ? 'integrasi' : 'profil');
  document.getElementById('settings-modal').classList.remove('hidden');
}
document.getElementById('btn-settings-side').addEventListener('click', () => openSettings(false));
document.getElementById('btn-settings-top').addEventListener('click', () => openSettings(false));

document.getElementById('btn-strava-connect').addEventListener('click', async () => {
  const client_id = document.getElementById('strava-cid').value.trim();
  const client_secret = document.getElementById('strava-secret').value.trim();
  const auto_upload = document.getElementById('strava-auto').checked;
  try {
    await api('/api/strava/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ client_id, client_secret, auto_upload }),
    });
    if (APP.user?.strava_connected && !client_secret) {
      toast('Pengaturan Strava disimpan.');
      await loadDashboard();
      openSettings(false);
      return;
    }
    window.location.href = '/api/strava/connect';
  } catch (err) {
    toast(err.message);
  }
});

document.getElementById('btn-strava-disconnect').addEventListener('click', async () => {
  if (!confirm('Putuskan koneksi akun Strava dari dashboard?')) return;
  await api('/api/strava/disconnect', { method: 'POST' });
  toast('Koneksi Strava diputus.');
  await loadDashboard();
  openSettings(false);
});

document.getElementById('btn-copy-shortcut').addEventListener('click', async () => {
  const input = document.getElementById('shortcut-url-input');
  if (!input || !input.value) return;
  try {
    await navigator.clipboard.writeText(input.value);
    toast('URL Shortcut disalin! Tinggal paste di aplikasi Shortcuts iPhone.');
  } catch (_) {
    input.select();
    document.execCommand('copy');
    toast('URL Shortcut disalin.');
  }
});

document.getElementById('btn-reset-shortcut').addEventListener('click', async () => {
  if (!confirm('Buat ulang URL token Shortcut? URL lama tidak akan berlaku lagi.')) return;
  const res = await api('/api/shortcut/reset-token', { method: 'POST' });
  APP.user.shortcut_token = res.shortcut_token;
  document.getElementById('shortcut-url-input').value = `${window.location.origin}/api/shortcut/upload/${res.shortcut_token}`;
  toast('Token Shortcut diperbarui.');
});
document.getElementById('btn-close-settings').addEventListener('click', () => {
  document.getElementById('settings-modal').classList.add('hidden');
});
document.getElementById('settings-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await api('/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        display_name: document.getElementById('set-name').value,
        height_cm: document.getElementById('set-height').value,
        target_weight_kg: document.getElementById('set-target-w').value,
        max_hr: document.getElementById('set-maxhr').value,
        smoke_quota: document.getElementById('set-quota').value,
        new_password: document.getElementById('set-newpw').value,
      }),
    });
    document.getElementById('settings-modal').classList.add('hidden');
    toast('Pengaturan disimpan.');
    await loadDashboard();
  } catch (err) {
    toast(err.message);
  }
});

// ==================== 3D ELEVATED GPS ROUTE & SMOOTH CHARTS ====================
function setupCanvas(id) {
  const c = document.getElementById(id);
  if (!c) return null;
  const rect = c.getBoundingClientRect();
  if (rect.width < 20) return null;
  if (!c.dataset.cssH) {
    c.dataset.cssH = c.getAttribute('height') || '160';
  }
  const h = parseInt(c.dataset.cssH, 10);
  c.style.height = `${h}px`;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  c.width = Math.round(rect.width * dpr);
  c.height = Math.round(h * dpr);
  const ctx = c.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, rect.width, h);
  return { ctx, w: rect.width, h };
}

function drawRouteMap(canvasId, points, eleSeries, mode3D = true, progress = 1, totalDistKm = null) {
  const s = setupCanvas(canvasId);
  if (!s || !points || points.length < 2) return;
  const { ctx, w, h } = s;
  const clampedProg = Math.max(0.02, Math.min(1, progress));
  const endIdx = Math.max(1, Math.round(clampedProg * (points.length - 1)));
  const isReplaying = clampedProg < 0.999;

  const lats = points.map((p) => p[0]);
  const lons = points.map((p) => p[1]);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const minLon = Math.min(...lons), maxLon = Math.max(...lons);
  const midLat = (minLat + maxLat) / 2;
  const cosLat = Math.cos((midLat * Math.PI) / 180);
  const spanX = Math.max(0.0001, (maxLon - minLon) * cosLat);
  const spanY = Math.max(0.0001, maxLat - minLat);

  // Sample normalized elevation per route point (0..1)
  const eles = (eleSeries && eleSeries.length >= 2) ? eleSeries.map((e) => e.v) : [];
  const minE = eles.length ? Math.min(...eles) : 0;
  const maxE = eles.length ? Math.max(...eles) : 1;
  const eSpan = Math.max(1, maxE - minE);
  const eleAt = (idx) => {
    if (!eles.length) return 0.25;
    const ei = Math.min(eles.length - 1, Math.round((idx / (points.length - 1)) * (eles.length - 1)));
    return (eles[ei] - minE) / eSpan;
  };

  if (mode3D) {
    // Isometric tilted glass floor plane + elevation-extruded luminous 3D route ribbon
    const padX = 28, padTop = 34, padBot = 24;
    const availW = w - padX * 2;
    const availH = h - padTop - padBot;

    const norm = points.map((p) => [
      ((p[1] - minLon) * cosLat) / spanX - 0.5,
      (p[0] - minLat) / spanY - 0.5,
    ]);

    const ang = -0.36;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const tilt = 0.56;
    const raw2d = norm.map(([nx, ny]) => [nx * ca - ny * sa, (nx * sa + ny * ca) * tilt]);
    const xs = raw2d.map((p) => p[0]), ys = raw2d.map((p) => p[1]);
    const rxSpan = Math.max(0.1, Math.max(...xs) - Math.min(...xs));
    const rySpan = Math.max(0.1, Math.max(...ys) - Math.min(...ys));
    const scale = Math.min(availW / rxSpan, availH / rySpan);
    const cx = w / 2 - ((Math.max(...xs) + Math.min(...xs)) / 2) * scale;
    const cy = padTop + availH * 0.56 + ((Math.max(...ys) + Math.min(...ys)) / 2) * scale;

    const projectFloor = (nx, ny) => {
      const px = nx * ca - ny * sa;
      const py = (nx * sa + ny * ca) * tilt;
      return [cx + px * scale, cy - py * scale];
    };

    const dark = isDarkTheme();
    ctx.save();
    ctx.strokeStyle = dark ? 'rgba(148, 184, 240, 0.14)' : 'rgba(20, 43, 82, 0.10)';
    ctx.lineWidth = 1;
    const gMin = -0.68, gMax = 0.68, gSteps = 6;
    for (let i = 0; i <= gSteps; i++) {
      const t = gMin + ((gMax - gMin) * i) / gSteps;
      const [a1, a2] = projectFloor(t, gMin);
      const [b1, b2] = projectFloor(t, gMax);
      ctx.beginPath(); ctx.moveTo(a1, a2); ctx.lineTo(b1, b2); ctx.stroke();

      const [c1, c2] = projectFloor(gMin, t);
      const [d1, d2] = projectFloor(gMax, t);
      ctx.beginPath(); ctx.moveTo(c1, c2); ctx.lineTo(d1, d2); ctx.stroke();
    }
    ctx.restore();

    const floorPts = norm.map(([nx, ny]) => projectFloor(nx, ny));
    const maxLift = Math.min(34, h * 0.19);
    const elevPts = floorPts.map(([fx, fy], i) => [fx, fy - (8 + eleAt(i) * maxLift)]);

    // Ghost outline when replaying
    if (isReplaying) {
      ctx.beginPath();
      elevPts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.strokeStyle = dark ? 'rgba(148,184,240,0.20)' : 'rgba(20,43,82,0.14)';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    // Ground shadow cast directly below elevated route
    ctx.beginPath();
    for (let i = 0; i <= endIdx; i++) {
      const [x, y] = floorPts[i];
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.strokeStyle = dark ? 'rgba(0, 0, 0, 0.55)' : 'rgba(16, 38, 76, 0.18)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Translucent 3D elevation glass wall curtain
    for (let i = 1; i <= endIdx; i++) {
      const [x0, y0] = elevPts[i - 1], [x1, y1] = elevPts[i];
      const [fx0, fy0] = floorPts[i - 1], [fx1, fy1] = floorPts[i];
      ctx.beginPath();
      ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
      ctx.lineTo(fx1, fy1); ctx.lineTo(fx0, fy0);
      ctx.closePath();
      ctx.fillStyle = dark ? 'rgba(96, 165, 250, 0.16)' : 'rgba(32, 69, 128, 0.14)';
      ctx.fill();
    }

    // Luminous sapphire-mint route ribbon
    const grad = ctx.createLinearGradient(0, padTop, w, h);
    grad.addColorStop(0, dark ? '#60a5fa' : '#142b52');
    grad.addColorStop(0.55, dark ? '#34d399' : '#2563eb');
    grad.addColorStop(1, dark ? '#fbbf24' : '#059669');

    ctx.beginPath();
    for (let i = 0; i <= endIdx; i++) {
      const [x, y] = elevPts[i];
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.strokeStyle = dark ? 'rgba(96, 165, 250, 0.28)' : 'rgba(37, 99, 235, 0.22)';
    ctx.lineWidth = 8;
    ctx.stroke();

    ctx.beginPath();
    for (let i = 0; i <= endIdx; i++) {
      const [x, y] = elevPts[i];
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2.8;
    ctx.stroke();

    const drawPin = (fPt, ePt, col, lbl) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(fPt[0], fPt[1]); ctx.lineTo(ePt[0], ePt[1]); ctx.stroke();
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(ePt[0], ePt[1], 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(ePt[0] - 1.2, ePt[1] - 1.2, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.font = '600 10.5px -apple-system, sans-serif';
      ctx.fillStyle = dark ? 'rgba(240,246,255,0.88)' : '#0f1f38';
      ctx.textAlign = 'left';
      ctx.fillText(lbl, ePt[0] + 8, ePt[1] + 3);
    };
    drawPin(floorPts[0], elevPts[0], '#059669', 'Start');

    if (isReplaying) {
      const [rx, ry] = elevPts[endIdx];
      ctx.fillStyle = dark ? 'rgba(96,165,250,0.34)' : 'rgba(37,99,235,0.28)';
      ctx.beginPath(); ctx.arc(rx, ry, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(rx, ry, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = dark ? '#60a5fa' : '#142b52';
      ctx.lineWidth = 2;
      ctx.stroke();
      if (totalDistKm != null) {
        const curKm = (totalDistKm * clampedProg).toFixed(2);
        ctx.font = '700 12px -apple-system, sans-serif';
        ctx.fillStyle = dark ? '#f5f9ff' : '#0f1f38';
        ctx.textAlign = 'right';
        ctx.fillText(`${curKm} / ${totalDistKm.toFixed(2)} km`, w - 12, 20);
      }
    } else {
      drawPin(floorPts[floorPts.length - 1], elevPts[elevPts.length - 1], '#fc4c02', 'Finish');
    }
    return;
  }

  // Clean 2D Top-Down Mode (adaptive Light/Dark + live replay)
  const dark2d = isDarkTheme();
  const pad = 22;
  const scale = Math.min((w - 2 * pad) / spanX, (h - 2 * pad) / spanY);
  const ox = (w - spanX * scale) / 2;
  const oy = (h - spanY * scale) / 2;
  const xy = points.map((p) => [
    ox + (p[1] - minLon) * cosLat * scale,
    h - (oy + (p[0] - minLat) * scale),
  ]);

  ctx.strokeStyle = dark2d ? 'rgba(148,184,240,0.10)' : 'rgba(20,43,82,0.08)';
  ctx.lineWidth = 1;
  for (let gx = 36; gx < w; gx += 36) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); }
  for (let gy = 36; gy < h; gy += 36) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }

  if (isReplaying) {
    ctx.beginPath();
    xy.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.strokeStyle = dark2d ? 'rgba(148,184,240,0.20)' : 'rgba(20,43,82,0.14)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.beginPath();
  for (let i = 0; i <= endIdx; i++) {
    const [x, y] = xy[i];
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.strokeStyle = dark2d ? 'rgba(96,165,250,0.28)' : 'rgba(37,99,235,0.20)';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.beginPath();
  for (let i = 0; i <= endIdx; i++) {
    const [x, y] = xy[i];
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.strokeStyle = dark2d ? '#60a5fa' : '#142b52';
  ctx.lineWidth = 2.8;
  ctx.stroke();

  ctx.fillStyle = '#059669'; ctx.beginPath(); ctx.arc(xy[0][0], xy[0][1], 5, 0, Math.PI * 2); ctx.fill();
  if (isReplaying) {
    const [rx, ry] = xy[endIdx];
    ctx.fillStyle = dark2d ? 'rgba(96,165,250,0.34)' : 'rgba(37,99,235,0.28)';
    ctx.beginPath(); ctx.arc(rx, ry, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(rx, ry, 4.5, 0, Math.PI * 2); ctx.fill();
    if (totalDistKm != null) {
      ctx.font = '700 12px -apple-system, sans-serif';
      ctx.fillStyle = dark2d ? '#f5f9ff' : '#0f1f38';
      ctx.textAlign = 'right';
      ctx.fillText(`${(totalDistKm * clampedProg).toFixed(2)} / ${totalDistKm.toFixed(2)} km`, w - 12, 20);
    }
  } else {
    ctx.fillStyle = '#fc4c02'; ctx.beginPath(); ctx.arc(xy[xy.length - 1][0], xy[xy.length - 1][1], 5, 0, Math.PI * 2); ctx.fill();
  }
}

// ==================== LUXURY 60FPS ANIMATION ENGINE (RUNNER + REPLAY + ODOMETER + SPARKLE) ====================
let _heroRunnerRaf = null;
let _heroRunnerPhase = 0;
function startHeroRunner(cadenceSpm = 156) {
  if (_heroRunnerRaf) cancelAnimationFrame(_heroRunnerRaf);
  const speed = Math.max(0.10, Math.min(0.18, (cadenceSpm / 156) * 0.135));
  function loop() {
    const cv = document.getElementById('hero-runner-canvas');
    if (!cv || document.hidden || APP.activeTab !== 'overview') {
      _heroRunnerRaf = requestAnimationFrame(loop);
      return;
    }
    const ctx = cv.getContext('2d');
    const w = cv.width, h = cv.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle gliding track dash
    ctx.save();
    ctx.strokeStyle = 'rgba(191, 219, 254, 0.30)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.lineDashOffset = (_heroRunnerPhase * 18) % 16;
    ctx.beginPath(); ctx.moveTo(12, 84); ctx.lineTo(86, 84); ctx.stroke();
    ctx.restore();

    const bounce = Math.abs(Math.sin(_heroRunnerPhase)) * -4.2;
    const hipX = 45, hipY = 51 + bounce;
    const lean = 0.24;
    const shX = hipX + Math.sin(lean) * 20;
    const shY = hipY - Math.cos(lean) * 20;

    const limb = (ax, ay, bx, by, cx, cy, col, lw) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(cx, cy); ctx.stroke();
    };
    const leg = (ph) => {
      const ta = Math.sin(ph) * 0.72 + 0.14;
      const kb = Math.max(0.15, (Math.cos(ph - 0.5) + 0.85) * 0.65);
      const kx = hipX + Math.sin(ta) * 16, ky = hipY + Math.cos(ta) * 16;
      const sa = ta - kb;
      return [kx, ky, kx + Math.sin(sa) * 15, ky + Math.cos(sa) * 15];
    };
    const arm = (ph) => {
      const ua = Math.sin(ph) * 0.72 - 0.05;
      const ex = shX + Math.sin(ua) * 11, ey = shY + Math.cos(ua) * 11;
      const fa = ua + 1.25;
      return [ex, ey, ex + Math.sin(fa) * 10, ey + Math.cos(fa) * 10];
    };

    const [bkx, bky, bfx, bfy] = leg(_heroRunnerPhase + Math.PI);
    const [bex, bey, bhx, bhy] = arm(_heroRunnerPhase);
    limb(hipX, hipY, bkx, bky, bfx, bfy, 'rgba(191,219,254,0.40)', 5.2);
    limb(shX, shY, bex, bey, bhx, bhy, 'rgba(191,219,254,0.38)', 4.2);

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(shX, shY); ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(shX + 3, shY - 9.5, 6, 0, Math.PI * 2); ctx.fill();

    const [fkx, fky, ffx, ffy] = leg(_heroRunnerPhase);
    const [fex, fey, fhx, fhy] = arm(_heroRunnerPhase + Math.PI);
    limb(hipX, hipY, fkx, fky, ffx, ffy, '#FFFFFF', 5.5);
    limb(shX, shY, fex, fey, fhx, fhy, '#E0EEFF', 4.5);

    _heroRunnerPhase += speed;
    _heroRunnerRaf = requestAnimationFrame(loop);
  }
  _heroRunnerRaf = requestAnimationFrame(loop);
}

function animateOdometer(elId, targetVal, decimals = 2) {
  const el = document.getElementById(elId);
  if (!el || isNaN(targetVal)) return;
  const t0 = performance.now();
  function step(now) {
    const p = Math.min(1, (now - t0) / 750);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = (targetVal * eased).toFixed(decimals);
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

let _routeReplayRaf = null;
function playRouteReplay(canvasId, runObj, mode3D = true) {
  if (!runObj || !runObj.route_points || runObj.route_points.length < 3) return;
  if (_routeReplayRaf) cancelAnimationFrame(_routeReplayRaf);
  const durMs = 3400;
  const t0 = performance.now();
  function frame(now) {
    const p = Math.min(1, (now - t0) / durMs);
    const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    drawRouteMap(canvasId, runObj.route_points, runObj.ele_series, mode3D, eased, runObj.distance_km);
    if (p < 1) {
      _routeReplayRaf = requestAnimationFrame(frame);
    } else {
      _routeReplayRaf = null;
      drawRouteMap(canvasId, runObj.route_points, runObj.ele_series, mode3D, 1, runObj.distance_km);
    }
  }
  _routeReplayRaf = requestAnimationFrame(frame);
}
function replayOverviewRoute() {
  if (APP.dashboard?.featured_run) playRouteReplay('ov-route-canvas', APP.dashboard.featured_run, true);
}
function replayDetailRoute() {
  if (APP.selectedRunDetail) playRouteReplay('detail-route-canvas', APP.selectedRunDetail, APP.routeMode3D);
}
window.replayOverviewRoute = replayOverviewRoute;
window.replayDetailRoute = replayDetailRoute;

function launchCelebrationSparkle() {
  const cv = document.getElementById('sparkle-canvas');
  if (!cv) return;
  cv.classList.remove('hidden');
  cv.width = window.innerWidth;
  cv.height = window.innerHeight;
  const ctx = cv.getContext('2d');
  const colors = ['#60A5FA', '#34D399', '#FFFFFF', '#93C5FD', '#FBBF24'];
  const parts = Array.from({ length: 42 }, () => {
    const ang = -Math.PI / 2 + (Math.random() - 0.5) * 1.4;
    const spd = 4 + Math.random() * 8;
    return {
      x: cv.width / 2 + (Math.random() - 0.5) * 120,
      y: cv.height * 0.62,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 2,
      r: 2.5 + Math.random() * 3.5,
      col: colors[Math.floor(Math.random() * colors.length)],
      life: 1,
    };
  });
  function tick() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    let alive = false;
    for (const p of parts) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.22;
      p.life -= 0.018;
      if (p.life > 0) {
        alive = true;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.col;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    if (alive) requestAnimationFrame(tick);
    else cv.classList.add('hidden');
  }
  requestAnimationFrame(tick);
}

// ==================== STARK EDITION: IRON MAN GAYA 3 CONTROLLER ====================
function isStarkMode() {
  return localStorage.getItem('khaizfit_stark_mode') !== 'off';
}

document.getElementById('set-stark-mode')?.addEventListener('change', (e) => {
  localStorage.setItem('khaizfit_stark_mode', e.target.checked ? 'on' : 'off');
  if (APP.dashboard) renderOverview();
  toast(e.target.checked ? 'Stark Edition aktif — J.A.R.V.I.S. online.' : 'Stark Edition dimatikan (mode pelari minimalis).');
});

function playRepulsorSound() {
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1180, ac.currentTime + 0.24);
    osc.frequency.exponentialRampToValueAtTime(420, ac.currentTime + 0.48);
    g.gain.setValueAtTime(0.001, ac.currentTime);
    g.gain.linearRampToValueAtTime(0.06, ac.currentTime + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.5);
    osc.connect(g); g.connect(ac.destination);
    osc.start(); osc.stop(ac.currentTime + 0.52);
  } catch (_) {}
}

function drawSonicTrail(fromRightBottom = true) {
  const cv = document.getElementById('ironman-trail');
  if (!cv) return;
  cv.classList.remove('hidden');
  cv.width = window.innerWidth;
  cv.height = window.innerHeight;
  const ctx = cv.getContext('2d');
  const t0 = performance.now();
  const dur = 980;
  function step(now) {
    const p = Math.min(1, (now - t0) / dur);
    ctx.clearRect(0, 0, cv.width, cv.height);
    const alpha = Math.sin(p * Math.PI) * 0.72;
    const x1 = fromRightBottom ? cv.width - 52 : 20;
    const y1 = fromRightBottom ? cv.height - 86 : cv.height - 40;
    const x2 = fromRightBottom ? cv.width * (1 - p * 1.15) : cv.width - 52;
    const y2 = fromRightBottom ? cv.height * (0.88 - p * 0.85) : cv.height - 86;

    const grad = ctx.createLinearGradient(x1, y1, x2, y2);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    grad.addColorStop(0.65, `rgba(125, 211, 252, ${alpha * 0.6})`);
    grad.addColorStop(1, `rgba(255, 255, 255, ${alpha})`);
    ctx.strokeStyle = grad;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    if (p < 1) requestAnimationFrame(step);
    else cv.classList.add('hidden');
  }
  requestAnimationFrame(step);
}

let _imResetTimer = null;
function syncIronManGuardian(playEntrance = false) {
  const el = document.getElementById('ironman-guardian');
  if (!el) return;
  const show = !!(APP.user && isStarkMode() && APP.activeTab === 'overview');
  el.classList.toggle('hidden', !show);
  if (!show) return;

  if (playEntrance) {
    clearTimeout(_imResetTimer);
    el.classList.remove('im-hover', 'im-boost', 'im-enter');
    void el.offsetWidth;
    el.classList.add('im-enter');
    drawSonicTrail(false);
    _imResetTimer = setTimeout(() => {
      el.classList.remove('im-enter');
      el.classList.add('im-hover');
    }, 1380);
  } else if (!el.classList.contains('im-boost') && !el.classList.contains('im-enter')) {
    el.classList.add('im-hover');
  }
}

function triggerIronManBoost(ev) {
  if (ev) ev.stopPropagation();
  const el = document.getElementById('ironman-guardian');
  if (!el || !isStarkMode()) return;
  el.classList.remove('hidden', 'im-hover', 'im-enter', 'im-boost');
  void el.offsetWidth;
  el.classList.add('im-boost');
  playRepulsorSound();
  drawSonicTrail(true);
  clearTimeout(_imResetTimer);
  _imResetTimer = setTimeout(() => {
    el.classList.remove('im-boost');
    el.classList.add('im-hover');
  }, 1900);
}
window.triggerIronManBoost = triggerIronManBoost;

function drawLineChart(canvasId, series, opts = {}) {
  const s = setupCanvas(canvasId);
  if (!s) return;
  const { ctx, w, h } = s;
  const dark = isDarkTheme();
  const labelColor = dark ? 'rgba(195,215,245,0.68)' : 'rgba(22,41,70,0.62)';
  const gridColor = dark ? 'rgba(164,200,255,0.10)' : 'rgba(20,43,82,0.09)';

  if (!series || !series.length) {
    ctx.fillStyle = labelColor;
    ctx.font = '12px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(opts.emptyText || 'Belum ada data', w / 2, h / 2);
    return;
  }

  const padL = 40, padR = 14, padT = 16, padB = 24;
  const vals = series.map((p) => p.v);
  if (opts.refLine != null) vals.push(opts.refLine);
  let minV = Math.min(...vals), maxV = Math.max(...vals);
  if (maxV - minV < 2) { minV -= 2; maxV += 2; }
  const range = maxV - minV;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const xAt = (i) => padL + (series.length === 1 ? plotW / 2 : (i / (series.length - 1)) * plotW);
  const yAt = (v) => padT + plotH - ((v - minV) / range) * plotH;

  ctx.font = '11px -apple-system, sans-serif';
  ctx.fillStyle = labelColor;
  ctx.textAlign = 'right';
  for (let g = 0; g <= 2; g++) {
    const v = minV + (range * g) / 2;
    const y = yAt(v);
    ctx.strokeStyle = gridColor;
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
    ctx.fillText(opts.fmtY ? opts.fmtY(v) : Math.round(v), padL - 7, y + 4);
  }

  if (opts.refLine != null) {
    const ry = yAt(opts.refLine);
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = opts.refColor || (dark ? '#34d399' : '#059669');
    ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(padL, ry); ctx.lineTo(w - padR, ry); ctx.stroke();
    ctx.fillStyle = opts.refColor || (dark ? '#34d399' : '#059669');
    ctx.textAlign = 'right';
    ctx.fillText(opts.refLabel || '', w - padR - 2, ry - 5);
    ctx.restore();
  }

  const color = opts.color || (dark ? '#60a5fa' : '#2563eb');
  if (series.length > 1) {
    const areaGrad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
    areaGrad.addColorStop(0, opts.fillTop || (dark ? 'rgba(96,165,250,0.28)' : 'rgba(37,99,235,0.20)'));
    areaGrad.addColorStop(1, 'rgba(37,99,235,0.0)');

    ctx.beginPath();
    series.forEach((p, i) => (i === 0 ? ctx.moveTo(xAt(i), yAt(p.v)) : ctx.lineTo(xAt(i), yAt(p.v))));
    ctx.lineTo(xAt(series.length - 1), padT + plotH);
    ctx.lineTo(xAt(0), padT + plotH);
    ctx.closePath();
    ctx.fillStyle = areaGrad;
    ctx.fill();

    ctx.beginPath();
    series.forEach((p, i) => (i === 0 ? ctx.moveTo(xAt(i), yAt(p.v)) : ctx.lineTo(xAt(i), yAt(p.v))));
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  if (series.length <= 20) {
    series.forEach((p, i) => {
      const px = xAt(i), py = yAt(p.v);
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(px, py, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(px - 1, py - 1, 1.5, 0, Math.PI * 2); ctx.fill();
    });
  }

  ctx.fillStyle = labelColor;
  ctx.textAlign = 'left';
  ctx.fillText(series[0].label || '', padL, h - 6);
  if (series.length > 1) {
    ctx.textAlign = 'right';
    ctx.fillText(series[series.length - 1].label || '', w - padR, h - 6);
  }
}

function redrawActiveCharts() {
  if (!APP.dashboard) return;
  const dark = isDarkTheme();
  const cMint = dark ? '#34d399' : '#059669';
  const cMintFill = dark ? 'rgba(52,211,153,0.26)' : 'rgba(5,150,105,0.18)';
  const cBlue = dark ? '#60a5fa' : '#1d4ed8';
  const cBlueFill = dark ? 'rgba(96,165,250,0.28)' : 'rgba(29,78,216,0.18)';
  const cCoral = dark ? '#fb7185' : '#e11d48';
  const cCoralFill = dark ? 'rgba(251,113,133,0.26)' : 'rgba(225,29,72,0.16)';
  const cAmber = dark ? '#fbbf24' : '#d97706';
  const cRefMuted = dark ? 'rgba(195,215,245,0.52)' : 'rgba(20,43,82,0.42)';

  const logsAsc = [...(APP.dashboard.daily_logs || [])].reverse();
  const weightSeries = logsAsc.filter((l) => l.weight_kg != null).map((l) => ({ label: l.log_date.slice(5), v: l.weight_kg }));
  const sleepSeries = logsAsc.filter((l) => l.sleep_minutes != null).map((l) => ({ label: l.log_date.slice(5), v: +(l.sleep_minutes / 60).toFixed(2) }));

  if (APP.activeTab === 'overview') {
    if (APP.dashboard.featured_run?.route_points) {
      drawRouteMap('ov-route-canvas', APP.dashboard.featured_run.route_points, APP.dashboard.featured_run.ele_series, true);
    }
    drawLineChart('ov-weight-chart', weightSeries, {
      color: cBlue, fillTop: cBlueFill,
      refLine: APP.user.target_weight_kg, refColor: cMint, refLabel: `Target ${APP.user.target_weight_kg} kg`,
      fmtY: (v) => v.toFixed(1), emptyText: 'Catat BB harian di tab Nutrisi',
    });
  } else if (APP.activeTab === 'runs' && APP.selectedRunDetail) {
    const r = APP.selectedRunDetail;
    drawRouteMap('detail-route-canvas', r.route_points, r.ele_series, APP.routeMode3D);
    drawLineChart('detail-hr-canvas', (r.hr_series || []).map((p) => ({ label: `${p.d} km`, v: p.v })), {
      color: cCoral, fillTop: cCoralFill, refLine: 155, refColor: cAmber, refLabel: '155 bpm',
    });
    drawLineChart('detail-cad-canvas', (r.cad_series || []).map((p) => ({ label: `${p.d} km`, v: p.v })), {
      color: cBlue, fillTop: cBlueFill, refLine: 140, refColor: cRefMuted, refLabel: '140 spm',
    });
  } else if (APP.activeTab === 'body') {
    drawLineChart('body-weight-chart', weightSeries, {
      color: cBlue, fillTop: cBlueFill,
      refLine: APP.user.target_weight_kg, refColor: cMint, refLabel: `Target ${APP.user.target_weight_kg} kg`,
      fmtY: (v) => v.toFixed(1),
    });
    drawLineChart('body-sleep-chart', sleepSeries, {
      color: cBlue, fillTop: cBlueFill,
      refLine: 7, refColor: cMint, refLabel: 'Target 7 jam',
      fmtY: (v) => v.toFixed(1) + 'j', emptyText: 'Catat durasi tidur dari Aolon',
    });
  }
}

window.addEventListener('resize', () => redrawActiveCharts());

// ==================== IG STORY TRANSPARENT PNG STUDIO ====================
const IG = {
  run: null,
  tpl: 'classic',      // 'classic' | 'editorial' | 'route3d' | 'pill'
  theme: 'white-coral',
  showRoute: true,
  showBio: true,
  showShadow: true,
  showWM: true,
};

const IG_THEMES = {
  'white-coral': { text: '#FFFFFF', sub: 'rgba(255,255,255,0.72)', line: 'rgba(255,255,255,0.28)', route: '#FF5E3A', route2: '#FF9A5A', shadow: 'rgba(0,0,0,0.68)' },
  'white-pure':  { text: '#FFFFFF', sub: 'rgba(255,255,255,0.74)', line: 'rgba(255,255,255,0.30)', route: '#FFFFFF', route2: '#E2E8F0', shadow: 'rgba(0,0,0,0.68)' },
  'white-mint':  { text: '#FFFFFF', sub: 'rgba(255,255,255,0.74)', line: 'rgba(255,255,255,0.28)', route: '#34D399', route2: '#38BDF8', shadow: 'rgba(0,0,0,0.68)' },
  'black-coral': { text: '#0B1120', sub: 'rgba(11,17,32,0.66)',   line: 'rgba(11,17,32,0.22)',   route: '#EA580C', route2: '#F97316', shadow: 'rgba(255,255,255,0.55)' },
  'black-pure':  { text: '#0B1120', sub: 'rgba(11,17,32,0.66)',   line: 'rgba(11,17,32,0.24)',   route: '#0B1120', route2: '#334155', shadow: 'rgba(255,255,255,0.55)' },
};

function fmtDateID(isoDate) {
  if (!isoDate) return '';
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES'];
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parseInt(parts[2], 10)} ${months[parseInt(parts[1], 10) - 1] || parts[1]} ${parts[0]}`;
}

async function openIGStudio(runId) {
  let detail = (APP.selectedRunDetail && APP.selectedRunDetail.id === runId)
    ? APP.selectedRunDetail
    : (APP.dashboard?.featured_run?.id === runId ? APP.dashboard.featured_run : null);
  if (!detail) {
    detail = await api(`/api/runs/${runId}`);
  }
  IG.run = detail;
  const hasRoute = detail.route_points && detail.route_points.length > 2;
  document.getElementById('ig-opt-route').checked = hasRoute;
  IG.showRoute = hasRoute;
  const hasBio = !!(detail.avg_hr || detail.run_cadence || detail.avg_cadence);
  document.getElementById('ig-opt-biometrics').checked = hasBio;
  IG.showBio = hasBio;
  document.getElementById('ig-modal').classList.remove('hidden');
  renderIGCanvas();
}
window.openIGStudio = openIGStudio;

document.getElementById('btn-close-ig').addEventListener('click', () => {
  document.getElementById('ig-modal').classList.add('hidden');
});

document.querySelectorAll('.tpl-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    IG.tpl = btn.dataset.tpl;
    document.querySelectorAll('.tpl-btn').forEach((b) => b.classList.toggle('active', b === btn));
    renderIGCanvas();
  });
});
document.querySelectorAll('.swatch-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    IG.theme = btn.dataset.theme;
    document.querySelectorAll('.swatch-btn').forEach((b) => b.classList.toggle('active', b === btn));
    renderIGCanvas();
  });
});
document.querySelectorAll('.ig-bg-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const stage = document.getElementById('ig-preview-stage');
    stage.classList.remove('bg-checker', 'bg-photo-dark', 'bg-photo-light');
    stage.classList.add(btn.dataset.bg);
    document.querySelectorAll('.ig-bg-btn').forEach((b) => b.classList.toggle('btn-ghost', b !== btn));
  });
});
['ig-opt-route', 'ig-opt-biometrics', 'ig-opt-shadow', 'ig-opt-wm'].forEach((id) => {
  document.getElementById(id).addEventListener('change', () => {
    IG.showRoute = document.getElementById('ig-opt-route').checked;
    IG.showBio = document.getElementById('ig-opt-biometrics').checked;
    IG.showShadow = document.getElementById('ig-opt-shadow').checked;
    IG.showWM = document.getElementById('ig-opt-wm').checked;
    renderIGCanvas();
  });
});

function drawStickerRoute(ctx, points, eleSeries, box, theme, mode3D = false, strokeW = 11) {
  if (!points || points.length < 2) return;
  const lats = points.map((p) => p[0]);
  const lons = points.map((p) => p[1]);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const minLon = Math.min(...lons), maxLon = Math.max(...lons);
  const midLat = (minLat + maxLat) / 2;
  const cosLat = Math.cos((midLat * Math.PI) / 180);
  const spanX = Math.max(0.0001, (maxLon - minLon) * cosLat);
  const spanY = Math.max(0.0001, maxLat - minLat);

  const grad = ctx.createLinearGradient(box.x, box.y, box.x + box.w, box.y + box.h);
  grad.addColorStop(0, theme.route);
  grad.addColorStop(1, theme.route2);

  if (mode3D) {
    const eles = (eleSeries && eleSeries.length >= 2) ? eleSeries.map((e) => e.v) : [];
    const minE = eles.length ? Math.min(...eles) : 0;
    const maxE = eles.length ? Math.max(...eles) : 1;
    const eSpan = Math.max(1, maxE - minE);
    const eleAt = (i) => {
      if (!eles.length) return 0.3;
      const ei = Math.min(eles.length - 1, Math.round((i / (points.length - 1)) * (eles.length - 1)));
      return (eles[ei] - minE) / eSpan;
    };

    const norm = points.map((p) => [
      ((p[1] - minLon) * cosLat) / spanX - 0.5,
      (p[0] - minLat) / spanY - 0.5,
    ]);
    const ang = -0.36, ca = Math.cos(ang), sa = Math.sin(ang), tilt = 0.56;
    const raw2d = norm.map(([nx, ny]) => [nx * ca - ny * sa, (nx * sa + ny * ca) * tilt]);
    const xs = raw2d.map((p) => p[0]), ys = raw2d.map((p) => p[1]);
    const rxSpan = Math.max(0.1, Math.max(...xs) - Math.min(...xs));
    const rySpan = Math.max(0.1, Math.max(...ys) - Math.min(...ys));
    const scale = Math.min((box.w * 0.86) / rxSpan, (box.h * 0.72) / rySpan);
    const cx = box.x + box.w / 2 - ((Math.max(...xs) + Math.min(...xs)) / 2) * scale;
    const cy = box.y + box.h * 0.62 + ((Math.max(...ys) + Math.min(...ys)) / 2) * scale;

    const floorPts = raw2d.map(([px, py]) => [cx + px * scale, cy - py * scale]);
    const maxLift = box.h * 0.22;
    const elevPts = floorPts.map(([fx, fy], i) => [fx, fy - (22 + eleAt(i) * maxLift)]);

    ctx.save();
    // Soft shadow ribbon on floor plane
    ctx.beginPath();
    floorPts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.strokeStyle = 'rgba(0,0,0,0.34)';
    ctx.lineWidth = strokeW * 1.1;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Translucent 3D elevation wall
    for (let i = 1; i < elevPts.length; i++) {
      ctx.beginPath();
      ctx.moveTo(elevPts[i - 1][0], elevPts[i - 1][1]);
      ctx.lineTo(elevPts[i][0], elevPts[i][1]);
      ctx.lineTo(floorPts[i][0], floorPts[i][1]);
      ctx.lineTo(floorPts[i - 1][0], floorPts[i - 1][1]);
      ctx.closePath();
      ctx.fillStyle = theme.route;
      ctx.globalAlpha = 0.17;
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.beginPath();
    elevPts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.strokeStyle = grad;
    ctx.lineWidth = strokeW;
    ctx.stroke();

    // Start & Finish vertical pins
    const pin = (fp, ep, col) => {
      ctx.beginPath(); ctx.moveTo(fp[0], fp[1]); ctx.lineTo(ep[0], ep[1]);
      ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(ep[0], ep[1], 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ep[0] - 2.5, ep[1] - 2.5, 3.5, 0, Math.PI * 2); ctx.fill();
    };
    pin(floorPts[0], elevPts[0], '#34D399');
    pin(floorPts[floorPts.length - 1], elevPts[elevPts.length - 1], '#FF5E3A');
    ctx.restore();
    return;
  }

  // Clean 2D Strava-style route silhouette
  const scale = Math.min(box.w / spanX, box.h / spanY);
  const ox = box.x + (box.w - spanX * scale) / 2;
  const oy = box.y + (box.h - spanY * scale) / 2;
  const xy = points.map((p) => [
    ox + (p[1] - minLon) * cosLat * scale,
    box.y + box.h - (oy - box.y + (p[0] - minLat) * scale),
  ]);

  ctx.save();
  ctx.beginPath();
  xy.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.strokeStyle = grad;
  ctx.lineWidth = strokeW;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Crisp Start & Finish nodes
  ctx.fillStyle = theme.text;
  ctx.beginPath(); ctx.arc(xy[0][0], xy[0][1], strokeW * 0.72, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = theme.route;
  ctx.beginPath(); ctx.arc(xy[xy.length - 1][0], xy[xy.length - 1][1], strokeW * 0.85, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function renderIGCanvas() {
  const r = IG.run;
  if (!r) return;
  const c = document.getElementById('ig-export-canvas');
  const ctx = c.getContext('2d');
  const th = IG_THEMES[IG.theme] || IG_THEMES['white-coral'];
  const fontMain = '"Plus Jakarta Sans", "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
  const fontNum = '"Inter", "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';

  // Set exact hi-res dimensions per template (pure transparent alpha = 0!)
  const dims = {
    classic:   [1080, 1380],
    editorial: [1080, 1180],
    route3d:   [1080, 1280],
    pill:      [1080, 400],
  }[IG.tpl] || [1080, 1380];

  c.width = dims[0];
  c.height = dims[1];
  const W = c.width, H = c.height;
  ctx.clearRect(0, 0, W, H); // 100% transparent background!

  const applyShadow = (blur = 22) => {
    if (IG.showShadow) {
      ctx.shadowColor = th.shadow;
      ctx.shadowBlur = blur;
      ctx.shadowOffsetY = 4;
    } else {
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
    }
  };

  const distStr = `${r.distance_km.toFixed(2)} km`;
  const paceOnly = fmtPace(r.avg_pace_s).replace('/km', '');
  const timeStr = fmtDur(r.moving_time_s);
  const dateStr = fmtDateID(r.run_date);
  const hasRoute = IG.showRoute && r.route_points && r.route_points.length > 2;
  const hrStr = r.avg_hr ? `${r.avg_hr} bpm` : null;
  const cadVal = r.run_cadence || r.avg_cadence;
  const cadStr = cadVal ? `${cadVal} spm` : null;

  // ==================== 1. STRAVA CLASSIC ====================
  if (IG.tpl === 'classic') {
    let y = 96;
    if (hasRoute) {
      applyShadow(20);
      drawStickerRoute(ctx, r.route_points, r.ele_series, { x: 240, y, w: 600, h: 360 }, th, false, 12);
      y += 435;
    } else {
      y += 90;
    }

    ctx.textAlign = 'center';
    const drawBlock = (label, value, size = 104) => {
      applyShadow(14);
      ctx.font = `600 28px ${fontMain}`;
      ctx.fillStyle = th.sub;
      ctx.fillText(label, W / 2, y);
      y += size * 0.96;

      applyShadow(26);
      ctx.font = `700 ${size}px ${fontNum}`;
      ctx.fillStyle = th.text;
      ctx.fillText(value, W / 2, y);
      y += 74;
    };

    drawBlock('DISTANCE', distStr, 118);
    drawBlock('PACE', `${paceOnly} /km`, 100);
    drawBlock('TIME', timeStr, 100);

    if (IG.showBio && (hrStr || cadStr)) {
      applyShadow(12);
      ctx.strokeStyle = th.line;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(270, y - 22); ctx.lineTo(W - 270, y - 22); ctx.stroke();

      y += 38;
      const parts = [];
      if (hrStr) parts.push(`AVG HR  ${hrStr}`);
      if (cadStr) parts.push(`CADENCE  ${cadStr}`);
      ctx.font = `600 32px ${fontNum}`;
      ctx.fillStyle = th.text;
      ctx.fillText(parts.join('    ·    '), W / 2, y);
      y += 62;
    }

    // Minimal athletic signature
    if (IG.showWM) {
      applyShadow(10);
      ctx.font = `700 26px ${fontMain}`;
      ctx.fillStyle = th.route;
      ctx.fillText(`KHAIZ FIT   ·   ${dateStr}`, W / 2, Math.min(H - 64, y + 26));
    }
  }

  // ==================== 2. EDITORIAL PRO ====================
  else if (IG.tpl === 'editorial') {
    const padX = 96;
    applyShadow(14);
    ctx.textAlign = 'left';
    ctx.font = `700 26px ${fontMain}`;
    ctx.fillStyle = th.sub;
    ctx.fillText(IG.showWM ? `${dateStr}   /   AOLON NAVI R5` : dateStr, padX, 130);

    // Accent hairline
    ctx.fillStyle = th.route;
    ctx.fillRect(padX, 156, 92, 6);

    // Hero Distance left
    applyShadow(26);
    ctx.font = `700 176px ${fontNum}`;
    ctx.fillStyle = th.text;
    ctx.fillText(r.distance_km.toFixed(2), padX, 345);
    const numW = ctx.measureText(r.distance_km.toFixed(2)).width;
    ctx.font = `600 46px ${fontMain}`;
    ctx.fillStyle = th.sub;
    ctx.fillText('KM', padX + numW + 18, 345);

    // Route floating on right half
    if (hasRoute) {
      applyShadow(18);
      drawStickerRoute(ctx, r.route_points, r.ele_series, { x: 640, y: 120, w: 345, h: 330 }, th, false, 10);
    }

    // Horizontal divider
    ctx.strokeStyle = th.line;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(padX, 430); ctx.lineTo(W - padX, 430); ctx.stroke();

    // Clean 2x2 architectural stat grid
    const stats = [
      ['AVG PACE', `${paceOnly} /km`],
      ['MOVING TIME', timeStr],
    ];
    if (IG.showBio) {
      stats.push(['AVG HEART RATE', hrStr || '—']);
      stats.push(['RUN CADENCE', cadStr || '—']);
    }

    stats.forEach(([lbl, val], idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const sx = padX + col * 465;
      const sy = 520 + row * 215;

      applyShadow(12);
      ctx.font = `600 26px ${fontMain}`;
      ctx.fillStyle = th.sub;
      ctx.fillText(lbl, sx, sy);

      applyShadow(24);
      ctx.font = `700 84px ${fontNum}`;
      ctx.fillStyle = th.text;
      ctx.fillText(val, sx, sy + 92);
    });

    // Bottom signature
    if (IG.showWM) {
      applyShadow(12);
      ctx.font = `700 28px ${fontMain}`;
      ctx.fillStyle = th.text;
      ctx.fillText(r.title.toUpperCase(), padX, H - 120);
      ctx.font = `600 24px ${fontMain}`;
      ctx.fillStyle = th.route;
      ctx.fillText('KHAIZ FIT STUDIO', padX, H - 76);
    }
  }

  // ==================== 3. 3D ROUTE HERO ====================
  else if (IG.tpl === 'route3d') {
    if (hasRoute) {
      applyShadow(24);
      drawStickerRoute(ctx, r.route_points, r.ele_series, { x: 70, y: 80, w: 940, h: 610 }, th, true, 12);
    }

    const baseY = hasRoute ? 790 : 320;
    ctx.textAlign = 'center';
    applyShadow(24);
    ctx.font = `700 132px ${fontNum}`;
    ctx.fillStyle = th.text;
    ctx.fillText(distStr, W / 2, baseY + 40);

    // 3-column metrics strip
    const cols = [
      ['PACE', `${paceOnly} /km`],
      ['TIME', timeStr],
      IG.showBio && hrStr ? ['AVG HR', hrStr] : ['ELEVATION', `+${r.elev_gain_m || 0} m`],
    ];
    const colW = (W - 140) / 3;
    cols.forEach(([lbl, val], i) => {
      const cx = 70 + colW * i + colW / 2;
      if (i > 0) {
        ctx.strokeStyle = th.line;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(70 + colW * i, baseY + 115); ctx.lineTo(70 + colW * i, baseY + 230); ctx.stroke();
      }
      applyShadow(12);
      ctx.font = `600 25px ${fontMain}`;
      ctx.fillStyle = th.sub;
      ctx.fillText(lbl, cx, baseY + 145);

      applyShadow(20);
      ctx.font = `700 58px ${fontNum}`;
      ctx.fillStyle = th.text;
      ctx.fillText(val, cx, baseY + 218);
    });

    if (IG.showBio && cadStr) {
      applyShadow(12);
      ctx.font = `600 28px ${fontNum}`;
      ctx.fillStyle = th.sub;
      ctx.fillText(`CADENCE ${cadStr}   ·   ${dateStr}`, W / 2, baseY + 305);
    }

    if (IG.showWM) {
      applyShadow(10);
      ctx.font = `700 24px ${fontMain}`;
      ctx.fillStyle = th.route;
      ctx.fillText('KHAIZ FIT  ·  AOLON NAVI R5', W / 2, H - 72);
    }
  }

  // ==================== 4. COMPACT BOTTOM STRIP ====================
  else if (IG.tpl === 'pill') {
    let startX = 64;
    if (hasRoute) {
      applyShadow(14);
      drawStickerRoute(ctx, r.route_points, r.ele_series, { x: 52, y: 82, w: 170, h: 196 }, th, false, 9);
      startX = 258;
    }

    const items = [
      ['DIST · KM', r.distance_km.toFixed(2)],
      ['PACE · /KM', paceOnly],
      ['TIME', timeStr],
    ];
    if (IG.showBio && hrStr) items.push(['AVG HR · BPM', String(r.avg_hr)]);

    const availW = W - startX - 48;
    const step = availW / items.length;
    ctx.textAlign = 'left';

    items.forEach(([lbl, val], i) => {
      const ix = startX + i * step;
      if (i > 0) {
        ctx.strokeStyle = th.line;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(ix - 20, 122); ctx.lineTo(ix - 20, 238); ctx.stroke();
      }
      applyShadow(10);
      ctx.font = `600 20px ${fontMain}`;
      ctx.fillStyle = th.sub;
      ctx.fillText(lbl, ix, 146);

      applyShadow(20);
      ctx.font = `700 54px ${fontNum}`;
      ctx.fillStyle = th.text;
      ctx.fillText(val, ix, 218);
    });

    if (IG.showWM) {
      applyShadow(10);
      ctx.font = `700 22px ${fontMain}`;
      ctx.fillStyle = th.route;
      ctx.fillText(`KHAIZ FIT   ·   ${dateStr}`, startX, 306);
    }
  }
}

function getIGFileName() {
  const r = IG.run;
  return `KhaizFit_${r.distance_km.toFixed(2)}km_${r.run_date}_${IG.tpl}_transparent.png`;
}

document.getElementById('btn-ig-download').addEventListener('click', () => {
  const c = document.getElementById('ig-export-canvas');
  c.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = getIGFileName();
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast('PNG transparan berhasil didownload.');
  }, 'image/png');
});

document.getElementById('btn-ig-share').addEventListener('click', async () => {
  const c = document.getElementById('ig-export-canvas');
  c.toBlob(async (blob) => {
    if (!blob) return;
    const filename = getIGFileName();
    const file = new File([blob], filename, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: IG.run.title,
          text: `${IG.run.distance_km.toFixed(2)} km • ${fmtPace(IG.run.avg_pace_s)}`,
        });
        toast('Stiker PNG siap ditempel di IG Story.');
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    // Desktop fallback: copy PNG to clipboard if supported, else download
    if (navigator.clipboard && window.ClipboardItem) {
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        toast('PNG transparan dicopy ke clipboard (siap Paste).');
        return;
      } catch (_) {}
    }
    document.getElementById('btn-ig-download').click();
  }, 'image/png');
});

// Check Strava OAuth return notification in URL
(function handleStravaQuery() {
  const sp = new URLSearchParams(window.location.search);
  if (sp.get('strava') === 'connected') {
    toast('Strava berhasil terhubung! Sekarang bisa kirim GPX langsung 1-klik.');
    window.history.replaceState({}, '', '/');
  } else if (sp.get('strava_err')) {
    toast('Strava: ' + sp.get('strava_err'));
    window.history.replaceState({}, '', '/');
  }
})();

// Auto-refresh dashboard when returning to app (e.g. right after 1-Tap iPhone Shortcut)
let _lastResumeSync = 0;
async function syncOnResume() {
  if (!APP.user || document.hidden) return;
  const now = Date.now();
  if (now - _lastResumeSync < 4000) return;
  _lastResumeSync = now;
  try {
    const prevTopId = APP.dashboard?.runs?.[0]?.id ?? null;
    const prevCount = APP.dashboard?.runs?.length ?? 0;
    const data = await api('/api/dashboard');
    const newTopId = data.runs?.[0]?.id ?? null;
    if (newTopId && (newTopId !== prevTopId || data.runs.length !== prevCount)) {
      APP.selectedRunId = newTopId;
      APP.dashboard = data;
      APP.user = data.user;
      renderOverview();
      renderRunsList();
      APP.selectedRunDetail = data.featured_run;
      renderRunDetail();
      setTimeout(() => { bind3DTilt(); redrawActiveCharts(); }, 60);
      toast('Data lari baru otomatis tersinkron!');
    }
  } catch (_) {}
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) syncOnResume();
});
window.addEventListener('focus', syncOnResume);

checkAuth();
