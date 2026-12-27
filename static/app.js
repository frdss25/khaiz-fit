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
  send: '<svg class="icon icon-sm" viewBox="0 0 24 24"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>',
  ext: '<svg class="icon icon-sm" viewBox="0 0 24 24"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>',
};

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

// ==================== 3D TILT + SPECULAR GLARE ====================
function bind3DTilt() {
  if (window.matchMedia('(pointer: coarse)').matches) return;
  document.querySelectorAll('.glass-3d').forEach((card) => {
    if (card._tiltBound) return;
    card._tiltBound = true;
    card.addEventListener('mousemove', (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      const rotY = (x - 0.5) * 6.5;
      const rotX = (0.5 - y) * 6.5;
      card.style.setProperty('--gx', `${(x * 100).toFixed(1)}%`);
      card.style.setProperty('--gy', `${(y * 100).toFixed(1)}%`);
      card.style.transform = `perspective(950px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateY(-2px)`;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = 'perspective(950px) rotateX(0deg) rotateY(0deg) translateY(0px)';
    });
  });
}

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
  overview: ['Beranda', 'Ringkasan performa lari, komposisi tubuh & habit'],
  runs: ['Lari & Aolon GPX', 'Impor GPX Aolon, visual rute 3D & ekspor Strava'],
  workouts: ['Latihan Rumah', 'Program body recomposition 3x seminggu'],
  body: ['Tubuh & Habit', 'Berat badan, tidur dari Aolon, VO2max & tracker rokok'],
};

function switchTab(tab) {
  APP.activeTab = tab;
  ['overview', 'runs', 'workouts', 'body'].forEach((t) => {
    document.getElementById(`view-${t}`).classList.toggle('hidden', t !== tab);
  });
  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
  document.getElementById('page-title').textContent = TAB_META[tab][0];
  document.getElementById('page-sub').textContent = TAB_META[tab][1];
  setTimeout(() => { bind3DTilt(); redrawActiveCharts(); }, 40);
}
window.switchTab = switchTab;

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

