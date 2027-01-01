import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore, collection, addDoc, query, where, getDocs, getDoc, onSnapshot, doc, updateDoc, setDoc, deleteDoc, arrayUnion, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const DOCTOR_EMAILS = [
  "mdasfiqurrahmanrafi@gmail.com"
];
const DLS_NOTICE_URL = "https://dls.gov.bd/";

const DEFAULT_DOCTOR_PROFILE = {
  name: "Asfiqur Rahman",
  qualification: "Para Veterinarian",
  clinicName: "Smart Animal Care",
  phone: "01709119381",
  address: "Tejgaon, Dhaka, Bangladesh",
  satThuHours: "9 AM–1 PM, 4 PM–9 PM",
  friHours: "3 PM–8 PM",
  signature: "Asfiqur Rahman",
  photoDataUrl: ""
};

const firebaseConfig = {
  apiKey: "AIzaSyCLvp8AKvnZ9GsB9L_MtL-XRnEuPNFKjQk",
  authDomain: "vet-telemed-3e260.firebaseapp.com",
  projectId: "vet-telemed-3e260",
  storageBucket: "vet-telemed-3e260.firebasestorage.app",
  messagingSenderId: "340255834074",
  appId: "1:340255834074:web:059e91b021b7e63fbe8ae3",
  measurementId: "G-9WNW5T6BHD"
};

const isAdminPage =
  window.location.pathname.endsWith("admin.html") ||
  new URLSearchParams(window.location.search).get("admin") === "true";

const app = initializeApp(firebaseConfig, isAdminPage ? "adminApp" : "userApp");
const auth = getAuth(app);
const db = getFirestore(app);
const doctorProfileRef = doc(db, "clinic", "doctorProfile");

getRedirectResult(auth).catch((err) => console.error("Redirect login error:", err));

function makeFallbackSlide(label, accent) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0f4c3a"/><stop offset="100%" stop-color="${accent}"/>
    </linearGradient></defs>
    <rect width="100%" height="100%" fill="url(#g)"/>
    <text x="50%" y="50%" fill="rgba(255,255,255,0.22)" font-size="96" font-family="sans-serif" text-anchor="middle" dominant-baseline="middle">${label}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const BG_ANIMAL_SLIDES = [
  { url: "https://images.unsplash.com/photo-1570042225831-d98fa7577f1e?auto=format&fit=crop&w=1600&q=75", fallback: makeFallbackSlide("COW CARE", "#1d7a5e") },
  { url: "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=1600&q=75", fallback: makeFallbackSlide("DOG CARE", "#146c50") },
  { url: "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=1600&q=75", fallback: makeFallbackSlide("CAT CARE", "#236b58") },
  { url: "https://images.unsplash.com/photo-1552728089-57bdde30beb3?auto=format&fit=crop&w=1600&q=75", fallback: makeFallbackSlide("BIRD CARE", "#0a3629") }
];

function initUserBgSlideshow() {
  if (isAdminPage) return;
  const slideA = document.querySelector(".bg-slide-a");
  const slideB = document.querySelector(".bg-slide-b");
  if (!slideA || !slideB) return;
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let index = 0, activeEl = slideA, idleEl = slideB;
  const loadSlide = (el, idx) => {
    const item = BG_ANIMAL_SLIDES[idx % BG_ANIMAL_SLIDES.length];
    el.onerror = () => { el.onerror = null; el.src = item.fallback; };
    el.src = item.url;
  };
  loadSlide(activeEl, 0);
  activeEl.classList.add("is-active");
  if (prefersReduced) return;
  setInterval(() => {
    index = (index + 1) % BG_ANIMAL_SLIDES.length;
    loadSlide(idleEl, index);
    idleEl.classList.add("is-active");
    activeEl.classList.remove("is-active");
    [activeEl, idleEl] = [idleEl, activeEl];
  }, 6000);
}
initUserBgSlideshow();

const themeToggle = document.getElementById("themeToggle");
const savedTheme = localStorage.getItem("sac_theme") || "light";
document.documentElement.setAttribute("data-theme", savedTheme);
function syncThemeLabel() {
  if (!themeToggle) return;
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  themeToggle.textContent = isAdminPage ? (isDark ? "Light Theme" : "Dark Theme") : (isDark ? "☀️" : "🌙");
}
syncThemeLabel();
themeToggle?.addEventListener("click", () => {
  const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem("sac_theme", next);
  syncThemeLabel();
});

const adminDotsBtn = document.getElementById("adminDotsBtn");
const adminDotsMenu = document.getElementById("adminDotsMenu");
const adminDoctorEditorCard = document.getElementById("adminDoctorEditorCard");

adminDotsBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  const isHidden = adminDotsMenu?.classList.toggle("hidden");
  adminDotsBtn.setAttribute("aria-expanded", String(!isHidden));
});
document.addEventListener("click", () => {
  adminDotsMenu?.classList.add("hidden");
  adminDotsBtn?.setAttribute("aria-expanded", "false");
});
document.getElementById("menuEditDoctorBtn")?.addEventListener("click", (e) => {
  e.preventDefault();
  adminDotsMenu?.classList.add("hidden");
  adminDotsBtn?.setAttribute("aria-expanded", "false");
  adminDoctorEditorCard?.classList.remove("hidden");
  renderDoctorDetailsUI();
  adminDoctorEditorCard?.scrollIntoView({ behavior: "smooth", block: "start" });
});
document.getElementById("toggleDoctorEditorBtn")?.addEventListener("click", () => {
  adminDoctorEditorCard?.classList.add("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
});

const loginBtn = document.getElementById("loginBtn");
const heroLoginBtn = document.getElementById("heroLoginBtn");
const footerLoginBtn = document.getElementById("footerLoginBtn");
const logoutBtn = document.getElementById("logoutBtn");
const userBadge = document.getElementById("userBadge");
const rolePill = document.getElementById("rolePill");
const userLabel = document.getElementById("userLabel");
const landingView = document.getElementById("landingView");
const adminLoginPrompt = document.getElementById("adminLoginPrompt");
const patientView = document.getElementById("patientView");
const doctorView = document.getElementById("doctorView");
const caseForm = document.getElementById("caseForm");
const formFeedback = document.getElementById("formFeedback");

const sideDrawer = document.getElementById("sideDrawer");
const sideDrawerBackdrop = document.getElementById("sideDrawerBackdrop");
const openDrawer = () => { sideDrawer?.classList.remove("hidden"); sideDrawerBackdrop?.classList.remove("hidden"); };
const closeDrawer = () => { sideDrawer?.classList.add("hidden"); sideDrawerBackdrop?.classList.add("hidden"); };
document.getElementById("menuToggleBtn")?.addEventListener("click", openDrawer);
document.getElementById("openDrawerFromCardBtn")?.addEventListener("click", openDrawer);
document.getElementById("closeDrawerBtn")?.addEventListener("click", closeDrawer);
sideDrawerBackdrop?.addEventListener("click", closeDrawer);

let currentUser = null, currentIsDoctor = false, unsubscribeCases = null;
let allPatientItems = [], allDoctorItems = [];
let userProfile = { name: "", phone: "", area: "", photoDataUrl: "" };
let pendingProfilePhotoDataUrl = null;
let doctorProfile = { ...DEFAULT_DOCTOR_PROFILE };
let pendingDoctorPhotoDataUrl = null;

function escapeHTML(str = "") {
  return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}
function toPdfAscii(str = "") {
  return String(str).replace(/[^\x20-\x7E\n]/g, "").replace(/\s{2,}/g, " ").trim();
}
function getDoctorTitle() {
  return `Dr. ${doctorProfile.name || DEFAULT_DOCTOR_PROFILE.name}`;
}
function isSafeImageDataUrl(url = "") {
  return /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(url);
}
function isSafeAudioDataUrl(url = "") {
  return /^data:audio\/(webm|ogg|mp4|mpeg|wav)(;[^;,]+)?;base64,[A-Za-z0-9+/=]+$/i.test(url);
}

function compressImageToDataUrl(file, maxWidth = 900, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read image file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Failed to load image"));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        if (dataUrl.length > 650_000) return reject(new Error("Image is too large. Choose a smaller file."));
        resolve(dataUrl);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function renderDoctorDetailsUI() {
  const title = `${doctorProfile.name || DEFAULT_DOCTOR_PROFILE.name} (${doctorProfile.qualification || DEFAULT_DOCTOR_PROFILE.qualification})`;
  const safeDocPhoto = isSafeImageDataUrl(doctorProfile.photoDataUrl)
    ? `<img src="${doctorProfile.photoDataUrl}" alt="${escapeHTML(title)}" class="doctor-avatar-lg" />`
    : `<div class="doctor-avatar-lg" style="display:grid;place-items:center;font-size:32px;">🩺</div>`;

  const brandAvatarHtml = isSafeImageDataUrl(doctorProfile.photoDataUrl)
    ? `<img src="${doctorProfile.photoDataUrl}" alt="${escapeHTML(title)}" class="brand-avatar" />`
    : null;

  const adminBrandLogo = document.getElementById("adminBrandLogo");
  if (adminBrandLogo) adminBrandLogo.innerHTML = brandAvatarHtml || "🩺";

  const userBrandLogo = document.getElementById("userBrandLogo");
  if (userBrandLogo) userBrandLogo.innerHTML = brandAvatarHtml || "🐾";

  const html = `
    <div class="doctor-profile-hero">
      ${safeDocPhoto}
      <div>
        <strong style="font-size:18px;display:block;">${escapeHTML(title)}</strong>
        <span class="muted">${escapeHTML(doctorProfile.clinicName)}</span>
      </div>
    </div>
    <div class="doctor-info-box"><span class="muted">Phone</span><strong>${escapeHTML(doctorProfile.phone)}</strong></div>
    <div class="doctor-info-box">
      <span class="muted">Consultation Hours</span>
      <strong>Sat–Thu: ${escapeHTML(doctorProfile.satThuHours)}</strong>
      <span class="muted">Fri: ${escapeHTML(doctorProfile.friHours)}</span>
    </div>
    <div class="doctor-info-box full"><span class="muted">Address</span><strong>${escapeHTML(doctorProfile.address)}</strong></div>
  `;

  const bodyEl = document.getElementById("doctorDetailsBody");
  const modalBodyEl = document.getElementById("doctorModalBody");
  if (bodyEl) bodyEl.innerHTML = html;
  if (modalBodyEl) modalBodyEl.innerHTML = html;

  const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setTxt("drawerSatThu", `Sat–Thu: ${doctorProfile.satThuHours}`);
  setTxt("drawerFri", `Fri: ${doctorProfile.friHours}`);
  setTxt("landingSatThu", doctorProfile.satThuHours);
  setTxt("landingFri", doctorProfile.friHours);

  const fields = [
    ["docNameInput", doctorProfile.name],
    ["docQualificationInput", doctorProfile.qualification],
    ["docClinicInput", doctorProfile.clinicName],
    ["docPhoneInput", doctorProfile.phone],
    ["docAddressInput", doctorProfile.address],
    ["docSatThuInput", doctorProfile.satThuHours],
    ["docFriInput", doctorProfile.friHours],
    ["docSignatureInput", doctorProfile.signature]
  ];
  fields.forEach(([id, val]) => {
    const el = document.getElementById(id);
    if (el && document.activeElement !== el) el.value = val;
  });

  const docPreviewWrap = document.getElementById("docPhotoPreviewWrap");
  const docPreviewImg = document.getElementById("docPhotoPreviewImg");
  const docPhotoStatus = document.getElementById("docPhotoStatus");
  if (pendingDoctorPhotoDataUrl === null) {
    pendingDoctorPhotoDataUrl = isSafeImageDataUrl(doctorProfile.photoDataUrl) ? doctorProfile.photoDataUrl : "";
  }
  if (docPreviewImg && docPreviewWrap) {
    if (isSafeImageDataUrl(pendingDoctorPhotoDataUrl)) {
      docPreviewImg.src = pendingDoctorPhotoDataUrl;
      docPreviewWrap.classList.remove("hidden");
      if (docPhotoStatus) docPhotoStatus.textContent = "Profile photo configured";
    } else {
      docPreviewWrap.classList.add("hidden");
      if (docPhotoStatus) docPhotoStatus.textContent = "No photo selected";
    }
  }
}

onSnapshot(doctorProfileRef, (snap) => {
  doctorProfile = snap.exists() ? { ...DEFAULT_DOCTOR_PROFILE, ...snap.data() } : { ...DEFAULT_DOCTOR_PROFILE };
  renderDoctorDetailsUI();
  if (currentUser) {
    if (isAdminPage && currentIsDoctor) renderDoctorList();
    else { renderPatientList(); renderPatientPrescriptions(); }
  }
}, () => renderDoctorDetailsUI());

const doctorInfoModal = document.getElementById("doctorInfoModal");
document.getElementById("landingDoctorBtn")?.addEventListener("click", () => { renderDoctorDetailsUI(); doctorInfoModal?.classList.remove("hidden"); });
document.getElementById("openDoctorModalBtn")?.addEventListener("click", () => { renderDoctorDetailsUI(); doctorInfoModal?.classList.remove("hidden"); });
document.getElementById("closeDoctorModalBtn")?.addEventListener("click", () => doctorInfoModal?.classList.add("hidden"));
doctorInfoModal?.addEventListener("click", (e) => { if (e.target === doctorInfoModal) doctorInfoModal.classList.add("hidden"); });

const doctorProfileForm = document.getElementById("doctorProfileForm");
const docProfileFeedback = document.getElementById("docProfileFeedback");
const docPhotoInput = document.getElementById("docPhotoInput");
const docPhotoStatus = document.getElementById("docPhotoStatus");
const docPhotoPreviewWrap = document.getElementById("docPhotoPreviewWrap");
const docPhotoPreviewImg = document.getElementById("docPhotoPreviewImg");

docPhotoInput?.addEventListener("change", async () => {
  const file = docPhotoInput.files?.[0];
  if (!file) return;
  try {
    pendingDoctorPhotoDataUrl = await compressImageToDataUrl(file, 420, 0.78);
    if (docPhotoPreviewImg) docPhotoPreviewImg.src = pendingDoctorPhotoDataUrl;
    docPhotoPreviewWrap?.classList.remove("hidden");
    if (docPhotoStatus) docPhotoStatus.textContent = `Selected: ${file.name}`;
  } catch (err) {
    if (docPhotoStatus) docPhotoStatus.textContent = err.message;
  }
});
document.getElementById("clearDocPhotoBtn")?.addEventListener("click", () => {
  pendingDoctorPhotoDataUrl = "";
  if (docPhotoInput) docPhotoInput.value = "";
  docPhotoPreviewWrap?.classList.add("hidden");
  if (docPhotoStatus) docPhotoStatus.textContent = "Photo removed";
});

doctorProfileForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser || !currentIsDoctor) return;
  const saveBtn = document.getElementById("saveDoctorProfileBtn");
  if (saveBtn) saveBtn.disabled = true;
  if (docProfileFeedback) docProfileFeedback.textContent = "Updating...";
  try {
    const nextDoc = {
      name: document.getElementById("docNameInput").value.trim(),
      qualification: document.getElementById("docQualificationInput").value.trim(),
      clinicName: document.getElementById("docClinicInput").value.trim(),
      phone: document.getElementById("docPhoneInput").value.trim(),
      address: document.getElementById("docAddressInput").value.trim(),
      satThuHours: document.getElementById("docSatThuInput").value.trim() || DEFAULT_DOCTOR_PROFILE.satThuHours,
      friHours: document.getElementById("docFriInput").value.trim() || DEFAULT_DOCTOR_PROFILE.friHours,
      signature: document.getElementById("docSignatureInput").value.trim() || DEFAULT_DOCTOR_PROFILE.signature,
      photoDataUrl: pendingDoctorPhotoDataUrl || "",
      updatedAt: serverTimestamp()
    };
    await setDoc(doctorProfileRef, nextDoc, { merge: true });
    doctorProfile = { ...DEFAULT_DOCTOR_PROFILE, ...nextDoc };
    renderDoctorDetailsUI();
    if (docProfileFeedback) docProfileFeedback.textContent = "Doctor profile updated.";
    setTimeout(() => {
      adminDoctorEditorCard?.classList.add("hidden");
      if (docProfileFeedback) docProfileFeedback.textContent = "";
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 350);
  } catch (err) {
    if (docProfileFeedback) docProfileFeedback.textContent = `Error: ${err.code || err.message}`;
  } finally {
    if (saveBtn) saveBtn.disabled = false;
  }
});

