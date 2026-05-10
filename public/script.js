const chatBox = document.getElementById("chat-box");
const chatForm = document.getElementById("chat-form");
const userInput = document.getElementById("user-input");
const newChatBtn = document.getElementById("new-chat-btn");
const historyList = document.getElementById("history-list");
const themeToggle = document.getElementById("theme-toggle");

let conversation = [];
let chatHistory = JSON.parse(localStorage.getItem("jumarniChatHistory")) || [];

// Dark Mode
if (localStorage.getItem("theme") === "dark") {
  document.body.classList.add("dark");
  themeToggle.innerHTML = "Light Mode";
}

themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("dark");
  const isDark = document.body.classList.contains("dark");
  localStorage.setItem("theme", isDark ? "dark" : "light");
  themeToggle.innerHTML = isDark ? "Light Mode" : "Dark Mode";
});

// Render History Sidebar + Tombol Hapus
function renderHistory() {
  historyList.innerHTML = "";

  // Tombol hapus semua
  if (chatHistory.length > 0) {
    const clearAllBtn = document.createElement("button");
    clearAllBtn.className = "clear-all-btn";
    clearAllBtn.textContent = "Hapus Semua Riwayat";
    clearAllBtn.onclick = () => {
      if (confirm("Yakin hapus semua riwayat chat?")) {
        chatHistory = [];
        localStorage.removeItem("jumarniChatHistory");
        renderHistory();
        newChatBtn.click();
      }
    };
    historyList.appendChild(clearAllBtn);
  }

  chatHistory
    .slice()
    .reverse()
    .forEach((chat, idx) => {
      const item = document.createElement("div");
      item.className = "history-item";

      const title = document.createElement("span");
      title.className = "history-title-text";
      title.textContent = chat.title.substring(0, 22) + "...";
      title.onclick = () => loadChat(chatHistory.length - 1 - idx);

      const deleteBtn = document.createElement("button");
      deleteBtn.className = "delete-chat-btn";
      deleteBtn.textContent = "×";
      deleteBtn.onclick = (e) => {
        e.stopPropagation();
        const realIndex = chatHistory.length - 1 - idx;
        if (confirm(`Hapus chat "${chat.title.substring(0, 20)}..."?`)) {
          chatHistory.splice(realIndex, 1);
          localStorage.setItem(
            "jumarniChatHistory",
            JSON.stringify(chatHistory),
          );
          renderHistory();
        }
      };

      item.appendChild(title);
      item.appendChild(deleteBtn);
      historyList.appendChild(item);
    });
}

// Load chat dari history
function loadChat(index) {
  conversation = chatHistory[index].messages;
  chatBox.innerHTML = "";
  conversation.forEach((msg) => appendMessage(msg.role, msg.text, false));
}

// Simpan ke history
function saveToHistory() {
  if (conversation.length === 0) return;
  const title = conversation[0].text;
  const existingIndex = chatHistory.findIndex((c) => c.title === title);
  if (existingIndex > -1) {
    chatHistory[existingIndex].messages = [...conversation];
  } else {
    chatHistory.push({ title, messages: [...conversation] });
  }
  localStorage.setItem("jumarniChatHistory", JSON.stringify(chatHistory));
  renderHistory();
}

// Tombol saran
document.addEventListener("click", (e) => {
  if (e.target.classList.contains("suggest-btn")) {
    userInput.value = e.target.textContent;
    chatForm.dispatchEvent(new Event("submit"));
  }
});

// Tombol Chat Baru - FIXED
newChatBtn.addEventListener("click", () => {
  saveToHistory();
  conversation = [];
  chatBox.innerHTML = `
    <div class="welcome-msg">
      <h3>Halo! Saya Jumarni AI 👋</h3>
      <p>Ada yang bisa saya bantu hari ini?</p>
      <div class="suggestions">
        <button class="suggest-btn">Jelasin AI dong</button>
        <button class="suggest-btn">Bikinin kode HTML</button>
        <button class="suggest-btn">Resep nasi goreng</button>
        <button class="suggest-btn">Cara jadi produktif</button>
      </div>
    </div>
  `;
});

function appendMessage(role, text, save = true) {
  const messageDiv = document.createElement("div");
  messageDiv.className = `message ${role}-message`;

  if (role === "model") {
    // Bungkus konten + tombol biar rapi
    const contentDiv = document.createElement("div");
    contentDiv.className = "message-content";
    contentDiv.innerHTML = marked.parse(text);

    const actionBar = document.createElement("div");
    actionBar.className = "message-actions";

    const copyBtn = document.createElement("button");
    copyBtn.className = "copy-btn";
    copyBtn.innerHTML = "Salin";
    copyBtn.onclick = () => {
      navigator.clipboard.writeText(text);
      copyBtn.innerHTML = "Tersalin!";
      setTimeout(() => (copyBtn.innerHTML = "Salin"), 2000);
    };

    actionBar.appendChild(copyBtn);
    messageDiv.appendChild(contentDiv);
    messageDiv.appendChild(actionBar);
  } else {
    messageDiv.textContent = text;
  }

  chatBox.appendChild(messageDiv);
  chatBox.scrollTop = chatBox.scrollHeight;
  return messageDiv;
}

chatForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = userInput.value.trim();
  if (!text) return;

  const welcome = document.querySelector(".welcome-msg");
  if (welcome) welcome.remove();

  appendMessage("user", text);
  conversation.push({ role: "user", text });
  userInput.value = "";

  const thinkingBubble = appendMessage(
    "model",
    `<div class="typing"><span></span><span></span></div>`,
  );

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversation }),
    });

    const data = await response.json();
    if (!response.ok)
      throw new Error(data.error || `Server error: ${response.status}`);

    if (data.result) {
      // Hapus bubble typing, ganti dengan jawaban rapi
      thinkingBubble.remove();
      appendMessage("model", data.result);

      conversation.push({ role: "model", text: data.result });
      saveToHistory();
    } else {
      thinkingBubble.remove();
      appendMessage("model", "Maaf, tidak ada respon.");
    }
  } catch (error) {
    console.error("Chat Error:", error);
    let errorMsg = "Terjadi kesalahan.";
    if (error.message.includes("429")) {
      errorMsg = "**Limit API Gemini habis.** Tunggu 1 menit";
    } else if (error.message.includes("401")) {
      errorMsg = "**API Key salah/expired.** Cek .env";
    } else if (error.message.includes("Failed to fetch")) {
      errorMsg = "**Server mati.** Jalanin `node index.js`";
    } else {
      errorMsg = `**Error:** ${error.message}`;
    }
    thinkingBubble.remove();
    appendMessage("model", errorMsg);
  }

  chatBox.scrollTop = chatBox.scrollHeight;
});

// Init
renderHistory();