// ==================== TAB 1: OVERVIEW ====================
function renderOverview() {
  const { kpis, user, featured_run } = APP.dashboard;
  const wCur = kpis.latest_weight ?? 75;
  const wTarget = user.target_weight_kg || 68;
  const diffKg = +(wCur - wTarget).toFixed(1);
  // Progress toward target from 75 baseline (or capped 0-100)
  const weightPct = diffKg <= 0 ? 100 : Math.max(12, Math.min(95, Math.round(100 - (diffKg / 10) * 100)));
  const sleepPct = kpis.latest_sleep_min ? Math.min(100, Math.round((kpis.latest_sleep_min / 420) * 100)) : 0;
  const kmPct = Math.min(100, Math.round((kpis.total_km / 40) * 100));
  const cigVal = kpis.latest_cigs ?? 0;
  const cigPct = user.smoke_quota > 0 ? Math.min(100, Math.round((cigVal / user.smoke_quota) * 100)) : 0;
  const cigSafe = cigVal <= user.smoke_quota;

  document.getElementById('kpi-grid').innerHTML = `
    <div class="glass glass-3d kpi-3d">
      <div>
        <div class="micro-label"><span class="dot dot-mint"></span>Total Jarak</div>
        <div class="kpi-val mono">${kpis.total_km.toFixed(1)}<span class="kpi-unit">km</span></div>
        <div class="kpi-sub">${kpis.total_runs} sesi &middot; Terjauh ${kpis.longest_km.toFixed(2)} km</div>
      </div>
      ${buildRingSVG(kmPct, '#34d399', '#38bdf8', `${kmPct}%`, 'km')}
    </div>

    <div class="glass glass-3d kpi-3d">
      <div>
        <div class="micro-label"><span class="dot dot-azure"></span>Berat Badan</div>
        <div class="kpi-val mono">${wCur}<span class="kpi-unit">kg</span></div>
        <div class="kpi-sub">BMI ${kpis.bmi ?? '—'} &middot; ${diffKg > 0 ? `${diffKg} kg ke target` : 'Target tercapai'}</div>
      </div>
      ${buildRingSVG(weightPct, '#60a5fa', '#818cf8', `${wTarget}`, 'wt')}
    </div>

    <div class="glass glass-3d kpi-3d">
      <div>
        <div class="micro-label"><span class="dot dot-azure"></span>Tidur &amp; VO2max</div>
        <div class="kpi-val mono">${fmtSleep(kpis.latest_sleep_min)}</div>
        <div class="kpi-sub">VO2max Aolon <strong style="color:var(--text);">${kpis.latest_vo2max ?? '—'}</strong></div>
      </div>
      ${buildRingSVG(sleepPct, '#60a5fa', '#34d399', `${sleepPct}%`, 'slp')}
    </div>

    <div class="glass glass-3d kpi-3d">
      <div>
        <div class="micro-label"><span class="dot ${cigSafe ? 'dot-amber' : 'dot-coral'}"></span>Kuota Rokok</div>
        <div class="kpi-val mono">${kpis.latest_cigs ?? '—'}<span class="kpi-unit">/ ${user.smoke_quota}</span></div>
        <div class="kpi-sub">${cigSafe ? 'Dalam batas harian' : 'Melebihi batas harian'}</div>
      </div>
      ${buildRingSVG(cigPct, cigSafe ? '#f59e0b' : '#fb7185', '#f97316', `${cigVal}/${user.smoke_quota}`, 'cig')}
    </div>
  `;

  // Today's Agenda
  const dow = new Date().getDay();
  const ag = WEEKLY_AGENDA[dow];
  document.getElementById('today-badge').textContent = ag.day;
  let btnHtml = '';
  if (ag.action === 'runs') {
    btnHtml = `<button class="btn btn-primary btn-sm" style="margin-top:12px;" onclick="switchTab('runs')">Upload GPX Habis Lari</button>`;
  } else if (ag.action) {
    btnHtml = `<button class="btn btn-primary btn-sm" style="margin-top:12px;" onclick="APP.activeSession='${ag.action}';switchTab('workouts');loadWorkoutSession('${ag.action}')">Buka Sesi Latihan</button>`;
  }
  document.getElementById('today-plan').innerHTML = `
    <div style="font-size:16px;font-weight:700;letter-spacing:-0.015em;">${ag.type}</div>
    <div class="soft" style="font-size:13px;margin-top:5px;">${ag.desc}</div>
    ${btnHtml}
  `;

  // PR Strip
  document.getElementById('pr-strip').innerHTML = `
    <div class="glass-well" style="padding:12px 10px;text-align:center;">
      <div class="micro-label" style="justify-content:center;">5K Terbaik</div>
      <div class="mono metric-val">${kpis.best_5k_time_s ? fmtDur(kpis.best_5k_time_s) : '—'}</div>
    </div>
    <div class="glass-well" style="padding:12px 10px;text-align:center;">
      <div class="micro-label" style="justify-content:center;">1K Tercepat</div>
      <div class="mono metric-val">${kpis.fastest_1k_s ? fmtPace(kpis.fastest_1k_s).replace('/km', '') : '—'}<span class="metric-unit">/km</span></div>
    </div>
    <div class="glass-well" style="padding:12px 10px;text-align:center;">
      <div class="micro-label" style="justify-content:center;">Terjauh</div>
      <div class="mono metric-val">${kpis.longest_km.toFixed(2)}<span class="metric-unit">km</span></div>
    </div>
  `;

  // Latest run preview with 3D route
  const ovRun = document.getElementById('overview-latest-run');
  if (!featured_run) {
    ovRun.innerHTML = `<div class="muted">Belum ada data lari. Impor file .gpx dari Aolon untuk mulai.</div>`;
  } else {
    ovRun.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:12px;flex-wrap:wrap;">
        <div>
          <div style="font-weight:600;font-size:16px;letter-spacing:-0.015em;color:var(--text-strong);">${featured_run.title}</div>
          <div class="muted" style="font-size:12px;margin-top:2px;">${featured_run.run_date} &middot; ${featured_run.source}</div>
        </div>
        <div style="display:flex;gap:7px;flex-wrap:wrap;">
          <button class="btn btn-sm" onclick="openIGStudio(${featured_run.id})">${ICONS.ig} Stiker IG</button>
          ${featured_run.strava_activity_id
            ? `<a class="btn btn-coral btn-sm" href="https://www.strava.com/activities/${featured_run.strava_activity_id}" target="_blank">${ICONS.ext} Lihat Strava</a>`
            : (featured_run.has_strava_gpx
              ? `<button class="btn btn-coral btn-sm" onclick="pushRunToStrava(${featured_run.id}, this)">${ICONS.send} Kirim Strava</button>`
              : '')}
        </div>
      </div>
      <div class="grid-3" style="margin-bottom:12px;">
        <div class="glass-well" style="padding:11px 13px;">
          <div class="micro-label">Jarak</div>
          <div class="mono metric-val">${featured_run.distance_km.toFixed(2)}<span class="metric-unit">km</span></div>
        </div>
        <div class="glass-well" style="padding:11px 13px;">
          <div class="micro-label">Avg Pace</div>
          <div class="mono metric-val">${fmtPace(featured_run.avg_pace_s).replace('/km', '')}<span class="metric-unit">/km</span></div>
        </div>
        <div class="glass-well" style="padding:11px 13px;">
          <div class="micro-label"><span class="dot dot-coral"></span>Heart Rate</div>
          <div class="mono metric-val">${featured_run.avg_hr ? `${featured_run.avg_hr}<span class="metric-unit">bpm</span>` : '—'}</div>
        </div>
      </div>
      ${featured_run.route_points && featured_run.route_points.length > 2 ? `<div class="stage-well"><canvas id="ov-route-canvas" height="175"></canvas></div>` : ''}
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
          <button id="btn-route-mode" class="btn btn-sm" onclick="toggleRoute3D()">${ICONS.cube3d} ${APP.routeMode3D ? 'Mode 3D' : 'Mode 2D'}</button>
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

// ==================== TAB 3: HOME WORKOUTS (GUIDED & AUTO-SAVE) ====================
document.querySelectorAll('.session-tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => loadWorkoutSession(btn.dataset.session));
});
document.querySelectorAll('.equip-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    APP.equipMode = btn.dataset.equip;
    localStorage.setItem('kf_equip_mode', APP.equipMode);
    renderWorkoutUI();
  });
});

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

