"use strict";

// ===== Util =====
function goTo(id){
  const el = document.getElementById(id);
  if(el) el.scrollIntoView({ behavior:"smooth", block:"start" });
}

function normalizeText(s){
  return (s || "")
    .toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g,"")
    .trim();
}

function setVoiceStatus(msg){
  const el = document.getElementById("voice-status");
  if(el) el.textContent = msg;
}

// ===== Menú lateral =====
const side = document.getElementById("side");
const backdrop = document.getElementById("backdrop");
const btnMenu = document.getElementById("btnMenu");
const btnClose = document.getElementById("btnClose");

function openMenu(){
  if(!side || !backdrop) return;
  side.classList.add("open");
  backdrop.hidden = false;
  if(btnMenu) btnMenu.setAttribute("aria-expanded","true");
}

function closeMenu(){
  if(!side || !backdrop) return;
  side.classList.remove("open");
  backdrop.hidden = true;
  if(btnMenu) btnMenu.setAttribute("aria-expanded","false");
}

if(btnMenu) btnMenu.addEventListener("click", openMenu);
if(btnClose) btnClose.addEventListener("click", closeMenu);
if(backdrop) backdrop.addEventListener("click", closeMenu);

document.addEventListener("keydown", (e)=>{
  if(e.key === "Escape") closeMenu();
});

// navegación por data-go
document.addEventListener("click", (e)=>{
  const t = e.target.closest("[data-go]");
  if(!t) return;
  const id = t.getAttribute("data-go");
  closeMenu();
  goTo(id);
});

// ===== Acordeón Beneficios (1 abierto a la vez) =====
function closeAllAcc(){
  document.querySelectorAll(".acc-btn").forEach((b)=>{
    b.setAttribute("aria-expanded","false");
    const ic = b.querySelector(".acc-icon");
    if(ic) ic.textContent = "+";
  });

  document.querySelectorAll(".acc-panel").forEach((p)=>{
    p.hidden = true;
  });
}

function toggleAccByButton(btn){
  const panelId = btn.getAttribute("aria-controls");
  const panel = panelId ? document.getElementById(panelId) : null;
  if(!panel) return;

  const isOpen = btn.getAttribute("aria-expanded") === "true";

  closeAllAcc();

  if(!isOpen){
    btn.setAttribute("aria-expanded","true");
    panel.hidden = false;
    const ic = btn.querySelector(".acc-icon");
    if(ic) ic.textContent = "−";
    // accesibilidad: foco al panel
    panel.setAttribute("tabindex","-1");
    panel.focus();
  }
}

document.addEventListener("click", (e)=>{
  const btn = e.target.closest(".acc-btn");
  if(!btn) return;
  toggleAccByButton(btn);
});

// ===== Tamaño de texto (A+/A-) =====
let currentSize = parseInt(localStorage.getItem("fontSize") || "100", 10);
document.body.style.fontSize = currentSize + "%";

function changeFontSize(step){
  currentSize += step * 10;
  currentSize = Math.max(90, Math.min(160, currentSize));
  document.body.style.fontSize = currentSize + "%";
  localStorage.setItem("fontSize", String(currentSize));
}

const btnPlus = document.getElementById("btnPlus");
const btnMinus = document.getElementById("btnMinus");
if(btnPlus) btnPlus.addEventListener("click", ()=>changeFontSize(1));
if(btnMinus) btnMinus.addEventListener("click", ()=>changeFontSize(-1));

// ===== Alto contraste =====
const btnContrast = document.getElementById("btnContrast");
const savedContrast = localStorage.getItem("contrast") === "on";
if(savedContrast) document.body.classList.add("high-contrast");

function toggleContrast(){
  const on = document.body.classList.toggle("high-contrast");
  localStorage.setItem("contrast", on ? "on" : "off");
  if(btnContrast) btnContrast.setAttribute("aria-pressed", on ? "true" : "false");
}
if(btnContrast) btnContrast.addEventListener("click", toggleContrast);

// ===== Voz =====
const btnVoice = document.getElementById("btnVoice");
let recognition = null;

function openAccByNumber(n){
  // abre el panel N usando aria-controls
  const btn = document.getElementById("acc-btn-" + n);
  if(btn){
    goTo("beneficios");
    setTimeout(()=>toggleAccByButton(btn), 250);
  }
}

function startVoice(){
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if(!SR){
    alert("Reconocimiento de voz no disponible. Usa Chrome o Edge.");
    return;
  }

  if(!recognition){
    recognition = new SR();
    recognition.lang = "es-MX";
    recognition.interimResults = false;
    recognition.continuous = false;

    recognition.onresult = (ev)=>{
      const raw = ev.results[0][0].transcript;
      const text = normalizeText(raw);
      setVoiceStatus(`Escuché: "${raw}"`);

      // menú
      if(text.includes("menu")) return openMenu();
      if(text.includes("cerrar")){
        closeMenu();
        closeAllAcc();
        return;
      }

      // secciones
      if(text.includes("portada") || text.includes("inicio")) return goTo("portada");
      if(text.includes("principal")) return goTo("principal");
      if(text.includes("quienes") || text.includes("quien")) return goTo("quienes");
      if(text.includes("enfoque")) return goTo("enfoque");
      if(text.includes("mision") || text.includes("vision")) return goTo("mision");
      if(text.includes("beneficios")) return goTo("beneficios");
      if(text.includes("contacto")) return goTo("contacto");

      // abrir beneficio 1..5
      const m = text.match(/(beneficio|abrir|abre)\s*(1|2|3|4|5|uno|dos|tres|cuatro|cinco)/);
      if(m){
        const map = { uno:1, dos:2, tres:3, cuatro:4, cinco:5 };
        const n = map[m[2]] || parseInt(m[2],10);
        if(n>=1 && n<=5) return openAccByNumber(n);
      }

      setVoiceStatus("No entendí. Prueba: 'menú', 'beneficios', 'abrir 2', 'contacto'.");
    };

    recognition.onerror = (e)=>{
      setVoiceStatus("Error de voz: " + e.error);
    };
  }

  try{
    recognition.start();
    setVoiceStatus("Escuchando...");
  }catch(_){}
}

if(btnVoice) btnVoice.addEventListener("click", startVoice);
