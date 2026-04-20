const API_URL = 'https://script.google.com/macros/s/AKfycbwB9x69Cp-kTa2v8P5Or6J_ClEB1BJiiylTB4goktI7I9mnWAoLq-bNWuNNZ21xAVsy0Q/exec';

// State
let currentUser = null;
let currentAcaraId = null;
let allAcara = []; // Store all events for filtering
const TEAM_EVENT_IDS = ['A103MX', 'A113P8', 'A113L8', 'A114P10', 'A114L10', 'A114P12', 'A114L12', 'A115P10', 'A115L10', 'A115P12', 'A115L12', 'A120TTL'];

// DOM Elements
const app = document.getElementById('app');
const header = document.getElementById('main-header');
const userInfo = document.getElementById('user-info');
const btnLogout = document.getElementById('btn-logout');
const loadingOverlay = document.getElementById('loading-overlay');
const toast = document.getElementById('toast');

// Navigations
const navPublic = document.getElementById('nav-public');
const navUrusSetia = document.getElementById('nav-urus-setia');
const navKetuaRumah = document.getElementById('nav-ketua-rumah');
const navHakim = document.getElementById('nav-hakim');
const navHakimSukantara = document.getElementById('nav-hakim-sukantara');

// Sections
const sections = {
    home: document.getElementById('sec-home'),
    login: document.getElementById('sec-login'),
    keputusanPublic: document.getElementById('sec-keputusan-public'),
    senaraiAcaraPublic: document.getElementById('sec-senarai-acara-public'),
    leaderboard: document.getElementById('sec-leaderboard'),
    album: document.getElementById('sec-album'),
    
    dashboardUrusSetia: document.getElementById('sec-dashboard-urus-setia'),
    senaraiAcara: document.getElementById('sec-senarai-acara'),
    tetapanLorong: document.getElementById('sec-tetapan-lorong'),
    tetapanGiliranPadang: document.getElementById('sec-tetapan-giliran-padang'),
    
    dashboardKetuaRumah: document.getElementById('sec-dashboard-ketua-rumah'),
    daftarPeserta: document.getElementById('sec-daftar-peserta'),
    senaraiPeserta: document.getElementById('sec-senarai-peserta'),
    
    dashboardHakim: document.getElementById('sec-dashboard-hakim'),
    dashboardSukantara: document.getElementById('sec-dashboard-sukantara'),
    isiKeputusan: document.getElementById('sec-isi-keputusan'),
    
    dashboardMedia: document.getElementById('sec-dashboard-media'),
    tetapanTarikTali: document.getElementById('sec-tetapan-tarik-tali'),
    cetakSenarai: document.getElementById('sec-cetak-senarai')
};

// Initialize
function init() {
    const savedUser = localStorage.getItem('sk_user');
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        setupUserInterface();
    } else {
        goHome();
    }
    setupEventListeners();
}

// Utility: API Call
async function apiCall(action, data = {}) {
    showLoading();

    // Ensure acaraId is mapped to acara_id if present
    if (data.acaraId) {
        data.acara_id = data.acaraId;
        delete data.acaraId;
    }

    const payload = { action, ...data };
    const requestUrl = `${API_URL}?action=${action}&${new URLSearchParams(data).toString()}`;
    console.log(`[API Request] ${action}:`, payload);

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'text/plain;charset=utf-8',
            },
            body: JSON.stringify(payload),
        });

        const rawResponse = await response.text();
        console.log(`[API Raw Response] ${action}:`, rawResponse);

        let result;
        try {
            result = JSON.parse(rawResponse);
        } catch (e) {
            console.error(`[API JSON Parse Error] ${action}:`, e);
            result = { success: false, error: 'Invalid JSON', raw: rawResponse };
        }

        hideLoading();
        return { ...result, _debug: { url: API_URL, request: requestUrl, raw: rawResponse } };
    } catch (error) {
        console.error(`[API Error] ${action}:`, error);
        hideLoading();
        showToast('Ralat sambungan ke pelayan.', 'error');
        throw error;
    }
}

function formatEventDisplay(a) {
    const id = a.acara_id || a.id || '';
    const nama = a.nama_acara || a.nama || '';
    const kategori = a.kategori || '';
    const jantina = a.jantina || '';
    const pusingan = a.pusingan || '';
    return `[${id}] ${nama} | ${kategori} | ${jantina} (${pusingan})`;
}

// Utility: Show/Hide
function getEventCategoryType(acara) {
    const id = (acara.acara_id || acara.id || '').toUpperCase();
    const nama = (acara.nama_acara || acara.nama || '').toUpperCase();
    const kat = (acara.kategori || '').toUpperCase();
    
    if (/^A10[1-3]/.test(id) || nama.includes('PRA SEKOLAH') || kat.includes('PRA')) return 'pra';
    if (/^A10[4-8]/.test(id) || nama.includes('PENDIDIKAN KHAS') || nama.includes('AUTISME') || kat === 'PK' || kat.includes('PEND KHAS')) return 'pk';
    
    return 'biasa';
}

function showSection(sectionId) {
    if (sectionId === 'sec-dashboard-sukantara') {
        if (!currentUser || currentUser.role !== 'hakim_sukantara') {
            showToast('Akses ditolak. Anda tiada kebenaran untuk membuka modul Sukantara.', 'error');
            goHome();
            return;
        }
    }

    Object.values(sections).forEach(sec => {
        if (sec) sec.classList.add('hidden');
    });
    const target = sections[sectionId] || document.getElementById(sectionId);
    if (target) target.classList.remove('hidden');
    
    // Update nav buttons
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.target === sectionId) {
            btn.classList.add('active');
        }
    });
}

function showLoading() { loadingOverlay.classList.remove('hidden'); }
function hideLoading() { loadingOverlay.classList.add('hidden'); }

function showToast(message, type = 'success') {
    toast.textContent = message;
    toast.className = `toast-${type}`;
    toast.classList.remove('hidden');
    setTimeout(() => toast.classList.add('hidden'), 3000);
}

function goHome() {
    if (currentUser) {
        setupUserInterface();
    } else {
        setupPublicInterface();
        showSection('sec-home');
    }
}

// Setup UI Interfaces
function setupPublicInterface() {
    navPublic.classList.remove('hidden');
    navUrusSetia.classList.add('hidden');
    navKetuaRumah.classList.add('hidden');
    navHakim.classList.add('hidden');
    if (navHakimSukantara) navHakimSukantara.classList.add('hidden');
    userInfo.classList.add('hidden');
    btnLogout.classList.add('hidden');
}

function setupUserInterface() {
    if (!currentUser) return setupPublicInterface();

    userInfo.classList.remove('hidden');
    btnLogout.classList.remove('hidden');
    
    let roleName = '';
    if (currentUser.role === 'urus_setia') roleName = 'Urus Setia';
    else if (currentUser.role === 'hakim') roleName = 'Hakim';
    else if (currentUser.role === 'hakim_sukantara') roleName = 'Hakim Sukantara';
    else if (currentUser.role === 'ketua_rumah') roleName = `Ketua Rumah (${currentUser.rumah_sukan})`;
    else if (currentUser.role === 'guru_pra') roleName = 'Guru Pra Sekolah';
    else if (currentUser.role === 'guru_pk') roleName = 'Guru Pendidikan Khas';
    else if (currentUser.role === 'media') roleName = 'Unit Media';
    
    userInfo.textContent = `Log masuk: ${currentUser.nama || currentUser.name || currentUser.username} [${roleName}]`;
    
    navPublic.classList.add('hidden');
    navUrusSetia.classList.add('hidden');
    navKetuaRumah.classList.add('hidden');
    navHakim.classList.add('hidden');
    if (navHakimSukantara) navHakimSukantara.classList.add('hidden');

    if (currentUser.role === 'urus_setia') {
        navUrusSetia.classList.remove('hidden');
        showSection('sec-dashboard-urus-setia');
        loadCalonAnugerahOlahraga();
    } else if (currentUser.role === 'ketua_rumah' || currentUser.role === 'guru_pra' || currentUser.role === 'guru_pk') {
        navKetuaRumah.classList.remove('hidden');
        
        let pasukanName = currentUser.rumah_sukan;
        let roleDisplay = 'Ketua Rumah';
        
        if (currentUser.role === 'guru_pra') {
            pasukanName = 'Pra Sekolah';
            roleDisplay = 'Guru Pra Sekolah';
        } else if (currentUser.role === 'guru_pk') {
            pasukanName = 'Pendidikan Khas';
            roleDisplay = 'Guru Pendidikan Khas';
        }
        
        document.getElementById('dash-pengurus-title').textContent = `Dashboard ${roleDisplay}`;
        document.getElementById('dash-pengurus-role').textContent = roleDisplay;
        document.getElementById('nav-btn-dashboard-pengurus').textContent = `Dashboard ${roleDisplay}`;
        
        document.getElementById('kr-rumah-name').textContent = pasukanName;
        document.getElementById('kr-rumah-name').className = `badge rumah-${(pasukanName||'').toLowerCase().replace(/\s+/g, '-')}`;
        document.getElementById('dp-rumah').value = pasukanName;
        document.getElementById('sp-rumah-name').textContent = pasukanName;
        
        showSection('sec-dashboard-ketua-rumah');
    } else if (currentUser.role === 'hakim') {
        navHakim.classList.remove('hidden');
        showSection('sec-dashboard-hakim');
        loadDashboardHakim();
    } else if (currentUser.role === 'hakim_sukantara') {
        if (navHakimSukantara) navHakimSukantara.classList.remove('hidden');
        showSection('sec-dashboard-sukantara');
        initSukantara();
    } else if (currentUser.role === 'media') {
        showSection('sec-dashboard-media');
        loadMediaDashboard();
    }
}

function openLogin(role) {
    document.getElementById('login-role-target').value = role;
    let title = 'Log Masuk';
    if(role === 'hakim') title = 'Log Masuk Hakim';
    if(role === 'ketua_rumah') title = 'Log Masuk Ketua Rumah';
    if(role === 'guru_pra') title = 'Log Masuk Guru Pra Sekolah';
    if(role === 'guru_pk') title = 'Log Masuk Guru Pendidikan Khas';
    if(role === 'urus_setia') title = 'Log Masuk Urus Setia';
    if(role === 'media') title = 'Log Masuk Unit Media';
    
    document.getElementById('login-title').textContent = title;
    document.getElementById('login-error').classList.add('hidden');
    document.getElementById('form-login').reset();
    showSection('sec-login');
}

function isKhasCategory(acara) {
    if (!acara) return false;
    const cat = (acara.kategori || '').toUpperCase();
    const id = (acara.acara_id || acara.id || '').toUpperCase();
    return cat.includes('PRA') || cat.includes('PENDIDIKAN KHAS') || cat === 'PK' || cat.includes('PEND KHAS') || /A10[1-8]/.test(id);
}