function updateWorkoutProgress() {
  const plan = WORKOUT_PLANS[APP.activeSession];
  const totalSets = plan.exercises.reduce((sum, ex) => sum + ex.sets, 0);
  const doneSets = plan.exercises.reduce((sum, ex) => sum + ((APP.workoutState.completed_sets[ex.id] || []).length), 0);
  const pct = totalSets > 0 ? Math.round((doneSets / totalSets) * 100) : 0;
  document.getElementById('workout-progress-text').textContent = `${doneSets} / ${totalSets} set selesai (${pct}%)`;
  document.getElementById('workout-progress-fill').style.width = `${pct}%`;

  const badge = document.getElementById('workout-autosave-badge');
  if (doneSets === totalSets && totalSets > 0) {
    badge.className = 'tag tag-mint';
    badge.textContent = 'Sesi selesai 100%';
  } else if (doneSets > 0) {
    badge.className = 'tag tag-azure';
    badge.textContent = 'Tersimpan otomatis';
  } else {
    badge.className = 'tag';
    badge.textContent = 'Siap mulai';
  }
}

function renderWorkoutUI() {
  const plan = WORKOUT_PLANS[APP.activeSession];
  const isDB = APP.equipMode === 'dumbbell';

  document.querySelectorAll('.session-tab-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.session === APP.activeSession);
  });
  document.querySelectorAll('.equip-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.equip === APP.equipMode);
  });
  document.getElementById('workout-session-heading').textContent = plan.title;

  // Render warm-up checklist
  document.getElementById('warmup-list').innerHTML = plan.warmups.map((wText, idx) => {
    const done = APP.workoutState.warmups.includes(idx);
    return `<button type="button" class="warmup-chip ${done ? 'done' : ''}" onclick="toggleWarmup(${idx})">${done ? ICONS.check : '<span class="dot dot-azure"></span>'}${wText}</button>`;
  }).join('');

  // Render clean self-explanatory exercise cards
  const container = document.getElementById('exercises-container');
  container.innerHTML = plan.exercises.map((ex, i) => {
    const doneArr = APP.workoutState.completed_sets[ex.id] || [];
    const allDone = doneArr.length >= ex.sets;
    const displayName = isDB ? ex.dbName : ex.bwName;
    const guideText = isDB ? ex.dbGuide : ex.bwGuide;
    const showWeight = isDB && ex.kind === 'weighted';
    const curWeight = parseFloat(APP.workoutState.weights[ex.id]) || 5;

    const chips = Array.from({ length: ex.sets }, (_, sIdx) => {
      const n = sIdx + 1;
      const isDone = doneArr.includes(n);
      return `<button type="button" class="set-chip ${isDone ? 'done' : ''}" onclick="toggleSet('${ex.id}', ${n})">${isDone ? '✓ ' : ''}Set ${n}</button>`;
    }).join('');

    let rightControl = '';
    if (ex.kind === 'timed') {
      rightControl = `<button type="button" class="btn btn-sm" onclick="startRestTimer(${ex.holdSec || 40}, '${displayName}')">Mulai Timer ${ex.holdSec || 40} dtk</button>`;
    } else if (showWeight) {
      rightControl = `
        <div class="weight-stepper" title="Atur beban dumbbell">
          <button type="button" class="step-btn" onclick="stepWeight('${ex.id}', -1)">&minus;</button>
          <span class="step-val mono" id="wval-${ex.id}">${curWeight} kg</span>
          <button type="button" class="step-btn" onclick="stepWeight('${ex.id}', 1)">+</button>
        </div>
      `;
    }

    return `
      <div class="ex-card ${allDone ? 'ex-complete' : ''}">
        <div class="ex-tile"><img src="${ex.img}" alt="${displayName}" loading="lazy" /></div>
        <div style="min-width:0;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <div style="display:flex;align-items:center;gap:8px;min-width:0;">
              <span class="ex-step-num mono">${i + 1}</span>
              <div style="font-weight:600;font-size:15px;color:var(--text-strong);letter-spacing:-0.015em;">${displayName}</div>
            </div>
            <span class="tag ${allDone ? 'tag-mint' : ''}">${ex.sets} set &middot; ${ex.reps}</span>
          </div>
          <div class="muted" style="font-size:11.5px;margin-top:3px;">Target otot: <span class="soft">${ex.muscle}</span></div>
          <div class="ex-guide">${guideText}</div>
          <div class="ex-actions-row">
            <div class="set-chips">${chips}</div>
            ${rightControl}
          </div>
        </div>
      </div>
    `;
  }).join('');

  updateWorkoutProgress();
}

