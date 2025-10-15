// -------------------------------
//  FIREBASE INITIALIZATION (v8)
// -------------------------------
const firebaseConfig = {
  apiKey: "AIzaSyAJBGY-P8BglkDpFGBY24XczsQDLZSNqwo",
  authDomain: "ai-break-buddy-1.firebaseapp.com",
  databaseURL: "https://ai-break-buddy-1-default-rtdb.firebaseio.com",
  projectId: "ai-break-buddy-1",
  storageBucket: "ai-break-buddy-1.firebasestorage.app",
  messagingSenderId: "758016526723",
  appId: "1:758016526723:web:ca9658b5b3180252ed8eb6",
  measurementId: "G-7926K7TXSK"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.database();

// -------------------------------
//  VARIABLES & SETUP
// -------------------------------
const log = document.getElementById("log");
const remindersEl = document.getElementById("reminders");
let reminders = [];
let timers = {};
let reminderCounter = 0;
// ask user's name for personalized reminders
let currentUser = null;

document.getElementById("startBtn").addEventListener("click", () => {
  const nameInput = document.getElementById("username").value.trim();
  if (!nameInput) {
    alert("Please enter your name to continue!");
    return;
  }
  currentUser = nameInput.toLowerCase();
  document.getElementById("user-setup").style.display = "none";
  document.getElementById("mainApp").style.display = "block";

  addMsg(`Welcome, ${currentUser}! I'm your Helper Robot ☁️`);
  loadReminders();
});

// -------------------------------
//  UTILITIES
// -------------------------------
function nextId() {
  reminderCounter++;
  return "rem-" + reminderCounter;
}

function addMsg(text, who = "bot") {
  const div = document.createElement("div");
  div.className = "msg " + who;
  div.textContent = text;
  log.appendChild(div);
  log.scrollTop = log.scrollHeight;

  // Voice feedback (female)
    const u = new SpeechSynthesisUtterance(text);
    let voices = speechSynthesis.getVoices();
    let female = voices.find(v => /female/i.test(v.name) || /woman/i.test(v.name) || /Zira|Samantha|Google UK English Female|Google US English/i.test(v.name));
    if (female) u.voice = female;
    else if (voices.length > 0) u.voice = voices[0]; // fallback
    speechSynthesis.speak(u);
}

function fmtTime(ts) {
  const d = new Date(ts);
  return d.toLocaleString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    month: "short",
    day: "numeric"
  });
}
// START a reminder's timer (interval or timeout)
function startReminder(r) {
  // make sure any previous timer for this id is cleared first
  if (timers[r.id]) {
    clearTimeout(timers[r.id]);
    clearInterval(timers[r.id]);
    delete timers[r.id];
  }

  if (r.type === "interval") {
    // repeating every r.ms milliseconds
    timers[r.id] = setInterval(() => addMsg(`${r.icon} Time for ${r.name}!`), r.ms);
  } else if (r.type === "timeout") {
    // one-shot reminder at r.when (Date or ISO string)
    const when = new Date(r.when);
    const delay = when.getTime() - Date.now();
    if (delay > 0) {
      timers[r.id] = setTimeout(() => addMsg(`${r.icon} Time for ${r.name}!`), delay);
    } else {
      // If time has already passed, you can either ignore or schedule for next day.
      // Here we schedule for the next day at the same time:
      when.setDate(when.getDate() + 1);
      timers[r.id] = setTimeout(() => addMsg(`${r.icon} Time for ${r.name}!`), when.getTime() - Date.now());
    }
  }
}
// -------------------------------
//  FIREBASE CLOUD FUNCTIONS
// -------------------------------
function saveReminders() {
  db.ref(`users/${currentUser}/reminders`).set(reminders)
    .then(() => console.log(`☁️ Saved reminders for ${currentUser}`))
    .catch(err => console.error("Cloud save error:", err));
}

function loadReminders() {
  db.ref(`users/${currentUser}/reminders`).once("value").then(snapshot => {
    const data = snapshot.val();
    if (!data) {
      addMsg(`No reminders found in cloud yet for ${currentUser}.`);
      reminders = [];
      showReminders();
      return;
    }

    reminders = Array.isArray(data) ? data : Object.values(data);
    reminderCounter = reminders.length;

    reminders.forEach(r => startReminder(r));
    showReminders();
    console.log(`☁️ Loaded reminders for ${currentUser}`);
  }).catch(err => {
    console.error("Error loading reminders:", err);
    addMsg("Could not load reminders from cloud.");
  });
}

// -------------------------------
//  SHOW REMINDERS
// -------------------------------
function showReminders() {
  remindersEl.innerHTML = "";
  for (let r of reminders) {
    const div = document.createElement("div");
    div.className = "rem";

    const left = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = r.icon + " " + r.name.charAt(0).toUpperCase() + r.name.slice(1);
    const small = document.createElement("small");
    small.textContent = r.detail;
    left.appendChild(title);
    left.appendChild(small);

    const right = document.createElement("div");
    const btn = document.createElement("button");
    btn.textContent = "Cancel";
    btn.dataset.id = r.id;
    btn.onclick = () => cancelReminder(r.id);
    right.appendChild(btn);

    div.appendChild(left);
    div.appendChild(right);
    remindersEl.appendChild(div);
  }
}

