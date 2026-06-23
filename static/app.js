// All-Time Lineup — fantasy 5-position roster from real Collect inventory.
// Persistent personalization: lineup is saved in localStorage and surfaced as a
// "Notify Me" feed, handing off to Collect on every CTA.
(function () {
  "use strict";

  const POSITIONS = [
    { code: "PG", name: "Point Guard" },
    { code: "SG", name: "Shooting Guard" },
    { code: "SF", name: "Small Forward" },
    { code: "PF", name: "Power Forward" },
    { code: "C",  name: "Center" },
  ];

  const STORAGE_KEY  = "atl_lineup_v1";
  const NAME_KEY     = "atl_lineup_name_v1";
  const SAVED_FLAG   = "atl_saved_v1";

  // Where to load cards from. The backend serves /api/cards in dev; the static
  // build (docs/) ships cards.json next to app.js.
  const CARDS_URL = (typeof window !== "undefined" && window.ATL_CARDS_URL) || "/api/cards";

  let CARDS = [];
  let lineup = {};   // { PG: listing_id, SG: ..., ... }
  let lineupName = "";
  let activePos = null;

  // --- DOM ---
  const $ = (id) => document.getElementById(id);
  const slotsEl       = document.querySelectorAll(".slot");
  const filledNumEl   = $("filled-num");
  const statusLineEl  = $("status-line");
  const saveBtn       = $("save-btn");
  const saveLabel     = $("save-label");
  const resetBtn      = $("reset-btn");
  const lineupNameEl  = $("lineup-name");
  const overlay       = $("picker-overlay");
  const pickerEyebrow = $("picker-eyebrow");
  const pickerTitle   = $("picker-title");
  const pickerGrid    = $("picker-grid");
  const pickerClose   = $("picker-close");
  const buildView     = $("build-view");
  const savedView    = $("saved-view");
  const savedGrid     = $("saved-grid");
  const savedTitle    = $("saved-title");
  const editBtn       = $("edit-btn");
  const shareBtn      = $("share-btn");
  const openCollectEl = $("open-collect");
  const toast         = $("toast");

  // --- Storage ---
  function loadFromStorage() {
    try {
      lineup = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      lineupName = localStorage.getItem(NAME_KEY) || "";
    } catch (e) {
      lineup = {};
      lineupName = "";
    }
  }
  function persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lineup));
    localStorage.setItem(NAME_KEY, lineupName);
  }

  // --- Render ---
  function renderSlots() {
    slotsEl.forEach((btn) => {
      const pos = btn.dataset.pos;
      const id = lineup[pos];
      btn.querySelectorAll(".slot-thumb,.slot-badge").forEach(n => n.remove());
      btn.classList.toggle("filled", !!id);
      if (id) {
        const card = CARDS.find(c => String(c.listing_id) === String(id));
        if (card) {
          const img = document.createElement("img");
          img.className = "slot-thumb";
          img.alt = card.player;
          img.src = card.card_path;
          btn.appendChild(img);
          const badge = document.createElement("span");
          badge.className = "slot-badge";
          badge.textContent = pos;
          btn.appendChild(badge);
        }
      }
    });

    const filled = Object.values(lineup).filter(Boolean).length;
    filledNumEl.textContent = filled;
    if (filled === 0) {
      statusLineEl.textContent = "Pick 5 · One card per position";
      saveBtn.disabled = true;
      saveLabel.textContent = "Pick 5 cards to save";
    } else if (filled < 5) {
      statusLineEl.textContent = `${5 - filled} more to fill your lineup`;
      saveBtn.disabled = true;
      saveLabel.textContent = `Pick ${5 - filled} more`;
    } else {
      statusLineEl.textContent = "Lineup complete · Save it";
      saveBtn.disabled = false;
      saveLabel.textContent = "Save my all-time lineup";
    }
  }

  // --- Picker ---
  function openPicker(pos) {
    activePos = pos;
    const meta = POSITIONS.find(p => p.code === pos);
    pickerEyebrow.textContent = `Pick a ${meta.name}`;
    pickerTitle.textContent = activeSlotPrompt(pos);
    pickerGrid.innerHTML = "";
    const options = CARDS.filter(c => c.position === pos);
    options.forEach(card => {
      const isSelected = String(lineup[pos]) === String(card.listing_id);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "picker-card" + (isSelected ? " selected" : "");
      btn.innerHTML = `
        <img class="picker-card-img" src="${card.card_path}" alt="${card.player}" loading="lazy" />
        <p class="picker-card-name">${card.player}</p>
        <p class="picker-card-meta">${card.team} · ${card.era}</p>
      `;
      btn.addEventListener("click", () => choose(pos, card.listing_id));
      pickerGrid.appendChild(btn);
    });
    overlay.hidden = false;
  }
  function closePicker() {
    overlay.hidden = true;
    activePos = null;
  }
  function activeSlotPrompt(pos) {
    const prompts = {
      PG: "The floor general",
      SG: "Your two-guard",
      SF: "The wing",
      PF: "Stretch the floor",
      C:  "Anchor the paint",
    };
    return prompts[pos] || "Choose your starter";
  }

  function choose(pos, listingId) {
    lineup[pos] = listingId;
    persist();
    closePicker();
    renderSlots();
  }

  // --- Save / Saved view ---
  function showSavedView(animate) {
    buildView.hidden = true;
    savedView.hidden = false;
    if (animate) {
      savedTitle.style.animation = "none";
      // force reflow then re-add the keyframe
      void savedTitle.offsetWidth;
      savedTitle.style.animation = "";
    }
    const namePart = lineupName ? `“${lineupName}”` : "Your all-time lineup";
    savedTitle.textContent = `${namePart} · saved.`;
    savedGrid.innerHTML = "";
    POSITIONS.forEach(p => {
      const id = lineup[p.code];
      const card = CARDS.find(c => String(c.listing_id) === String(id));
      if (!card) return;
      const el = document.createElement("div");
      el.className = "saved-card";
      el.innerHTML = `
        <span class="pos-tag">${p.code}</span>
        <a href="${card.listing_url}" target="_blank" rel="noopener">
          <img src="${card.card_path}" alt="${card.player}" />
        </a>
        <p class="saved-name">${card.player}</p>
        <p class="saved-team">${card.team}</p>
        <span class="notify-pill">Notify me</span>
      `;
      savedGrid.appendChild(el);
    });
  }

  function hideSavedView() {
    savedView.hidden = true;
    buildView.hidden = false;
    sessionStorage.removeItem(SAVED_FLAG);
  }

  function showToast(msg) {
    toast.textContent = msg;
    toast.hidden = false;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => { toast.hidden = true; }, 2400);
  }

  // --- Wiring ---
  function wire() {
    slotsEl.forEach((btn) => {
      btn.addEventListener("click", () => openPicker(btn.dataset.pos));
    });
    pickerClose.addEventListener("click", closePicker);
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closePicker();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !overlay.hidden) closePicker();
    });

    lineupNameEl.value = lineupName;
    lineupNameEl.addEventListener("input", () => {
      lineupName = lineupNameEl.value.trim();
      persist();
    });

    saveBtn.addEventListener("click", () => {
      sessionStorage.setItem(SAVED_FLAG, "1");
      showSavedView(true);
      showToast("Lineup saved · 5 Notify Me alerts created");
    });

    resetBtn.addEventListener("click", () => {
      if (Object.keys(lineup).length === 0 && !lineupName) return;
      if (!confirm("Clear your lineup?")) return;
      lineup = {};
      lineupName = "";
      lineupNameEl.value = "";
      sessionStorage.removeItem(SAVED_FLAG);
      persist();
      renderSlots();
    });

    editBtn.addEventListener("click", hideSavedView);

    shareBtn.addEventListener("click", () => {
      const lines = POSITIONS.map(p => {
        const id = lineup[p.code];
        const c = CARDS.find(x => String(x.listing_id) === String(id));
        return c ? `${p.code}: ${c.player}` : `${p.code}: —`;
      });
      const txt = (lineupName ? lineupName + "\n" : "My All-Time Lineup\n") + lines.join("\n") + "\n\nBuild yours on FanApp.";
      if (navigator.share) {
        navigator.share({ title: "My All-Time Lineup", text: txt }).catch(() => {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(txt).then(() => showToast("Copied to clipboard"));
      } else {
        showToast("Share isn't available in this browser");
      }
    });
  }

  // --- Bootstrap ---
  async function init() {
    loadFromStorage();
    try {
      const r = await fetch(CARDS_URL, { cache: "no-cache" });
      CARDS = await r.json();
    } catch (e) {
      console.error("Failed to load cards", e);
      return;
    }
    wire();
    renderSlots();
    // If user already saved this session, restore the saved view
    if (sessionStorage.getItem(SAVED_FLAG) === "1" && Object.keys(lineup).length === 5) {
      showSavedView(false);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