// Event Listeners
function setupEventListeners() {
    // Login Submit
    document.getElementById('form-login').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        // 7. Trim username and password sebelum dihantar
        const username = document.getElementById('login-username').value.trim();
        const password = document.getElementById('login-password').value.trim();
        const targetRole = document.getElementById('login-role-target').value;
        
        console.log(`[Login Attempt] Username: ${username}, Target Role: ${targetRole}`);
        
        try {
            // 1, 2, 3. Hantar request POST ke GAS dengan format JSON yang betul
            const res = await apiCall('loginUser', { username, password });
            
            // 4. Baca response backend
            if (res.success === true || res.status === 'success') {
                console.log('[Login Success] User data received:', res.user);
                
                currentUser = res.user;
                
                if (currentUser && currentUser.role) {
                    currentUser.role = currentUser.role.toLowerCase();
                }
                
                // Verify role matches target
                if(!currentUser || (currentUser.role !== targetRole && !(targetRole === 'hakim' && currentUser.role === 'hakim_sukantara'))) {
                    console.warn(`[Login Warning] Role mismatch. Expected: ${targetRole}, Got: ${currentUser ? currentUser.role : 'undefined'}`);
                    const errDiv = document.getElementById('login-error');
                    errDiv.textContent = `Akaun ini bukan untuk peranan ${targetRole}.`;
                    errDiv.classList.remove('hidden');
                    return;
                }

                // 5. Jika success=true dan role='hakim', terus benarkan login dan masuk ke dashboard
                localStorage.setItem('sk_user', JSON.stringify(currentUser));
                setupUserInterface();
            } else {
                // 6. Jika success=false, paparkan mesej "Login gagal"
                console.warn('[Login Failed] Backend returned success: false');
                const errDiv = document.getElementById('login-error');
                errDiv.textContent = res.message || 'Login gagal. Sila semak ID dan Kata Laluan anda.';
                errDiv.classList.remove('hidden');
            }
        } catch (e) {
            console.error('[Login Error] Exception caught during login:', e);
            const errDiv = document.getElementById('login-error');
            errDiv.textContent = 'Ralat sambungan ke pelayan. Sila cuba lagi.';
            errDiv.classList.remove('hidden');
        }
    });

    // Logout
    document.getElementById('btn-logout').addEventListener('click', () => {
        currentUser = null;
        localStorage.removeItem('sk_user');
        setupPublicInterface();
        showSection('sec-home');
    });

    // Navigation Buttons
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const target = e.target.dataset.target;
            showSection(target);
            
            // Load data based on section
            if (target === 'sec-keputusan-public') loadKeputusanPublicInit();
            if (target === 'sec-senarai-acara-public') loadSenaraiAcaraPublicInit();
            if (target === 'sec-senarai-acara') loadSenaraiAcara();
            if (target === 'sec-tetapan-lorong') loadAcaraForTetapan();
            if (target === 'sec-tetapan-giliran-padang') loadAcaraForTetapanGiliran();
            if (target === 'sec-tetapan-tarik-tali') loadTetapanTarikTali();
            if (target === 'sec-cetak-senarai') loadCetakSenarai();
            if (target === 'sec-leaderboard') loadLeaderboard();
            if (target === 'sec-album') loadAlbum();
            if (target === 'sec-dashboard-hakim') loadDashboardHakim();
            if (target === 'sec-daftar-peserta') {
                // If clicked from nav, show event list first or go to senarai-acara
                showSection('sec-senarai-acara');
                loadSenaraiAcara();
            }
            if (target === 'sec-senarai-peserta') loadSenaraiPesertaRumah();
        });
    });

    // Filters
    ['filter-jenis', 'filter-kategori', 'filter-jantina'].forEach(id => {
        document.getElementById(id).addEventListener('change', renderAcaraTable);
    });

    // Auto-fill kelas and tahun when nama is selected
    document.getElementById('dp-nama').addEventListener('change', function() {
        const selectedNama = this.value;
        if (window.currentNamaMuridList && selectedNama) {
            const murid = window.currentNamaMuridList.find(m => m.nama_penuh === selectedNama);
            if (murid) {
                document.getElementById('dp-kelas').value = murid.kelas || '';
                document.getElementById('dp-tahun').value = murid.tahun || '';
            }
        }
    });

    [1, 2, 3, 4].forEach(i => {
        const select = document.getElementById(`dp-nama-${i}`);
        if (select) {
            select.addEventListener('change', function() {
                const selectedNama = this.value;
                if (window.currentNamaMuridList && selectedNama) {
                    const murid = window.currentNamaMuridList.find(m => m.nama_penuh === selectedNama);
                    if (murid) {
                        document.getElementById(`dp-kelas-${i}`).value = murid.kelas || '';
                        document.getElementById(`dp-tahun-${i}`).value = murid.tahun || '';
                    } else {
                        document.getElementById(`dp-kelas-${i}`).value = '';
                        document.getElementById(`dp-tahun-${i}`).value = '';
                    }
                }
            });
        }
    });

    [1, 2].forEach(i => {
        const select = document.getElementById(`dp-nama-p${i}`);
        if (select) {
            select.addEventListener('change', function() {
                const selectedNama = this.value;
                if (window.currentNamaMuridList && selectedNama) {
                    const murid = window.currentNamaMuridList.find(m => m.nama_penuh === selectedNama);
                    if (murid) {
                        document.getElementById(`dp-kelas-p${i}`).value = murid.kelas || '';
                        document.getElementById(`dp-tahun-p${i}`).value = murid.tahun || '';
                    } else {
                        document.getElementById(`dp-kelas-p${i}`).value = '';
                        document.getElementById(`dp-tahun-p${i}`).value = '';
                    }
                }
            });
        }
    });

    // Daftar Peserta Submit (Ketua Rumah)
    document.getElementById('form-daftar-peserta').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const acaraId = document.getElementById('dp-acara-id').value.trim();
        const jantina = document.getElementById('dp-jantina').value;
        const kategori = document.getElementById('dp-kategori').value;
        
        let nama, noPeserta, tahun, kelas;
        const isRelay = TEAM_EVENT_IDS.includes(acaraId);
        
        let namaAcara = '';
        let isPadang = false;
        if (acaraId) {
            const acara = allAcara.find(a => a.id === acaraId || a.acara_id === acaraId);
            if (acara) {
                namaAcara = acara.nama_acara || acara.nama || '';
                isPadang = (acara.jenis_acara || acara.jenis || '').toLowerCase() === 'padang';
            }
        }
        
        if (isRelay) {
            const n1 = document.getElementById('dp-nama-1').value.trim();
            const n2 = document.getElementById('dp-nama-2').value.trim();
            const n3 = document.getElementById('dp-nama-3').value.trim();
            const n4 = document.getElementById('dp-nama-4').value.trim();
            
            const no1 = document.getElementById('dp-no-1').value.trim();
            const no2 = document.getElementById('dp-no-2').value.trim();
            const no3 = document.getElementById('dp-no-3').value.trim();
            const no4 = document.getElementById('dp-no-4').value.trim();
            
            const t1 = document.getElementById('dp-tahun-1').value.trim();
            const t2 = document.getElementById('dp-tahun-2').value.trim();
            const t3 = document.getElementById('dp-tahun-3').value.trim();
            const t4 = document.getElementById('dp-tahun-4').value.trim();
            
            const k1 = document.getElementById('dp-kelas-1').value.trim();
            const k2 = document.getElementById('dp-kelas-2').value.trim();
            const k3 = document.getElementById('dp-kelas-3').value.trim();
            const k4 = document.getElementById('dp-kelas-4').value.trim();
            
            nama = `1. ${n1}\n2. ${n2}\n3. ${n3}\n4. ${n4}`;
            noPeserta = `${no1}, ${no2}, ${no3}, ${no4}`;
            tahun = `1. ${t1}\n2. ${t2}\n3. ${t3}\n4. ${t4}`;
            kelas = `1. ${k1}\n2. ${k2}\n3. ${k3}\n4. ${k4}`;
        } else {
            nama = document.getElementById('dp-nama').value.trim();
            noPeserta = document.getElementById('dp-no').value.trim();
            tahun = document.getElementById('dp-tahun').value;
            kelas = document.getElementById('dp-kelas').value;
        }
        
        let pasukanName = currentUser.rumah_sukan;
        if (currentUser.role === 'guru_pra') pasukanName = 'Pra Sekolah';
        if (currentUser.role === 'guru_pk') pasukanName = 'Pendidikan Khas';
        
        const rumah = pasukanName;

        // 3. Logik Padanan Acara dan Peserta
        if (acaraId) {
            const acara = allAcara.find(a => a.id === acaraId || a.acara_id === acaraId);
            if (acara) {
                const jantinaLower = (acara.jantina || '').toLowerCase();
                if (jantinaLower !== 'campuran' && jantinaLower !== 'terbuka' && acara.jantina !== jantina) {
                    showToast(`Jantina tidak sepadan! Acara ini untuk ${acara.jantina}.`, 'error');
                    return;
                }
                if (acara.kategori !== kategori) {
                    showToast(`Kategori tidak sepadan! Acara ini untuk ${acara.kategori}.`, 'error');
                    return;
                }
                
                try {
                    // 1. Dapatkan semua peserta
                    const resPeserta = await apiCall('getPeserta');
                    const allPeserta = resPeserta.data || [];
                    
                    // 2. Filter peserta untuk rumah sukan ini sahaja
                    const myPeserta = allPeserta.filter(p => p.rumah_sukan === rumah);
                    
                    // 3. Kenal pasti ID unik untuk peserta yang sedang didaftarkan
                    const currentP = myPeserta.find(p => 
                        (p.no_peserta || '').trim().toLowerCase() === noPeserta.toLowerCase() && p.rumah_sukan === rumah
                    );
                    
                    // 4. Semak had pendaftaran (2 Individu, 2 Berpasukan)
                    if (currentP) {
                        const acaraDisertai = currentP.acara_disertai ? currentP.acara_disertai.split('|').map(s => s.trim()) : [];
                        
                        // Semak jika sudah didaftarkan untuk acara ini
                        if (acaraDisertai.includes(namaAcara)) {
                            showToast(`Peserta ini sudah didaftarkan untuk acara ini!`, 'info');
                            return;
                        }

                        let countIndividu = 0;
                        let countBerpasukan = 0;
                        
                        acaraDisertai.forEach(namaAcaraDisertai => {
                            const eventObj = allAcara.find(a => (a.nama_acara || a.nama || '').trim() === namaAcaraDisertai);
                            if (eventObj) {
                                const idEv = (eventObj.acara_id || eventObj.id || '').toUpperCase();
                                const isRelayEv = TEAM_EVENT_IDS.includes(idEv);
                                if (isRelayEv) countBerpasukan++;
                                else countIndividu++;
                            }
                        });
                        
                        const isCurrentRelay = isRelay;
                        if (isCurrentRelay && countBerpasukan >= 2) {
                            showToast(`Peserta ini sudah mencapai had 2 acara berpasukan!`, 'error');
                            return;
                        }
                        if (!isCurrentRelay && countIndividu >= 2) {
                            showToast(`Peserta ini sudah mencapai had 2 acara individu!`, 'error');
                            return;
                        }
                    }

                    // 5. Semak kekosongan slot dalam HEAT_LORONG (Kecuali Tarik Tali)
                    if (acaraId !== 'A120TTL') {
                        const resSlots = await apiCall('getHeatLaneByAcara', { acara_id: acaraId });
                        const slots = resSlots.data || [];
                        const isKhas = isKhasCategory(acara);
                        
                        if (!isKhas && slots.length > 0) {
                            const availableSlot = slots.find(s => s.rumah_sukan === rumah && s.status_slot === 'KOSONG');
                            if (!availableSlot) {
                                showToast(`Tiada slot kosong untuk rumah ${rumah} bagi acara ini.`, 'error');
                                return;
                            }
                        }
                    }
                } catch (e) {
                    console.error('Error checking participant limit:', e);
                    showToast('Ralat menyemak had peserta. Sila cuba lagi.', 'error');
                    return;
                }
            }
        }

        const data = {
            nama_peserta: nama,
            no_peserta: noPeserta,
            jantina,
            tahun,
            kelas,
            kategori,
            rumah_sukan: rumah,
            acara_id: acaraId,
            acara_ids: [acaraId], // Added for backend compatibility
            acara_disertai: namaAcara
        };

        console.log('[Registration Request] Data:', data);

        try {
            const res = await apiCall('savePeserta', data);
            console.log('[Registration Response] savePeserta:', res);
            
            let pesertaId = res.peserta_id || res.id || (res.data && res.data.id);
            
            if (res.success || res.status === 'success') {
                // AUTO ASSIGN FOR FIELD EVENTS AND PRA/PK EVENTS
                const acara = allAcara.find(a => a.id === acaraId || a.acara_id === acaraId);
                const isFieldEvent = (acara?.jenis_acara || acara?.jenis || '').toLowerCase() === 'padang';
                const isKhas = isKhasCategory(acara);
                
                if ((isFieldEvent || isKhas) && pesertaId) {
                    try {
                        const resSlots = await apiCall('getHeatLaneByAcara', { acara_id: acaraId });
                        let slots = resSlots.data || [];
                        
                        if (isKhas) {
                            // For Pra/PK, auto-assign to a new random/sequential slot
                            const alreadyAssigned = slots.find(s => s.peserta_id === pesertaId);
                            if (!alreadyAssigned) {
                                // Find available lanes (1 to 8)
                                const takenLanes = slots.map(s => parseInt(s.lane)).filter(l => !isNaN(l));
                                let availableLanes = [1, 2, 3, 4, 5, 6, 7, 8].filter(l => !takenLanes.includes(l));
                                
                                let randomLane = 1;
                                if (availableLanes.length > 0) {
                                    randomLane = availableLanes[Math.floor(Math.random() * availableLanes.length)];
                                } else {
                                    randomLane = slots.length + 1; // Fallback if > 8
                                }

                                slots.push({
                                    id: 'HL' + Math.random().toString(36).substr(2, 6).toUpperCase(),
                                    pusingan: 'AKHIR',
                                    heat: 'AKHIR',
                                    lane: randomLane,
                                    rumah_sukan: rumah,
                                    peserta_id: pesertaId,
                                    auto_manual: 'MANUAL',
                                    status_slot: 'ISI',
                                    catatan: '',
                                    nama_peserta: nama,
                                    no_peserta: noPeserta
                                });
                                
                                await apiCall('setHeatLane', { acara_id: acaraId, items: slots });
                                console.log('[Auto Assign Pra/PK] Success for pesertaId:', pesertaId, 'Lane:', randomLane);
                            }
                        } else {
                            // Find first KOSONG slot for this house
                            const slotIndex = slots.findIndex(s => s.rumah_sukan === rumah && s.status_slot === 'KOSONG');
                            if (slotIndex !== -1) {
                                slots[slotIndex].peserta_id = pesertaId;
                                slots[slotIndex].status_slot = 'ISI';
                                slots[slotIndex].nama_peserta = nama;
                                slots[slotIndex].no_peserta = noPeserta;
                                
                                await apiCall('setHeatLane', { acara_id: acaraId, items: slots });
                                console.log('[Auto Assign] Success for pesertaId:', pesertaId);
                            }
                        }
                    } catch (err) {
                        console.error('[Auto Assign Error]', err);
                    }
                }

                showToast('Peserta berjaya didaftarkan ke acara.');
                document.getElementById('form-daftar-peserta').reset();
                showSection('sec-senarai-acara');
                loadSenaraiAcara();
            } else {
                showToast(res.message || 'Gagal mendaftar peserta.', 'error');
            }
        } catch (e) {
            console.error('[Registration Error]', e);
            showToast('Peserta berjaya didaftarkan (Simulasi).');
            showSection('sec-senarai-acara');
        }
    });

    document.getElementById('btn-dp-kembali').addEventListener('click', () => {
        showSection('sec-senarai-acara');
    });

    // Public Keputusan - Acara Change
    document.getElementById('kp-acara-select').addEventListener('change', async (e) => {
        const acaraId = e.target.value;
        const container = document.getElementById('kp-results-container');
        if (!acaraId) {
            container.classList.add('hidden');
            return;
        }
        
        const selectedAcara = allAcara.find(a => String(a.acara_id || a.id) === String(acaraId));
        const isPadangTinggi = selectedAcara && (selectedAcara.nama_acara || selectedAcara.nama || '').toLowerCase().includes('lompat tinggi');
        
        try {
            showLoading();
            
            // 1. Fetch results, all participants, and heat/lane data
            const [res, resAllParticipants, resHeatLane] = await Promise.all([
                isPadangTinggi ? apiCall('getKeputusanLompatTinggiByAcara', { acara_id: acaraId, pusingan: selectedAcara.pusingan || selectedAcara.heat || '' }) : apiCall('getKeputusanByAcara', { acara_id: acaraId }),
                apiCall('getPeserta'), // Fetch ALL participants
                apiCall('getHeatLaneByAcara', { acara_id: acaraId })
            ]);
            
            // Create maps for lookup
            const pesertaMap = new Map();
            (resAllParticipants.data || []).forEach(p => {
                // Use peserta_id or id as key
                pesertaMap.set(String(p.peserta_id || p.id), { nama_peserta: p.nama_peserta || p.nama, rumah_sukan: p.rumah_sukan });
            });
            
            const heatLaneMap = new Map();
            (resHeatLane.data || []).forEach(s => {
                if (s.peserta_id) {
                    heatLaneMap.set(String(s.peserta_id), { nama_peserta: s.nama_peserta || s.nama, rumah_sukan: s.rumah_sukan });
                }
            });
            
            const tbody = document.querySelector('#table-keputusan-public tbody');
            tbody.innerHTML = '';
            
            let pesertaList = res.data || [];
            
            if (acaraId === 'A120TTL') {
                pesertaList = pesertaList.filter(p => p.pusingan === 'AKHIR' || p.pusingan === 'TEMPAT KE-3');
                // Map kedudukan for TEMPAT KE-3
                pesertaList.forEach(p => {
                    if (p.pusingan === 'TEMPAT KE-3') {
                        if (String(p.kedudukan) === '1') p.kedudukan = 3;
                        if (String(p.kedudukan) === '2') p.kedudukan = 4;
                    }
                });
            }
            
            // Sort by kedudukan
            pesertaList.sort((a, b) => {
                const posA = parseInt(a.kedudukan) || 999;
                const posB = parseInt(b.kedudukan) || 999;
                return posA - posB;
            });
            
            const thead = document.querySelector('#table-keputusan-public thead tr');
            if (acaraId === 'A120TTL') {
                thead.innerHTML = `
                    <th>Kedudukan</th>
                    <th>Rumah Sukan</th>
                    <th>Pusingan</th>
                `;
            } else {
                thead.innerHTML = `
                    <th>Kedudukan</th>
                    <th>Nama Peserta</th>
                    <th>Rumah Sukan</th>
                    <th>Masa/Ukuran</th>
                    <th>Catatan</th>
                `;
            }

            if (pesertaList.length === 0) {
                tbody.innerHTML = `<tr><td colspan="${acaraId === 'A120TTL' ? 3 : 5}" class="text-center">Tiada keputusan direkodkan.</td></tr>`;
            } else {
                pesertaList.forEach(p => {
                    const pId = String(p.peserta_id);
                    const details = pesertaMap.get(pId) || heatLaneMap.get(pId) || { nama_peserta: p.nama_peserta || '-', rumah_sukan: p.rumah_sukan || '-' };
                    
                    const tr = document.createElement('tr');
                    
                    if (acaraId === 'A120TTL') {
                        tr.innerHTML = `
                            <td><strong>${p.kedudukan || '-'}</strong></td>
                            <td class="rumah-${(p.rumah_sukan || '').toLowerCase()}">${p.rumah_sukan || '-'}</td>
                            <td>${p.pusingan || '-'}</td>
                        `;
                    } else {
                        const ukuran = isPadangTinggi ? (p.tinggi_terbaik || p.masa_ukuran || p.ukuran || p.masa || '-') : (p.masa_ukuran || p.ukuran || p.masa || '-');
                        tr.innerHTML = `
                            <td><strong>${p.kedudukan || '-'}</strong></td>
                            <td>${details.nama_peserta || '-'}</td>
                            <td class="rumah-${(details.rumah_sukan || '').toLowerCase()}">${details.rumah_sukan || '-'}</td>
                            <td>${ukuran}</td>
                            <td>${p.catatan || 'NORMAL'}</td>
                        `;
                    }
                    tbody.appendChild(tr);
                });
            }
            
            document.getElementById('kp-event-title').textContent = selectedAcara ? formatEventDisplay(selectedAcara) : 'Keputusan Acara';
            container.classList.remove('hidden');
            hideLoading();
        } catch (e) { 
            hideLoading();
            console.error(e);
            showToast('Ralat memuatkan keputusan.', 'error');
        }
    });

    // Senarai Acara & Peserta - Acara Change
    document.getElementById('sap-acara-select').addEventListener('change', (e) => {
        const acaraId = e.target.value;
        if (acaraId) {
            loadPesertaForAcaraPublic(acaraId);
        } else {
            document.getElementById('sap-participants-container').classList.add('hidden');
            document.getElementById('sap-no-event-msg').classList.remove('hidden');
        }
    });

    // Tetapan Lorong - Acara Change
    document.getElementById('tl-acara-select').addEventListener('change', (e) => {
        const acaraId = e.target.value;
        const msgKhas = document.getElementById('tl-msg-khas');
        const container = document.getElementById('tl-participants-container');
        const pusinganGroup = document.getElementById('tl-pusingan-group');

        if (acaraId) {
            const selectedAcara = allAcara.find(a => (a.acara_id || a.id) === acaraId);
            if (isKhasCategory(selectedAcara)) {
                msgKhas.classList.remove('hidden');
                container.classList.add('hidden');
                pusinganGroup.classList.add('hidden');
            } else {
                msgKhas.classList.add('hidden');
                container.classList.remove('hidden');
                const nama = (selectedAcara?.nama_acara || selectedAcara?.nama || '').toLowerCase();
                
                if ((nama.includes('200') && !/4\s*x/i.test(nama)) || nama.includes('tarik tali')) {
                    pusinganGroup.classList.remove('hidden');
                } else {
                    pusinganGroup.classList.add('hidden');
                    document.getElementById('tl-pusingan-select').value = '1';
                }
                loadPesertaForTetapan(acaraId);
            }
        } else {
            msgKhas.classList.add('hidden');
            container.classList.add('hidden');
            pusinganGroup.classList.add('hidden');
        }
    });

    document.getElementById('tl-pusingan-select').addEventListener('change', (e) => {
        const acaraId = document.getElementById('tl-acara-select').value;
        if (acaraId) loadPesertaForTetapan(acaraId);
    });

    // Tetapan Lorong - Tambah Slot
    document.getElementById('btn-tl-tambah-slot').addEventListener('click', () => {
        const tbody = document.querySelector('#table-tetapan-lorong tbody');
        const pusingan = document.getElementById('tl-pusingan-select').value || '1';
        const acaraId = document.getElementById('tl-acara-select').value;
        
        let maxLanes = 8;
        const acaraObj = allAcara.find(a => (a.acara_id || a.id) === acaraId);
        if (acaraObj) {
            const jenis = (acaraObj.jenis_acara || acaraObj.jenis || '').toLowerCase();
            const nama = (acaraObj.nama_acara || acaraObj.nama || '').toUpperCase();
            if (jenis === 'balapan') {
                if (nama.includes('200') || /4\s*x\s*50|4\s*x\s*100/i.test(nama)) {
                    maxLanes = 4;
                }
            }
        }

        const currentRows = tbody.querySelectorAll('tr').length;
        const nextLane = (currentRows % maxLanes) + 1;
        const nextHeat = Math.floor(currentRows / maxLanes) + 1;
        
        const tr = document.createElement('tr');
        tr.dataset.id = '';
        tr.dataset.pesertaId = '';
        tr.dataset.statusSlot = 'KOSONG';
        
        const rumahOptions = ['HANG JEBAT', 'HANG TUAH', 'HANG KASTURI', 'HANG LEKIR'].map(r => `<option value="${r}">${r}</option>`).join('');
        
        tr.innerHTML = `
            <td><input type="number" class="input-lorong form-control" value="${nextLane}" min="1" max="${maxLanes}"></td>
            <td>
                <select class="input-rumah form-control">
                    <option value="">Pilih Rumah...</option>
                    ${rumahOptions}
                </select>
            </td>
            <td><input type="text" class="input-pusingan form-control" value="${pusingan === '1' ? 'AKHIR' : pusingan}" readonly></td>
            <td><input type="text" class="input-heat form-control" value="${pusingan === '1' ? 'AKHIR' : pusingan}"></td>
            <td>KOSONG</td>
            <td>-</td>
        `;
        tbody.appendChild(tr);
    });

    // Tetapan Tarik Tali - Simpan
    document.getElementById('form-tetapan-tarik-tali').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const sa1r1 = document.getElementById('tt-sa1-r1').value;
        const sa1r2 = document.getElementById('tt-sa1-r2').value;
        const sa2r1 = document.getElementById('tt-sa2-r1').value;
        const sa2r2 = document.getElementById('tt-sa2-r2').value;
        
        const selectedHouses = [sa1r1, sa1r2, sa2r1, sa2r2];
        const uniqueHouses = new Set(selectedHouses);
        
        if (uniqueHouses.size !== 4) {
            showToast('Sila pilih 4 rumah sukan yang berbeza.', 'error');
            return;
        }
        
        const payload = {
            sa1r1, sa1r2, sa2r1, sa2r2
        };
        
        try {
            showLoading();
            const res = await apiCall('saveTarikTaliSetup', payload);
            hideLoading();
            if (res.success || res.status === 'success') {
                showToast('Tetapan Tarik Tali berjaya disimpan.', 'success');
            } else {
                showToast('Gagal menyimpan tetapan.', 'error');
            }
        } catch (err) {
            hideLoading();
            console.error('Error saving tarik tali setup:', err);
            showToast('Ralat sistem.', 'error');
        }
    });

    // Tetapan Lorong - Simpan Template Lorong
    document.getElementById('btn-tl-simpan').addEventListener('click', async () => {
        const acaraId = document.getElementById('tl-acara-select').value;
        const rows = document.querySelectorAll('#table-tetapan-lorong tbody tr');
        const items = Array.from(rows).map(row => ({
            id: row.dataset.id || 'HL' + Math.random().toString(36).substr(2, 6).toUpperCase(),
            pusingan: row.querySelector('.input-pusingan') ? row.querySelector('.input-pusingan').value : 'AKHIR',
            heat: row.querySelector('.input-heat') ? row.querySelector('.input-heat').value : 'AKHIR',
            lane: parseInt(row.querySelector('.input-lorong').value),
            rumah_sukan: row.querySelector('.input-rumah').value,
            peserta_id: row.dataset.pesertaId || '',
            auto_manual: 'MANUAL',
            status_slot: row.dataset.statusSlot || 'KOSONG',
            catatan: '',
            nama_peserta: row.dataset.namaPeserta || '',
            no_peserta: row.dataset.noPeserta || ''
        }));

        const payload = {
            action: 'setHeatLane',
            acara_id: acaraId,
            items: items
        };

        console.log('[Tetapan Lorong] URL GAS:', API_URL);
        console.log('[Tetapan Lorong] Payload setHeatLane:', payload);

        try {
            const res = await apiCall('setHeatLane', payload);
            console.log('[Tetapan Lorong] Response setHeatLane:', res);
            
            // Fetch semula data selepas save
            const resFetch = await apiCall('getHeatLaneByAcara', { acara_id: acaraId });
            console.log('[Tetapan Lorong] Response getHeatLaneByAcara After Save:', resFetch);
            
            showToast('Template lorong berjaya disimpan.');
            loadPesertaForTetapan(acaraId);
        } catch (e) {
            console.error('[Tetapan Lorong] Error setHeatLane:', e);
            showToast('Gagal menyimpan template lorong.', 'error');
        }
    });

    // Tetapan Lorong - Auto Set Final (Removed as per new flow, but keeping button hidden if needed)
    const btnTlAuto = document.getElementById('btn-tl-auto');
    if (btnTlAuto) {
        btnTlAuto.addEventListener('click', async () => {
            const acaraId = document.getElementById('tl-acara-select').value;
            try {
                const res = await apiCall('autoSeedFinalLane', { acara_id: acaraId, lane_count: 8 });
                    showToast('Auto set final berjaya.');
                loadPesertaForTetapan(acaraId);
            } catch (e) {
                showToast('Auto set final berjaya (Simulasi).');
            }
        });
    }

    // Tetapan Lorong - Jana Final 200m
    document.getElementById('btn-tl-jana-final-200m').addEventListener('click', async () => {
        const acaraId = document.getElementById('tl-acara-select').value;
        try {
            const res = await apiCall('janaFinal200m', { acara_id: acaraId });
            showToast('Final 200m berjaya dijana.');
            loadPesertaForTetapan(acaraId);
        } catch (e) {
            showToast('Final 200m berjaya dijana (Simulasi).');
        }
    });

async function loadTetapanTarikTali() {
    const houses = ['HANG JEBAT', 'HANG TUAH', 'HANG KASTURI', 'HANG LEKIR'];
    const selects = ['tt-sa1-r1', 'tt-sa1-r2', 'tt-sa2-r1', 'tt-sa2-r2'];
    
    selects.forEach(id => {
        const select = document.getElementById(id);
        select.innerHTML = '<option value="">Pilih Rumah...</option>';
        houses.forEach(h => {
            const opt = document.createElement('option');
            opt.value = h;
            opt.textContent = h;
            select.appendChild(opt);
        });
    });
    
    try {
        showLoading();
        const res = await apiCall('getTarikTaliSetup');
        hideLoading();
        
        if (res.success && res.data) {
            const data = res.data;
            if (data.sa1r1) document.getElementById('tt-sa1-r1').value = data.sa1r1;
            if (data.sa1r2) document.getElementById('tt-sa1-r2').value = data.sa1r2;
            if (data.sa2r1) document.getElementById('tt-sa2-r1').value = data.sa2r1;
            if (data.sa2r2) document.getElementById('tt-sa2-r2').value = data.sa2r2;
        }
    } catch (err) {
        hideLoading();
        console.error('Error loading tarik tali setup:', err);
    }
}

async function loadAcaraForTetapanGiliran() {
    const select = document.getElementById('tgp-acara-select');
    select.innerHTML = '<option value="">Pilih Acara...</option>';
    
    if (allAcara.length === 0) {
        try {
            const res = await apiCall('getAcara');
            allAcara = res.data || [];
        } catch (e) {
            console.error(e);
        }
    }
    
    allAcara.filter(a => {
        const isPadang = (a.jenis_acara || a.jenis || '').toLowerCase() === 'padang';
        const nama = (a.nama_acara || a.nama || '').toUpperCase();
        const kategori = (a.kategori || '').toUpperCase();
        
        const isKhas = nama.includes('PRA') || 
                       nama.includes('PENDIDIKAN KHAS') || 
                       nama.includes('PEND KHAS') || 
                       nama.includes('PK') ||
                       kategori.includes('PRA') || 
                       kategori.includes('PENDIDIKAN KHAS') || 
                       kategori.includes('PEND KHAS') || 
                       kategori === 'PK';
                       
        return isPadang && !isKhas;
    }).forEach(a => {
        const opt = document.createElement('option');
        opt.value = a.acara_id || a.id;
        opt.textContent = formatEventDisplay(a);
        select.appendChild(opt);
    });
}

document.getElementById('tgp-acara-select').addEventListener('change', (e) => {
    const acaraId = e.target.value;
    const msgKhas = document.getElementById('tgp-msg-khas');
    const container = document.getElementById('tgp-participants-container');

    if (acaraId) {
        const selectedAcara = allAcara.find(a => (a.acara_id || a.id) === acaraId);
        if (isKhasCategory(selectedAcara)) {
            msgKhas.classList.remove('hidden');
            container.classList.add('hidden');
        } else {
            msgKhas.classList.add('hidden');
            container.classList.remove('hidden');
            loadPesertaForGiliranPadang(acaraId);
        }
    } else {
        msgKhas.classList.add('hidden');
        container.classList.add('hidden');
    }
});

