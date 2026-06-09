const modes = {
  focus: { label: "เวลาฝึกโฟกัส", minutes: 25, bodyClass: "" },
  short: { label: "พักให้สมองหายใจ", minutes: 5, bodyClass: "short-mode" },
  long: { label: "พักยาวเติมพลัง", minutes: 15, bodyClass: "long-mode" }
};

const modeOrder = ["focus", "short", "focus", "short", "focus", "short", "focus", "long"];
let mode = "focus";
let orderIndex = 0;
let remainingSeconds = modes.focus.minutes * 60;
let totalSeconds = remainingSeconds;
let timerId = null;
let completedSessions = 0;
let tasks = JSON.parse(localStorage.getItem("podomoroTasks") || "[]");

const timeText = document.querySelector("#timeText");
const modeLabel = document.querySelector("#modeLabel");
const modeButtons = document.querySelectorAll(".mode-btn");
const startPauseBtn = document.querySelector("#startPauseBtn");
const resetBtn = document.querySelector("#resetBtn");
const skipBtn = document.querySelector("#skipBtn");
const progressRing = document.querySelector("#progressRing");
const sessionCount = document.querySelector("#sessionCount");
const taskForm = document.querySelector("#taskForm");
const taskInput = document.querySelector("#taskInput");
const taskList = document.querySelector("#taskList");
const taskTotal = document.querySelector("#taskTotal");
const restoreBtn = document.querySelector("#restoreBtn");
const durationInputs = {
  focus: document.querySelector("#focusInput"),
  short: document.querySelector("#shortInput"),
  long: document.querySelector("#longInput")
};

const circumference = 2 * Math.PI * 98;
progressRing.style.strokeDasharray = `${circumference}`;

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function updateDisplay() {
  timeText.textContent = formatTime(remainingSeconds);
  modeLabel.textContent = modes[mode].label;
  sessionCount.textContent = completedSessions;
  document.title = `${formatTime(remainingSeconds)} - Podomoro`;

  const progress = totalSeconds === 0 ? 0 : remainingSeconds / totalSeconds;
  progressRing.style.strokeDashoffset = `${circumference * (1 - progress)}`;

  modeButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.mode === mode);
  });
}

function setMode(nextMode, keepRunning = false) {
  mode = nextMode;
  totalSeconds = modes[mode].minutes * 60;
  remainingSeconds = totalSeconds;
  document.body.className = modes[mode].bodyClass;
  if (!keepRunning) stopTimer();
  updateDisplay();
}

function stopTimer() {
  clearInterval(timerId);
  timerId = null;
  startPauseBtn.textContent = "เริ่ม";
}

function playDoneSound() {
  const audioContext = new (window.AudioContext || window.webkitAudioContext)();
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.frequency.value = 720;
  gain.gain.setValueAtTime(0.001, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.22, audioContext.currentTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.45);
  oscillator.start();
  oscillator.stop(audioContext.currentTime + 0.5);
}

function moveToNextMode() {
  if (mode === "focus") completedSessions += 1;
  orderIndex = (orderIndex + 1) % modeOrder.length;
  setMode(modeOrder[orderIndex], Boolean(timerId));
  playDoneSound();
}

function startTimer() {
  if (timerId) {
    stopTimer();
    return;
  }

  startPauseBtn.textContent = "หยุด";
  timerId = setInterval(() => {
    remainingSeconds -= 1;
    if (remainingSeconds <= 0) {
      moveToNextMode();
    }
    updateDisplay();
  }, 1000);
}

function saveTasks() {
  localStorage.setItem("podomoroTasks", JSON.stringify(tasks));
}

function renderTasks() {
  taskList.innerHTML = "";
  taskTotal.textContent = `${tasks.length} งาน`;

  tasks.forEach((task) => {
    const item = document.createElement("li");
    item.className = task.done ? "done" : "";

    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.textContent = task.done ? "✓" : "○";
    toggle.setAttribute("aria-label", "เปลี่ยนสถานะงาน");
    toggle.addEventListener("click", () => {
      task.done = !task.done;
      saveTasks();
      renderTasks();
    });

    const text = document.createElement("span");
    text.textContent = task.title;

    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "×";
    remove.setAttribute("aria-label", "ลบงาน");
    remove.addEventListener("click", () => {
      tasks = tasks.filter((candidate) => candidate.id !== task.id);
      saveTasks();
      renderTasks();
    });

    item.append(toggle, text, remove);
    taskList.appendChild(item);
  });
}

modeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    orderIndex = modeOrder.indexOf(button.dataset.mode);
    setMode(button.dataset.mode);
  });
});

Object.entries(durationInputs).forEach(([key, input]) => {
  input.addEventListener("change", () => {
    const nextValue = Math.min(Number(input.max), Math.max(Number(input.min), Number(input.value) || modes[key].minutes));
    input.value = nextValue;
    modes[key].minutes = nextValue;
    if (key === mode) setMode(mode);
  });
});

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = taskInput.value.trim();
  if (!title) return;
  tasks.unshift({ id: crypto.randomUUID(), title, done: false });
  taskInput.value = "";
  saveTasks();
  renderTasks();
});

restoreBtn.addEventListener("click", () => {
  modes.focus.minutes = 25;
  modes.short.minutes = 5;
  modes.long.minutes = 15;
  durationInputs.focus.value = 25;
  durationInputs.short.value = 5;
  durationInputs.long.value = 15;
  setMode(mode);
});

startPauseBtn.addEventListener("click", startTimer);
resetBtn.addEventListener("click", () => setMode(mode));
skipBtn.addEventListener("click", moveToNextMode);

renderTasks();
updateDisplay();
