// Options page JavaScript for Autofill AI Extension

// Default configuration
const DEFAULT_CONFIG = {
  serverUrl: "http://127.0.0.1:8000",
  mode: "server",
};

// DOM elements
const serverUrlInput = document.getElementById("serverUrl");
const modeServerRadio = document.getElementById("modeServer");
const modeLocalRadio = document.getElementById("modeLocal");
const fullNameInput = document.getElementById("fullName");
const emailInput = document.getElementById("email");
const phoneInput = document.getElementById("phone");
const dobInput = document.getElementById("dob");
const addressInput = document.getElementById("address");
const organizationInput = document.getElementById("organization");
const adaptWithLLMCheckbox = document.getElementById("adaptWithLLM");
const llmApiKeyInput = document.getElementById("llmApiKey");
const optionsForm = document.getElementById("optionsForm");
const resetBtn = document.getElementById("resetBtn");
const testBtn = document.getElementById("testBtn");
const statusDiv = document.getElementById("status");
const testResultDiv = document.getElementById("testResult");

// KB elements
const addKBBtn = document.getElementById("addKBBtn");
const importKBBtn = document.getElementById("importKBBtn");
const exportKBBtn = document.getElementById("exportKBBtn");
const resetKBBtn = document.getElementById("resetKBBtn");
const kbTable = document.getElementById("kbTable");
const importFile = document.getElementById("importFile");

// Load saved configuration
function loadConfig() {
  chrome.storage.sync.get(DEFAULT_CONFIG, (config) => {
    serverUrlInput.value = config.serverUrl;
    if (config.mode === "local") {
      modeLocalRadio.checked = true;
    } else {
      modeServerRadio.checked = true;
    }
    
    adaptWithLLMCheckbox.checked = config.adaptWithLLM || false;
    llmApiKeyInput.value = config.llmApiKey || "";
  });

  // Load profile data
  chrome.storage.sync.get(null, (data) => {
    if (data.fullName) fullNameInput.value = data.fullName;
    if (data.email) emailInput.value = data.email;
    if (data.phone) phoneInput.value = data.phone;
    if (data.dob) dobInput.value = data.dob;
    if (data.address) addressInput.value = data.address;
    if (data.organization) organizationInput.value = data.organization;
    
    loadKnowledgeBase(data.knowledgeBase || []);
  });
}

// Save configuration
function saveConfig() {
  const config = {
    serverUrl: serverUrlInput.value.trim(),
    mode: modeServerRadio.checked ? "server" : "local",
    adaptWithLLM: adaptWithLLMCheckbox.checked,
    llmApiKey: llmApiKeyInput.value.trim(),
  };

  // Get profile data, trim and filter out placeholder-like values
  const profileData = {};
  const profileFields = [
    { key: "fullName", input: fullNameInput },
    { key: "email", input: emailInput },
    { key: "phone", input: phoneInput },
    { key: "dob", input: dobInput },
    { key: "address", input: addressInput },
    { key: "organization", input: organizationInput },
  ];

  let savedKeys = [];
  profileFields.forEach(({ key, input }) => {
    const value = input.value.trim();
    // Skip placeholder-like values
    if (value && !isPlaceholderValue(value)) {
      profileData[key] = value;
      savedKeys.push(key);
    }
  });

  // Save both config and profile
  chrome.storage.sync.set({ ...config, ...profileData }, () => {
    showStatus(
      `Settings saved! Profile keys: ${savedKeys.join(", ")}`,
      "success"
    );

    // Broadcast profile update to extension
    chrome.runtime.sendMessage({ action: "PROFILE_UPDATED" });

    console.log(`[PROFILE] savedKeys=${savedKeys.join(",")}`);
  });
}

// Check if value looks like a placeholder
function isPlaceholderValue(value) {
  const placeholders = [
    "enter your",
    "enter",
    "your",
    "example",
    "test",
    "demo",
    "sample",
    "john doe",
    "jane doe",
    "alice",
    "bob",
    "example.com",
    "test.com",
  ];

  const lowerValue = value.toLowerCase();
  return placeholders.some((placeholder) => lowerValue.includes(placeholder));
}

// Reset to defaults
function resetConfig() {
  serverUrlInput.value = DEFAULT_CONFIG.serverUrl;
  modeServerRadio.checked = true;

  chrome.storage.sync.set(DEFAULT_CONFIG, () => {
    showStatus("Settings reset to defaults!", "success");
  });
}

// Test backend connection
async function testBackendConnection() {
  const serverUrl = serverUrlInput.value.trim();

  if (!serverUrl) {
    showTestResult("Please enter a server URL", "error");
    return;
  }

  testBtn.disabled = true;
  testBtn.textContent = "Testing...";

  try {
    const response = await fetch(`${serverUrl}/v1/ping`);

    if (response.ok) {
      const data = await response.json();
      showTestResult(
        `✅ Backend connected successfully!<br>
         Version: ${data.version}<br>
         Embed Model: ${data.embed_model}<br>
         LLM Backend: ${data.llm_backend}`,
        "success"
      );
    } else {
      showTestResult(
        `❌ Backend error: ${response.status} ${response.statusText}`,
        "error"
      );
    }
  } catch (error) {
    showTestResult(`❌ Connection failed: ${error.message}`, "error");
  } finally {
    testBtn.disabled = false;
    testBtn.textContent = "Test Backend Connection";
  }
}