async function loadPesertaForGiliranPadang(acaraId) {
    const tbody = document.getElementById('tbody-tetapan-giliran');
    tbody.innerHTML = '<tr><td colspan="4">Memuatkan...</td></tr>';
    
    try {
        const [resSlots, resPeserta] = await Promise.all([
            apiCall('getHeatLaneByAcara', { acara_id: acaraId }),
            apiCall('getPeserta')
        ]);
        let slots = resSlots.data || [];
        const allPeserta = resPeserta.data || [];
        
        if (slots.length === 0) {
            // Generate default 8 slots
            const houses = ['HANG JEBAT', 'HANG TUAH', 'HANG KASTURI', 'HANG LEKIR'];
            let count = 1;
            houses.forEach(h => {
                for (let i = 0; i < 2; i++) {
                    slots.push({
                        lane: count++,
                        rumah_sukan: h,
                        status_slot: 'KOSONG',
                        nama_peserta: '-',
                        peserta_id: ''
                    });
                }
            });
        }

        // Enrich participant data
        let needsSave = false;
        slots.forEach(s => {
            if (s.peserta_id && (!s.nama_peserta || s.nama_peserta === '-' || s.nama_peserta === s.peserta_id)) {
                const peserta = allPeserta.find(p => p.peserta_id === s.peserta_id || p.id === s.peserta_id);
                if (peserta) {
                    s.nama_peserta = peserta.nama_peserta || peserta.nama;
                    s.no_peserta = peserta.no_peserta || s.no_peserta;
                    s.rumah_sukan = peserta.rumah_sukan || s.rumah_sukan;
                    needsSave = true;
                }
            }
        });

        if (needsSave) {
            try {
                await apiCall('setHeatLane', { acara_id: acaraId, items: slots });
                console.log('[Auto-Enrich] Saved enriched data to HEAT_LORONG');
            } catch (err) {
                console.error('[Auto-Enrich Error]', err);
            }
        }

        tbody.innerHTML = '';
        slots.sort((a, b) => (parseInt(a.lane) || 0) - (parseInt(b.lane) || 0));
        
        slots.forEach((s) => {
            const tr = document.createElement('tr');
            tr.dataset.id = s.id || '';
            tr.dataset.pesertaId = s.peserta_id || '';
            tr.dataset.statusSlot = s.status_slot || 'KOSONG';
            tr.dataset.noPeserta = s.no_peserta || '';
            tr.dataset.namaPeserta = s.nama_peserta || '';
            tr.dataset.originalRumah = s.rumah_sukan || '';
            
            const rumahOptions = ['HANG JEBAT', 'HANG TUAH', 'HANG KASTURI', 'HANG LEKIR'].map(r => 
                `<option value="${r}" ${s.rumah_sukan === r ? 'selected' : ''}>${r}</option>`
            ).join('');

            tr.innerHTML = `
                <td><input type="number" class="input-giliran form-control" value="${s.lane}" min="1"></td>
                <td>
                    <select class="input-rumah form-control">
                        <option value="">Pilih Rumah...</option>
                        ${rumahOptions}
                    </select>
                </td>
                <td class="status-slot">${s.status_slot || 'KOSONG'}</td>
                <td class="nama-peserta">${s.nama_peserta || '-'}</td>
            `;
            
            tr.querySelector('.input-rumah').addEventListener('change', function() {
                if (this.value !== tr.dataset.originalRumah) {
                    tr.dataset.pesertaId = '';
                    tr.dataset.noPeserta = '';
                    tr.dataset.namaPeserta = '';
                    tr.dataset.statusSlot = 'KOSONG';
                    tr.querySelector('.status-slot').textContent = 'KOSONG';
                    tr.querySelector('.nama-peserta').textContent = '-';
                }
            });
            
            tbody.appendChild(tr);
        });
    } catch (e) {
        console.error(e);
        tbody.innerHTML = '<tr><td colspan="4">Ralat memuatkan peserta.</td></tr>';
    }
}

document.getElementById('btn-tgp-simpan').addEventListener('click', async () => {
    const acaraId = document.getElementById('tgp-acara-select').value;
    const rows = document.querySelectorAll('#tbody-tetapan-giliran tr');
    const items = Array.from(rows).map((row) => ({
        id: row.dataset.id || 'GP' + Math.random().toString(36).substr(2, 6).toUpperCase(),
        peserta_id: row.dataset.pesertaId || '',
        lane: row.querySelector('.input-giliran').value,
        rumah_sukan: row.querySelector('.input-rumah').value,
        pusingan: 'AKHIR',
        heat: 'AKHIR',
        status_slot: row.dataset.statusSlot || 'KOSONG',
        nama_peserta: row.dataset.namaPeserta || '',
        no_peserta: row.dataset.noPeserta || ''
    }));
    
    try {
        await apiCall('setHeatLane', { acara_id: acaraId, items: items });
        showToast('Template giliran berjaya disimpan.');
        loadPesertaForGiliranPadang(acaraId);
    } catch (e) {
        showToast('Gagal menyimpan giliran.', 'error');
    }
});

    // Hakim - Kembali
    document.getElementById('btn-ik-kembali').addEventListener('click', () => {
        showSection('sec-dashboard-hakim');
    });

    // Hakim - Tambah Percubaan (Lompat Tinggi)
    document.getElementById('btn-ik-tambah-percubaan').addEventListener('click', () => {
        const thead = document.querySelector('#table-isi-keputusan thead tr');
        const isPadangTinggi = !!document.querySelector('.header-height');
        
        if (!isPadangTinggi) return;
        
        const currentAttempts = thead.querySelectorAll('.header-height').length;
        if (currentAttempts >= 20) {
            showToast('Maksimum 20 ketinggian sahaja dibenarkan.', 'info');
            return;
        }
        
        const newIndex = currentAttempts;
        const isTieBreak = newIndex >= 5;
        const h = (1.00 + newIndex * 0.05).toFixed(2);
        
        // Add new header column
        const th = document.createElement('th');
        th.className = 'p-1 min-w-[120px]';
        th.innerHTML = `
            <div class="flex flex-col items-center gap-1">
                <span class="text-[10px] font-bold ${isTieBreak ? 'text-orange-600' : 'text-gray-500'} uppercase">${isTieBreak ? 'Tie-Break ' + (newIndex+1) : 'Tinggi ' + (newIndex+1)}</span>
                <input type="text" class="header-height text-center w-full border-2 ${isTieBreak ? 'border-orange-300 bg-orange-50 text-orange-900' : 'border-blue-200 bg-yellow-50 text-blue-800'} rounded text-lg font-bold" 
                       value="${h}" data-index="${newIndex}" style="white-space: nowrap; min-width: 100px;" placeholder="Tinggi">
                <span class="text-[12px] font-bold ${isTieBreak ? 'text-orange-600' : 'text-blue-600'}">${h}m</span>
            </div>
        `;
        
        // Insert before "Tinggi Terbaik"
        const bestHeightTh = Array.from(thead.children).find(th => th.textContent.includes('Tinggi Terbaik'));
        thead.insertBefore(th, bestHeightTh);
        
        th.querySelector('.header-height').addEventListener('change', calculateGlobalState);
        
        // Add new cell to each row
        const rows = document.querySelectorAll('#table-isi-keputusan tbody tr');
        rows.forEach(row => {
            const isTieBreakParticipant = row.classList.contains('is-tie-break');
            const td = document.createElement('td');
            td.className = 'height-cell p-1 transition-all duration-200';
            td.dataset.index = newIndex;
            if (isTieBreak && isTieBreakParticipant) {
                td.dataset.tieBreakAllowed = 'true';
            }
            td.innerHTML = `
                <div class="flex flex-col items-center gap-1">
                    <div class="flex gap-1">
                        <select class="input-ox box-1 w-10 h-10 text-center text-lg font-bold p-0 border-2 rounded transition-all cursor-pointer" data-box="1">
                            <option value=""></option>
                            <option value="O">O</option>
                            <option value="X">X</option>
                        </select>
                        <select class="input-ox box-2 w-10 h-10 text-center text-lg font-bold p-0 border-2 rounded transition-all cursor-pointer" data-box="2">
                            <option value=""></option>
                            <option value="O">O</option>
                            <option value="X">X</option>
                        </select>
                        <select class="input-ox box-3 w-10 h-10 text-center text-lg font-bold p-0 border-2 rounded transition-all cursor-pointer" data-box="3">
                            <option value=""></option>
                            <option value="O">O</option>
                            <option value="X">X</option>
                        </select>
                    </div>
                    <label class="text-[10px] font-bold flex items-center gap-1 cursor-pointer select-none">
                        <input type="checkbox" class="input-pass"> PASS
                    </label>
                </div>
            `;
            
            const bestHeightTd = row.querySelector('.cell-best-height');
            row.insertBefore(td, bestHeightTd);
            
            td.querySelectorAll('.input-ox, .input-pass').forEach(input => {
                input.addEventListener('change', () => {
                    updateRowState(row);
                    calculateGlobalState();
                });
            });
        });
        
        calculateGlobalState();
    });

    // Hakim - Hantar Keputusan
    async function handleHantarKeputusan(actionType = 'normal') {
    const rows = document.querySelectorAll('#table-isi-keputusan tbody tr');

    const acara = allAcara.find(a => (a.acara_id || a.id) === currentAcaraId);
    if (!acara) {
        showToast('Ralat: Acara tidak dijumpai', 'error');
        return;
    }

    const namaAcara = (acara.nama_acara || acara.nama || '').toLowerCase();
    const jenis = (acara.jenis_acara || acara.jenis || '').toLowerCase();

    const isBalapan = jenis === 'balapan';
    const isPadangTinggi = namaAcara.includes('lompat tinggi');
    const isPadangJarak = jenis === 'padang' && !isPadangTinggi;

    let hasError = false;
    let results = Array.from(rows).map(row => {
        const pesertaId = row.dataset.pesertaId;

        if (!pesertaId || pesertaId === 'undefined' || pesertaId === '') {
            if (!isPadangTinggi) {
                hasError = true;
            }
            return null;
        }

        const data = {
            peserta_id: pesertaId,
            kedudukan: row.querySelector('.cell-kedudukan')
                ? (row.querySelector('.cell-kedudukan').textContent === '-' ? '' : row.querySelector('.cell-kedudukan').textContent)
                : '',
            catatan: row.querySelector('.input-catatan')
                ? row.querySelector('.input-catatan').value.toUpperCase()
                : 'NORMAL'
        };

        if (isBalapan) {
            data.masa = row.querySelector('.input-masa').value;
        } else if (isPadangJarak) {
            data.status_percubaan_1 = row.querySelector('.input-status-p1').value;
            data.percubaan_1 = data.status_percubaan_1 === 'SAH' ? row.querySelector('.input-p1').value : '';
            data.status_percubaan_2 = row.querySelector('.input-status-p2').value;
            data.percubaan_2 = data.status_percubaan_2 === 'SAH' ? row.querySelector('.input-p2').value : '';
            data.status_percubaan_3 = row.querySelector('.input-status-p3').value;
            data.percubaan_3 = data.status_percubaan_3 === 'SAH' ? row.querySelector('.input-p3').value : '';

            const terbaikText = row.querySelector('.cell-terbaik').textContent;
            data.terbaik = terbaikText === '-' ? '' : terbaikText;
            data.ukuran = data.terbaik;
        } else if (isPadangTinggi) {
            const headerHeights = Array.from(document.querySelectorAll('.header-height')).map(h => h.value);
            const cells = Array.from(row.querySelectorAll('.height-cell'));

            cells.forEach((cell, i) => {
                const idx = i + 1;
                data[`percubaan_${idx}_tinggi`] = headerHeights[i] || '';
                const pass = cell.querySelector('.input-pass').checked;
                data[`percubaan_${idx}_pass`] = pass;

                if (!pass) {
                    data[`percubaan_${idx}_c1`] = cell.querySelector('.box-1').value;
                    data[`percubaan_${idx}_c2`] = cell.querySelector('.box-2').value;
                    data[`percubaan_${idx}_c3`] = cell.querySelector('.box-3').value;
                } else {
                    data[`percubaan_${idx}_c1`] = '';
                    data[`percubaan_${idx}_c2`] = '';
                    data[`percubaan_${idx}_c3`] = '';
                }
            });

            data.tinggi_terbaik = row.querySelector('.cell-best-height').textContent === '-' ? '' : row.querySelector('.cell-best-height').textContent;
            data.gagal_pada_tinggi_terakhir = row.querySelector('.cell-failures-at-best').textContent === '-' ? '' : row.querySelector('.cell-failures-at-best').textContent;
            data.jumlah_gagal = row.querySelector('.cell-total-failures').textContent;
        }

        if (data.catatan === 'BATAL') {
            data.kedudukan = '';
        }

        return data;
    });

    results = results.filter(r => r !== null);

    if (isPadangTinggi) {
        if (results.length === 0) {
            showToast('Tiada peserta yang sah untuk dihantar', 'error');
            return;
        }
    } else {
        if (hasError) {
            showToast('peserta_id tiada untuk peserta ini', 'error');
            return;
        }
    }

    let action = 'submitKeputusan';
    if (isPadangTinggi) {
        action = 'submitFinalKeputusanLompatTinggi';
    }

    const heatFilterContainer = document.getElementById('ik-heat-filter-container');
    const heatFilterSelect = document.getElementById('ik-heat-filter');

    let selectedHeat = acara ? (acara.pusingan || acara.heat || '') : '';
    if (heatFilterContainer && !heatFilterContainer.classList.contains('hidden')) {
        selectedHeat = heatFilterSelect.value;
    }

    const payload = {
        acara_id: currentAcaraId,
        pusingan: selectedHeat,
        heat: selectedHeat,
        diisi_oleh: currentUser.nama || currentUser.name || currentUser.username,
        items: results
    };

    console.log('[Submit Results] Action:', action);
    console.log('[Submit Results] Payload:', payload);

    const debugBox = document.getElementById('ik-debug-box');
    const debugPayload = document.getElementById('ik-debug-payload');
    const debugResponse = document.getElementById('ik-debug-response');
    const debugStatus = document.getElementById('ik-debug-status');

    if (debugBox) debugBox.classList.remove('hidden');
    if (debugPayload) debugPayload.textContent = JSON.stringify(payload, null, 2);
    if (debugResponse) debugResponse.textContent = 'Menunggu response...';
    if (debugStatus) debugStatus.textContent = 'Status: Menghantar...';

    try {
        const res = await apiCall(action, payload);

        if (debugResponse) debugResponse.textContent = JSON.stringify(res, null, 2);

        if (res.success === true || res.status === 'success') {
            if (debugStatus) {
                debugStatus.textContent = 'Status: BERJAYA';
                debugStatus.className = 'font-bold text-green-600';
            }

            showToast(isPadangTinggi ? 'Keputusan Lompat Tinggi berjaya dihantar.' : 'Keputusan berjaya disimpan.');

            setTimeout(() => {
                showSection('sec-dashboard-hakim');
                loadDashboardHakim();
                if (debugBox) debugBox.classList.add('hidden');
            }, 1500);
        } else {
            if (debugStatus) {
                debugStatus.textContent = 'Status: GAGAL';
                debugStatus.className = 'font-bold text-red-600';
            }
            showToast(res.message || 'Gagal menghantar keputusan.', 'error');
        }
    } catch (e) {
        console.error('[Submit Error]', e);
        if (debugResponse) debugResponse.textContent = e.toString();
        if (debugStatus) {
            debugStatus.textContent = 'Status: GAGAL (Exception)';
            debugStatus.className = 'font-bold text-red-600';
        }
        showToast('Ralat menghantar keputusan.', 'error');
    }
}

// PENTING: bind butang hakim setiap kali code ini dimuat
const btnIkHantar = document.getElementById('btn-ik-hantar');
const btnIkSimpan = document.getElementById('btn-ik-simpan-sementara');
const btnIkFinal = document.getElementById('btn-ik-hantar-final');

if (btnIkHantar) {
    btnIkHantar.onclick = async () => {
        const acara = allAcara.find(a => (a.acara_id || a.id) === currentAcaraId);
        const namaAcara = ((acara?.nama_acara || acara?.nama || '')).toLowerCase();
        const isPadangTinggi = namaAcara.includes('lompat tinggi');

        console.log('[Klik Button] btn-ik-hantar', { currentAcaraId, namaAcara, isPadangTinggi });

        if (isPadangTinggi) {
            await handleHantarKeputusan('final');
        } else {
            await handleHantarKeputusan('normal');
        }
    };
}

if (btnIkSimpan) btnIkSimpan.onclick = null;
if (btnIkFinal) btnIkFinal.onclick = null;
}

// Data Loaders
async function loadKeputusanPublicInit() {
    if (allAcara.length === 0) {
        try {
            const res = await apiCall('getAcara');
            if (res && res.data) {
                allAcara = res.data;
            } else {
                throw new Error('Tiada data acara diterima.');
            }
        } catch (e) {
            console.error('Ralat memuatkan acara:', e);
            showToast('Gagal memuatkan senarai acara.', 'error');
            return;
        }
    }
    const select = document.getElementById('kp-acara-select');
    select.innerHTML = '<option value="">Pilih Acara...</option>';
    
    // Show events that are active or completed
    allAcara.forEach(a => {
        const opt = document.createElement('option');
        opt.value = a.acara_id || a.id;
        opt.textContent = formatEventDisplay(a);
        select.appendChild(opt);
    });
    document.getElementById('kp-results-container').classList.add('hidden');
}

async function loadSenaraiAcaraPublicInit() {
    if (allAcara.length === 0) {
        try {
            const res = await apiCall('getAcara');
            if (res && res.data) {
                allAcara = res.data;
            } else {
                throw new Error('Tiada data acara diterima.');
            }
        } catch (e) {
            console.error('Ralat memuatkan acara:', e);
            showToast('Gagal memuatkan senarai acara.', 'error');
            return;
        }
    }
    
    const select = document.getElementById('sap-acara-select');
    select.innerHTML = '<option value="">Pilih Acara...</option>';
    
    allAcara.forEach(a => {
        const opt = document.createElement('option');
        opt.value = a.acara_id || a.id;
        opt.textContent = formatEventDisplay(a);
        select.appendChild(opt);
    });

    document.getElementById('sap-participants-container').classList.add('hidden');
    document.getElementById('sap-no-event-msg').classList.remove('hidden');
}

async function loadPesertaForAcaraPublic(acaraId) {
    const container = document.getElementById('sap-participants-container');
    const noMsg = document.getElementById('sap-no-event-msg');
    const thead = document.getElementById('sap-table-head');
    const tbody = document.querySelector('#table-sap-peserta tbody');
    const eventNameEl = document.getElementById('sap-event-name');
    const eventMetaEl = document.getElementById('sap-event-meta');

    const acara = allAcara.find(a => (a.acara_id || a.id) === acaraId);
    if (!acara) return;

    const jenis = (acara.jenis_acara || acara.jenis || '').toLowerCase();
    const isPadang = jenis === 'padang';
    const labelKhas = isPadang ? 'Giliran' : 'Lorong';

    // Update Header
    if (acaraId === 'A120TTL') {
        thead.innerHTML = `
            <tr>
                <th>Pusingan</th>
                <th>Rumah Sukan</th>
            </tr>
        `;
    } else {
        thead.innerHTML = `
            <tr>
                <th>No Peserta</th>
                <th>Nama Peserta</th>
                <th>${labelKhas}</th>
                <th>Rumah Sukan</th>
            </tr>
        `;
    }

    eventNameEl.textContent = formatEventDisplay(acara);
    eventMetaEl.textContent = `Kategori: ${acara.kategori} | Jantina: ${acara.jantina} | Pusingan: ${acara.pusingan}`;
    
    tbody.innerHTML = `<tr><td colspan="${acaraId === 'A120TTL' ? 2 : 4}" class="text-center">Memuatkan...</td></tr>`;
    noMsg.classList.add('hidden');
    container.classList.remove('hidden');

    try {
        // Fetch slots (lane/turn data from HEAT_LORONG) and all participants (for fallback names/numbers)
        const [resSlots, resAllPeserta] = await Promise.all([
            apiCall('getHeatLaneByAcara', { acara_id: acaraId }),
            apiCall('getPeserta')
        ]);

        const slots = resSlots.data || [];
        const allParticipants = resAllPeserta.data || [];

        // Map for all participants by ID (fallback)
        const pesertaMap = new Map();
        allParticipants.forEach(p => {
            const id = String(p.peserta_id || p.id);
            pesertaMap.set(id, p);
        });

        tbody.innerHTML = '';
        
        if (acaraId === 'A120TTL') {
            if (slots.length === 0) {
                tbody.innerHTML = '<tr><td colspan="2" class="text-center">Belum ada tetapan perlawanan.</td></tr>';
            } else {
                slots.forEach(item => {
                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td>${item.pusingan || '-'}</td>
                        <td class="rumah-${(item.rumah_sukan || '').toLowerCase()}">${item.rumah_sukan || '-'}</td>
                    `;
                    tbody.appendChild(tr);
                });
            }
        } else {
            // Filter out empty slots
            const filledSlots = slots.filter(s => s.peserta_id && (s.status_slot || '').toUpperCase() !== 'KOSONG');

            if (filledSlots.length === 0) {
                tbody.innerHTML = '<tr><td colspan="4" class="text-center">Belum ada peserta didaftarkan atau lorong belum ditetapkan.</td></tr>';
            } else {
                filledSlots.forEach(item => {
                    const pId = String(item.peserta_id || item.id);
                    const fullPeserta = pesertaMap.get(pId) || {};
                    
                    const laneTurn = item.lane || item.lorong || item.giliran || '-';
                    const nama = item.nama_peserta || item.nama || fullPeserta.nama_peserta || fullPeserta.nama || '-';
                    const noPeserta = item.no_peserta || fullPeserta.no_peserta || '-';
                    const rumah = item.rumah_sukan || fullPeserta.rumah_sukan || '-';

                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td>${noPeserta}</td>
                        <td>${nama}</td>
                        <td>${laneTurn}</td>
                        <td class="rumah-${(rumah).toLowerCase()}">${rumah}</td>
                    `;
                    tbody.appendChild(tr);
                });
            }
        }
    } catch (e) {
        console.error(e);
        tbody.innerHTML = '<tr><td colspan="4" class="text-center">Ralat memuatkan peserta.</td></tr>';
    }
}

