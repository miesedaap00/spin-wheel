
const canvas = document.getElementById("wheel");
const ctx = canvas.getContext("2d");
const optionList = document.getElementById("optionList");
const optionInput = document.getElementById("optionInput");
const spinButton = document.getElementById("spinButton");
const spinHint = document.getElementById("spinHint");
const winnerModal = document.getElementById("winnerModal");
const winnerName = document.getElementById("winnerName");

const randomModeButton = document.getElementById("randomMode");
const sequenceModeButton = document.getElementById("sequenceMode");

const colors = [
  "#F4A58B",
  "#F6D58A",
  "#B8C9A8",
  "#A9C6C8",
  "#C4B5D9",
  "#F0B9C5",
  "#E8C9A5",
  "#AFC3E2"
];

// ==================================================
// OPTIONS & LOCAL STORAGE
// ==================================================

let options = JSON.parse(
  localStorage.getItem("spinwheel-options") || "null"
) || [
  { name: "Option 1", blur: false, hide: false },
  { name: "Option 2", blur: false, hide: false },
  { name: "Option 3", blur: false, hide: false },
  { name: "Option 4", blur: false, hide: false },
  { name: "Option 5", blur: false, hide: false },
  { name: "Option 6", blur: false, hide: false }
];

let rotation = 0;
let spinning = false;
let selectedIndex = null;
let selectedId = null;

// Mode terakhir yang dipilih
let spinMode = localStorage.getItem("spinwheel-mode") || "random";

// Mode yang digunakan pada spin saat ini
let activeSpinMode = null;

// Migrasi data lama
options = options.map(option => ({
  id: option.id || crypto.randomUUID(),
  name: option.name,
  blur: option.blur || false,
  hide: option.hide || false,
  won: option.won || false
}));

function save() {
  localStorage.setItem(
    "spinwheel-options",
    JSON.stringify(options)
  );
}

// ==================================================
// RENDER OPTION LIST
// ==================================================

function renderList() {
  optionList.innerHTML = "";

  document.getElementById("optionCount").textContent =
    options.length;

  document.getElementById("emptyState").style.display =
    options.length ? "none" : "block";

  options.forEach((option, index) => {
    const row = document.createElement("div");
    row.className = "option-row";

    const name = document.createElement("span");
    name.className = "option-name";
    name.textContent = option.name;
    name.title = option.name;

    // BLUR
    const blurLabel = document.createElement("label");
    const blur = document.createElement("input");

    blur.type = "checkbox";
    blur.checked = option.blur;
    blur.setAttribute("aria-label", `Blur ${option.name}`);

    blur.addEventListener("change", () => {
      options[index].blur = blur.checked;
      save();
      renderList();
      drawWheel();
    });

    blurLabel.append(blur);

    // HIDE
    const hideLabel = document.createElement("label");
    const hide = document.createElement("input");

    hide.type = "checkbox";
    hide.checked = option.hide;
    hide.setAttribute("aria-label", `Hide ${option.name}`);

    hide.addEventListener("change", () => {
      options[index].hide = hide.checked;
      save();
      renderList();
      drawWheel();
    });

    hideLabel.append(hide);

    // DELETE
    const del = document.createElement("button");

    del.className = "delete-option";
    del.type = "button";
    del.textContent = "×";
    del.setAttribute("aria-label", `Delete ${option.name}`);

    del.addEventListener("click", () => {
      options.splice(index, 1);

      save();
      renderList();
      drawWheel();
    });

    row.append(name, blurLabel, hideLabel, del);
    optionList.append(row);
  });

  spinButton.disabled = spinning || options.length < 2;
}

// ==================================================
// DRAW WHEEL
// ==================================================

function drawWheel() {
  const size = canvas.width;
  const center = size / 2;
  const radius = center - 12;

  ctx.clearRect(0, 0, size, size);

  if (!options.length) {
    ctx.beginPath();
    ctx.arc(center, center, radius, 0, Math.PI * 2);
    ctx.fillStyle = "#e8e8e2";
    ctx.fill();
    return;
  }

  const slice = Math.PI * 2 / options.length;

  options.forEach((option, index) => {
    const start = rotation + index * slice - Math.PI / 2;
    const end = start + slice;

    ctx.beginPath();
    ctx.moveTo(center, center);
    ctx.arc(center, center, radius, start, end);
    ctx.closePath();

    ctx.fillStyle = colors[index % colors.length];
    ctx.fill();

    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.save();

    ctx.translate(center, center);
    ctx.rotate(start + slice / 2);

    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#292a26";
    ctx.font = "600 24px Arial";

    const label = option.hide ? "" : option.name;

    if (label) {
      ctx.filter = option.blur ? "blur(5px)" : "none";

      const max = radius * 0.72;
      let shown = label;

      while (
        ctx.measureText(shown).width > max &&
        shown.length > 4
      ) {
        shown = shown.slice(0, -2) + "…";
      }

      ctx.fillText(shown, radius - 28, 0);
    }

    ctx.restore();
  });

  ctx.beginPath();
  ctx.arc(center, center, radius, 0, Math.PI * 2);
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 8;
  ctx.stroke();
}