// -------------------------------
//  CANCEL REMINDER
// -------------------------------
function cancelReminder(id) {
  const r = reminders.find(x => x.id === id);
  if (!r) return;
  clearTimeout(timers[id]);
  clearInterval(timers[id]);
  reminders = reminders.filter(x => x.id !== id);
  addMsg("Canceled " + r.name + " reminder.");
  saveReminders();
  showReminders();
}

// -------------------------------
//  HANDLE INPUT
// -------------------------------
const reminderTypes = {
  water:   { icon: "💧" },
  lunch:   { icon: "🍱" },
  reading: { icon: "📖" },
  snack:   { icon: "🍪" },
  rest:    { icon: "🛋️" },
  bed:     { icon: "🛏️" },
  fitness: { icon: "💪" },
  play:    { icon: "⚽" },
  exam:    { icon: "📚" },
  parents: { icon: "🤝" },
  dinner:  {icon: "🍝"},
  breakfast: {icon: "🥪"}
};

function handle(input) {
  input = input.toLowerCase().trim();

    if (input === "hi" || input === "hello") {
      addMsg("Hello, how are you?");
      return;
    }
    if (input.includes("how are you")) {
      addMsg("I'm doing great! Thanks for asking 😊");
      return;
    }
    if (input === "bye" || input === "good bye") {
      addMsg("Goodbye! Take care 👋");
      return;
    }

    if (input === "thanks" || input === "thank you") {
      addMsg("You’re welcome 😊");
      return;
    }

    if (input === "i'm good" || input === "i'm fine" || input === "i am fine" || input === "i am good") {
        addMsg("Awesome! Glad to hear that 😄");
        return;
    }

  // Arithmetic
  const arithmeticPattern = /^[0-9+\-*/%^().\s]+$/;
  if (arithmeticPattern.test(input)) {
    try {
      let expr = input.replace(/\s+/g, '').replace(/\^/g, '**');
      const result = Function("return " + expr)();
      addMsg(`${input} = ${result}`);
      return;
    } catch {
      addMsg("Sorry, I couldn't calculate that.");
      return;
    }
  }

  // List reminders
  if (input.includes("list")) {
    if (reminders.length === 0) addMsg("You have no reminders.");
    else addMsg("Active: " + reminders.map(r => r.name).join(", "));
    return;
  }

  // Cancel reminder
  if (input.includes("cancel")) {
    const found = reminders.find(r => input.includes(r.name));
    if (found) cancelReminder(found.id);
    else addMsg("No reminder found to cancel.");
    return;
  }

  // Identify reminder type
  const found = Object.keys(reminderTypes).find(k => input.includes(k));
  if (!found) return;

  const { icon } = reminderTypes[found];
  const id = nextId();

  // Repeating reminder
  if (input.includes("every")) {
    const numMatch = input.match(/every\s+(\d+)/);
    const n = numMatch ? parseInt(numMatch[1], 10) : 2;
    const ms = n * 60 * 1000;
    addMsg(`Okay! ${found} every ${n} minutes.`);
    const r = { id, name: found, icon, detail: `every ${n} min`, type: "interval", ms };
    reminders.push(r);
    timers[id] = setInterval(() => addMsg(`${icon} Time for ${found}!`), ms);

  // One-time reminder
  } else if (input.includes("at")) {
    const atMatch = input.match(/at\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i);
    if (!atMatch) return addMsg("Please say 'at 3 pm' or 'at 1:30 pm'.");

    let h = parseInt(atMatch[1], 10);
    let min = atMatch[2] ? parseInt(atMatch[2], 10) : 0;
    const ap = atMatch[3] ? atMatch[3].toLowerCase() : "";
    if (ap === "pm" && h < 12) h += 12;
    if (ap === "am" && h === 12) h = 0;

    const now = new Date();
    let when = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, min, 0);
    if (when < now) when.setDate(when.getDate() + 1);

    const delay = when - now;
    addMsg(`Okay! ${found} at ${fmtTime(when)}`);
    const r = { id, name: found, icon, detail: "at " + fmtTime(when), type: "timeout", when };
    reminders.push(r);
    timers[id] = setTimeout(() => addMsg(`${icon} Time for ${found}!`), delay);
  } else {
    addMsg("Please say 'every X minutes' or 'at HH:MM am/pm' for " + found);
  }

  saveReminders();
  showReminders();
}

/// -------------------------------
 //  STARTUP
 // -------------------------------
 document.getElementById("form").addEventListener("submit", e => {
   e.preventDefault();
   const v = document.getElementById("inp").value.trim();
   if (!v) return;
   addMsg(v, "user");
   handle(v);
   document.getElementById("inp").value = "";
 });

 // greeting message + load user's reminders
 addMsg("Hello!");
 loadReminders();