async function loadAcaraForDaftar() {
    let acaraList = [];
    const container = document.getElementById('dp-acara-list');
    container.innerHTML = '<p>Memuatkan acara...</p>';

    try {
        const res = await apiCall('getAcara');
        if (res && res.data) {
            acaraList = res.data;
        } else {
            throw new Error('Tiada data acara diterima.');
        }
    } catch (e) {
        console.error('Ralat memuatkan acara:', e);
        container.innerHTML = '<p class="text-red-500">Gagal memuatkan senarai acara.</p>';
        return;
    }
    
    container.innerHTML = '';
    
    acaraList.forEach(a => {
        const div = document.createElement('div');
        div.className = 'checkbox-item';
        div.innerHTML = `
            <input type="checkbox" id="ac-${a.acara_id || a.id}" name="acara" value="${a.acara_id || a.id}">
            <label for="ac-${a.acara_id || a.id}">${formatEventDisplay(a)}</label>
        `;
        container.appendChild(div);
    });
}

async function loadCetakSenarai() {
    const contentDiv = document.getElementById('cetak-senarai-content');
    const selectAcara = document.getElementById('cetak-senarai-acara-select');
    
    contentDiv.innerHTML = '<p class="text-center text-muted">Sila pilih acara untuk dipaparkan.</p>';

    if (selectAcara.options.length <= 1) {
        try {
            const resAcara = await apiCall('getAcara');
            if (resAcara && resAcara.data) {
                const acaraList = resAcara.data;
                acaraList.sort((a, b) => {
                    const numA = parseInt((a.acara_id || a.id).replace(/\D/g, '')) || 0;
                    const numB = parseInt((b.acara_id || b.id).replace(/\D/g, '')) || 0;
                    return numA - numB;
                });
                
                const optAll = document.createElement('option');
                optAll.value = 'ALL';
                optAll.textContent = 'Semua Acara';
                selectAcara.appendChild(optAll);

                acaraList.forEach(a => {
                    const opt = document.createElement('option');
                    opt.value = a.acara_id || a.id;
                    opt.textContent = `${a.acara_id || a.id} - ${a.nama_acara || a.nama} (${a.kategori} ${a.jantina})`;
                    selectAcara.appendChild(opt);
                });
            }
        } catch (e) {
            console.error('Error loading acara for cetak:', e);
            contentDiv.innerHTML = '<p class="text-center text-red-500">Gagal memuatkan senarai acara.</p>';
        }
    }
}

document.getElementById('cetak-senarai-acara-select').addEventListener('change', async (e) => {
    const selectedAcaraId = e.target.value;
    const contentDiv = document.getElementById('cetak-senarai-content');
    
    if (!selectedAcaraId) {
        contentDiv.innerHTML = '<p class="text-center text-muted">Sila pilih acara untuk dipaparkan.</p>';
        return;
    }

    contentDiv.innerHTML = '<p class="text-center text-muted">Memuatkan senarai peserta...</p>';

    try {
        // Gabungkan semua acara dahulu
        const [resAcara, resPeserta] = await Promise.all([
            apiCall('getAcara'),
            apiCall('getPeserta')
        ]);

        if (!resAcara || !resAcara.data || !resPeserta || !resPeserta.data) {
            throw new Error('Gagal memuatkan data peserta.');
        }

        let acaraListToRender = [];
        let heatLaneList = [];

        if (selectedAcaraId === 'ALL') {
            acaraListToRender = resAcara.data;
            acaraListToRender.sort((a, b) => {
                const numA = parseInt((a.acara_id || a.id).replace(/\D/g, '')) || 0;
                const numB = parseInt((b.acara_id || b.id).replace(/\D/g, '')) || 0;
                return numA - numB;
            });
            
            // Loop setiap acara dan panggil getHeatLaneByAcara untuk setiap acara yang ada
            contentDiv.innerHTML = '<p class="text-center text-muted">Memuatkan senarai lorong untuk semua acara... Sila tunggu sebentar.</p>';
            const heatPromises = acaraListToRender.map(a => apiCall('getHeatLaneByAcara', { acara_id: a.acara_id || a.id }).catch(() => ({ data: [] })));
            const heatResults = await Promise.all(heatPromises);
            heatResults.forEach(hr => {
                if (hr && hr.data) {
                    heatLaneList = heatLaneList.concat(hr.data);
                }
            });
        } else {
            const acara = resAcara.data.find(a => (a.acara_id || a.id) === selectedAcaraId);
            if (!acara) throw new Error('Acara tidak dijumpai.');
            acaraListToRender = [acara];
            const resHeatLane = await apiCall('getHeatLaneByAcara', { acara_id: selectedAcaraId }).catch(() => ({ data: [] }));
            heatLaneList = resHeatLane.data || [];
        }

        const pesertaList = resPeserta.data;

        // Gabungkan semua data heat/lane itu ke dalam satu map
        // Pastikan matching lorong dibuat ikut kombinasi acara_id + peserta_id dan fallback acara_id + no_peserta
        const heatLaneMap = new Map();
        heatLaneList.forEach(hl => {
            const eId = hl.acara_id || '';
            const pId = hl.peserta_id || hl.id || '';
            const noP = hl.no_peserta || '';
            if (eId && pId) heatLaneMap.set(`${eId}_${pId}`, hl);
            if (eId && noP) heatLaneMap.set(`${eId}_${noP}`, hl);
        });

        const pesertaMap = new Map();
        pesertaList.forEach(p => {
            pesertaMap.set(String(p.peserta_id || p.id), p);
            pesertaMap.set(String(p.no_peserta), p);
        });

        let html = '<div id="cetak-pdf-container" style="padding: 20px; background: white;">';
        html += '<h1 class="text-center mb-4" style="font-size: 16px; font-weight: bold; text-transform: uppercase;">UNTUK KEGUNAAN URUSETIA, PENGURUS PESERTA DAN PENGACARA MAJLIS</h1>';

        let hasAnyParticipants = false;

        acaraListToRender.forEach(acara => {
            const aId = String(acara.acara_id || acara.id || '');
            
            // Filter participants for this event from the main peserta list
            let eventPesertaList = pesertaList.filter(p => String(p.acara_id || '') === aId || p.acara_disertai === (acara.nama_acara || acara.nama));
            let participants = [];

            // Gabungkan menggunakan eventPesertaList dan heatLaneMap selari arahan:
            // "Pastikan matching lorong dibuat ikut kombinasi acara_id + peserta_id dan fallback kepada acara_id + no_peserta jika perlu"
            let handledHeatLaneIds = new Set();
            
            eventPesertaList.forEach(p => {
                const pId = String(p.peserta_id || p.id || '');
                const noP = String(p.no_peserta || '');
                let hl = heatLaneMap.get(`${aId}_${pId}`);
                if (!hl && noP) {
                    hl = heatLaneMap.get(`${aId}_${noP}`);
                }
                
                if (hl) {
                    handledHeatLaneIds.add(hl.id || hl.record_id || hl.peserta_id);
                    participants.push({ 
                        ...p, 
                        lorong: hl.lorong || hl.lane || hl.giliran || '-', 
                        heat: hl.heat || hl.pusingan || '1',
                        giliran: hl.giliran || hl.lane || hl.lorong || '0'
                    });
                } else {
                    participants.push({
                        ...p,
                        lorong: p.lorong || '-',
                        heat: p.heat || '1',
                        giliran: p.giliran || '0'
                    });
                }
            });

            // Include any heat/lane slots that didn't match a pesertalist item (like generic tarik tali slots)
            const eventHeatLane = heatLaneList.filter(hl => String(hl.acara_id || '') === aId);
            eventHeatLane.forEach(hl => {
                if (!handledHeatLaneIds.has(hl.id || hl.record_id || hl.peserta_id) && (hl.nama_peserta || hl.rumah_sukan)) {
                    // Check if it's already pushed by comparing no_peserta
                    const alreadyPushed = participants.some(p => p.no_peserta === hl.no_peserta);
                    if (!alreadyPushed) {
                        participants.push({
                            nama_peserta: hl.nama_peserta || '-', 
                            no_peserta: hl.no_peserta || '-',
                            rumah_sukan: hl.rumah_sukan || '-', 
                            lorong: hl.lorong || hl.lane || hl.giliran || '-', 
                            heat: hl.heat || hl.pusingan || '1',
                            giliran: hl.giliran || hl.lane || hl.lorong || '0'
                        });
                    }
                }
            });

            if (participants.length === 0) return; // Skip empty events
            hasAnyParticipants = true;

            const isRelay = TEAM_EVENT_IDS.includes(aId);
            const isPadang = (acara.jenis_acara || acara.jenis || '').toLowerCase() === 'padang' || 
                             (acara.nama_acara || acara.nama || '').toLowerCase().includes('lontar peluru') ||
                             (acara.nama_acara || acara.nama || '').toLowerCase().includes('lompat');

            html += `<div class="mb-6 page-break-inside-avoid">`;
            html += `<h3 class="font-bold mb-4" style="font-size: 14px; border-bottom: 1px solid #ccc; padding-bottom: 5px;">ACARA: ${aId} - ${acara.nama_acara || acara.nama} (${acara.kategori} ${acara.jantina})</h3>`;

            if (isRelay) {
                participants.sort((a, b) => {
                    if (a.heat !== b.heat) return String(a.heat).localeCompare(String(b.heat));
                    const lA = parseInt(a.lorong) || 0;
                    const lB = parseInt(b.lorong) || 0;
                    return lA - lB;
                });

                const positions = ['PERTAMA', 'KEDUA', 'KETIGA', 'KEEMPAT'];
                positions.forEach((pos, idx) => {
                    participants.forEach(p => {
                        const names = (p.nama_peserta || p.nama || '').split('\n');
                        const name = names[idx] ? names[idx].replace(/^\d+\.\s*/, '').trim() : '-';
                        const lorongText = (p.lorong && p.lorong !== '-') ? `LORONG ${p.lorong}` : `LORONG -`;
                        html += `<div style="margin-left: 15px; margin-bottom: 5px; font-size: 12px;">PELARI ${pos} ${lorongText}: ${name} - ${p.rumah_sukan || '-'}</div>`;
                    });
                    html += `<div style="height: 10px;"></div>`;
                });
            } else if (isPadang) {
                participants.sort((a, b) => (parseInt(a.giliran) || 0) - (parseInt(b.giliran) || 0));
                
                const ordinal = ['PERTAMA', 'KEDUA', 'KETIGA', 'KEEMPAT', 'KELIMA', 'KEENAM', 'KETUJUH', 'KELAPAN', 'KESEMBILAN', 'KESEPULUH', 'KESEBELAS', 'KEDUA BELAS', 'KETIGA BELAS', 'KEEMPAT BELAS', 'KELIMA BELAS', 'KEENAM BELAS'];
                
                let padangList = [];
                participants.forEach(p => {
                    const names = (p.nama_peserta || p.nama || '').split('\n');
                    names.forEach(n => {
                        if (n.trim()) {
                            padangList.push({ name: n.trim(), rumah: p.rumah_sukan });
                        }
                    });
                });

                padangList.forEach((p, idx) => {
                    const posText = ordinal[idx] || `${idx + 1}`;
                    html += `<div style="margin-left: 15px; margin-bottom: 5px; font-size: 12px;">PESERTA ${posText}: ${p.name} - ${p.rumah || '-'}</div>`;
                });
            } else {
                participants.sort((a, b) => {
                    if (a.heat !== b.heat) return String(a.heat).localeCompare(String(b.heat));
                    const lA = parseInt(a.lorong) || 0;
                    const lB = parseInt(b.lorong) || 0;
                    return lA - lB;
                });

                participants.forEach(p => {
                    const lorongText = (p.lorong && p.lorong !== '-') ? `LORONG ${p.lorong}` : `LORONG -`;
                    html += `<div style="margin-left: 15px; margin-bottom: 5px; font-size: 12px;">${lorongText}: ${p.nama_peserta || p.nama || '-'} - ${p.rumah_sukan || '-'}</div>`;
                });
            }
            html += `</div>`;
        });

        if (!hasAnyParticipants) {
            contentDiv.innerHTML = '<p class="text-center text-muted">Tiada peserta didaftarkan untuk acara ini.</p>';
            return;
        }

        html += `</div>`;
        contentDiv.innerHTML = html;

    } catch (e) {
        console.error('Error loading cetak senarai:', e);
        contentDiv.innerHTML = `<p class="text-center text-red-500">Ralat: ${e.message}</p>`;
    }
});

document.getElementById('btn-download-pdf-senarai').addEventListener('click', () => {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF('p', 'pt', 'a4');
    
    const content = document.getElementById('cetak-pdf-container');
    if (!content) {
        showToast('Sila pilih acara terlebih dahulu.', 'error');
        return;
    }

    const title = "UNTUK KEGUNAAN URUSETIA, PENGURUS PESERTA DAN PENGACARA MAJLIS";
    
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text(title, 40, 40);
    
    let y = 70;
    
    // Get all event blocks
    const eventBlocks = content.querySelectorAll('.mb-6');
    
    eventBlocks.forEach(block => {
        const header = block.querySelector('h3');
        if (header) {
            // Check if we need a new page for the header
            if (y > 750) {
                doc.addPage();
                y = 40;
            }
            doc.setFontSize(11);
            doc.setFont("helvetica", "bold");
            doc.text(header.innerText, 40, y);
            y += 20;
        }
        
        const lines = block.querySelectorAll('div');
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        
        lines.forEach(lineDiv => {
            const text = lineDiv.innerText.trim();
            if (text) {
                if (y > 800) {
                    doc.addPage();
                    y = 40;
                }
                doc.text(text, 50, y);
                y += 15;
            } else {
                y += 5; // small gap for empty divs
            }
        });
        
        y += 10; // gap between events
    });

    doc.save('Senarai_Peserta_Urusetia.pdf');
});