document.getElementById("deleteDoctorProfileBtn")?.addEventListener("click", async () => {
  if (!currentUser || !currentIsDoctor || !confirm("Reset custom doctor profile back to default?")) return;
  try {
    await deleteDoc(doctorProfileRef);
    doctorProfile = { ...DEFAULT_DOCTOR_PROFILE };
    pendingDoctorPhotoDataUrl = "";
    if (docPhotoInput) docPhotoInput.value = "";
    renderDoctorDetailsUI();
    setTimeout(() => { adminDoctorEditorCard?.classList.add("hidden"); window.scrollTo({ top: 0, behavior: "smooth" }); }, 350);
  } catch (err) {
    alert(`Reset failed: ${err.code || err.message}`);
  }
});

const profileModal = document.getElementById("profileModal");
const profileForm = document.getElementById("profileForm");
const profileFeedback = document.getElementById("profileFeedback");
const profNameInput = document.getElementById("profName");
const profPhoneInput = document.getElementById("profPhone");
const profAreaInput = document.getElementById("profArea");
const profPhotoInput = document.getElementById("profPhotoInput");
const profPhotoStatus = document.getElementById("profPhotoStatus");
const profPreviewWrap = document.getElementById("profPreviewWrap");
const profPreviewImg = document.getElementById("profPreviewImg");
const navAvatarImg = document.getElementById("navAvatarImg");

function applyProfileToUI() {
  const displayName = userProfile.name || currentUser?.displayName || "";
  if (userLabel && currentUser) userLabel.textContent = displayName ? `${displayName} (${currentUser.email})` : currentUser.email;
  if (navAvatarImg) {
    if (isSafeImageDataUrl(userProfile.photoDataUrl)) { navAvatarImg.src = userProfile.photoDataUrl; navAvatarImg.classList.remove("hidden"); }
    else { navAvatarImg.removeAttribute("src"); navAvatarImg.classList.add("hidden"); }
  }
}
function openProfileModal() {
  if (!currentUser) return;
  pendingProfilePhotoDataUrl = isSafeImageDataUrl(userProfile.photoDataUrl) ? userProfile.photoDataUrl : null;
  if (profNameInput) profNameInput.value = userProfile.name || currentUser.displayName || "";
  if (profPhoneInput) profPhoneInput.value = userProfile.phone || "";
  if (profAreaInput) profAreaInput.value = userProfile.area || "";
  if (profPhotoInput) profPhotoInput.value = "";
  if (profileFeedback) profileFeedback.textContent = "";
  if (pendingProfilePhotoDataUrl && profPreviewImg && profPreviewWrap) {
    profPreviewImg.src = pendingProfilePhotoDataUrl; profPreviewWrap.classList.remove("hidden");
    if (profPhotoStatus) profPhotoStatus.textContent = "Current profile photo active";
  } else {
    profPreviewWrap?.classList.add("hidden");
    if (profPhotoStatus) profPhotoStatus.textContent = "No photo selected";
  }
  profileModal?.classList.remove("hidden");
}
document.getElementById("profileBtn")?.addEventListener("click", openProfileModal);
document.getElementById("drawerProfileBtn")?.addEventListener("click", () => { closeDrawer(); openProfileModal(); });
document.getElementById("closeProfileBtn")?.addEventListener("click", () => profileModal?.classList.add("hidden"));
profileModal?.addEventListener("click", (e) => { if (e.target === profileModal) profileModal.classList.add("hidden"); });
profPhotoInput?.addEventListener("change", async () => {
  const file = profPhotoInput.files?.[0];
  if (!file) return;
  try {
    pendingProfilePhotoDataUrl = await compressImageToDataUrl(file, 360, 0.75);
    if (profPreviewImg) profPreviewImg.src = pendingProfilePhotoDataUrl;
    profPreviewWrap?.classList.remove("hidden");
    if (profPhotoStatus) profPhotoStatus.textContent = `Selected: ${file.name}`;
  } catch (err) { if (profPhotoStatus) profPhotoStatus.textContent = err.message; }
});
document.getElementById("clearProfPhotoBtn")?.addEventListener("click", () => {
  pendingProfilePhotoDataUrl = null; if (profPhotoInput) profPhotoInput.value = "";
  profPreviewWrap?.classList.add("hidden"); if (profPhotoStatus) profPhotoStatus.textContent = "Photo removed";
});
profileForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser) return;
  const saveBtn = document.getElementById("saveProfileBtn");
  if (saveBtn) saveBtn.disabled = true;
  if (profileFeedback) profileFeedback.textContent = "Saving...";
  try {
    const nextProfile = { name: profNameInput.value.trim(), phone: profPhoneInput.value.trim(), area: profAreaInput.value.trim(), photoDataUrl: pendingProfilePhotoDataUrl || "" };
    await setDoc(doc(db, "users", currentUser.uid), { ...nextProfile, email: currentUser.email, updatedAt: serverTimestamp() }, { merge: true });
    userProfile = nextProfile; applyProfileToUI();
    if (profileFeedback) profileFeedback.textContent = "Profile saved.";
    setTimeout(() => profileModal?.classList.add("hidden"), 700);
  } catch (err) { if (profileFeedback) profileFeedback.textContent = `Error: ${err.code || err.message}`; }
  finally { if (saveBtn) saveBtn.disabled = false; }
});