function toggleWarmup(idx) {
  const pos = APP.workoutState.warmups.indexOf(idx);
  if (pos >= 0) APP.workoutState.warmups.splice(pos, 1);
  else APP.workoutState.warmups.push(idx);
  renderWorkoutUI();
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

function toggleSet(exId, setNum) {
  const arr = APP.workoutState.completed_sets[exId] || [];
  const idx = arr.indexOf(setNum);
  const justChecked = idx < 0;
  if (justChecked) {
    arr.push(setNum);
    startRestTimer(75, 'Istirahat Antar Set');
  } else {
    arr.splice(idx, 1);
  }
  APP.workoutState.completed_sets[exId] = arr;
  renderWorkoutUI();
  scheduleAutoSaveWorkout();
}
window.toggleSet = toggleSet;

function scheduleAutoSaveWorkout() {
  const badge = document.getElementById('workout-autosave-badge');
  badge.className = 'tag';
  badge.textContent = 'Menyimpan...';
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
      // Sync local cached history without jolting UI scroll
      const fresh = await api('/api/dashboard');
      APP.dashboard.workouts = fresh.workouts;
      renderWorkoutHistory();
      updateWorkoutProgress();
    } catch (err) {
      toast(err.message);
    }
  }, 350);
}

document.getElementById('btn-reset-workout').addEventListener('click', () => {
  if (!confirm('Reset semua centang set untuk sesi hari ini?')) return;
  APP.workoutState.completed_sets = {};
  APP.workoutState.warmups = [];
  renderWorkoutUI();
  scheduleAutoSaveWorkout();
  toast('Centang sesi hari ini direset.');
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

// ==================== TAB 4: BODY, SLEEP & HABIT ====================
function renderBodyTab() {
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

// ==================== SETTINGS MODAL & STRAVA CONNECT ====================
function openSettings(focusStrava = false) {
  const u = APP.user;
  if (!u) return;
  document.getElementById('set-name').value = u.display_name;
  document.getElementById('set-height').value = u.height_cm;
  document.getElementById('set-target-w').value = u.target_weight_kg;
  document.getElementById('set-maxhr').value = u.max_hr;
  document.getElementById('set-quota').value = u.smoke_quota;
  document.getElementById('set-newpw').value = '';

  // Populate Strava section
  const domEl = document.getElementById('strava-domain-hint');
  if (domEl) domEl.textContent = window.location.hostname || 'localhost';
  document.getElementById('strava-cid').value = u.strava_client_id || '';
  document.getElementById('strava-secret').value = '';
  document.getElementById('strava-secret').placeholder = u.strava_has_secret ? 'Tersimpan (isi hanya jika ganti)' : 'Paste Client Secret dari Strava';
  document.getElementById('strava-auto').checked = !!u.strava_auto_upload;
  const sBadge = document.getElementById('strava-status-badge');
  const sBtn = document.getElementById('btn-strava-connect');
  const dBtn = document.getElementById('btn-strava-disconnect');
  if (u.strava_connected) {
    sBadge.className = 'tag tag-mint';
    sBadge.textContent = `Terhubung · ${u.strava_athlete_name || 'Strava'}`;
    sBtn.textContent = 'Simpan / Hubungkan Ulang';
    dBtn.classList.remove('hidden');
  } else {
    sBadge.className = 'tag';
    sBadge.textContent = 'Belum terhubung';
    sBtn.textContent = 'Simpan & Hubungkan Strava';
    dBtn.classList.add('hidden');
  }

  // Populate Apple Shortcuts URL
  const scInput = document.getElementById('shortcut-url-input');
  if (scInput && u.shortcut_token) {
    scInput.value = `${window.location.origin}/api/shortcut/upload/${u.shortcut_token}`;
  }

  document.getElementById('settings-modal').classList.remove('hidden');
  if (focusStrava) {
    setTimeout(() => document.getElementById('strava-settings-section')?.scrollIntoView({ behavior: 'smooth' }), 60);
  }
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

function drawRouteMap(canvasId, points, eleSeries, mode3D = true) {
  const s = setupCanvas(canvasId);
  if (!s || !points || points.length < 2) return;
  const { ctx, w, h } = s;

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

    // Normalize coordinates to [-0.5, 0.5]
    const norm = points.map((p) => [
      ((p[1] - minLon) * cosLat) / spanX - 0.5,
      (p[0] - minLat) / spanY - 0.5,
    ]);

    // Project onto perspective-tilted plane (rotate 22deg Z + squash Y by 0.56)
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

    // Draw 3D perspective glass floor grid
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.11)';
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

    // Ground shadow cast directly below elevated route
    ctx.beginPath();
    floorPts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Translucent 3D elevation glass wall curtain between floor and elevated track
    for (let i = 1; i < elevPts.length; i++) {
      const [x0, y0] = elevPts[i - 1], [x1, y1] = elevPts[i];
      const [fx0, fy0] = floorPts[i - 1], [fx1, fy1] = floorPts[i];
      ctx.beginPath();
      ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
      ctx.lineTo(fx1, fy1); ctx.lineTo(fx0, fy0);
      ctx.closePath();
      ctx.fillStyle = 'rgba(52, 245, 165, 0.11)';
      ctx.fill();
    }

    // Outer luminous glow ribbon
    const grad = ctx.createLinearGradient(0, padTop, w, h);
    grad.addColorStop(0, '#38bdf8');
    grad.addColorStop(0.55, '#34f5a5');
    grad.addColorStop(1, '#fbbf24');

    ctx.beginPath();
    elevPts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.strokeStyle = 'rgba(52, 245, 165, 0.25)';
    ctx.lineWidth = 8;
    ctx.stroke();

    ctx.beginPath();
    elevPts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2.8;
    ctx.stroke();

    // 3D Start & Finish beacons with vertical stems
    const drawPin = (fPt, ePt, col, lbl) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(fPt[0], fPt[1]); ctx.lineTo(ePt[0], ePt[1]); ctx.stroke();
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(ePt[0], ePt[1], 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(ePt[0] - 1.2, ePt[1] - 1.2, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.font = '600 10px -apple-system, sans-serif';
      ctx.fillStyle = 'rgba(245,247,251,0.85)';
      ctx.textAlign = 'left';
      ctx.fillText(lbl, ePt[0] + 8, ePt[1] + 3);
    };
    drawPin(floorPts[0], elevPts[0], '#34f5a5', 'Start');
    drawPin(floorPts[floorPts.length - 1], elevPts[elevPts.length - 1], '#ff5e3a', 'Finish');
    return;
  }

  // Clean 2D Top-Down Mode
  const pad = 22;
  const scale = Math.min((w - 2 * pad) / spanX, (h - 2 * pad) / spanY);
  const ox = (w - spanX * scale) / 2;
  const oy = (h - spanY * scale) / 2;
  const xy = points.map((p) => [
    ox + (p[1] - minLon) * cosLat * scale,
    h - (oy + (p[0] - minLat) * scale),
  ]);

  ctx.strokeStyle = 'rgba(148,163,184,0.08)';
  ctx.lineWidth = 1;
  for (let gx = 36; gx < w; gx += 36) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); }
  for (let gy = 36; gy < h; gy += 36) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }

  ctx.beginPath();
  xy.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.strokeStyle = 'rgba(52,245,165,0.24)';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.beginPath();
  xy.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.strokeStyle = '#34f5a5';
  ctx.lineWidth = 2.8;
  ctx.stroke();

  ctx.fillStyle = '#34f5a5'; ctx.beginPath(); ctx.arc(xy[0][0], xy[0][1], 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff5e3a'; ctx.beginPath(); ctx.arc(xy[xy.length - 1][0], xy[xy.length - 1][1], 5, 0, Math.PI * 2); ctx.fill();
}

function drawLineChart(canvasId, series, opts = {}) {
  const s = setupCanvas(canvasId);
  if (!s) return;
  const { ctx, w, h } = s;
  if (!series || !series.length) {
    ctx.fillStyle = 'rgba(203,213,225,0.45)';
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
  ctx.fillStyle = 'rgba(203,213,225,0.55)';
  ctx.textAlign = 'right';
  for (let g = 0; g <= 2; g++) {
    const v = minV + (range * g) / 2;
    const y = yAt(v);
    ctx.strokeStyle = 'rgba(255,255,255,0.07)';
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
    ctx.fillText(opts.fmtY ? opts.fmtY(v) : Math.round(v), padL - 7, y + 4);
  }

  if (opts.refLine != null) {
    const ry = yAt(opts.refLine);
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = opts.refColor || '#34f5a5';
    ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(padL, ry); ctx.lineTo(w - padR, ry); ctx.stroke();
    ctx.fillStyle = opts.refColor || '#34f5a5';
    ctx.textAlign = 'right';
    ctx.fillText(opts.refLabel || '', w - padR - 2, ry - 5);
    ctx.restore();
  }

  const color = opts.color || '#38bdf8';
  if (series.length > 1) {
    const areaGrad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
    areaGrad.addColorStop(0, opts.fillTop || 'rgba(56,189,248,0.28)');
    areaGrad.addColorStop(1, 'rgba(56,189,248,0.0)');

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

  ctx.fillStyle = 'rgba(203,213,225,0.52)';
  ctx.textAlign = 'left';
  ctx.fillText(series[0].label || '', padL, h - 6);
  if (series.length > 1) {
    ctx.textAlign = 'right';
    ctx.fillText(series[series.length - 1].label || '', w - padR, h - 6);
  }
}

function redrawActiveCharts() {
  if (!APP.dashboard) return;
  const logsAsc = [...(APP.dashboard.daily_logs || [])].reverse();
  const weightSeries = logsAsc.filter((l) => l.weight_kg != null).map((l) => ({ label: l.log_date.slice(5), v: l.weight_kg }));
  const sleepSeries = logsAsc.filter((l) => l.sleep_minutes != null).map((l) => ({ label: l.log_date.slice(5), v: +(l.sleep_minutes / 60).toFixed(2) }));

  if (APP.activeTab === 'overview') {
    if (APP.dashboard.featured_run?.route_points) {
      drawRouteMap('ov-route-canvas', APP.dashboard.featured_run.route_points, APP.dashboard.featured_run.ele_series, true);
    }
    drawLineChart('ov-weight-chart', weightSeries, {
      color: '#34f5a5', fillTop: 'rgba(52,245,165,0.26)',
      refLine: APP.user.target_weight_kg, refLabel: `Target ${APP.user.target_weight_kg} kg`,
      fmtY: (v) => v.toFixed(1), emptyText: 'Catat BB harian di tab Tubuh',
    });
  } else if (APP.activeTab === 'runs' && APP.selectedRunDetail) {
    const r = APP.selectedRunDetail;
    drawRouteMap('detail-route-canvas', r.route_points, r.ele_series, APP.routeMode3D);
    drawLineChart('detail-hr-canvas', (r.hr_series || []).map((p) => ({ label: `${p.d} km`, v: p.v })), {
      color: '#ff5e3a', fillTop: 'rgba(255,94,58,0.28)', refLine: 155, refColor: '#fbbf24', refLabel: '155 bpm',
    });
    drawLineChart('detail-cad-canvas', (r.cad_series || []).map((p) => ({ label: `${p.d} km`, v: p.v })), {
      color: '#38bdf8', fillTop: 'rgba(56,189,248,0.28)', refLine: 140, refColor: 'rgba(203,213,225,0.45)', refLabel: '140 spm',
    });
  } else if (APP.activeTab === 'body') {
    drawLineChart('body-weight-chart', weightSeries, {
      color: '#34f5a5', fillTop: 'rgba(52,245,165,0.26)',
      refLine: APP.user.target_weight_kg, refLabel: `Target ${APP.user.target_weight_kg} kg`,
      fmtY: (v) => v.toFixed(1),
    });
    drawLineChart('body-sleep-chart', sleepSeries, {
      color: '#38bdf8', fillTop: 'rgba(56,189,248,0.28)',
      refLine: 7, refColor: '#34f5a5', refLabel: 'Target 7 jam',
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