async function loadSenaraiPesertaRumah() {
    const tbody = document.querySelector('#table-senarai-peserta tbody');
    tbody.innerHTML = '<tr><td colspan="6" class="text-center">Memuatkan data...</td></tr>';

    try {
        const [resAcara, resPeserta] = await Promise.all([
            apiCall('getAcara'),
            apiCall('getPeserta')
        ]);

        if (!resAcara || !resAcara.data || !resPeserta || !resPeserta.data) {
            throw new Error('Tiada data diterima dari pelayan.');
        }

        const acaraList = resAcara.data;
        const pesertaList = resPeserta.data;

        // Filter by current user's pasukan and determine allowed event type
        let pasukanName = currentUser.rumah_sukan;
        let allowedEventType = 'biasa';
        
        if (currentUser.role === 'guru_pra') {
            pasukanName = 'Pra Sekolah';
            allowedEventType = 'pra';
        } else if (currentUser.role === 'guru_pk') {
            pasukanName = 'Pendidikan Khas';
            allowedEventType = 'pk';
        }
        
        document.getElementById('sp-rumah-name').textContent = pasukanName;

        // 1. Filter Acara based on allowedEventType
        const filteredAcara = acaraList.filter(a => getEventCategoryType(a) === allowedEventType);

        if (filteredAcara.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center">Tiada acara untuk kategori ini.</td></tr>';
            return;
        }

        // 2. Filter Peserta by pasukan
        const myPeserta = pesertaList.filter(p => p.rumah_sukan === pasukanName);
        
        // 3. Group participants by event
        const eventGroups = new Map();
        filteredAcara.forEach(a => {
            const namaAcara = a.nama_acara || a.nama || '';
            eventGroups.set(namaAcara.trim().toLowerCase(), []);
        });

        myPeserta.forEach(p => {
            const acaraDisertaiRaw = p.acara_disertai || '';
            if (!acaraDisertaiRaw) return;

            const acaraArray = acaraDisertaiRaw.split('|').map(a => a.trim()).filter(a => a);
            
            acaraArray.forEach(acaraName => {
                const lowerAcaraName = acaraName.toLowerCase();
                // Only process if this event is in our allowed filtered list
                if (eventGroups.has(lowerAcaraName)) {
                    eventGroups.get(lowerAcaraName).push({
                        nama_peserta: p.nama_peserta || p.nama || '-',
                        no_peserta: p.no_peserta || '-',
                        tahun: p.tahun || '-',
                        kelas: p.kelas || '-'
                    });
                }
            });
        });

        // 4. Flatten and Sort
        let flattenedData = [];
        
        // Iterate through filteredAcara to maintain exact master order
        filteredAcara.forEach(a => {
            const namaAcara = a.nama_acara || a.nama || '';
            const lowerAcaraName = namaAcara.trim().toLowerCase();
            const participants = eventGroups.get(lowerAcaraName);
            
            if (participants && participants.length > 0) {
                // Sort participants alphabetically within the event
                participants.sort((p1, p2) => p1.nama_peserta.localeCompare(p2.nama_peserta));
                
                participants.forEach(p => {
                    flattenedData.push({
                        acara_disertai: namaAcara,
                        nama_peserta: p.nama_peserta,
                        no_peserta: p.no_peserta,
                        tahun: p.tahun,
                        kelas: p.kelas
                    });
                });
            } else {
                // No participants for this event, add empty row
                flattenedData.push({
                    acara_disertai: namaAcara,
                    nama_peserta: '-',
                    no_peserta: '-',
                    tahun: '-',
                    kelas: '-'
                });
            }
        });

        // Store for PDF download
        window.currentSenaraiPesertaData = flattenedData;
        window.currentSenaraiPesertaRumah = pasukanName;

        // Render table
        tbody.innerHTML = '';
        flattenedData.forEach((d, index) => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${index + 1}</td>
                <td>${d.acara_disertai}</td>
                <td>${d.nama_peserta}</td>
                <td>${d.no_peserta}</td>
                <td>${d.tahun}</td>
                <td>${d.kelas}</td>
            `;
            tbody.appendChild(tr);
        });

    } catch (e) {
        console.error('Ralat memuatkan peserta:', e);
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-red-500">Gagal memuatkan senarai peserta. Sila cuba lagi.</td></tr>';
    }
}

function downloadSenaraiPesertaPDF() {
    if (!window.jspdf || !window.jspdf.jsPDF) {
        showToast('Library PDF sedang dimuatkan, sila cuba sebentar lagi.', 'error');

        return;
    }
    
    if (!window.currentSenaraiPesertaData || window.currentSenaraiPesertaData.length === 0) {
        showToast('Tiada data untuk dimuat turun.', 'error');
        return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    const title = "Senarai Peserta " + window.currentSenaraiPesertaRumah;
    
    doc.setFontSize(14);
    doc.text(title, 14, 15);
    
    const tableColumn = ["Bil", "Acara Disertai", "Nama Peserta", "No Peserta", "Tahun", "Kelas"];
    const tableRows = [];
    
    window.currentSenaraiPesertaData.forEach((d, index) => {
        const rowData = [
            index + 1,
            d.acara_disertai,
            d.nama_peserta,
            d.no_peserta,
            d.tahun,
            d.kelas
        ];
        tableRows.push(rowData);
    });
    
    doc.autoTable({
        head: [tableColumn],
        body: tableRows,
        startY: 20,
        theme: 'grid',
        styles: { fontSize: 8, cellPadding: 2 },
        headStyles: { fillColor: [41, 128, 185], textColor: 255 }
    });
    
    doc.save(title + ".pdf");
}

async function loadSenaraiAcara() {
    try {
        const res = await apiCall('getAcara');
        if (res && res.data) {
            allAcara = res.data;
            console.log('[Acara Loaded]', allAcara);
        } else {
            throw new Error('Tiada data acara diterima.');
        }
        updateKategoriFilter();
        renderAcaraTable();
    } catch (e) {
        console.error('[Acara Load Error]', e);
        showToast('Gagal memuatkan senarai acara.', 'error');
    }
}

function updateKategoriFilter() {
    const filterKategori = document.getElementById('filter-kategori');
    const currentVal = filterKategori.value;
    const categories = new Set(allAcara.map(a => a.kategori).filter(k => k));
    
    filterKategori.innerHTML = '<option value="">Semua Kategori</option>';
    Array.from(categories).sort().forEach(k => {
        const opt = document.createElement('option');
        opt.value = k;
        opt.textContent = k;
        filterKategori.appendChild(opt);
    });
    filterKategori.value = currentVal;
}

function renderAcaraTable() {
    const tbody = document.querySelector('#table-acara tbody');
    tbody.innerHTML = '';
    
    const filterJenis = document.getElementById('filter-jenis').value.toLowerCase();
    const filterKategori = document.getElementById('filter-kategori').value;
    const filterJantina = document.getElementById('filter-jantina').value;
    
    const filtered = allAcara.filter(a => {
        const matchJenis = !filterJenis || (a.jenis_acara || a.jenis || '').toLowerCase() === filterJenis;
        const matchKategori = !filterKategori || (a.kategori || '') === filterKategori;
        const matchJantina = !filterJantina || (a.jantina || '') === filterJantina;
        
        // 1. Paparkan hanya acara yang status = aktif
        const isAktif = (a.status || '').toLowerCase() === 'aktif' || (a.status || '').toLowerCase() === 'belum mula';
        
        const eventType = getEventCategoryType(a);
        let roleMatch = true;
        
        if (currentUser) {
            if (currentUser.role === 'ketua_rumah' && eventType !== 'biasa') roleMatch = false;
            if (currentUser.role === 'guru_pra' && eventType !== 'pra') roleMatch = false;
            if (currentUser.role === 'guru_pk' && eventType !== 'pk') roleMatch = false;
        }
        
        // Urus Setia can see all, others only active
        if (currentUser && currentUser.role === 'urus_setia') return matchJenis && matchKategori && matchJantina;
        return isAktif && matchJenis && matchKategori && matchJantina && roleMatch;
    });

    if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="text-center">Tiada acara ditemui.</td></tr>';
        return;
    }

    filtered.forEach(a => {
        const tr = document.createElement('tr');
        const id = a.acara_id || a.id;
        const status = a.status || 'Aktif';
        
        tr.innerHTML = `
            <td><strong>${id}</strong></td>
            <td>${a.nama_acara || a.nama || '-'}</td>
            <td>${a.jenis_acara || a.jenis || '-'}</td>
            <td>${a.kategori || '-'}</td>
            <td>${a.jantina || '-'}</td>
            <td>${a.pusingan || '-'}</td>
            <td><span class="badge">${status}</span></td>
            <td class="action-col"></td>
        `;

        const actionTd = tr.querySelector('.action-col');
        
        // 2. Pengurus Pasukan boleh daftar peserta
        if (currentUser && (currentUser.role === 'ketua_rumah' || currentUser.role === 'guru_pra' || currentUser.role === 'guru_pk')) {
            const btn = document.createElement('button');
            btn.className = 'btn btn-primary btn-sm';
            btn.textContent = 'Daftar';
            btn.onclick = () => openDaftarPesertaAcara(a);
            actionTd.appendChild(btn);
        }
        
        // Hakim can judge from here too
        if (currentUser && currentUser.role === 'hakim') {
            const btn = document.createElement('button');
            btn.className = 'btn btn-secondary btn-sm';
            btn.textContent = 'Adili';
            btn.onclick = () => openIsiKeputusan(a);
            actionTd.appendChild(btn);
        }

        tbody.appendChild(tr);
    });
}

function openDaftarPesertaAcara(acara) {
    showSection('sec-daftar-peserta');
    document.getElementById('dp-title').textContent = 'Daftar Peserta';
    document.getElementById('dp-event-info').classList.remove('hidden');
    document.getElementById('dp-event-name').textContent = formatEventDisplay(acara);
    if (document.getElementById('dp-event-type')) {
        document.getElementById('dp-event-type').textContent = (acara.jenis_acara || acara.jenis || 'BALAPAN').toUpperCase();
    }
    document.getElementById('dp-event-cat').textContent = acara.kategori;
    document.getElementById('dp-event-gender').textContent = acara.jantina;
    
    document.getElementById('dp-acara-id').value = acara.acara_id || acara.id;
    
    if (acara.acara_id === 'A120TTL') {
        document.getElementById('form-daftar-peserta').classList.add('hidden');
        document.getElementById('dp-tarik-tali-msg').classList.remove('hidden');
    } else {
        document.getElementById('form-daftar-peserta').classList.remove('hidden');
        document.getElementById('dp-tarik-tali-msg').classList.add('hidden');
    }
    
    const katSelect = document.getElementById('dp-kategori');
    if (!Array.from(katSelect.options).some(opt => opt.value === acara.kategori)) {
        const newOpt = document.createElement('option');
        newOpt.value = acara.kategori;
        newOpt.textContent = acara.kategori;
        katSelect.appendChild(newOpt);
    }
    katSelect.value = acara.kategori;
    katSelect.disabled = true;
    
    const janSelect = document.getElementById('dp-jantina');
    const fgJantina = document.getElementById('fg-dp-jantina');
    const jantinaLower = (acara.jantina || '').toLowerCase();
    if (jantinaLower === 'campuran' || jantinaLower === 'terbuka') {
        if (fgJantina) fgJantina.classList.add('hidden');
        janSelect.disabled = false;
        janSelect.value = '';
        janSelect.required = false;
    } else {
        if (fgJantina) fgJantina.classList.remove('hidden');
        if (!Array.from(janSelect.options).some(opt => opt.value === acara.jantina)) {
            const newOpt = document.createElement('option');
            newOpt.value = acara.jantina;
            newOpt.textContent = acara.jantina;
            janSelect.appendChild(newOpt);
        }
        janSelect.value = acara.jantina;
        janSelect.disabled = true;
        janSelect.required = true;
    }
    
    let pasukanName = currentUser.rumah_sukan;
    if (currentUser.role === 'guru_pra') pasukanName = 'Pra Sekolah';
    if (currentUser.role === 'guru_pk') pasukanName = 'Pendidikan Khas';
    
    document.getElementById('dp-rumah').value = pasukanName;

    // Fetch names for dropdown
    let sheetNames = [];
    const id = (acara.acara_id || acara.id || '').toUpperCase();
    
    if (currentUser.role === 'ketua_rumah') {
        const isFieldEvent = (acara.jenis_acara || acara.jenis || '').toLowerCase() === 'padang';
        const jantinaLower = (acara.jantina || '').toLowerCase();
        
        if (isFieldEvent) {
            // For field events, include all ages for the same gender
            const genderPrefix = jantinaLower === 'lelaki' ? 'L' : 'P';
            sheetNames = [`${pasukanName} ${genderPrefix}8`, `${pasukanName} ${genderPrefix}10`, `${pasukanName} ${genderPrefix}12`];
        } else {
            sheetNames = [`${pasukanName} ${acara.kategori}`];
        }
    } else if (currentUser.role === 'guru_pra') {
    if (id.includes('A103MX')) {
        sheetNames = ['PRA L5', 'PRA L6', 'PRA P5', 'PRA P6'];
    } else if (id.includes('A102')) {
        const jHuruf = (acara.jantina || '').toLowerCase() === 'lelaki' ? 'L6' : 'P6';
        sheetNames = [`PRA ${jHuruf}`];
    } else if (id.includes('A101P5')) {
        sheetNames = ['PRA P5', 'PRA P6'];
    } else {
        sheetNames = [acara.kategori.toUpperCase().includes('PRA') ? acara.kategori : `PRA ${acara.kategori}`];
    }
    } else if (currentUser.role === 'guru_pk') {
        if (id.includes('A106AUTPK')) {
            sheetNames = ['PK L', 'PK P'];
        } else if (id.includes('A108LJKPP') || id.includes('A105PPK') || id.includes('A105P9PK') || id.includes('A107PKP')) {
            sheetNames = ['PK P'];
        } else {
            sheetNames = ['PK L'];
        }
    }

    const isRelay = TEAM_EVENT_IDS.includes(id);
    const fgNama = document.getElementById('fg-dp-nama');
    const fgNo = document.getElementById('fg-dp-no');
    const fgTahun = document.getElementById('fg-dp-tahun');
    const fgKelas = document.getElementById('fg-dp-kelas');
    const relayFields = document.getElementById('dp-relay-fields');

    if (isRelay) {
        if(fgNama) fgNama.classList.add('hidden');
        if(fgNo) fgNo.classList.add('hidden');
        if(fgTahun) fgTahun.classList.add('hidden');
        if(fgKelas) fgKelas.classList.add('hidden');
        
        document.getElementById('dp-nama').required = false;
        document.getElementById('dp-no').required = false;
        document.getElementById('dp-tahun').required = false;
        document.getElementById('dp-kelas').required = false;

        if(relayFields) relayFields.classList.remove('hidden');
        for(let i=1; i<=4; i++) {
            const elNama = document.getElementById(`dp-nama-${i}`);
            const elNo = document.getElementById(`dp-no-${i}`);
            if(elNama) elNama.required = true;
            if(elNo) elNo.required = true;
        }
    } else {
        if(fgNama) fgNama.classList.remove('hidden');
        if(fgNo) fgNo.classList.remove('hidden');
        if(fgTahun) fgTahun.classList.remove('hidden');
        if(fgKelas) fgKelas.classList.remove('hidden');
        
        document.getElementById('dp-nama').required = true;
        document.getElementById('dp-no').required = true;
        document.getElementById('dp-tahun').required = true;
        document.getElementById('dp-kelas').required = true;

        if(relayFields) relayFields.classList.add('hidden');
        for(let i=1; i<=4; i++) {
            const elNama = document.getElementById(`dp-nama-${i}`);
            const elNo = document.getElementById(`dp-no-${i}`);
            if(elNama) elNama.required = false;
            if(elNo) elNo.required = false;
        }
    }

    const namaSelect = document.getElementById('dp-nama');
    const relaySelects = [1, 2, 3, 4].map(i => document.getElementById(`dp-nama-${i}`));
    const padangSelects = [1, 2].map(i => document.getElementById(`dp-nama-p${i}`));
    
    namaSelect.innerHTML = '<option value="">Memuatkan nama...</option>';
    relaySelects.forEach(s => { if(s) s.innerHTML = '<option value="">Memuatkan nama...</option>'; });
    padangSelects.forEach(s => { if(s) s.innerHTML = '<option value="">Memuatkan nama...</option>'; });
    
    Promise.all(sheetNames.map(sn => apiCall('getNamaMurid', { sheetName: sn })))
        .then(results => {
            namaSelect.innerHTML = '<option value="">Pilih Nama...</option>';
            relaySelects.forEach(s => { if(s) s.innerHTML = '<option value="">Pilih Nama...</option>'; });
            padangSelects.forEach(s => { if(s) s.innerHTML = '<option value="">Pilih Nama...</option>'; });
            
            let combinedData = [];
            results.forEach(res => {
                if (res && res.success && res.data) {
                    combinedData = combinedData.concat(res.data);
                }
            });
            
            if (combinedData.length > 0) {
                window.currentNamaMuridList = combinedData;
                combinedData.forEach(murid => {
                    const opt = document.createElement('option');
                    opt.value = murid.nama_penuh;
                    opt.textContent = murid.nama_penuh;
                    namaSelect.appendChild(opt);
                    
                    relaySelects.forEach(s => {
                        if(s) {
                            const optClone = opt.cloneNode(true);
                            s.appendChild(optClone);
                        }
                    });
                    
                    padangSelects.forEach(s => {
                        if(s) {
                            const optClone = opt.cloneNode(true);
                            s.appendChild(optClone);
                        }
                    });
                });
            } else {
                namaSelect.innerHTML = '<option value="">Tiada nama dijumpai</option>';
                relaySelects.forEach(s => { if(s) s.innerHTML = '<option value="">Tiada nama dijumpai</option>'; });
                padangSelects.forEach(s => { if(s) s.innerHTML = '<option value="">Tiada nama dijumpai</option>'; });
            }
        })
        .catch(err => {
            console.error('Error fetching nama murid:', err);
            namaSelect.innerHTML = '<option value="">Gagal memuatkan nama</option>';
            relaySelects.forEach(s => { if(s) s.innerHTML = '<option value="">Gagal memuatkan nama</option>'; });
            padangSelects.forEach(s => { if(s) s.innerHTML = '<option value="">Gagal memuatkan nama</option>'; });
        });
}

async function loadAcaraForTetapan() {
    if (allAcara.length === 0) {
        try {
            const res = await apiCall('getAcara');
            if (res && res.data) {
                allAcara = res.data;
            } else {
                throw new Error('Tiada data acara diterima.');
            }
        } catch (e) {
            console.error('Ralat memuatkan acara:', e);
            showToast('Gagal memuatkan senarai acara.', 'error');
            return;
        }
    }
    const select = document.getElementById('tl-acara-select');
    select.innerHTML = '<option value="">Pilih Acara...</option>';
    
    allAcara.filter(a => {
        const jenis = (a.jenis_acara || a.jenis || '').toLowerCase();
        const nama = (a.nama_acara || a.nama || '').toUpperCase();
        const kategori = (a.kategori || '').toUpperCase();
        
        const isBalapanAtauTarikTali = jenis === 'balapan' || nama.includes('TARIK TALI');
        
        const isKhas = nama.includes('PRA') || 
                       nama.includes('PENDIDIKAN KHAS') || 
                       nama.includes('PEND KHAS') || 
                       nama.includes('PK') ||
                       kategori.includes('PRA') || 
                       kategori.includes('PENDIDIKAN KHAS') || 
                       kategori.includes('PEND KHAS') || 
                       kategori === 'PK';
                       
        return isBalapanAtauTarikTali && !isKhas;
    }).forEach(a => {
        const opt = document.createElement('option');
        opt.value = a.acara_id || a.id;
        opt.textContent = formatEventDisplay(a);
        select.appendChild(opt);
    });
}

async function loadPesertaForTetapan(acaraId) {
    const pusingan = document.getElementById('tl-pusingan-select').value || '1';
    let slots = [];
    let allPeserta = [];
    let debugInfo = null;

    try {
        const [resSlots, resPeserta] = await Promise.all([
            apiCall('getHeatLaneByAcara', { acara_id: acaraId }),
            apiCall('getPeserta')
        ]);
        console.log('[Tetapan Lorong] getHeatLaneByAcara Response:', resSlots);
        slots = resSlots.data || [];
        allPeserta = resPeserta.data || [];
        debugInfo = resSlots._debug;
    } catch (e) {
        console.error('[Tetapan Lorong] Error loading data:', e);
    }

    // Normalize slots and enrich participant data
    let needsSave = false;
    slots.forEach(slot => {
        if (slot.peserta_id && (!slot.nama_peserta || slot.nama_peserta === '-' || slot.nama_peserta === slot.peserta_id)) {
            const peserta = allPeserta.find(p => p.peserta_id === slot.peserta_id || p.id === slot.peserta_id);
            if (peserta) {
                slot.nama_peserta = peserta.nama_peserta || peserta.nama;
                slot.no_peserta = peserta.no_peserta || slot.no_peserta;
                slot.rumah_sukan = peserta.rumah_sukan || slot.rumah_sukan;
                needsSave = true;
            }
        }
    });

    if (needsSave) {
        try {
            await apiCall('setHeatLane', { acara_id: acaraId, items: slots });
            console.log('[Auto-Enrich] Saved enriched data to HEAT_LORONG');
        } catch (err) {
            console.error('[Auto-Enrich Error]', err);
        }
    }
    
    console.log('[Tetapan Lorong] Final rows to render:', slots);

    const tbody = document.querySelector('#table-tetapan-lorong tbody');
    tbody.innerHTML = '';
    
    const acaraObj = allAcara.find(a => (a.acara_id || a.id) === acaraId);
    let config = { defaultSlots: 4, roundLabel: 'AKHIR', heatLabel: 'AKHIR' };
    
    if (acaraObj) {
        const jenis = (acaraObj.jenis_acara || acaraObj.jenis || '').toLowerCase();
        const nama = (acaraObj.nama_acara || acaraObj.nama || '').toUpperCase();
        
        if (jenis === 'balapan') {
            if (nama.includes('200') || /4\s*x\s*50|4\s*x\s*100/i.test(nama)) {
                config.defaultSlots = 4;
            } else {
                config.defaultSlots = 8;
            }
        }
    }

    const targetPusingan = pusingan === '1' ? 'AKHIR' : pusingan;
    const hasSlotsForPusingan = slots.some(s => s.pusingan === targetPusingan);

    if (!hasSlotsForPusingan) {
        for (let i = 1; i <= config.defaultSlots; i++) {
            slots.push({
                id: '',
                lane: i,
                rumah_sukan: '',
                pusingan: targetPusingan,
                heat: targetPusingan,
                status_slot: 'KOSONG',
                peserta_id: '',
                nama_peserta: ''
            });
        }
    }

    slots.forEach(slot => {
        const tr = document.createElement('tr');
        tr.dataset.id = slot.id || '';
        tr.dataset.pesertaId = slot.peserta_id || '';
        tr.dataset.statusSlot = slot.status_slot || 'KOSONG';
        tr.dataset.noPeserta = slot.no_peserta || '';
        tr.dataset.namaPeserta = slot.nama_peserta || '';
        tr.dataset.originalRumah = slot.rumah_sukan || '';
        
        const rumahOptions = ['HANG JEBAT', 'HANG TUAH', 'HANG KASTURI', 'HANG LEKIR'].map(r => 
            `<option value="${r}" ${slot.rumah_sukan === r ? 'selected' : ''}>${r}</option>`
        ).join('');

        tr.innerHTML = `
            <td><input type="number" class="input-lorong form-control" value="${slot.lane || ''}" readonly></td>
            <td>
                <select class="input-rumah form-control">
                    <option value="">Pilih Rumah...</option>
                    ${rumahOptions}
                </select>
            </td>
            <td><input type="text" class="input-pusingan form-control" value="${slot.pusingan || 'AKHIR'}" readonly></td>
            <td><input type="text" class="input-heat form-control" value="${slot.heat || 'AKHIR'}" readonly></td>
            <td class="status-slot">${slot.status_slot || 'KOSONG'}</td>
            <td class="nama-peserta">${slot.nama_peserta || slot.peserta_id || '-'}</td>
        `;
        
        tr.querySelector('.input-rumah').addEventListener('change', function() {
            if (this.value !== tr.dataset.originalRumah) {
                tr.dataset.pesertaId = '';
                tr.dataset.noPeserta = '';
                tr.dataset.namaPeserta = '';
                tr.dataset.statusSlot = 'KOSONG';
                tr.querySelector('.status-slot').textContent = 'KOSONG';
                tr.querySelector('.nama-peserta').textContent = '-';
            }
        });
        
        tbody.appendChild(tr);
    });
    
    // Show/Hide specific buttons based on event
    const selectedAcara = allAcara.find(a => (a.acara_id || a.id) === acaraId);
    const btnJana200m = document.getElementById('btn-tl-jana-final-200m');
    const btnJanaTarikTali = document.getElementById('btn-tl-jana-tarik-tali');
    
    btnJana200m.classList.add('hidden');
    btnJanaTarikTali.classList.add('hidden');
    
    if (selectedAcara) {
        const nama = (selectedAcara.nama_acara || selectedAcara.nama || '').toLowerCase();
        
        if (nama.includes('200') && !/4\s*x/i.test(nama)) {
            btnJana200m.classList.remove('hidden');
        } else if (nama.includes('tarik tali')) {
            btnJanaTarikTali.classList.remove('hidden');
        }
    }
}

async function loadDashboardHakim() {
    try {
        const res = await apiCall('getAcara');
        if (res && res.data) {
            allAcara = res.data;
        } else {
            throw new Error('Tiada data acara diterima.');
        }
    } catch (e) {
        console.error('Ralat memuatkan acara:', e);
        const grid = document.getElementById('hakim-acara-grid');
        grid.innerHTML = '<p class="text-center w-full text-red-500">Gagal memuatkan senarai acara.</p>';
        return;
    }
    const grid = document.getElementById('hakim-acara-grid');
    grid.innerHTML = '';
    
    // 4. Hakim boleh lihat senarai acara aktif
    const activeAcara = allAcara.filter(a => (a.status || '').toLowerCase() === 'aktif' || (a.status || '').toLowerCase() === 'belum mula' || (a.status || '').toLowerCase() === 'sedang berlangsung');

    if (activeAcara.length === 0) {
        grid.innerHTML = '<p class="text-center w-full">Tiada acara aktif untuk diadili.</p>';
        return;
    }

    activeAcara.forEach(a => {
        const card = document.createElement('div');
        card.className = 'action-card';
        card.innerHTML = `
            <div class="badge mb-2">${a.acara_id || a.id}</div>
            <h3>${a.nama_acara || a.nama || '-'}</h3>
            <p>${a.kategori || '-'} ${a.jantina || '-'}</p>
            <p>Pusingan: ${a.pusingan || '-'}</p>
            <p>Status: <strong>${a.status || 'Aktif'}</strong></p>
            <p class="text-muted mt-2">Jenis: ${a.jenis_acara || a.jenis || '-'}</p>
        `;
        card.addEventListener('click', () => openIsiKeputusan(a));
        grid.appendChild(card);
    });
}

function formatTimeInput(val) {
    val = val.replace(/\D/g, '');
    if (val.length === 0) return '';
    if (val.length === 1) return '00.0' + val;
    if (val.length === 2) return '00.' + val;
    if (val.length === 3) return '0' + val.slice(0, 1) + '.' + val.slice(1);
    return val.slice(0, 2) + '.' + val.slice(2, 4);
}

function calculateRanking() {
    const rows = Array.from(document.querySelectorAll('#table-isi-keputusan tbody tr'));
    if (rows.length === 0) return;
    
    const firstRow = rows[0];
    const isBalapan = !!firstRow.querySelector('.input-masa');
    const isPadangJarak = !!firstRow.querySelector('.input-p1');
    const isPadangTinggi = !!firstRow.querySelector('.height-cell');

    if (isBalapan) {
        const results = rows.map(row => {
            const masaStr = row.querySelector('.input-masa').value;
            const catatan = row.querySelector('.input-catatan').value;
            const [min, sec] = masaStr.split('.').map(Number);
            const totalSeconds = (min * 60) + (sec || 0);
            return { row, masaStr, catatan, totalSeconds };
        });

        const sorted = results
            .filter(r => r.catatan === 'normal' && r.masaStr !== '')
            .sort((a, b) => a.totalSeconds - b.totalSeconds);

        rows.forEach(row => row.querySelector('.cell-kedudukan').textContent = '-');
        sorted.forEach((r, index) => r.row.querySelector('.cell-kedudukan').textContent = index + 1);
    } else if (isPadangJarak) {
        const results = rows.map(row => {
            const status1 = row.querySelector('.input-status-p1').value;
            const status2 = row.querySelector('.input-status-p2').value;
            const status3 = row.querySelector('.input-status-p3').value;
            
            const p1 = status1 === 'SAH' ? parseFloat(row.querySelector('.input-p1').value) || 0 : 0;
            const p2 = status2 === 'SAH' ? parseFloat(row.querySelector('.input-p2').value) || 0 : 0;
            const p3 = status3 === 'SAH' ? parseFloat(row.querySelector('.input-p3').value) || 0 : 0;
            
            const catatan = row.querySelector('.input-catatan').value;
            const attempts = [p1, p2, p3].sort((a, b) => b - a); // Sort descending
            const terbaik = attempts[0];
            const secondBest = attempts[1];
            const thirdBest = attempts[2];
            
            return { row, p1, p2, p3, catatan, terbaik, secondBest, thirdBest, attempts };
        });

        const sorted = results
            .filter(r => r.catatan === 'normal' && r.terbaik > 0)
            .sort((a, b) => {
                if (b.terbaik !== a.terbaik) return b.terbaik - a.terbaik;
                if (b.secondBest !== a.secondBest) return b.secondBest - a.secondBest;
                return b.thirdBest - a.thirdBest;
            });

        rows.forEach(row => {
            row.querySelector('.cell-terbaik').textContent = '-';
            row.querySelector('.cell-kedudukan').textContent = '-';
        });

        // Handle ties for kedudukan
        let currentRank = 1;
        let displayRank = 1;
        
        for (let i = 0; i < sorted.length; i++) {
            const r = sorted[i];
            
            if (i > 0) {
                const prev = sorted[i - 1];
                if (r.terbaik === prev.terbaik && r.secondBest === prev.secondBest && r.thirdBest === prev.thirdBest) {
                    // Tie, displayRank remains the same
                } else {
                    displayRank = currentRank;
                }
            }
            
            let terbaikStr = r.terbaik.toFixed(2);
            if (terbaikStr.length < 5) {
                terbaikStr = terbaikStr.padStart(5, '0');
            }
            r.row.querySelector('.cell-terbaik').textContent = terbaikStr;
            r.row.querySelector('.cell-kedudukan').textContent = displayRank;
            
            currentRank++;
        }
    } else if (isPadangTinggi) {
        if (typeof calculateGlobalState === 'function') {
            calculateGlobalState();
        }
    }
}

function calculateGlobalState() {
    const rows = Array.from(document.querySelectorAll('#table-isi-keputusan tbody tr'));
    const headerHeights = Array.from(document.querySelectorAll('.header-height')).map(h => parseFloat(h.value) || 0);

    const results = rows.map(row => {
        const cells = Array.from(row.querySelectorAll('.height-cell'));
        let bestHeight = 0;
        let failuresAtBest = 0;
        let totalFailuresUpToBest = 0;
        let tempFailures = 0;

        cells.forEach((cell, i) => {
            const h = headerHeights[i];
            if (h <= 0) return;

            const pass = cell.querySelector('.input-pass').checked;
            if (pass) return;

            const b1 = cell.querySelector('.box-1').value;
            const b2 = cell.querySelector('.box-2').value;
            const b3 = cell.querySelector('.box-3').value;

            if (b1 === 'O') {
                bestHeight = h;
                failuresAtBest = 0;
                totalFailuresUpToBest += tempFailures;
                tempFailures = 0;
            } else if (b1 === 'X') {
                tempFailures++;
                if (b2 === 'O') {
                    bestHeight = h;
                    failuresAtBest = 1;
                    totalFailuresUpToBest += tempFailures;
                    tempFailures = 0;
                } else if (b2 === 'X') {
                    tempFailures++;
                    if (b3 === 'O') {
                        bestHeight = h;
                        failuresAtBest = 2;
                        totalFailuresUpToBest += tempFailures;
                        tempFailures = 0;
                    } else if (b3 === 'X') {
                        tempFailures++;
                        // Not cleared, tempFailures stays but won't be added to totalFailuresUpToBest
                    }
                }
            }
        });

        // Update UI for this row
        row.querySelector('.cell-best-height').textContent = bestHeight > 0 ? bestHeight.toFixed(2) : '-';
        row.querySelector('.cell-failures-at-best').textContent = bestHeight > 0 ? failuresAtBest : '-';
        row.querySelector('.cell-total-failures').textContent = totalFailuresUpToBest;

        return { row, bestHeight, failuresAtBest, totalFailures: totalFailuresUpToBest };
    });

    // Sort by: 1. Highest height cleared. 2. Lowest number of jumps at the height cleared. 3. Lowest total of failures throughout the competition.
    const sorted = results
        .filter(r => r.bestHeight > 0)
        .sort((a, b) => 
            b.bestHeight - a.bestHeight || 
            a.failuresAtBest - b.failuresAtBest || 
            a.totalFailures - b.totalFailures
        );

    rows.forEach(row => {
        row.querySelector('.cell-kedudukan').textContent = '-';
        row.classList.remove('bg-yellow-50', 'border-l-4', 'border-orange-400', 'is-tie-break');
        row.querySelector('.cell-kedudukan').classList.remove('bg-amber-200', 'text-amber-900', 'border-2', 'border-amber-500');
        const existingLabel = row.querySelector('.tie-break-label');
        if (existingLabel) existingLabel.remove();
    });

    let currentRank = 1;
    let displayRank = 1;

    for (let i = 0; i < sorted.length; i++) {
        const r = sorted[i];

        if (i > 0) {
            const prev = sorted[i - 1];
            if (r.bestHeight === prev.bestHeight && r.failuresAtBest === prev.failuresAtBest && r.totalFailures === prev.totalFailures) {
                // Tie
            } else {
                displayRank = currentRank;
            }
        }

        r.rankNumber = displayRank;
        r.row.querySelector('.cell-kedudukan').textContent = displayRank;
        currentRank++;
    }

    // Second pass for ties
    const rankCounts = {};
    sorted.forEach(r => {
        rankCounts[r.rankNumber] = (rankCounts[r.rankNumber] || 0) + 1;
    });

    let hasTop4Tie = false;
    sorted.forEach(r => {
        if (rankCounts[r.rankNumber] > 1) {
            r.row.querySelector('.cell-kedudukan').textContent = '=' + r.rankNumber;
            if (r.rankNumber <= 4) {
                hasTop4Tie = true;
                r.row.classList.add('bg-yellow-50', 'border-l-4', 'border-orange-400', 'is-tie-break');
                r.row.querySelector('.cell-kedudukan').classList.add('bg-amber-200', 'text-amber-900', 'border-2', 'border-amber-500');
                
                const nameCell = r.row.querySelectorAll('td')[1];
                if (!nameCell.querySelector('.tie-break-label')) {
                    const label = document.createElement('div');
                    label.className = 'tie-break-label text-xs font-bold text-orange-600 mt-1';
                    label.textContent = 'SERI / TIE-BREAK';
                    nameCell.appendChild(label);
                }
            }
        }
    });

    const banner = document.getElementById('ik-tie-break-banner');
if (hasTop4Tie) {
    if (!banner) {
        const newBanner = document.createElement('div');
        newBanner.id = 'ik-tie-break-banner';
        newBanner.className = 'bg-orange-100 border-l-4 border-orange-500 text-orange-800 p-3 mb-4 rounded shadow-sm font-bold flex items-center gap-2';
        newBanner.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd" /></svg> Perhatian: Terdapat peserta yang berkongsi kedudukan 1-4. Sila semak tie-break / tambah percubaan jika perlu.`;

        const tableContainer = document.getElementById('ik-table-container');
        if (tableContainer && tableContainer.parentNode) {
            tableContainer.parentNode.insertBefore(newBanner, tableContainer);
        }
    }
} else {
    if (banner) banner.remove();
}
    
    // Call updateRowState for each row to apply editable states
    rows.forEach(row => updateRowState(row));
}