function createPhotoController(inputId, statusId, wrapId, imgId, clearId) {
  const input = document.getElementById(inputId), status = document.getElementById(statusId), wrap = document.getElementById(wrapId), img = document.getElementById(imgId), clearBtn = document.getElementById(clearId);
  let objectUrl = null;
  input?.addEventListener("change", () => {
    const file = input.files?.[0];
    if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = null; }
    if (!file) { if (status) status.textContent = "No photo selected"; wrap?.classList.add("hidden"); return; }
    objectUrl = URL.createObjectURL(file);
    if (status) status.textContent = `Selected: ${file.name} (${(file.size / 1024).toFixed(1)} KB)`;
    if (img) img.src = objectUrl; wrap?.classList.remove("hidden");
  });
  clearBtn?.addEventListener("click", () => {
    if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = null; }
    if (input) input.value = ""; if (status) status.textContent = "No photo selected"; wrap?.classList.add("hidden");
  });
  return { getFile: () => input?.files?.[0] || null, reset: () => clearBtn?.click() };
}
const dashPhoto = createPhotoController("photoInput", "photoStatus", "photoPreviewWrap", "photoPreview", "clearPhotoBtn");
const trPhoto = createPhotoController("trPhotoInput", "trPhotoStatus", "trPhotoPreviewWrap", "trPhotoPreview", "trClearPhotoBtn");

function createVoiceController(recId, stopId, clearId, statusId, audioId) {
  const recBtn = document.getElementById(recId), stopBtn = document.getElementById(stopId), clearBtn = document.getElementById(clearId), status = document.getElementById(statusId), audio = document.getElementById(audioId);
  let recorder = null, chunks = [], audioDataUrl = null, previewObjectUrl = null;
  recBtn?.addEventListener("click", async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") { if (status) status.textContent = "Voice recording is not supported in this browser."; return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunks = [];
      recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (e) => { if (e.data?.size > 0) chunks.push(e.data); };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
        if (!blob.size) return;
        if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
        previewObjectUrl = URL.createObjectURL(blob);
        if (audio) { audio.src = previewObjectUrl; audio.classList.remove("hidden"); }
        clearBtn?.classList.remove("hidden");
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === "string" && reader.result.length <= 320_000) audioDataUrl = reader.result;
          if (status) status.textContent = `Voice ready (${(blob.size / 1024).toFixed(1)} KB)`;
        };
        reader.readAsDataURL(blob);
      };
      recorder.start(); recBtn.disabled = true; if (stopBtn) stopBtn.disabled = false;
      if (status) status.textContent = "Recording...";
    } catch { if (status) status.textContent = "Microphone permission denied."; }
  });
  stopBtn?.addEventListener("click", () => { if (recorder?.state !== "inactive") recorder?.stop(); if (recBtn) recBtn.disabled = false; if (stopBtn) stopBtn.disabled = true; });
  clearBtn?.addEventListener("click", () => {
    audioDataUrl = null; if (previewObjectUrl) { URL.revokeObjectURL(previewObjectUrl); previewObjectUrl = null; }
    if (audio) { audio.pause(); audio.removeAttribute("src"); audio.classList.add("hidden"); }
    clearBtn.classList.add("hidden");
  });
  return { getDataUrl: () => audioDataUrl, reset: () => clearBtn?.click() };
}
const dashVoice = createVoiceController("dashRecBtn", "dashStopBtn", "dashClearVoiceBtn", "dashVoiceStatus", "dashVoiceAudio");
const trVoice = createVoiceController("trRecBtn", "trStopBtn", "trClearVoiceBtn", "trVoiceStatus", "trVoiceAudio");

const drawerItems = document.querySelectorAll(".drawer-item[data-tab]");
const tabSubmitSection = document.getElementById("tabSubmitSection");
const tabCasesSection = document.getElementById("tabCasesSection");
const tabPrescriptionsSection = document.getElementById("tabPrescriptionsSection");
const tabDoctorSection = document.getElementById("tabDoctorSection");

function switchPatientTab(tabName) {
  drawerItems.forEach((btn) => btn.classList.toggle("active", btn.dataset.tab === tabName));
  tabSubmitSection?.classList.toggle("hidden", tabName !== "submit");
  tabCasesSection?.classList.toggle("hidden", tabName !== "cases");
  tabPrescriptionsSection?.classList.toggle("hidden", tabName !== "prescriptions");
  tabDoctorSection?.classList.toggle("hidden", tabName !== "doctor");
  if (tabName === "cases") renderPatientList();
  if (tabName === "prescriptions") renderPatientPrescriptions();
  if (tabName === "doctor") renderDoctorDetailsUI();
  closeDrawer();
}
drawerItems.forEach((btn) => btn.addEventListener("click", () => switchPatientTab(btn.dataset.tab)));

const treatmentModal = document.getElementById("treatmentModal");
document.getElementById("drawerTreatmentBtn")?.addEventListener("click", () => { closeDrawer(); treatmentModal?.classList.remove("hidden"); });
document.getElementById("drawerDlsBtn")?.addEventListener("click", () => { closeDrawer(); openDlsSectionModal(); });

async function handleGoogleLogin() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  try {
    await signInWithPopup(auth, provider);
  } catch (err) {
    if (["auth/popup-blocked", "auth/popup-closed-by-user", "auth/cancelled-popup-request"].includes(err?.code)) {
      await signInWithRedirect(auth, provider);
    } else {
      alert(`Sign-in failed: ${err?.code || err?.message || "Unknown error"}`);
    }
  }
}
loginBtn?.addEventListener("click", handleGoogleLogin);
heroLoginBtn?.addEventListener("click", handleGoogleLogin);
footerLoginBtn?.addEventListener("click", handleGoogleLogin);
logoutBtn?.addEventListener("click", () => signOut(auth));

onAuthStateChanged(auth, async (user) => {
  if (unsubscribeCases) unsubscribeCases();
  currentUser = user;
  if (!user || !user.emailVerified) {
    currentIsDoctor = false;
    landingView?.classList.remove("hidden"); adminLoginPrompt?.classList.remove("hidden");
    patientView?.classList.add("hidden"); doctorView?.classList.add("hidden");
    loginBtn?.classList.remove("hidden"); userBadge?.classList.add("hidden"); logoutBtn?.classList.add("hidden");
    return;
  }
  currentIsDoctor = DOCTOR_EMAILS.map((e) => e.toLowerCase()).includes((user.email || "").toLowerCase());
  if (isAdminPage && !currentIsDoctor) { await signOut(auth); alert("Authorized doctor access only."); return; }

  landingView?.classList.add("hidden"); adminLoginPrompt?.classList.add("hidden");
  loginBtn?.classList.add("hidden"); userBadge?.classList.remove("hidden"); logoutBtn?.classList.remove("hidden");
  if (rolePill) rolePill.textContent = isAdminPage ? "Doctor" : "Patient";

  try {
    await setDoc(doc(db, "users", user.uid), { email: user.email, updatedAt: serverTimestamp() }, { merge: true });
    const snap = await getDoc(doc(db, "users", user.uid));
    const saved = snap.exists() ? snap.data() : {};
    userProfile = { name: saved.name || user.displayName || "", phone: saved.phone || "", area: saved.area || "", photoDataUrl: saved.photoDataUrl || "" };
  } catch {
    userProfile = { name: user.displayName || "", phone: "", area: "", photoDataUrl: "" };
  }
  applyProfileToUI();
  renderDoctorDetailsUI();

  if (isAdminPage && currentIsDoctor) {
    patientView?.classList.add("hidden"); doctorView?.classList.remove("hidden");
    adminDoctorEditorCard?.classList.add("hidden");
    listenDoctorCases();
  } else {
    doctorView?.classList.add("hidden"); patientView?.classList.remove("hidden");
    switchPatientTab("submit");
    listenPatientCases(user);
  }
});

function buildPetMeta(age, weight) {
  return [age ? `Age: ${age}` : "", weight ? `Weight: ${weight}` : ""].filter(Boolean).join(", ");
}