// ==================================================
// ADD OPTION
// ==================================================

function addOption(name) {
  const clean = name.trim();

  if (!clean) return;

  if (
    options.some(
      item => item.name.toLowerCase() === clean.toLowerCase()
    )
  ) {
    optionInput.setCustomValidity("This option already exists.");
    optionInput.reportValidity();
    return;
  }

  optionInput.setCustomValidity("");

  options.push({
    id: crypto.randomUUID(),
    name: clean,
    blur: false,
    hide: false,
    won: false
  });

  optionInput.value = "";

  save();
  renderList();
  drawWheel();

  optionInput.focus();
}

document.getElementById("addForm").addEventListener(
  "submit",
  event => {
    event.preventDefault();
    addOption(optionInput.value);
  }
);

// ==================================================
// CLEAR ALL
// ==================================================

document.getElementById("clearButton").addEventListener(
  "click",
  () => {
    if (
      !options.length ||
      !confirm("Remove all options from the wheel?")
    ) {
      return;
    }

    options = [];

    save();
    renderList();
    drawWheel();
  }
);

// ==================================================
// OLD RANDOM SPIN CODE
// PRESERVED AS REFERENCE
// ==================================================

/*

function easeOut(t) {
  return 1 - Math.pow(1 - t, 5);
}

function spin() {
  if (spinning || options.length < 2) return;

  spinning = true;
  renderList();
  spinHint.textContent = "Good luck…";

  const startRotation = rotation;

  // Tentukan posisi berhenti secara acak
  const extraRotation =
    Math.PI * 2 * (6 + Math.floor(Math.random() * 4)) +
    Math.random() * Math.PI * 2;

  const targetRotation = startRotation + extraRotation;

  const duration = 5000;
  const startTime = performance.now();

  function easeOut(t) {
    return 1 - Math.pow(1 - t, 5);
  }

  function animate(now) {
    const progress = Math.min((now - startTime) / duration, 1);

    rotation =
      startRotation +
      (targetRotation - startRotation) * easeOut(progress);

    drawWheel();

    if (progress < 1) {
      requestAnimationFrame(animate);
    } else {
      rotation = targetRotation;

      const slice = (Math.PI * 2) / options.length;

      const normalizedRotation =
        ((rotation % (Math.PI * 2)) + Math.PI * 2) %
        (Math.PI * 2);

      selectedIndex =
        Math.floor(
          ((Math.PI * 2 - normalizedRotation) % (Math.PI * 2)) /
          slice
        );

      drawWheel();

      spinning = false;
      renderList();

      spinHint.textContent = "The wheel has spoken.";

      showWinner();
    }
  }

  requestAnimationFrame(animate);
}

*/

// ==================================================
// EASING
// ==================================================

function easeOut(t) {
  return 1 - Math.pow(1 - t, 5);
}

// ==================================================
// SHARED WHEEL ANIMATION
// ==================================================

function animateSpin(targetRotation, onComplete) {
  const startRotation = rotation;
  const duration = 5000;
  const startTime = performance.now();

  function animate(now) {
    const progress = Math.min(
      (now - startTime) / duration,
      1
    );

    rotation =
      startRotation +
      (targetRotation - startRotation) * easeOut(progress);

    drawWheel();

    if (progress < 1) {
      requestAnimationFrame(animate);
    } else {
      rotation = targetRotation;
      drawWheel();

      spinning = false;
      renderList();

      spinHint.textContent = "The wheel has spoken.";

      onComplete();
    }
  }

  requestAnimationFrame(animate);
}

// ==================================================
// RANDOM WINNER
// ==================================================

function spinRandom() {
  if (spinning || options.length < 2) return;

  spinning = true;
  activeSpinMode = "random";

  selectedIndex = null;
  selectedId = null;

  renderList();

  spinHint.textContent = "Good luck…";

  const extraRotation =
    Math.PI * 2 * (6 + Math.floor(Math.random() * 4)) +
    Math.random() * Math.PI * 2;

  const targetRotation = rotation + extraRotation;

  animateSpin(targetRotation, () => {
    const slice = Math.PI * 2 / options.length;
    const fullCircle = Math.PI * 2;

    // Hitung segmen tepat di bawah pointer
    const pointerAngle =
      ((-rotation % fullCircle) + fullCircle) % fullCircle;

    selectedIndex = Math.floor(pointerAngle / slice);

    // Pengaman indeks
    selectedIndex = Math.min(
      selectedIndex,
      options.length - 1
    );

    selectedId = options[selectedIndex].id;

    showWinner();
  });
}

// ==================================================
// SEQUENCE WINNER
// ==================================================

function getNextWinner() {
  let nextIndex = options.findIndex(
    option => !option.won
  );

  // Jika seluruh opsi sudah menang,
  // mulai kembali dari urutan pertama
  if (nextIndex === -1) {
    options.forEach(option => {
      option.won = false;
    });

    save();

    nextIndex = 0;
  }

  return nextIndex;
}