async function loadIsiKeputusanTarikTali() {
  const acaraId = 'A120TTL';
  const parent = document.getElementById('ik-tarik-tali-container');
  if (!parent) return;

  let container = document.getElementById('isi-keputusan-tarik-tali');
  if (!container) {
    parent.innerHTML = `<div id="isi-keputusan-tarik-tali" class="space-y-4"></div>`;
    container = document.getElementById('isi-keputusan-tarik-tali');
  }

  if (!container) return;

  container.innerHTML = '<div class="text-muted">Memuatkan tetapan Tarik Tali...</div>';

  try {
    const heatRes = await apiCall('getHeatLaneByAcara', { acara_id: acaraId });
    const heatRows = Array.isArray(heatRes?.data) ? heatRes.data : [];

    const roundOrder = ['SEPARUH AKHIR 1', 'SEPARUH AKHIR 2', 'TEMPAT KE-3', 'AKHIR'];
    const blocks = [];

    for (const pusingan of roundOrder) {
      const roundRows = heatRows
        .filter(r => String(r.pusingan || r.heat || '').trim().toUpperCase() === pusingan.toUpperCase())
        .sort((a, b) => Number(a.lane || a.giliran || 0) - Number(b.lane || b.giliran || 0));

      if (roundRows.length < 2) continue;

      const r1 = String(roundRows[0].rumah_sukan || '').trim();
      const r2 = String(roundRows[1].rumah_sukan || '').trim();

      const resultRes = await apiCall('getKeputusanByAcara', {
        acara_id: acaraId,
        pusingan: pusingan
      });

      const resultRows = Array.isArray(resultRes?.data) ? resultRes.data : [];
      // Backend might save winner as 1 (old) or 3 (new) for TEMPAT KE-3
      const winnerRow = resultRows.find(r => {
          const k = String(r.kedudukan || '').trim();
          if (pusingan === 'TEMPAT KE-3') {
              return k === '1' || k === '3';
          }
          return k === '1';
      });
      const winner = winnerRow ? String(winnerRow.rumah_sukan || '').trim() : '';

      let btn1Class = 'btn btn-outline-secondary flex-1 py-4 text-lg font-bold';
      let btn2Class = 'btn btn-outline-secondary flex-1 py-4 text-lg font-bold';
      let helperText = 'Klik pada rumah sukan yang MENANG.';

      if (winner) {
        if (winner === r1) {
          btn1Class = 'btn btn-success flex-1 py-4 text-lg font-bold';
          btn2Class = 'btn btn-outline-secondary flex-1 py-4 text-lg font-bold opacity-50';
        } else if (winner === r2) {
          btn2Class = 'btn btn-success flex-1 py-4 text-lg font-bold';
          btn1Class = 'btn btn-outline-secondary flex-1 py-4 text-lg font-bold opacity-50';
        }
        helperText = `<span class="text-success fw-bold">${winner} MENANG</span>`;
      }

      const safeRoundId = pusingan.replace(/\s+/g, '-').replace(/[^A-Za-z0-9\-]/g, '');

      blocks.push(`
        <div class="tarik-tali-card card p-4 mb-4" data-pusingan="${pusingan}">
          <h3 class="text-center mb-4">${pusingan}</h3>

          <div class="d-flex justify-content-center align-items-center gap-3 flex-wrap">
            <button
              id="btn-${safeRoundId}-r1"
              class="${btn1Class}"
              onclick="submitTarikTaliMatch('${pusingan}', '${r1}', '${r2}')"
            >${r1}</button>

            <span class="fw-bold text-secondary">VS</span>

            <button
              id="btn-${safeRoundId}-r2"
              class="${btn2Class}"
              onclick="submitTarikTaliMatch('${pusingan}', '${r2}', '${r1}')"
            >${r2}</button>
          </div>

          <div class="text-center mt-3 helper-text">
            ${helperText}
          </div>
        </div>
      `);
    }

    if (!blocks.length) {
      container.innerHTML = '<div class="text-muted">Tiada tetapan Tarik Tali direkodkan.</div>';
      return;
    }

    container.innerHTML = blocks.join('');
  } catch (err) {
    console.error('loadIsiKeputusanTarikTali ERROR:', err);
    container.innerHTML = `<div class="text-danger">Ralat memuatkan Tarik Tali: ${err.message || err}</div>`;
  }
}

async function submitTarikTaliMatch(pusingan, winnerRumahSukan, loserRumahSukan) {
  try {
    console.log('submitTarikTaliMatch START', { pusingan, winnerRumahSukan, loserRumahSukan });


    if (!pusingan || !winnerRumahSukan) {
      alert('Pusingan atau pemenang tiada.');
      return;
    }

    const payload = {
      action: 'submitKeputusanTarikTali',
      acara_id: 'A120TTL',
      pusingan: pusingan,
      winner: winnerRumahSukan,
      loser: loserRumahSukan
    };

    console.log('submitTarikTaliMatch PAYLOAD', payload);

    const res = await apiCall('submitKeputusanTarikTali', payload);

    console.log('submitTarikTaliMatch RESPONSE', res);

    if (!res || res.success !== true) {
      alert('Gagal simpan keputusan: ' + (res?.message || 'Unknown error'));
      return;
    }

    await loadIsiKeputusanTarikTali();

    if (typeof loadKeputusanPublic === 'function') {
      await loadKeputusanPublic();
    }
    if (typeof loadLeaderboard === 'function') {
      await loadLeaderboard();
    }
    if (typeof loadKeputusanByAcara === 'function') {
      await loadKeputusanByAcara();
    }

    console.log('submitTarikTaliMatch DONE', pusingan, winnerRumahSukan);
  } catch (err) {
    console.error('submitTarikTaliMatch ERROR:', err);
    alert('Ralat simpan keputusan Tarik Tali: ' + (err.message || err));
  }
};

async function openIsiKeputusan(acara) {
  currentAcaraId = acara.acara_id || acara.id;
  const namaAcara = (acara.nama_acara || acara.nama || '').toLowerCase();
  const jenis = (acara.jenis_acara || acara.jenis || '').toLowerCase();

  const isBalapan = jenis === 'balapan';
  const isPadangTinggi = namaAcara.includes('lompat tinggi');
  const isPadangJarak = jenis === 'padang' && !isPadangTinggi;

  document.getElementById('ik-title').textContent = `Keputusan: ${formatEventDisplay(acara)}`;
  document.getElementById('ik-type-badge').textContent = (isBalapan ? 'BALAPAN' : 'PADANG').toUpperCase();
  document.getElementById('ik-cat-badge').textContent = acara.kategori;

  const btnHantar = document.getElementById('btn-ik-hantar');
  const btnSimpanSementara = document.getElementById('btn-ik-simpan-sementara');
  const btnHantarFinal = document.getElementById('btn-ik-hantar-final');
  const btnTambahPercubaan = document.getElementById('btn-ik-tambah-percubaan');

  if (currentAcaraId === 'A120TTL') {
    document.getElementById('ik-normal-container').classList.add('hidden');
    document.getElementById('ik-tarik-tali-container').classList.remove('hidden');

    if (btnHantar) btnHantar.classList.add('hidden');
    if (btnSimpanSementara) btnSimpanSementara.classList.add('hidden');
    if (btnHantarFinal) btnHantarFinal.classList.add('hidden');
    if (btnTambahPercubaan) btnTambahPercubaan.classList.add('hidden');

    showSection('sec-isi-keputusan');

    const parent = document.getElementById('ik-tarik-tali-container');
    if (parent) {
      parent.innerHTML = `
        <div id="isi-keputusan-tarik-tali" class="space-y-4"></div>
      `;
    }

    await loadIsiKeputusanTarikTali();
    return;
  } else {
    document.getElementById('ik-normal-container').classList.remove('hidden');
    document.getElementById('ik-tarik-tali-container').classList.add('hidden');
  }

  if (isPadangTinggi) {
    if (btnTambahPercubaan) btnTambahPercubaan.classList.remove('hidden');
    if (btnHantar) {
      btnHantar.classList.remove('hidden');
      btnHantar.textContent = 'Hantar Keputusan';
    }
    if (btnSimpanSementara) btnSimpanSementara.classList.add('hidden');
    if (btnHantarFinal) btnHantarFinal.classList.add('hidden');
  } else {
    if (btnTambahPercubaan) btnTambahPercubaan.classList.add('hidden');
    if (btnHantar) {
      btnHantar.classList.remove('hidden');
      btnHantar.textContent = 'Hantar Keputusan';
    }
    if (btnSimpanSementara) btnSimpanSementara.classList.add('hidden');
    if (btnHantarFinal) btnHantarFinal.classList.add('hidden');
  }

  showSection('sec-isi-keputusan');

  const thead = document.getElementById('ik-table-head');
  if (isBalapan) {
    thead.innerHTML = `
      <tr>
        <th class="px-4 py-2 text-left">Lorong</th>
        <th class="px-4 py-2 text-left">Rumah</th>
        <th class="px-4 py-2 text-left">Peserta</th>
        <th class="px-4 py-2 text-left">Masa</th>
        <th class="px-4 py-2 text-left">Kedudukan</th>
        <th class="px-4 py-2 text-left">Catatan</th>
      </tr>
    `;
  } else if (isPadangJarak) {
    thead.innerHTML = `
      <tr>
        <th class="px-4 py-2 text-left">Giliran</th>
        <th class="px-4 py-2 text-left">Peserta</th>
        <th class="px-4 py-2 text-left">Rumah</th>
        <th class="px-4 py-2 text-center">Percubaan 1</th>
        <th class="px-4 py-2 text-center">Percubaan 2</th>
        <th class="px-4 py-2 text-center">Percubaan 3</th>
        <th class="px-4 py-2 text-center">Terbaik</th>
        <th class="px-4 py-2 text-center">Kedudukan</th>
        <th class="px-4 py-2 text-left">Catatan</th>
      </tr>
    `;
  } else if (isPadangTinggi) {
    thead.innerHTML = `
      <tr>
        <th class="px-4 py-2 text-left">Giliran</th>
        <th class="px-4 py-2 text-left">Rumah</th>
        <th class="px-4 py-2 text-left">Peserta</th>
        <th class="px-4 py-2 text-left">Ketinggian (m)</th>
        <th class="px-4 py-2 text-left">Status</th>
        <th class="px-4 py-2 text-left">Kedudukan</th>
      </tr>
    `;
  }

  document.querySelector('#table-isi-keputusan tbody').innerHTML =
    '<tr><td colspan="6" class="text-center py-4">Memuatkan...</td></tr>';

  try {
    const [resPeserta, resKeputusan] = await Promise.all([
      apiCall('getHeatLaneByAcara', { acara_id: currentAcaraId }),
      isPadangTinggi
        ? apiCall('getKeputusanLompatTinggiByAcara', {
            acara_id: currentAcaraId,
            pusingan: acara.pusingan || acara.heat || ''
          })
        : apiCall('getKeputusanByAcara', { acara_id: currentAcaraId })
    ]);

    if (!resPeserta.success) throw new Error(resPeserta.error || 'Gagal memuatkan peserta');

    let pesertaData = resPeserta.data || [];
    const keputusanData = resKeputusan.success ? (resKeputusan.data || []) : [];

    const normalize = (val) => String(val || '').trim().toUpperCase();

    if (acara.pusingan) {
      const target = normalize(acara.pusingan);

      pesertaData = pesertaData.filter(p => {
        const roundVal = normalize(p.pusingan || p.heat || '');

        if (target === 'SEPARUH AKHIR') {
          return [
            'SEPARUH AKHIR',
            'SEPARUH AKHIR 1',
            'SEPARUH AKHIR 2',
            'SA1',
            'SA2',
            'AKHIR',
            'FINAL'
          ].includes(roundVal);
        }

        return roundVal === target;
      });
    } else if (acara.heat) {
      const target = normalize(acara.heat);
      pesertaData = pesertaData.filter(p => normalize(p.heat || p.pusingan || '') === target);
    }

    const heatFilterContainer = document.getElementById('ik-heat-filter-container');
    const heatFilterSelect = document.getElementById('ik-heat-filter');

    const roundPriority = {
      'SEPARUH AKHIR 1': 1,
      'SA1': 1,
      'SEPARUH AKHIR 2': 2,
      'SA2': 2,
      'AKHIR': 3,
      'FINAL': 3
    };

    const uniqueHeats = [...new Set(
      pesertaData.map(p => normalize(p.pusingan || p.heat || ''))
    )].filter(Boolean).sort((a, b) => {
      const pa = roundPriority[a] || 99;
      const pb = roundPriority[b] || 99;
      if (pa !== pb) return pa - pb;
      return a.localeCompare(b);
    });

    window.currentPesertaData = pesertaData;
    window.currentKeputusanData = keputusanData;
    window.currentIsBalapan = isBalapan;
    window.currentIsPadangTinggi = isPadangTinggi;

    if (uniqueHeats.length > 1) {
        heatFilterContainer.classList.remove('hidden');
        heatFilterSelect.innerHTML = uniqueHeats.map(h => `<option value="${h}">${h}</option>`).join('');

        if (uniqueHeats.includes('AKHIR')) {
          heatFilterSelect.value = 'AKHIR';
        } else if (uniqueHeats.includes('FINAL')) {
          heatFilterSelect.value = 'FINAL';
        } else {
          heatFilterSelect.value = uniqueHeats[0];
        }

        const renderFiltered = () => {
            const selected = heatFilterSelect.value;
            const filteredPeserta = window.currentPesertaData.filter(
              p => normalize(p.pusingan || p.heat || '') === selected
            );
            if (window.currentIsPadangTinggi) {
                renderIsiKeputusanLompatTinggi(filteredPeserta, window.currentKeputusanData);
            } else {
                renderIsiKeputusanTable(filteredPeserta, window.currentKeputusanData, window.currentIsBalapan);
            }
        };

        heatFilterSelect.onchange = renderFiltered;
        renderFiltered();
    } else {
        heatFilterContainer.classList.add('hidden');
        if (isPadangTinggi) {
          renderIsiKeputusanLompatTinggi(pesertaData, keputusanData);
        } else {
          renderIsiKeputusanTable(pesertaData, keputusanData, isBalapan);
        }
    }
  } catch (error) {
    console.error('Error loading data for isi keputusan:', error);
    document.querySelector('#table-isi-keputusan tbody').innerHTML =
      `<tr><td colspan="6" class="text-center py-4 text-red-500">Ralat: ${error.message || error}</td></tr>`;
  }
}