async function submitCasePayload({ petName, petType, petAge, petWeight, urgency, problemText, photoFile, voiceDataUrl, onFeedback }) {
  if (!currentUser) { onFeedback("Please sign in with Google first."); await handleGoogleLogin(); return false; }
  let photoDataUrl = null;
  if (photoFile) photoDataUrl = await compressImageToDataUrl(photoFile);
  await addDoc(collection(db, "cases"), {
    caseId: `SAC-${Date.now().toString().slice(-6)}`,
    patientUid: currentUser.uid,
    patientEmail: currentUser.email,
    patientName: userProfile.name || currentUser.displayName || "User",
    patientPhone: userProfile.phone || "",
    patientArea: userProfile.area || "",
    petName,
    petType,
    petAge: petAge || "",
    petWeight: petWeight || "",
    petMeta: buildPetMeta(petAge, petWeight),
    urgency,
    problemText,
    photoDataUrl,
    voiceDataUrl: voiceDataUrl && isSafeAudioDataUrl(voiceDataUrl) ? voiceDataUrl : null,
    status: "pending",
    prescription: null,
    messages: [],
    hiddenBy: [],
    createdAt: serverTimestamp()
  });
  return true;
}

caseForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = document.getElementById("submitCaseBtn");
  if (btn) btn.disabled = true;
  if (formFeedback) formFeedback.textContent = "Submitting case...";
  try {
    const ok = await submitCasePayload({
      petName: document.getElementById("petName").value.trim(),
      petType: document.getElementById("petType").value,
      petAge: document.getElementById("petAge")?.value.trim() || "",
      petWeight: document.getElementById("petWeight")?.value.trim() || "",
      urgency: document.getElementById("urgencyLevel").value,
      problemText: document.getElementById("problemText").value.trim(),
      photoFile: dashPhoto.getFile(),
      voiceDataUrl: dashVoice.getDataUrl(),
      onFeedback: (m) => { if (formFeedback) formFeedback.textContent = m; }
    });
    if (ok) { caseForm.reset(); dashPhoto.reset(); dashVoice.reset(); if (formFeedback) formFeedback.textContent = "Case submitted."; }
  } catch (err) { if (formFeedback) formFeedback.textContent = `Error: ${err.message}`; }
  finally { if (btn) btn.disabled = false; }
});

const treatmentForm = document.getElementById("treatmentForm");
const trFeedback = document.getElementById("trFeedback");
document.getElementById("closeTreatmentBtn")?.addEventListener("click", () => treatmentModal?.classList.add("hidden"));
treatmentModal?.addEventListener("click", (e) => { if (e.target === treatmentModal) treatmentModal.classList.add("hidden"); });

treatmentForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = document.getElementById("trSubmitBtn");
  if (btn) btn.disabled = true;
  if (trFeedback) trFeedback.textContent = "Sending...";
  try {
    const ok = await submitCasePayload({
      petName: document.getElementById("trPetName").value.trim(),
      petType: document.getElementById("trPetType").value,
      petAge: document.getElementById("trPetAge")?.value.trim() || "",
      petWeight: document.getElementById("trPetWeight")?.value.trim() || "",
      urgency: document.getElementById("trUrgency").value,
      problemText: document.getElementById("trDetails").value.trim(),
      photoFile: trPhoto.getFile(),
      voiceDataUrl: trVoice.getDataUrl(),
      onFeedback: (m) => { if (trFeedback) trFeedback.textContent = m; }
    });
    if (ok) {
      treatmentForm.reset(); trPhoto.reset(); trVoice.reset();
      if (trFeedback) trFeedback.textContent = "Sent to clinic.";
      setTimeout(() => { if (trFeedback) trFeedback.textContent = ""; treatmentModal?.classList.add("hidden"); }, 900);
    }
  } catch (err) { if (trFeedback) trFeedback.textContent = `Error: ${err.message}`; }
  finally { if (btn) btn.disabled = false; }
});

const DLS_SECTIONS = [
  { title: "Vaccination Campaigns", note: "Seasonal immunization schedules and center updates.", query: "DLS Bangladesh vaccination campaign notice" },
  { title: "Disease Alerts & Biosecurity", note: "Advisory notes on FMD, LSD, PPR, and avian influenza.", query: "Department of Livestock Services disease alert Bangladesh" },
  { title: "Official Circulars", note: "Registration, training, and administrative notices.", query: "dls.gov.bd notice board circular" }
];
const dlsModal = document.getElementById("dlsModal");
const dlsNoticeList = document.getElementById("dlsNoticeList");
const dlsExternalLink = document.getElementById("dlsExternalLink");
if (dlsExternalLink) dlsExternalLink.href = DLS_NOTICE_URL;
document.getElementById("closeDlsBtn")?.addEventListener("click", () => dlsModal?.classList.add("hidden"));
dlsModal?.addEventListener("click", (e) => { if (e.target === dlsModal) dlsModal.classList.add("hidden"); });

function openDlsSectionModal() {
  if (!dlsModal || !dlsNoticeList) return;
  dlsNoticeList.innerHTML = DLS_SECTIONS.map((s) => `
    <article class="case-item">
      <div class="case-top"><strong>${escapeHTML(s.title)}</strong><span class="pill pill-ok">DLS Section</span></div>
      <p style="margin:0">${escapeHTML(s.note)}</p>
      <div class="flex-between">
        <a href="${DLS_NOTICE_URL}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">Official Portal ↗</a>
        <a href="https://www.google.com/search?q=${encodeURIComponent(s.query)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">Search ↗</a>
      </div>
    </article>
  `).join("");
  dlsModal.classList.remove("hidden");
}

const GOOGLE_QUERIES = {
  care: "veterinary animal care husbandry guidelines",
  nutrition: "livestock and pet balanced nutrition chart",
  prevention: "veterinary vaccination and deworming schedule"
};
document.querySelectorAll(".clickable-card").forEach((card) => {
  const openCard = (e) => {
    const key = card.getAttribute("data-service");
    if (key === "treatment") { e?.preventDefault(); treatmentModal?.classList.remove("hidden"); return; }
    if (key === "dls") { e?.preventDefault(); openDlsSectionModal(); return; }
    const q = GOOGLE_QUERIES[key];
    if (q) window.open(`https://www.google.com/search?q=${encodeURIComponent(q)}`, "_blank", "noopener,noreferrer");
  };
  card.addEventListener("click", openCard);
  card.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openCard(e); } });
});

async function sendCaseMessage(docId, text) {
  const clean = text.trim();
  if (!clean || !currentUser) return;
  const payload = { senderRole: isAdminPage ? "Doctor" : "Owner", senderEmail: currentUser.email, text: clean, sentAt: new Date().toISOString() };
  try { await updateDoc(doc(db, "cases", docId), { messages: arrayUnion(payload) }); }
  catch { await setDoc(doc(db, "cases", docId), { messages: [payload] }, { merge: true }); }
}
async function hideCaseForMe(docId) {
  if (!currentUser) return;
  await updateDoc(doc(db, "cases", docId), { hiddenBy: arrayUnion(currentUser.uid) });
}
async function deletePrescriptionForCase(docId) {
  if (!currentUser || !currentIsDoctor) return;
  await updateDoc(doc(db, "cases", docId), { prescription: null, status: "pending", closedAt: null });
}