// Show status message
function showStatus(message, type) {
  statusDiv.textContent = message;
  statusDiv.className = `status ${type}`;
  statusDiv.style.display = "block";

  setTimeout(() => {
    statusDiv.style.display = "none";
  }, 3000);
}

// Show test result
function showTestResult(message, type) {
  testResultDiv.innerHTML = message;
  testResultDiv.className = `status ${type}`;
  testResultDiv.style.display = "block";
}

// Event listeners
document.addEventListener("DOMContentLoaded", () => {
  loadConfig();

  optionsForm.addEventListener("submit", (e) => {
    e.preventDefault();
    saveConfig();
  });

  resetBtn.addEventListener("click", resetConfig);
  testBtn.addEventListener("click", testBackendConnection);

  // Auto-save on input change
  serverUrlInput.addEventListener("input", () => {
    // Debounce auto-save
    clearTimeout(window.autoSaveTimeout);
    window.autoSaveTimeout = setTimeout(saveConfig, 1000);
  });

  modeServerRadio.addEventListener("change", saveConfig);
  modeLocalRadio.addEventListener("change", saveConfig);
});

// Validate server URL format
serverUrlInput.addEventListener("blur", () => {
  const url = serverUrlInput.value.trim();
  if (url && !url.startsWith("http://") && !url.startsWith("https://")) {
    serverUrlInput.value = `http://${url}`;
  }
});

// KB Management Functions
function loadKnowledgeBase(kb) {
  if (!kb || kb.length === 0) {
    kbTable.innerHTML = '<div class="kb-entry">No Q&A pairs yet. Add some to get started!</div>';
    return;
  }
  
  kbTable.innerHTML = '';
  kbTable.className = 'kb-table';
  
  kb.forEach((entry, index) => {
    const entryDiv = document.createElement('div');
    entryDiv.className = 'kb-entry';
    entryDiv.innerHTML = `
      <div class="kb-qa">
        <div class="kb-question">${entry.question}</div>
        <div class="kb-answer">${entry.answer}</div>
      </div>
      <button type="button" onclick="deleteKBEntry(${index})">Delete</button>
    `;
    kbTable.appendChild(entryDiv);
  });
}

function addKBEntry() {
  const question = prompt("Enter question:");
  if (!question) return;
  
  const answer = prompt("Enter answer:");
  if (!answer) return;
  
  chrome.storage.sync.get(['knowledgeBase'], (data) => {
    const kb = data.knowledgeBase || [];
    kb.push({
      id: Date.now(),
      question: question.trim(),
      answer: answer.trim(),
      updatedAt: new Date().toISOString()
    });
    
    chrome.storage.sync.set({ knowledgeBase: kb }, () => {
      console.log(`[KB] saved size=${kb.length}`);
      loadKnowledgeBase(kb);
      showStatus("Q&A pair added successfully!", "success");
    });
  });
}

function deleteKBEntry(index) {
  if (!confirm("Delete this Q&A pair?")) return;
  
  chrome.storage.sync.get(['knowledgeBase'], (data) => {
    const kb = data.knowledgeBase || [];
    kb.splice(index, 1);
    
    chrome.storage.sync.set({ knowledgeBase: kb }, () => {
      console.log(`[KB] saved size=${kb.length}`);
      loadKnowledgeBase(kb);
      showStatus("Q&A pair deleted successfully!", "success");
    });
  });
}

function importKB() {
  importFile.click();
}

function exportKB() {
  chrome.storage.sync.get(['knowledgeBase'], (data) => {
    const kb = data.knowledgeBase || [];
    const blob = new Blob([JSON.stringify(kb, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = 'autofill-kb.json';
    a.click();
    
    URL.revokeObjectURL(url);
    console.log(`[KB] export size=${kb.length}`);
    showStatus(`Exported ${kb.length} Q&A pairs`, "success");
  });
}

function resetKB() {
  if (!confirm("Reset all Q&A pairs? This cannot be undone.")) return;
  
  chrome.storage.sync.set({ knowledgeBase: [] }, () => {
    console.log(`[KB] reset size=0`);
    loadKnowledgeBase([]);
    showStatus("Knowledge base reset successfully!", "success");
  });
}

// KB Event Listeners
addKBBtn.addEventListener('click', addKBEntry);
importKBBtn.addEventListener('click', importKB);
exportKBBtn.addEventListener('click', exportKB);
resetKBBtn.addEventListener('click', resetKB);

importFile.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const kb = JSON.parse(e.target.result);
      if (!Array.isArray(kb)) {
        throw new Error('Invalid format: must be an array');
      }
      
      // Validate KB structure
      for (const entry of kb) {
        if (!entry.question || !entry.answer) {
          throw new Error('Invalid format: entries must have question and answer');
        }
      }
      
      chrome.storage.sync.set({ knowledgeBase: kb }, () => {
        console.log(`[KB] import size=${kb.length}`);
        loadKnowledgeBase(kb);
        showStatus(`Imported ${kb.length} Q&A pairs`, "success");
      });
    } catch (error) {
      showStatus(`Import failed: ${error.message}`, "error");
    }
  };
  reader.readAsText(file);
  
  // Reset file input
  e.target.value = '';
});
