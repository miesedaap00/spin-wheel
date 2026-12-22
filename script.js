const canvas = document.getElementById("wheel");
const ctx = canvas.getContext("2d");
const optionList = document.getElementById("optionList");
const optionInput = document.getElementById("optionInput");
const spinButton = document.getElementById("spinButton");
const spinHint = document.getElementById("spinHint");
const winnerModal = document.getElementById("winnerModal");
const winnerName = document.getElementById("winnerName");

const colors = ["#F4A58B", "#F6D58A", "#B8C9A8", "#A9C6C8", "#C4B5D9", "#F0B9C5", "#E8C9A5", "#AFC3E2"];
let options = JSON.parse(localStorage.getItem("spinwheel-options") || "null") || [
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

function save() { localStorage.setItem("spinwheel-options", JSON.stringify(options)); }
function renderList() {
  optionList.innerHTML = "";
  document.getElementById("optionCount").textContent = options.length;
  document.getElementById("emptyState").style.display = options.length ? "none" : "block";
  options.forEach((option, index) => {
    const row = document.createElement("div");
    row.className = "option-row";
    const name = document.createElement("span");
    name.className = "option-name" + (option.blur ? " blurred" : "") + (option.hide ? " hidden-name" : "");
    name.textContent = option.hide ? "Hidden option" : option.name;
    name.title = option.name;
    const blurLabel = document.createElement("label");
    const blur = document.createElement("input");
    blur.type = "checkbox"; blur.checked = option.blur; blur.setAttribute("aria-label", `Blur ${option.name}`);
    blur.addEventListener("change", () => { options[index].blur = blur.checked; save(); renderList(); drawWheel(); });
    blurLabel.append(blur);
    const hideLabel = document.createElement("label");
    const hide = document.createElement("input");
    hide.type = "checkbox"; hide.checked = option.hide; hide.setAttribute("aria-label", `Hide ${option.name}`);
    hide.addEventListener("change", () => { options[index].hide = hide.checked; save(); renderList(); drawWheel(); });
    hideLabel.append(hide);
    const del = document.createElement("button");
    del.className = "delete-option"; del.type = "button"; del.textContent = "×"; del.setAttribute("aria-label", `Delete ${option.name}`);
    del.addEventListener("click", () => { options.splice(index, 1); save(); renderList(); drawWheel(); });
    row.append(name, blurLabel, hideLabel, del);
    optionList.append(row);
  });
  spinButton.disabled = spinning || options.length < 2;
}
function drawWheel() {
  const size = canvas.width, center = size / 2, radius = center - 12;
  ctx.clearRect(0, 0, size, size);
  if (!options.length) {
    ctx.beginPath(); ctx.arc(center, center, radius, 0, Math.PI * 2); ctx.fillStyle = "#e8e8e2"; ctx.fill();
    return;
  }
  const slice = Math.PI * 2 / options.length;
  options.forEach((option, index) => {
    const start = rotation + index * slice - Math.PI / 2;
    const end = start + slice;
    ctx.beginPath(); ctx.moveTo(center, center); ctx.arc(center, center, radius, start, end); ctx.closePath();
    ctx.fillStyle = colors[index % colors.length]; ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 5; ctx.stroke();
    ctx.save(); ctx.translate(center, center); ctx.rotate(start + slice / 2);
    ctx.textAlign = "right"; ctx.textBaseline = "middle"; ctx.fillStyle = "#292a26";
    ctx.font = "600 24px Arial";
    const label = option.hide ? "" : option.name;
    if (label) {
      ctx.filter = option.blur ? "blur(5px)" : "none";
      const max = radius * .72;
      let shown = label;
      while (ctx.measureText(shown).width > max && shown.length > 4) shown = shown.slice(0, -2) + "…";
      ctx.fillText(shown, radius - 28, 0);
    }
    ctx.restore();
  });
  ctx.beginPath(); ctx.arc(center, center, radius, 0, Math.PI * 2); ctx.strokeStyle = "#fff"; ctx.lineWidth = 8; ctx.stroke();
}
function addOption(name) {
  const clean = name.trim();
  if (!clean) return;
  if (options.some(item => item.name.toLowerCase() === clean.toLowerCase())) {
    optionInput.setCustomValidity("This option already exists."); optionInput.reportValidity(); return;
  }
  optionInput.setCustomValidity("");
  options.push({ name: clean, blur: false, hide: false });
  optionInput.value = ""; save(); renderList(); drawWheel(); optionInput.focus();
}
document.getElementById("addForm").addEventListener("submit", event => { event.preventDefault(); addOption(optionInput.value); });
document.getElementById("clearButton").addEventListener("click", () => {
  if (!options.length || !confirm("Remove all options from the wheel?")) return;
  options = []; save(); renderList(); drawWheel();
});

function easeOut(t) { return 1 - Math.pow(1 - t, 5); }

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

      // Hitung pemenang berdasarkan posisi pointer
      const slice = (Math.PI * 2) / options.length;

      const normalizedRotation =
        ((rotation % (Math.PI * 2)) + Math.PI * 2) %
        (Math.PI * 2);

      selectedIndex =
        Math.floor(
          ((Math.PI * 2 - normalizedRotation) % (Math.PI * 2)) / slice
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

function showWinner() {
  winnerName.textContent = options[selectedIndex].name;
  winnerModal.hidden = false;
  document.getElementById("keepWinner").focus();
}
function closeWinner() { winnerModal.hidden = true; selectedIndex = null; }
document.getElementById("keepWinner").addEventListener("click", closeWinner);
document.getElementById("closeModal").addEventListener("click", closeWinner);
document.getElementById("removeWinner").addEventListener("click", () => {
  if (selectedIndex !== null) options.splice(selectedIndex, 1);
  save(); renderList(); drawWheel(); closeWinner();
  spinHint.textContent = options.length >= 2 ? "Winner removed. Ready for another spin." : "Add more options to spin again.";
});
winnerModal.addEventListener("click", event => { if (event.target === winnerModal) closeWinner(); });
document.addEventListener("keydown", event => { if (event.key === "Escape" && !winnerModal.hidden) closeWinner(); });
spinButton.addEventListener("click", spin);

renderList();
drawWheel();