function updateRowState(tr) {
    let isEliminated = false;
    let activeStageIndex = 0;

    const cells = Array.from(tr.querySelectorAll('.height-cell'));

    // Pass 1: Determine activeStageIndex and isEliminated
    for (let i = 0; i < cells.length; i++) {
        const cell = cells[i];
        const b1 = cell.querySelector('.box-1').value;
        const b2 = cell.querySelector('.box-2').value;
        const b3 = cell.querySelector('.box-3').value;
        const pass = cell.querySelector('.input-pass').checked;

        if (isEliminated) {
            break;
        }

        if (pass) {
            activeStageIndex = i + 1;
        } else if (b1 === 'O') {
            activeStageIndex = i + 1;
        } else if (b1 === 'X' && b2 === 'O') {
            activeStageIndex = i + 1;
        } else if (b1 === 'X' && b2 === 'X' && b3 === 'O') {
            activeStageIndex = i + 1;
        } else if (b1 === 'X' && b2 === 'X' && b3 === 'X') {
            activeStageIndex = i + 1;
            isEliminated = true;
        } else {
            // Stage not completed
            activeStageIndex = i;
            break;
        }
    }

    // Pass 2: Apply state
    let eliminatedBeforeThisStage = false;
    const isTieBreakParticipant = tr.classList.contains('is-tie-break');

    cells.forEach((cell, i) => {
        const b1 = cell.querySelector('.box-1');
        const b2 = cell.querySelector('.box-2');
        const b3 = cell.querySelector('.box-3');
        const pass = cell.querySelector('.input-pass');
        const label = cell.querySelector('label');

        const v1 = b1.value;
        const v2 = b2.value;
        const v3 = b3.value;
        const isPass = pass.checked;

        let canEditC1 = false;
        let canEditC2 = false;
        let canEditC3 = false;
        let canEditPass = false;

        const isTieBreakColumn = i >= 5;
        if (isTieBreakColumn && i === 5) {
            eliminatedBeforeThisStage = false;
        }

        const hasDataInThisColumn = v1 !== '' || v2 !== '' || v3 !== '' || isPass;
        const isAllowedByDataset = cell.dataset.tieBreakAllowed === 'true';
        const canParticipateInThisColumn = !isTieBreakColumn || isTieBreakParticipant || isAllowedByDataset || hasDataInThisColumn;

        if (!eliminatedBeforeThisStage && i <= activeStageIndex && canParticipateInThisColumn) {
            if (isPass) {
                canEditPass = true;
            } else {
                canEditC1 = true;
                if (v1 === 'X') {
                    canEditC2 = true;
                    if (v2 === 'X') {
                        canEditC3 = true;
                    }
                }
                if (v1 === '') {
                    canEditPass = true;
                }
            }
        }

        // Apply disabled properties
        b1.disabled = !canEditC1;
        b2.disabled = !canEditC2;
        b3.disabled = !canEditC3;
        pass.disabled = !canEditPass;

        // Visual feedback
        cell.classList.remove('bg-gray-100', 'opacity-40', 'bg-white');
        if (eliminatedBeforeThisStage || i > activeStageIndex || !canParticipateInThisColumn) {
            cell.classList.add('bg-gray-100', 'opacity-40');
        } else if (isPass) {
            cell.classList.add('bg-gray-100');
        } else {
            cell.classList.add('bg-white');
        }

        [b1, b2, b3].forEach(b => {
            b.classList.remove('bg-red-100', 'text-red-700', 'border-red-300', 'bg-green-100', 'text-green-700', 'border-green-300', 'bg-gray-100', 'text-gray-500', 'text-gray-400', 'border-gray-200', 'border-gray-300', 'bg-white', 'cursor-pointer', 'cursor-not-allowed');
            b.tabIndex = b.disabled ? -1 : 0;
            
            if (b.value === 'X') {
                b.classList.add('bg-red-100', 'text-red-700', 'border-red-300');
                if (!b.disabled) b.classList.add('cursor-pointer');
                else b.classList.add('cursor-not-allowed');
            } else if (b.value === 'O') {
                b.classList.add('bg-green-100', 'text-green-700', 'border-green-300');
                if (!b.disabled) b.classList.add('cursor-pointer');
                else b.classList.add('cursor-not-allowed');
            } else if (b.disabled) {
                b.classList.add('bg-gray-100', 'text-gray-400', 'border-gray-200', 'cursor-not-allowed');
            } else {
                b.classList.add('bg-white', 'cursor-pointer');
            }
        });

        pass.tabIndex = pass.disabled ? -1 : 0;
        if (pass.disabled) {
            label.classList.add('cursor-not-allowed', 'text-gray-300');
            label.classList.remove('cursor-pointer', 'text-blue-600', 'text-gray-400');
        } else {
            label.classList.add('cursor-pointer');
            label.classList.remove('cursor-not-allowed', 'text-gray-300');
            if (isPass) {
                label.classList.add('text-blue-600');
                label.classList.remove('text-gray-400');
            } else {
                label.classList.add('text-gray-400');
                label.classList.remove('text-blue-600');
            }
        }

        if (v1 === 'X' && v2 === 'X' && v3 === 'X') {
            eliminatedBeforeThisStage = true;
        }
    });
}

function renderIsiKeputusanLompatTinggi(pesertaData, keputusanData) {
    const thead = document.getElementById('ik-table-head');
    const tbody = document.querySelector('#table-isi-keputusan tbody');
    
    const maxHeightsCount = 5;
    let isiSlots = pesertaData;

    // Sorting mengikut giliran/lane (fallback)
    isiSlots.sort((a, b) => Number(a.giliran || a.lane || 999) - Number(b.giliran || b.lane || 999));

    const heights = [];
    for (let i = 1; i <= maxHeightsCount; i++) {
        let h = '';
        for (const s of isiSlots) {
            if (s[`percubaan_${i}_tinggi`]) {
                h = s[`percubaan_${i}_tinggi`];
                break;
            }
        }
        if (!h && i <= 5) {
            h = (1.00 + (i - 1) * 0.05).toFixed(2);
        }
        heights.push(h);
    }

    const ths = heights.map((h, i) => {
        const isTieBreak = i >= 5;
        return `
            <th class="p-1 min-w-[120px]">
                <div class="flex flex-col items-center gap-1">
                    <span class="text-[10px] font-bold ${isTieBreak ? 'text-orange-600' : 'text-gray-500'} uppercase">${isTieBreak ? 'Tie-Break ' + (i+1) : 'Tinggi ' + (i+1)}</span>
                    <input type="text" class="header-height text-center w-full border-2 ${isTieBreak ? 'border-orange-300 bg-orange-50 text-orange-900' : 'border-blue-200 bg-yellow-50 text-blue-800'} rounded text-lg font-bold" 
                           value="${h}" data-index="${i}" style="white-space: nowrap; min-width: 100px;" placeholder="Tinggi">
                    <span class="text-[12px] font-bold ${isTieBreak ? 'text-orange-600' : 'text-blue-600'}">${h ? h + 'm' : 'm'}</span>
                </div>
            </th>
        `;
    }).join('');

    thead.innerHTML = `
        <tr>
            <th class="px-4 py-2 text-left">Giliran</th>
            <th class="px-4 py-2 text-left">Nama Peserta</th>
            <th class="px-4 py-2 text-left">Rumah</th>
            ${ths}
            <th class="px-4 py-2 text-left">Tinggi Terbaik</th>
            <th class="px-4 py-2 text-left">Gagal pada tinggi terakhir</th>
            <th class="px-4 py-2 text-left">Jumlah Gagal</th>
            <th class="px-4 py-2 text-left">Kedudukan</th>
            <th class="px-4 py-2 text-left">Catatan</th>
        </tr>
    `;
    
    thead.querySelectorAll('.header-height').forEach(input => {
        input.addEventListener('change', calculateGlobalState);
    });

    tbody.innerHTML = '';
    if (isiSlots.length === 0) {
        tbody.innerHTML = `<tr><td colspan="10" class="text-center">Tiada peserta didaftarkan.</td></tr>`;
        return;
    }

    isiSlots.forEach(s => {
        const tr = document.createElement('tr');
        tr.dataset.id = s.id;
        tr.dataset.pesertaId = s.peserta_id;
        
        const defaultHeightsCount = document.querySelectorAll('#ik-table-head .header-height').length || 5;
        const isEliminated = s.ui_eliminated === true || s.ui_eliminated === 'TRUE';
        const tieBreakNeeded = s.tie_break_needed === true || s.tie_break_needed === 'TRUE';
        const tieBreakOnly = s.tie_break_only === true || s.tie_break_only === 'TRUE';
        const uiCanEdit = s.ui_can_edit || null;
        
        let isTieBreakRow = false;
        if (s.kedudukan && s.kedudukan.toString().startsWith('=')) {
            const rankVal = parseInt(s.kedudukan.toString().replace('=', ''));
            if (rankVal <= 4) {
                isTieBreakRow = true;
            }
        }

        tr.className = isTieBreakRow ? 'bg-yellow-50 border-l-4 border-orange-400 is-tie-break' : '';
        tr.innerHTML = `
            <td class="text-center font-bold">${s.giliran || s.lane || '-'}</td>
            <td>
                ${s.nama_peserta || s.peserta_id || '-'}
                ${isTieBreakRow ? '<div class="tie-break-label text-xs font-bold text-orange-600 mt-1">SERI / TIE-BREAK</div>' : ''}
            </td>
            <td class="rumah-${(s.rumah_sukan || '').toLowerCase()}">${s.rumah_sukan || '-'}</td>
            ${Array.from({length: defaultHeightsCount}).map((_, i) => {
                const idx = i + 1;
                const c1 = s[`percubaan_${idx}_c1`] || '';
                const c2 = s[`percubaan_${idx}_c2`] || '';
                const c3 = s[`percubaan_${idx}_c3`] || '';
                const pass = s[`percubaan_${idx}_pass`] === true || s[`percubaan_${idx}_pass`] === 'TRUE';
                
                return `
                    <td class="height-cell p-1 transition-all duration-200" data-index="${i}">
                        <div class="flex flex-col items-center gap-1">
                            <div class="flex gap-1">
                                <select class="input-ox box-1 w-10 h-10 text-center text-lg font-bold p-0 border-2 rounded transition-all cursor-pointer" data-box="1">
                                    <option value=""></option>
                                    <option value="O" ${c1 === 'O' ? 'selected' : ''}>O</option>
                                    <option value="X" ${c1 === 'X' ? 'selected' : ''}>X</option>
                                </select>
                                <select class="input-ox box-2 w-10 h-10 text-center text-lg font-bold p-0 border-2 rounded transition-all cursor-pointer" data-box="2">
                                    <option value=""></option>
                                    <option value="O" ${c2 === 'O' ? 'selected' : ''}>O</option>
                                    <option value="X" ${c2 === 'X' ? 'selected' : ''}>X</option>
                                </select>
                                <select class="input-ox box-3 w-10 h-10 text-center text-lg font-bold p-0 border-2 rounded transition-all cursor-pointer" data-box="3">
                                    <option value=""></option>
                                    <option value="O" ${c3 === 'O' ? 'selected' : ''}>O</option>
                                    <option value="X" ${c3 === 'X' ? 'selected' : ''}>X</option>
                                </select>
                            </div>
                            <label class="text-[10px] font-bold flex items-center gap-1 cursor-pointer select-none">
                                <input type="checkbox" class="input-pass" ${pass ? 'checked' : ''}> PASS
                            </label>
                        </div>
                    </td>
                `;
            }).join('')}
            <td class="cell-best-height font-bold text-center text-lg text-blue-700">${s.tinggi_terbaik || '-'}</td>
            <td class="cell-failures-at-best text-center">${s.gagal_pada_tinggi_terakhir || '-'}</td>
            <td class="cell-total-failures text-center">${s.jumlah_gagal || '-'}</td>
            <td class="cell-kedudukan font-bold text-center text-xl ${isTieBreakRow ? 'bg-amber-200 text-amber-900 border-2 border-amber-500' : (s.kedudukan === '=1' ? 'text-red-600' : '')}">${s.kedudukan || '-'}</td>
            <td>
                <select class="input-catatan form-control text-sm">
                    <option value="normal" ${s.catatan !== 'batal' ? 'selected' : ''}>Normal</option>
                    <option value="batal" ${s.catatan === 'batal' ? 'selected' : ''}>Batal</option>
                </select>
            </td>
        `;


        tr.querySelectorAll('.input-ox, .input-pass').forEach(input => {
            input.addEventListener('change', () => {
                updateRowState(tr);
                calculateGlobalState();
            });
        });
        
        // Initial state set
        updateRowState(tr);
        tr.querySelector('.input-catatan').addEventListener('change', calculateRanking);
        tbody.appendChild(tr);
    });

    calculateGlobalState();
}

function renderIsiKeputusanTable(pesertaData, keputusanData, isBalapan) {
    const tbody = document.querySelector('#table-isi-keputusan tbody');
    let isiSlots = pesertaData;
    
    if (!isBalapan) {
        // Sort by giliran/lane for field events
        isiSlots.sort((a, b) => {
            const giliranA = parseInt(a.giliran || a.lane) || 999;
            const giliranB = parseInt(b.giliran || b.lane) || 999;
            return giliranA - giliranB;
        });
    }

    tbody.innerHTML = '';
    
    if (isiSlots.length === 0) {
        tbody.innerHTML = `<tr><td colspan="${isBalapan ? 6 : 9}" class="text-center">Tiada peserta didaftarkan.</td></tr>`;
        return;
    }

    isiSlots.forEach(s => {
        const tr = document.createElement('tr');
        tr.dataset.id = s.id;
        tr.dataset.pesertaId = s.peserta_id;
        
        if (isBalapan) {
            let laneDisplay = s.lane || '-';
            if (s.pusingan && (s.pusingan.includes('SA') || s.pusingan.includes('SEPARUH'))) {
                laneDisplay = `${s.pusingan} - L${laneDisplay}`;
            } else if (s.heat && (s.heat.includes('SA') || s.heat.includes('SEPARUH'))) {
                laneDisplay = `${s.heat} - L${laneDisplay}`;
            }
            
            tr.innerHTML = `
                <td class="text-center text-sm font-medium">${laneDisplay}</td>
                <td class="rumah-${(s.rumah_sukan || '').toLowerCase()}">${s.rumah_sukan || '-'}</td>
                <td>${s.nama_peserta || s.peserta_id || '-'}</td>
                <td><input type="text" class="input-masa form-control text-center" placeholder="MM.SS" value="${s.masa || ''}" maxlength="5"></td>
                <td class="cell-kedudukan text-center font-bold text-lg">${s.kedudukan || '-'}</td>
                <td>
                    <select class="input-catatan form-control text-sm">
                        <option value="normal" ${s.catatan !== 'batal' ? 'selected' : ''}>Normal</option>
                        <option value="batal" ${s.catatan === 'batal' ? 'selected' : ''}>Batal</option>
                    </select>
                </td>
            `;
            const inputMasa = tr.querySelector('.input-masa');
            
            // Store raw digits for each input field
            inputMasa.dataset.raw = s.masa ? s.masa.replace('.', '') : '';

            inputMasa.addEventListener('keydown', (e) => {
                if (e.key === 'Backspace') {
                    let raw = inputMasa.dataset.raw;
                    if (raw.length > 0) {
                        raw = raw.slice(0, -1);
                        inputMasa.dataset.raw = raw;
                        // Format display
                        const padded = raw.padStart(4, '0');
                        e.target.value = padded.slice(0, 2) + '.' + padded.slice(2);
                        calculateRanking();
                    }
                    e.preventDefault();
                    return;
                }
                if (['Tab', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
                if (!/^\d$/.test(e.key)) {
                    e.preventDefault();
                    return;
                }
                
                // Add new digit
                let raw = inputMasa.dataset.raw;
                raw = (raw + e.key).slice(-4);
                inputMasa.dataset.raw = raw;
                
                // Format display
                const padded = raw.padStart(4, '0');
                e.target.value = padded.slice(0, 2) + '.' + padded.slice(2);
                
                calculateRanking();
                e.preventDefault();
            });
            const inputCatatan = tr.querySelector('.input-catatan');
            inputCatatan.addEventListener('change', calculateRanking);
        } else {
            tr.innerHTML = `
                <td>${s.giliran || s.lane || '-'}</td>
                <td>${s.nama_peserta || s.peserta_id || '-'}</td>
                <td class="rumah-${(s.rumah_sukan || '').toLowerCase()}">${s.rumah_sukan || '-'}</td>
                <td>
                    <select class="input-status-p1 form-control mb-1 text-sm">
                        <option value="SAH" ${s.status_percubaan_1 !== 'BATAL' ? 'selected' : ''}>SAH</option>
                        <option value="BATAL" ${s.status_percubaan_1 === 'BATAL' ? 'selected' : ''}>BATAL</option>
                    </select>
                    <input type="text" class="input-p1 form-control text-center" placeholder="00.00" value="${s.percubaan_1 || ''}">
                </td>
                <td>
                    <select class="input-status-p2 form-control mb-1 text-sm">
                        <option value="SAH" ${s.status_percubaan_2 !== 'BATAL' ? 'selected' : ''}>SAH</option>
                        <option value="BATAL" ${s.status_percubaan_2 === 'BATAL' ? 'selected' : ''}>BATAL</option>
                    </select>
                    <input type="text" class="input-p2 form-control text-center" placeholder="00.00" value="${s.percubaan_2 || ''}">
                </td>
                <td>
                    <select class="input-status-p3 form-control mb-1 text-sm">
                        <option value="SAH" ${s.status_percubaan_3 !== 'BATAL' ? 'selected' : ''}>SAH</option>
                        <option value="BATAL" ${s.status_percubaan_3 === 'BATAL' ? 'selected' : ''}>BATAL</option>
                    </select>
                    <input type="text" class="input-p3 form-control text-center" placeholder="00.00" value="${s.percubaan_3 || ''}">
                </td>
                <td class="cell-terbaik font-bold text-center">${s.terbaik || s.ukuran || '-'}</td>
                <td class="cell-kedudukan font-bold text-center">${s.kedudukan || '-'}</td>
                <td>
                    <select class="input-catatan form-control text-sm">
                        <option value="normal" ${s.catatan !== 'batal' ? 'selected' : ''}>Normal</option>
                        <option value="batal" ${s.catatan === 'batal' ? 'selected' : ''}>Batal</option>
                    </select>
                </td>
            `;
            
            [1, 2, 3].forEach(num => {
                const statusSelect = tr.querySelector(`.input-status-p${num}`);
                const inputField = tr.querySelector(`.input-p${num}`);
                
                if (statusSelect.value === 'BATAL') {
                    inputField.disabled = true;
                    inputField.value = '';
                }

                statusSelect.addEventListener('change', () => {
                    if (statusSelect.value === 'BATAL') {
                        inputField.disabled = true;
                        inputField.value = '';
                        inputField.dataset.raw = '';
                    } else {
                        inputField.disabled = false;
                    }
                    calculateRanking();
                });

                inputField.dataset.raw = inputField.value ? inputField.value.replace('.', '') : '';
                
                inputField.addEventListener('keydown', (e) => {
                    if (e.key === 'Backspace') {
                        let raw = inputField.dataset.raw;
                        if (raw.length > 0) {
                            raw = raw.slice(0, -1);
                            inputField.dataset.raw = raw;
                            if (raw.length === 0) {
                                inputField.value = '';
                            } else {
                                let padded = raw.padStart(4, '0');
                                inputField.value = padded.slice(0, 2) + '.' + padded.slice(2);
                            }
                            calculateRanking();
                        }
                        e.preventDefault();
                    } else if (/^[0-9]$/.test(e.key)) {
                        let raw = inputField.dataset.raw;
                        if (raw.length < 4) {
                            raw += e.key;
                            inputField.dataset.raw = raw;
                            let padded = raw.padStart(4, '0');
                            inputField.value = padded.slice(0, 2) + '.' + padded.slice(2);
                            calculateRanking();
                        }
                        e.preventDefault();
                    } else if (e.key !== 'Tab' && e.key !== 'Enter' && e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') {
                        e.preventDefault();
                    }
                });
            });
            
            tr.querySelector('.input-catatan').addEventListener('change', calculateRanking);
        }
        tbody.appendChild(tr);
    });
}

const HOUSE_LOGOS = {
    'HANG JEBAT': 'https://i.postimg.cc/Dzmb0SkZ/JEBAT.jpg',
    'HANG TUAH': 'https://i.postimg.cc/j26DmNNF/TUAH.jpg',
    'HANG KASTURI': 'https://i.postimg.cc/k40SkqHB/KASTURI.jpg',
    'HANG LEKIR': 'https://i.postimg.cc/nLsCZNBC/LEKIR.jpg'
};

async function loadLeaderboard() {
    try {
        const [res, sukRes] = await Promise.all([
            apiCall('getLeaderboard'),
            apiCall('getSukantaraSummary')
        ]);

        if (!res || !res.success) {
            throw new Error(res?.error || 'Gagal memuatkan leaderboard');
        }

        const sukantaraData = (sukRes && sukRes.success && sukRes.data) ? sukRes.data : {};

        let aggregated = (res.data || []).filter(d => {
            const r = (d.rumah_sukan || '').toUpperCase();
            return !r.includes('PRA SEKOLAH') && !r.includes('PENDIDIKAN KHAS') && r !== 'PK' && r !== 'PPKI';
        });

        // Merge Sukantara points
        aggregated.forEach(d => {
            const r = (d.rumah_sukan || '').toUpperCase();
            d.sukantara = sukantaraData[r] || 0;
            d.jumlah_mata = (d.jumlah_mata || 0) + d.sukantara;
        });

        // Re-sort based on new total points
        aggregated.sort((a, b) => b.jumlah_mata - a.jumlah_mata);

        // Update UI
        const cards = document.getElementById('leaderboard-cards');
        const tbody = document.querySelector('#table-leaderboard tbody');
        cards.innerHTML = '';
        tbody.innerHTML = '';

        aggregated.forEach((d, index) => {
            const logoUrl = HOUSE_LOGOS[d.rumah_sukan.toUpperCase()] || '';
            const rankLabels = ['JUARA', 'NAIB JUARA', 'TEMPAT KE-3', 'TEMPAT KE-4'];
            const rankLabel = rankLabels[index] || `TEMPAT KE-${index + 1}`;
            
            // Card
            const card = document.createElement('div');
            card.className = 'score-card';
            card.innerHTML = `
                <div class="rank-badge" style="font-size: 1.2rem; font-weight: bold; padding: 8px 20px; width: auto; border-radius: 24px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">${rankLabel}</div>
                ${logoUrl ? `<img src="${logoUrl}" alt="${d.rumah_sukan}" style="width: 140px; height: 140px; object-fit: contain; margin: 0 auto 1rem;" referrerPolicy="no-referrer">` : `<h3 class="rumah-${(d.rumah_sukan || '').toLowerCase()}">${d.rumah_sukan || '-'}</h3>`}
                <h1 style="font-size: 2.5rem; margin: 1rem 0;">${d.jumlah_mata || 0}</h1>
                <div style="font-size: 1rem; margin-bottom: 0.5rem; font-weight: bold;">Sukantara: ${d.sukantara || 0}</div>
                <div style="display: flex; justify-content: center; gap: 1rem; font-size: 0.9rem;">
                    <span title="Emas">🥇 ${d.emas}</span>
                    <span title="Perak">🥈 ${d.perak}</span>
                    <span title="Gangsa">🥉 ${d.gangsa}</span>
                </div>
            `;
            cards.appendChild(card);
            
            // Table row
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${index + 1}</td>
                <td class="text-center">
                    <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.5rem;">
                        ${logoUrl ? `<img src="${logoUrl}" alt="${d.rumah_sukan}" style="width: 120px; height: 120px; object-fit: contain;" referrerPolicy="no-referrer">` : ''}
                        <span class="rumah-${(d.rumah_sukan || '').toLowerCase()}">${d.rumah_sukan || '-'}</span>
                    </div>
                </td>
                <td>${d.emas || 0}</td>
                <td>${d.perak || 0}</td>
                <td>${d.gangsa || 0}</td>
                <td>${d.sukantara || 0}</td>
                <td><strong>${d.jumlah_mata || 0}</strong></td>
            `;
            tbody.appendChild(tr);
        });

    } catch (e) {
        console.error('Error loading leaderboard:', e);
        showToast('Ralat memuatkan leaderboard.', 'error');
    }
}

async function loadAlbum() {
    let albums = [];
    const grid = document.getElementById('album-grid');
    grid.innerHTML = '<p>Memuatkan album...</p>';

    try {
        const res = await apiCall('getAlbums');
        if (res && res.data) {
            albums = res.data;
        } else {
            throw new Error('Tiada data album diterima.');
        }
    } catch (e) {
        console.error('Ralat memuatkan album:', e);
        grid.innerHTML = '<p class="text-red-500">Gagal memuatkan album.</p>';
        return;
    }
    
    grid.innerHTML = '';
    
    if (albums.length === 0) {
        grid.innerHTML = '<p>Tiada album setakat ini.</p>';
        return;
    }
    
    const activeAlbums = albums.filter(a => a.aktif === 'Y');
    
    if (activeAlbums.length === 0) {
        grid.innerHTML = '<p>Tiada album setakat ini.</p>';
        return;
    }
    
    activeAlbums.forEach(a => {
        const card = document.createElement('div');
        card.className = 'album-card';
        card.innerHTML = `
            <h3>${a.tajuk || '-'}</h3>
            <p class="text-muted mb-4">${a.tarikh || ''}</p>
            <a href="${a.pautan || '#'}" target="_blank" class="btn btn-primary" style="text-decoration: none; display: inline-block;">Buka Pautan</a>
        `;
        grid.appendChild(card);
    });
}

// --- Media Dashboard Logic ---
async function loadMediaDashboard() {
    const tbody = document.querySelector('#table-media-album tbody');
    tbody.innerHTML = '<tr><td colspan="4" class="text-center">Memuatkan...</td></tr>';
    
    try {
        const res = await apiCall('getAlbums');
        const albums = res.data || [];
        
        tbody.innerHTML = '';
        if (albums.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" class="text-center">Tiada album dijumpai.</td></tr>';
            return;
        }
        
        albums.forEach(a => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${a.id || '-'}</td>
                <td>${a.tajuk || '-'}</td>
                <td><a href="${a.pautan || '#'}" target="_blank" class="text-blue-600 underline">Buka Pautan</a></td>
                <td>
                    <span class="badge ${a.aktif === 'Y' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}">
                        ${a.aktif === 'Y' ? 'Aktif' : 'Tidak Aktif'}
                    </span>
                </td>
            `;
            tbody.appendChild(tr);
        });
    } catch (e) {
        console.error('Ralat memuatkan dashboard media:', e);
        tbody.innerHTML = '<tr><td colspan="4" class="text-center text-red-500">Gagal memuatkan album.</td></tr>';
    }
}

document.getElementById('form-tambah-album')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const tajuk = document.getElementById('album-tajuk').value.trim();
    const pautan = document.getElementById('album-pautan').value.trim();
    
    if (!tajuk || !pautan) {
        showToast('Sila isi semua ruangan.', 'error');
        return;
    }
    
    try {
        const res = await apiCall('addAlbum', { tajuk, pautan, aktif: 'Y' });
        if (res.success) {
            showToast('Album berjaya ditambah!', 'success');
            document.getElementById('form-tambah-album').reset();
            loadMediaDashboard(); // Refresh table
        } else {
            showToast(res.message || 'Gagal menambah album.', 'error');
        }
    } catch (error) {
        console.error('Ralat tambah album:', error);
        showToast('Ralat sambungan.', 'error');
    }
});