function spinSequence() {
  if (spinning || options.length < 2) return;

  // Cari opsi berikutnya yang belum pernah menang
  let nextIndex = options.findIndex(option => !option.won);

  // Jika semua opsi sudah menang, mulai kembali dari awal
  if (nextIndex === -1) {
    options.forEach(option => {
      option.won = false;
    });

    nextIndex = 0;
    save();
  }

  selectedIndex = nextIndex;
  selectedId = options[selectedIndex].id;

  const fullCircle = Math.PI * 2;
  const slice = fullCircle / options.length;

  // Sudut tengah segmen yang harus tepat berada di pointer atas
  const desiredRotation = -((selectedIndex + 0.5) * slice);

  // Normalisasi sudut agar selalu berada dalam rentang 0–2π
  const normalizeAngle = angle =>
    ((angle % fullCircle) + fullCircle) % fullCircle;

  // Hitung jarak rotasi menuju segmen yang dituju
  const currentAngle = normalizeAngle(rotation);
  const targetAngle = normalizeAngle(desiredRotation);

  const delta = normalizeAngle(targetAngle - currentAngle);

  // Tambahkan putaran penuh agar animasi tetap terlihat natural
  const extraRotation = fullCircle * 7;

  const targetRotation =
    rotation + extraRotation + delta;

  spinning = true;
  renderList();

  spinHint.textContent = "Next winner is being selected…";

  animateSpin(targetRotation, () => {
    // Pastikan roda berhenti tepat pada segmen yang ditentukan
    rotation = targetRotation;

    drawWheel();

    spinning = false;
    renderList();

    spinHint.textContent = "The wheel has spoken.";

    showWinner();
  });
}

// ==================================================
// MAIN SPIN FUNCTION
// ==================================================

function spin() {
  if (spinMode === "random") {
    spinRandom();
  } else {
    spinSequence();
  }
}

// ==================================================
// SHOW WINNER
// ==================================================

function showWinner() {
  const winner = options.find(
    option => option.id === selectedId
  );

  if (!winner) return;

  winnerName.textContent = winner.name;

  winnerModal.hidden = false;

  document.getElementById("keepWinner").focus();
}

// ==================================================
// KEEP WINNER
// ==================================================

function keepWinner() {
  const winner = options.find(
    option => option.id === selectedId
  );

  // Hanya Sequence Winner yang menyimpan
  // status sudah menang
  if (winner && activeSpinMode === "sequence") {
    winner.won = true;
  }

  save();

  closeWinner();

  spinHint.textContent =
    activeSpinMode === "sequence"
      ? "Winner kept. Ready for the next spin."
      : "Winner kept. Ready for another spin.";
}

document.getElementById("keepWinner").addEventListener(
  "click",
  keepWinner
);

// ==================================================
// REMOVE WINNER
// ==================================================

document.getElementById("removeWinner").addEventListener(
  "click",
  () => {
    if (selectedId !== null) {
      options = options.filter(
        option => option.id !== selectedId
      );
    }

    save();

    closeWinner();

    renderList();
    drawWheel();

    spinHint.textContent =
      options.length >= 2
        ? "Winner removed. Ready for another spin."
        : "Add more options to spin again.";
  }
);

// ==================================================
// CLOSE WINNER MODAL
// ==================================================

function closeWinner() {
  winnerModal.hidden = true;

  selectedIndex = null;
  selectedId = null;
  activeSpinMode = null;
}

document.getElementById("closeModal").addEventListener(
  "click",
  keepWinner
);

winnerModal.addEventListener("click", event => {
  if (event.target === winnerModal) {
    keepWinner();
  }
});

document.addEventListener("keydown", event => {
  if (
    event.key === "Escape" &&
    !winnerModal.hidden
  ) {
    keepWinner();
  }
});

// ==================================================
// WINNER MODE SELECTION
// ==================================================

function updateModeUI() {
  randomModeButton.classList.toggle(
    "active",
    spinMode === "random"
  );

  sequenceModeButton.classList.toggle(
    "active",
    spinMode === "sequence"
  );
}

randomModeButton.addEventListener("click", () => {
  if (spinning) return;

  spinMode = "random";

  localStorage.setItem("spinwheel-mode", spinMode);

  updateModeUI();

  spinHint.textContent = "Random Winner mode selected.";
});

sequenceModeButton.addEventListener("click", () => {
  if (spinning) return;

  spinMode = "sequence";

  localStorage.setItem("spinwheel-mode", spinMode);

  updateModeUI();

  spinHint.textContent = "Sequence Winner mode selected.";
});

// ==================================================
// SPIN BUTTON
// ==================================================

spinButton.addEventListener("click", spin);

// ==================================================
// CURRENT YEAR
// ==================================================

document.getElementById("currentYear").textContent =
  new Date().getFullYear();

// ==================================================
// INITIALIZE
// ==================================================

updateModeUI();
save();
renderList();
drawWheel();