function generatePrescriptionPDF(c) {
  if (!window.jspdf?.jsPDF) { alert("PDF library failed to load."); return; }
  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const rx = c.prescription || {};
  const rows = Array.isArray(rx.items) ? rx.items : [];

  pdf.setFillColor(15, 76, 58);
  pdf.rect(0, 0, pageW, 74, "F");
  pdf.setTextColor(255, 255, 255);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(17);
  pdf.text(toPdfAscii(rx.clinicName || doctorProfile.clinicName || "Smart Animal Care"), 32, 34);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  pdf.text("Veterinary Telemedicine & Consultation", 32, 52);
  pdf.text(toPdfAscii(getDoctorTitle()), pageW - 180, 38);

  let y = 94;
  pdf.setDrawColor(148, 163, 184);
  pdf.setTextColor(15, 23, 42);
  pdf.setFontSize(9.5);
  pdf.rect(32, y, (pageW - 64) / 2, 24);
  pdf.rect(32 + (pageW - 64) / 2, y, (pageW - 64) / 2, 24);
  pdf.text(`Name: ${toPdfAscii(rx.patientName || c.petName || "-")}`, 38, y + 15);
  pdf.text(`Age: ${toPdfAscii(rx.age || c.petAge || "-")}`, 38 + (pageW - 64) / 2, y + 15);
  y += 24;
  pdf.rect(32, y, (pageW - 64) / 2, 24);
  pdf.rect(32 + (pageW - 64) / 2, y, (pageW - 64) / 2, 24);
  pdf.text(`Weight: ${toPdfAscii(rx.weight || c.petWeight || "-")}`, 38, y + 15);
  pdf.text(`Animal: ${toPdfAscii(rx.animal || c.petType || "-")}`, 38 + (pageW - 64) / 2, y + 15);

  y += 38;
  const drawBox = (label, text, h) => {
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    pdf.text(label, 32, y);
    pdf.rect(32, y + 4, pageW - 64, h);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9.5);
    pdf.text(pdf.splitTextToSize(toPdfAscii(text || "-"), pageW - 76), 38, y + 18);
    y += h + 22;
  };
  drawBox("CHIEF COMPLAINTS / SYMPTOMS", rx.chiefComplaints || c.problemText, 46);
  drawBox("CLINICAL FINDINGS / DIAGNOSIS", rx.diagnosis, 46);

  pdf.setFont("times", "bold");
  pdf.setFontSize(14);
  pdf.text("Prescription", 32, y);
  y += 8;

  const cols = [36, 175, 95, 145, 80];
  const headers = ["SL", "Medicine Name", "Dose", "Frequency & Duration", "Quantity"];
  let x = 32;
  pdf.setFillColor(236, 253, 245);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  headers.forEach((h, i) => {
    pdf.rect(x, y, cols[i], 22, "FD");
    pdf.text(h, x + 5, y + 14);
    x += cols[i];
  });
  y += 22;

  pdf.setFont("helvetica", "normal");
  const displayRows = rows.length ? rows : Array.from({ length: 5 }, (_, i) => ({ sl: i + 1 }));
  displayRows.slice(0, 8).forEach((r, i) => {
    x = 32;
    const vals = [String(r.sl || i + 1), r.medicine || "", r.dose || "", r.frequencyDuration || "", r.quantity || ""];
    vals.forEach((v, ci) => {
      pdf.rect(x, y, cols[ci], 24);
      pdf.text(toPdfAscii(v).slice(0, 38), x + 5, y + 15);
      x += cols[ci];
    });
    y += 24;
  });

  y += 14;
  drawBox("ADVICE / INSTRUCTIONS", rx.advice, 52);

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(10);
  pdf.text(`Next Follow-Up Date: ${toPdfAscii(rx.followUpDate || "____ / ____ / 2026")}`, 32, y + 14);

  const sigY = pageH - 105;
  pdf.setFont("times", "italic");
  pdf.setFontSize(16);
  pdf.text(toPdfAscii(rx.signature || doctorProfile.signature || "Asfiqur Rahman"), pageW - 180, sigY - 8);
  pdf.line(pageW - 210, sigY, pageW - 32, sigY);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9.5);
  pdf.text("Signature", pageW - 140, sigY + 14);

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.setTextColor(71, 85, 105);
  pdf.text("Smart Animal Care - Veterinary Prescription", 32, pageH - 36);
  pdf.text("Page 1 of 1", pageW - 85, pageH - 36);

  pdf.save(`Smart-Animal-Care-Prescription-${c.caseId || "case"}.pdf`);
}

function emptyStateHtml(text) {
  return `<div class="empty-state"><img src="https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&amp;fit=crop&amp;w=400&amp;q=70" alt="No cases" /><p>${escapeHTML(text)}</p></div>`;
}