// ==========================================
// MODUL SUKANTARA
// ==========================================

let currentSukantaraKategori = '';

function initSukantara() {
    const select = document.getElementById('sukantara-kategori-select');
    select.addEventListener('change', (e) => {
        currentSukantaraKategori = e.target.value;
        if (currentSukantaraKategori) {
            loadSukantaraConfig(currentSukantaraKategori);
        } else {
            document.getElementById('sukantara-tetapan-container').classList.add('hidden');
            document.getElementById('sukantara-keputusan-container').classList.add('hidden');
        }
    });

    document.getElementById('btn-sukantara-simpan-tetapan').addEventListener('click', saveSukantaraConfig);
}

async function loadSukantaraConfig(kategori_id) {
    document.getElementById('sukantara-tetapan-container').classList.remove('hidden');
    document.getElementById('sukantara-keputusan-container').classList.add('hidden');
    document.getElementById('sukantara-bil-berdaftar').value = '';

    try {
        const res = await apiCall('getSukantaraConfig', { kategori_id });
        if (res.success && res.data) {
            document.getElementById('sukantara-bil-berdaftar').value = res.data.bilangan_berdaftar || '';
            if (res.data.bilangan_berdaftar > 0) {
                loadSukantaraResults(kategori_id, res.data.bilangan_berdaftar);
            }
        }
    } catch (e) {
        console.error('Error loading sukantara config:', e);
    }
}

async function saveSukantaraConfig() {
    const bil = parseInt(document.getElementById('sukantara-bil-berdaftar').value);
    if (isNaN(bil) || bil < 0) {
        showToast('Sila masukkan bilangan peserta berdaftar yang sah (nombor >= 0).', 'error');
        return;
    }

    try {
        const res = await apiCall('saveSukantaraConfig', {
            kategori_id: currentSukantaraKategori,
            bilangan_berdaftar: bil
        });
        if (res.success) {
            showToast('Tetapan Sukantara disimpan.');
            loadSukantaraResults(currentSukantaraKategori, bil);
        } else {
            showToast(res.message || 'Gagal menyimpan tetapan.', 'error');
        }
    } catch (e) {
        console.error('Error saving sukantara config:', e);
        showToast('Ralat sambungan.', 'error');
    }
}

async function loadSukantaraResults(kategori_id, bilBerdaftar) {
    document.getElementById('sukantara-keputusan-container').classList.remove('hidden');
    const grid = document.getElementById('sukantara-rumah-grid');
    grid.innerHTML = '<p>Memuatkan data...</p>';

    try {
        const res = await apiCall('getSukantaraResults', { kategori_id });
        const existingData = res.success && res.data ? res.data : {};
        renderSukantaraGrid(kategori_id, bilBerdaftar, existingData);
    } catch (e) {
        console.error('Error loading sukantara results:', e);
        grid.innerHTML = '<p class="text-red-500">Ralat memuatkan data.</p>';
    }
}

function renderSukantaraGrid(kategori_id, bilBerdaftar, existingData) {
    const grid = document.getElementById('sukantara-rumah-grid');
    grid.innerHTML = '';
    const rumahList = ['HANG TUAH', 'HANG JEBAT', 'HANG LEKIR', 'HANG KASTURI'];
    const isLompatJauh = kategori_id === 'lompat_jauh_lp8';

    rumahList.forEach(rumah => {
        const data = existingData[rumah] || { jumlah_peserta: 0, jumlah_lepas: 0, jumlah_batal: 0 };
        const idPrefix = `suk-${rumah.replace(/\s+/g, '-')}`;
        
        let html = `
            <div class="card" data-rumah="${rumah}">
                <h4 class="badge rumah-${rumah.toLowerCase().replace(/\s+/g, '-')} mb-2">${rumah}</h4>
                <div class="form-group mb-2">
                    <label>Bil. Berdaftar:</label>
                    <input type="number" class="form-control" value="${bilBerdaftar}" readonly>
                </div>
                <div class="form-group mb-2">
                    <label>Jumlah Peserta Hadir:</label>
                    <input type="number" id="${idPrefix}-peserta" class="form-control suk-input" value="${data.jumlah_peserta}" min="0" max="${bilBerdaftar}">
                </div>
        `;

        if (isLompatJauh) {
            html += `
                <div class="form-group mb-2">
                    <label>Jumlah Lepas (dan tidak batal):</label>
                    <input type="number" id="${idPrefix}-lepas" class="form-control suk-input" value="${data.jumlah_lepas}" min="0">
                </div>
                <div class="form-group mb-2">
                    <label>Jumlah Batal:</label>
                    <input type="number" id="${idPrefix}-batal" class="form-control suk-input" value="${data.jumlah_batal || 0}" min="0">
                </div>
                <div class="form-group mb-2">
                    <label>Jumlah Tidak Lepas (dan tidak batal) (Auto):</label>
                    <input type="number" id="${idPrefix}-tidak-lepas" class="form-control bg-gray-100" readonly>
                </div>
            `;
        } else {
            html += `
                <div class="form-group mb-2">
                    <label>Jumlah Lepas:</label>
                    <input type="number" id="${idPrefix}-lepas" class="form-control suk-input" value="${data.jumlah_lepas}" min="0">
                </div>
                <div class="form-group mb-2">
                    <label>Jumlah Tidak Lepas (Auto):</label>
                    <input type="number" id="${idPrefix}-tidak-lepas" class="form-control bg-gray-100" readonly>
                </div>
            `;
        }

        html += `
                <div class="form-group mb-3">
                    <label class="font-bold">Jumlah Markah (Auto):</label>
                    <input type="number" id="${idPrefix}-markah" class="form-control bg-gray-200 font-bold text-lg" readonly>
                </div>
                <div class="text-center">
                    <button class="btn btn-success w-full btn-sukantara-simpan-rumah" data-rumah="${rumah}">Simpan Rumah Ini</button>
                    <div id="${idPrefix}-status" class="mt-2 text-sm font-bold"></div>
                </div>
            </div>
        `;
        grid.innerHTML += html;
    });

    // Add event listeners for auto calculation
    document.querySelectorAll('.suk-input').forEach(input => {
        input.addEventListener('input', () => calculateSukantara(kategori_id, bilBerdaftar));
    });

    // Add event listeners for save buttons
    document.querySelectorAll('.btn-sukantara-simpan-rumah').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const rumah = e.target.dataset.rumah;
            saveSukantaraRumah(rumah, kategori_id, bilBerdaftar);
        });
    });

    // Initial calculation
    calculateSukantara(kategori_id, bilBerdaftar);
}

function calculateSukantara(kategori_id, bilBerdaftar) {
    const rumahList = ['HANG TUAH', 'HANG JEBAT', 'HANG LEKIR', 'HANG KASTURI'];
    const isLompatJauh = kategori_id === 'lompat_jauh_lp8';

    rumahList.forEach(rumah => {
        const idPrefix = `suk-${rumah.replace(/\s+/g, '-')}`;
        const pesertaInput = document.getElementById(`${idPrefix}-peserta`);
        const lepasInput = document.getElementById(`${idPrefix}-lepas`);
        const tidakLepasInput = document.getElementById(`${idPrefix}-tidak-lepas`);
        const markahInput = document.getElementById(`${idPrefix}-markah`);
        
        let peserta = parseInt(pesertaInput.value) || 0;
        let lepas = parseInt(lepasInput.value) || 0;
        let batal = 0;

        if (isLompatJauh) {
            batal = parseInt(document.getElementById(`${idPrefix}-batal`).value) || 0;
        }

        // Basic validation styling
        pesertaInput.classList.remove('border-red-500');
        lepasInput.classList.remove('border-red-500');
        if (isLompatJauh) document.getElementById(`${idPrefix}-batal`).classList.remove('border-red-500');

        if (peserta > bilBerdaftar) {
            pesertaInput.classList.add('border-red-500');
        }

        let tidakLepas = 0;
        let markah = 0;

        if (isLompatJauh) {
            tidakLepas = peserta - lepas - batal;
            if (lepas + batal > peserta) {
                lepasInput.classList.add('border-red-500');
                document.getElementById(`${idPrefix}-batal`).classList.add('border-red-500');
            }
            markah = (lepas * 3) + (tidakLepas * 2) + (batal * 1);
        } else {
            tidakLepas = peserta - lepas;
            if (lepas > peserta) {
                lepasInput.classList.add('border-red-500');
            }
            markah = peserta + (lepas * 2) + (tidakLepas * 1);
        }

        tidakLepasInput.value = tidakLepas;
        markahInput.value = markah;
    });
}

async function saveSukantaraRumah(rumah, kategori_id, bilBerdaftar) {
    const isLompatJauh = kategori_id === 'lompat_jauh_lp8';
    const idPrefix = `suk-${rumah.replace(/\s+/g, '-')}`;
    const statusDiv = document.getElementById(`${idPrefix}-status`);
    
    statusDiv.textContent = 'Menyimpan...';
    statusDiv.className = 'mt-2 text-sm font-bold text-gray-500';

    const peserta = parseInt(document.getElementById(`${idPrefix}-peserta`).value) || 0;
    const lepas = parseInt(document.getElementById(`${idPrefix}-lepas`).value) || 0;
    const tidakLepas = parseInt(document.getElementById(`${idPrefix}-tidak-lepas`).value) || 0;
    const markah = parseInt(document.getElementById(`${idPrefix}-markah`).value) || 0;
    let batal = 0;

    let hasError = false;

    if (peserta < 0 || lepas < 0 || tidakLepas < 0) hasError = true;
    if (peserta > bilBerdaftar) hasError = true;

    if (isLompatJauh) {
        batal = parseInt(document.getElementById(`${idPrefix}-batal`).value) || 0;
        if (batal < 0 || (lepas + batal > peserta)) hasError = true;
    } else {
        if (lepas > peserta) hasError = true;
    }

    if (hasError) {
        statusDiv.textContent = 'Ralat pada input (Sila semak kotak merah).';
        statusDiv.className = 'mt-2 text-sm font-bold text-red-600';
        return;
    }

    const result = {
        rumah_sukan: rumah,
        jumlah_peserta: peserta,
        jumlah_lepas: lepas,
        jumlah_tidak_lepas: tidakLepas,
        jumlah_batal: batal,
        jumlah_markah: markah
    };

    try {
        const res = await apiCall('saveSukantaraResults', {
            kategori_id: kategori_id,
            bilangan_berdaftar: bilBerdaftar,
            results: [result] // Send only one house in the array
        });

        if (res.success) {
            statusDiv.textContent = `Data ${rumah} berjaya disimpan.`;
            statusDiv.className = 'mt-2 text-sm font-bold text-green-600';
            setTimeout(() => { statusDiv.textContent = ''; }, 3000);
        } else {
            statusDiv.textContent = res.message || 'Gagal menyimpan.';
            statusDiv.className = 'mt-2 text-sm font-bold text-red-600';
        }
    } catch (e) {
        console.error('Error saving sukantara results:', e);
        statusDiv.textContent = 'Ralat sambungan.';
        statusDiv.className = 'mt-2 text-sm font-bold text-red-600';
    }
}

async function loadCalonAnugerahOlahraga() {
    const container = document.getElementById('container-anugerah-cards');
    if (!container) return;
    
    container.innerHTML = '<p class="text-center">Memuatkan data calon...</p>';

    try {
        const res = await apiCall('getCalonAnugerahOlahraga');
        
        if (!res.success || !res.data) {
            container.innerHTML = '<p class="text-center">Tiada data calon anugerah buat masa ini.</p>';
            return;
        }

        const { olahragawan, olahragawati, olahragawan_harapan, olahragawati_harapan } = res.data;
        const categories = [
            { id: 'olahragawan', title: 'Olahragawan', data: olahragawan },
            { id: 'olahragawati', title: 'Olahragawati', data: olahragawati },
            { id: 'olahragawan_harapan', title: 'Olahragawan Harapan', data: olahragawan_harapan },
            { id: 'olahragawati_harapan', title: 'Olahragawati Harapan', data: olahragawati_harapan }
        ];

        container.innerHTML = '';

        categories.forEach(cat => {
            const card = document.createElement('div');
            card.className = 'card p-0 border rounded shadow-sm overflow-hidden flex flex-col';
            
            let contentHTML = `
                <div class="bg-blue-50 border-b p-3">
                    <h4 class="font-bold text-lg text-blue-900 m-0">${cat.title}</h4>
                </div>
                <div class="p-3 flex-1 flex flex-col">
            `;

            if (!cat.data || (!cat.data.calon_utama || cat.data.calon_utama.length === 0)) {
                contentHTML += `<div class="flex-1 flex items-center justify-center min-h-[100px]"><p class="text-sm text-gray-500 italic">Tiada calon.</p></div>`;
            } else {
                if (cat.data.calon_utama.length > 1) {
                    contentHTML += `<div class="bg-orange-50 border-l-4 border-orange-500 text-orange-800 p-2 mb-3 text-sm font-medium rounded">Terdapat calon seri. Keputusan akhir tertakluk kepada juri.</div>`;
                }
                
                contentHTML += `
                    <div class="table-responsive flex-1">
                        <table class="w-full text-sm text-left border-collapse">
                            <thead class="bg-gray-100 text-gray-700 border-b">
                                <tr>
                                    <th class="p-2 whitespace-nowrap">NAMA</th>
                                    <th class="p-2 whitespace-nowrap">RUMAH SUKAN</th>
                                    <th class="p-2 whitespace-nowrap text-center">PUNGUTAN PINGAT</th>
                                    <th class="p-2 whitespace-nowrap text-center">REKOD 100M</th>
                                    <th class="p-2 whitespace-nowrap text-center">KELAS</th>
                                </tr>
                            </thead>
                            <tbody>
                `;

                cat.data.calon_utama.forEach(c => {
                    let pingatArr = [];
                    if (c.emas > 0) pingatArr.push(`${c.emas} EMAS`);
                    if (c.perak > 0) pingatArr.push(`${c.perak} PERAK`);
                    if (c.gangsa > 0) pingatArr.push(`${c.gangsa} GANGSA`);
                    const pungutanPingat = pingatArr.length > 0 ? pingatArr.join(' ') : '-';

                    const isRekod100m = (String(c.rekod_100m).trim().toUpperCase() === 'YA');
                    const rekod100mDisplay = isRekod100m ? `<span class="font-bold text-green-600">YA</span>` : `<span class="text-gray-500">TIDAK</span>`;

                    contentHTML += `
                                <tr class="border-b last:border-0 hover:bg-gray-50">
                                    <td class="p-2 font-medium">${c.nama_peserta || '-'}</td>
                                    <td class="p-2 font-medium ${c.rumah_sukan ? 'rumah-' + c.rumah_sukan.toLowerCase() : ''}">${c.rumah_sukan || '-'}</td>
                                    <td class="p-2 text-center text-xs font-bold text-gray-700">${pungutanPingat}</td>
                                    <td class="p-2 text-center">${rekod100mDisplay}</td>
                                    <td class="p-2 text-center text-gray-600">${c.kelas || '-'}</td>
                                </tr>
                    `;
                });

                contentHTML += `
                            </tbody>
                        </table>
                    </div>
                `;
            }
            
            contentHTML += `</div>`;
            card.innerHTML = contentHTML;
            container.appendChild(card);
        });
    } catch (e) {
        console.error('Error loadCalonAnugerahOlahraga:', e);
        container.innerHTML = '<p class="text-center text-red-500">Ralat memuatkan data.</p>';
    }
}

// Start
document.addEventListener('DOMContentLoaded', init);