function renderPrescriptionSheetHtml(c) {
  const rx = c.prescription || {};
  const rows = Array.isArray(rx.items) && rx.items.length
    ? rx.items
    : Array.from({ length: 5 }, (_, i) => ({ sl: i + 1, medicine: "", dose: "", frequencyDuration: "", quantity: "" }));

  return `
    <div class="rx-sheet">
      <div class="rx-sheet-head">
        <div>
          <h4>${escapeHTML(rx.clinicName || doctorProfile.clinicName || "Smart Animal Care")}</h4>
          <small>Veterinary Telemedicine &amp; Consultation · Case ${escapeHTML(c.caseId || "")}</small>
        </div>
        <strong>${escapeHTML(getDoctorTitle())}</strong>
      </div>
      <div class="rx-patient-strip">
        <div class="rx-patient-cell"><b>Name:</b> ${escapeHTML(rx.patientName || c.petName || "-")}</div>
        <div class="rx-patient-cell"><b>Age:</b> ${escapeHTML(rx.age || c.petAge || "-")}</div>
        <div class="rx-patient-cell"><b>Weight:</b> ${escapeHTML(rx.weight || c.petWeight || "-")}</div>
        <div class="rx-patient-cell"><b>Animal:</b> ${escapeHTML(rx.animal || c.petType || "-")}</div>
      </div>
      <div class="rx-section-box">
        <div class="rx-section-title">Chief Complaints / Symptoms</div>
        <div>${escapeHTML(rx.chiefComplaints || c.problemText || "-")}</div>
      </div>
      <div class="rx-section-box">
        <div class="rx-section-title">Clinical Findings / Diagnosis</div>
        <div>${escapeHTML(rx.diagnosis || "-")}</div>
      </div>
      <div class="rx-section-box">
        <div class="rx-section-title">Prescription</div>
        <div class="rx-table-wrap">
          <table class="rx-table">
            <thead>
              <tr>
                <th>SL</th><th>Medicine Name</th><th>Dose</th><th>Frequency &amp; Duration</th><th>Quantity</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map((r, i) => `
                <tr>
                  <td>${escapeHTML(String(r.sl || i + 1))}</td>
                  <td>${escapeHTML(r.medicine || "")}</td>
                  <td>${escapeHTML(r.dose || "")}</td>
                  <td>${escapeHTML(r.frequencyDuration || "")}</td>
                  <td>${escapeHTML(r.quantity || "")}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
      <div class="rx-section-box">
        <div class="rx-section-title">Advice / Instructions</div>
        <div>${escapeHTML(rx.advice || "-")}</div>
      </div>
      <div class="rx-sheet-foot">
        <div><b>Next Follow-Up Date:</b> ${escapeHTML(rx.followUpDate || "____ / ____ / 2026")}</div>
        <div class="rx-sig-block">
          <div class="rx-sig-script">${escapeHTML(rx.signature || doctorProfile.signature || "Asfiqur Rahman")}</div>
          <div class="rx-sig-line">Signature</div>
        </div>
      </div>
      <div class="flex-between" style="padding:10px 16px;background:#fff;border-top:1px solid #cbd5e1;">
        <button type="button" class="btn btn-primary btn-sm dl-pdf-btn" data-doc-id="${escapeHTML(c.id)}">Download PDF</button>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${currentIsDoctor && isAdminPage ? `<button type="button" class="btn btn-sm hide-case-btn delete-rx-btn" data-doc-id="${escapeHTML(c.id)}">Delete Prescription</button>` : ""}
          ${!(currentIsDoctor && isAdminPage) && (c.status === "prescribed" || c.status === "closed") ? `<button type="button" class="btn btn-sm hide-case-btn" data-doc-id="${escapeHTML(c.id)}">Delete</button>` : ""}
        </div>
      </div>
    </div>
  `;
}

function renderManualPrescriptionFormHtml(id, data) {
  const rx = data.prescription || {};
  const rows = Array.isArray(rx.items) && rx.items.length
    ? rx.items
    : Array.from({ length: 5 }, (_, i) => ({ sl: i + 1, medicine: "", dose: "", frequencyDuration: "", quantity: "" }));
  const isDone = data.status === "prescribed" || data.status === "closed";

  return `
    <form class="rx-form" data-doc-id="${escapeHTML(id)}">
      <div class="form-grid">
        <label>Name <input type="text" class="rx-p-name" required value="${escapeHTML(rx.patientName || data.petName || "")}" /></label>
        <label>Age <input type="text" class="rx-p-age" value="${escapeHTML(rx.age || data.petAge || "")}" /></label>
        <label>Weight <input type="text" class="rx-p-weight" value="${escapeHTML(rx.weight || data.petWeight || "")}" /></label>
        <label>Animal <input type="text" class="rx-p-animal" required value="${escapeHTML(rx.animal || data.petType || "")}" /></label>
        <label class="full">Chief Complaints / Symptoms
          <textarea class="rx-complaints" rows="2" required>${escapeHTML(rx.chiefComplaints || data.problemText || "")}</textarea>
        </label>
        <label class="full">Clinical Findings / Diagnosis
          <input type="text" class="rx-diag" required value="${escapeHTML(rx.diagnosis || "")}" />
        </label>
      </div>

      <div class="rx-table-wrap">
        <table class="rx-table">
          <thead>
            <tr>
              <th style="width:52px;">SL</th>
              <th>Medicine Name</th>
              <th>Dose</th>
              <th>Frequency &amp; Duration</th>
              <th>Quantity</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map((r, i) => `
              <tr>
                <td>${i + 1}</td>
                <td><input type="text" class="rx-med-name" value="${escapeHTML(r.medicine || "")}" placeholder="e.g. Meloxicam" /></td>
                <td><input type="text" class="rx-med-dose" value="${escapeHTML(r.dose || "")}" placeholder="e.g. 0.2 mg/kg" /></td>
                <td><input type="text" class="rx-med-freq" value="${escapeHTML(r.frequencyDuration || "")}" placeholder="e.g. OD x 5 days" /></td>
                <td><input type="text" class="rx-med-qty" value="${escapeHTML(r.quantity || "")}" placeholder="e.g. 5 tabs" /></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>

      <div class="form-grid">
        <label class="full">Advice / Instructions
          <textarea class="rx-advice" rows="2">${escapeHTML(rx.advice || "")}</textarea>
        </label>
        <label>Next Follow-Up Date
          <input type="text" class="rx-followup-date" value="${escapeHTML(rx.followUpDate || "")}" placeholder="e.g. 05 / 01 / 2027" />
        </label>
        <label>Signature
          <input type="text" class="rx-sig" value="${escapeHTML(rx.signature || doctorProfile.signature || "Asfiqur Rahman")}" />
        </label>
      </div>

      <div class="flex-between">
        <button type="submit" class="btn btn-primary btn-sm">${isDone ? "Update Prescription" : "Save & Close Case"}</button>
        ${!isDone ? `<button type="button" class="btn btn-secondary btn-sm close-case-btn" data-doc-id="${escapeHTML(id)}">Close Case</button>` : ""}
      </div>
    </form>
  `;
}

function renderCaseCard(id, data, isDoctor) {
  const urgencyBadge = data.urgency === "emergency" ? `<span class="pill pill-danger">Emergency</span>` : data.urgency === "urgent" ? `<span class="pill">Urgent</span>` : `<span class="pill pill-muted">Normal</span>`;
  const isDone = data.status === "prescribed" || data.status === "closed";
  const statusBadge = isDone ? `<span class="pill pill-ok">Completed</span>` : `<span class="pill">Pending</span>`;
  const deleteBtnHtml = isDone ? `<button type="button" class="btn btn-sm hide-case-btn" data-doc-id="${escapeHTML(id)}">Delete</button>` : "";
  const safePhoto = isSafeImageDataUrl(data.photoDataUrl) ? `<div class="case-media"><img src="${data.photoDataUrl}" alt="Animal photo" /></div>` : "";
  const safeVoice = isSafeAudioDataUrl(data.voiceDataUrl) ? `<div><small class="muted">Voice Note:</small><br /><audio controls preload="metadata" src="${data.voiceDataUrl}" style="width:100%;max-width:360px;"></audio></div>` : "";
  const rxHtml = data.prescription ? renderPrescriptionSheetHtml({ id, ...data }) : "";

  const messages = Array.isArray(data.messages) ? data.messages : [];
  const msgBoxHtml = `
    <div class="msg-box">
      <strong>Follow-up Messages</strong>
      <div class="msg-list">${messages.length ? messages.map((m) => `<div class="msg-bubble"><b>${escapeHTML(m.senderRole)}:</b> ${escapeHTML(m.text)}</div>`).join("") : `<span class="muted">No messages yet.</span>`}</div>
      <form class="msg-form" data-doc-id="${escapeHTML(id)}">
        <input type="text" class="msg-input" required placeholder="Write a question or update..." />
        <button type="submit" class="btn btn-secondary btn-sm">Send</button>
      </form>
    </div>
  `;

  const ownerMeta = isDoctor ? `<div class="muted">Owner: ${escapeHTML(data.patientName || "-")} · Email: ${escapeHTML(data.patientEmail || "-")}</div>` : "";
  return `<article class="case-item">
    <div class="case-top">
      <div><strong>${escapeHTML(data.petName)}</strong><span class="muted"> · ${escapeHTML(data.petType || "Animal")} ${data.petMeta ? `(${escapeHTML(data.petMeta)})` : ""}</span>${ownerMeta}</div>
      <div class="case-badges">${urgencyBadge}${statusBadge}${isDoctor ? deleteBtnHtml : ""}</div>
    </div>
    <p style="margin:0">${escapeHTML(data.problemText)}</p>
    ${safePhoto}${safeVoice}${rxHtml}${msgBoxHtml}
    ${isDoctor ? renderManualPrescriptionFormHtml(id, data) : ""}
  </article>`;
}

function bindCardEvents(container, items) {
  container.querySelectorAll(".dl-pdf-btn").forEach((btn) => btn.addEventListener("click", () => {
    const item = items.find((x) => x.id === btn.getAttribute("data-doc-id"));
    if (item) generatePrescriptionPDF(item);
  }));
  container.querySelectorAll(".hide-case-btn:not(.delete-rx-btn)").forEach((btn) => btn.addEventListener("click", async () => {
    if (!confirm("Remove this case from your list?")) return;
    btn.disabled = true;
    try { await hideCaseForMe(btn.getAttribute("data-doc-id")); }
    catch (err) { alert(`Delete failed: ${err.code || err.message}`); btn.disabled = false; }
  }));
  container.querySelectorAll(".delete-rx-btn").forEach((btn) => btn.addEventListener("click", async () => {
    if (!confirm("Delete this prescription?")) return;
    btn.disabled = true;
    try { await deletePrescriptionForCase(btn.getAttribute("data-doc-id")); alert("Prescription deleted."); }
    catch (err) { alert(`Delete failed: ${err.code || err.message}`); btn.disabled = false; }
  }));
  container.querySelectorAll(".msg-form").forEach((form) => form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const docId = form.getAttribute("data-doc-id");
    const input = form.querySelector(".msg-input");
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.disabled = true;
    try {
      await sendCaseMessage(docId, input.value);
      input.value = "";
      if (isAdminPage) renderDoctorList(); else { renderPatientList(); renderPatientPrescriptions(); }
    } finally { if (btn) btn.disabled = false; }
  }));
}

function renderPatientList() {
  const el = document.getElementById("patientCasesList");
  if (!el) return;
  const filter = document.getElementById("patientFilter")?.value || "all";
  const items = allPatientItems.filter((x) => filter === "all" ? true : filter === "prescribed" ? (x.status === "prescribed" || x.status === "closed") : (x.status !== "prescribed" && x.status !== "closed"));
  el.innerHTML = items.map((x) => renderCaseCard(x.id, x, false)).join("") || emptyStateHtml("No cases found.");
  bindCardEvents(el, allPatientItems);
}
function renderPatientPrescriptions() {
  const el = document.getElementById("patientPrescriptionsList");
  if (!el) return;
  const items = allPatientItems.filter((x) => Boolean(x.prescription));
  el.innerHTML = items.map((x) => renderCaseCard(x.id, x, false)).join("") || emptyStateHtml("No prescriptions issued yet.");
  bindCardEvents(el, allPatientItems);
}

function renderDoctorList() {
  const activeEl = document.getElementById("doctorActiveCasesList");
  const doneEl = document.getElementById("doctorCompletedCasesList");
  if (!activeEl || !doneEl) return;
  const qText = (document.getElementById("doctorSearch")?.value || "").trim().toLowerCase();
  const urgFilter = document.getElementById("doctorUrgencyFilter")?.value || "all";
  const filtered = allDoctorItems.filter((x) => {
    const mText = !qText || [x.petName, x.patientName, x.patientEmail].some((v) => (v || "").toLowerCase().includes(qText));
    const mUrg = urgFilter === "all" || (urgFilter === "urgent" ? (x.urgency === "urgent" || x.urgency === "emergency") : x.urgency === "normal");
    return mText && mUrg;
  });
  const activeItems = filtered.filter((x) => x.status !== "prescribed" && x.status !== "closed");
  const completedItems = filtered.filter((x) => x.status === "prescribed" || x.status === "closed");

  activeEl.innerHTML = activeItems.map((x) => renderCaseCard(x.id, x, true)).join("") || emptyStateHtml("No active cases.");
  doneEl.innerHTML = completedItems.map((x) => renderCaseCard(x.id, x, true)).join("") || emptyStateHtml("No completed cases yet.");

  [activeEl, doneEl].forEach((container) => {
    bindCardEvents(container, allDoctorItems);
    container.querySelectorAll(".rx-form").forEach((form) => form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const docId = form.getAttribute("data-doc-id");
      const btn = form.querySelector('button[type="submit"]');
      const rows = Array.from(form.querySelectorAll("tbody tr")).map((tr, i) => ({
        sl: i + 1,
        medicine: tr.querySelector(".rx-med-name")?.value.trim() || "",
        dose: tr.querySelector(".rx-med-dose")?.value.trim() || "",
        frequencyDuration: tr.querySelector(".rx-med-freq")?.value.trim() || "",
        quantity: tr.querySelector(".rx-med-qty")?.value.trim() || ""
      })).filter((r) => r.medicine || r.dose || r.frequencyDuration || r.quantity);

      if (btn) btn.disabled = true;
      try {
        await updateDoc(doc(db, "cases", docId), {
          status: "prescribed",
          closedAt: new Date().toISOString(),
          prescription: {
            clinicName: doctorProfile.clinicName || "Smart Animal Care",
            patientName: form.querySelector(".rx-p-name").value.trim(),
            age: form.querySelector(".rx-p-age").value.trim(),
            weight: form.querySelector(".rx-p-weight").value.trim(),
            animal: form.querySelector(".rx-p-animal").value.trim(),
            chiefComplaints: form.querySelector(".rx-complaints").value.trim(),
            diagnosis: form.querySelector(".rx-diag").value.trim(),
            items: rows,
            advice: form.querySelector(".rx-advice").value.trim(),
            followUpDate: form.querySelector(".rx-followup-date").value.trim(),
            signature: form.querySelector(".rx-sig").value.trim() || doctorProfile.signature || "Asfiqur Rahman",
            updatedAt: new Date().toISOString()
          }
        });
        alert("Prescription saved and synced to patient portal.");
      } catch (err) { alert(`Save failed: ${err.code || err.message}`); }
      finally { if (btn) btn.disabled = false; }
    }));
    container.querySelectorAll(".close-case-btn").forEach((btn) => btn.addEventListener("click", async () => {
      btn.disabled = true;
      try { await updateDoc(doc(db, "cases", btn.getAttribute("data-doc-id")), { status: "closed", closedAt: new Date().toISOString() }); }
      catch (err) { alert(`Close failed: ${err.code || err.message}`); btn.disabled = false; }
    }));
  });
}

document.getElementById("patientFilter")?.addEventListener("change", renderPatientList);
document.getElementById("doctorSearch")?.addEventListener("input", renderDoctorList);
document.getElementById("doctorUrgencyFilter")?.addEventListener("change", renderDoctorList);

function listenPatientCases(user) {
  const qByUid = query(collection(db, "cases"), where("patientUid", "==", user.uid));
  unsubscribeCases = onSnapshot(qByUid, async (snap) => {
    const map = new Map();
    snap.forEach((d) => map.set(d.id, { id: d.id, ...d.data() }));
    if (user.email) {
      try {
        const emailSnap = await getDocs(query(collection(db, "cases"), where("patientEmail", "==", user.email)));
        emailSnap.forEach((d) => map.set(d.id, { id: d.id, ...d.data() }));
      } catch {}
    }
    allPatientItems = Array.from(map.values())
      .filter((x) => !Array.isArray(x.hiddenBy) || !x.hiddenBy.includes(user.uid))
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setVal("pTotalCount", allPatientItems.length);
    setVal("pPendingCount", allPatientItems.filter((x) => x.status !== "prescribed" && x.status !== "closed").length);
    setVal("pDoneCount", allPatientItems.filter((x) => x.status === "prescribed" || x.status === "closed").length);
    renderPatientList(); renderPatientPrescriptions();
  });
}

function listenDoctorCases() {
  unsubscribeCases = onSnapshot(query(collection(db, "cases")), (snap) => {
    const items = [];
    snap.forEach((d) => items.push({ id: d.id, ...d.data() }));
    allDoctorItems = items
      .filter((x) => !Array.isArray(x.hiddenBy) || !currentUser || !x.hiddenBy.includes(currentUser.uid))
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setVal("dTotalCount", allDoctorItems.length);
    setVal("dPendingCount", allDoctorItems.filter((x) => x.status !== "prescribed" && x.status !== "closed").length);
    setVal("dUrgentCount", allDoctorItems.filter((x) => x.urgency === "urgent" || x.urgency === "emergency").length);
    setVal("dDoneCount", allDoctorItems.filter((x) => x.status === "prescribed" || x.status === "closed").length);
    renderDoctorList();
  });
}