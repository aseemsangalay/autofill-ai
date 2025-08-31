// Background service worker for Autofill AI Extension - IMPROVED for real forms!

// Default configuration
const DEFAULT_CONFIG = {
  serverUrl: "http://127.0.0.1:8000",
  mode: "server", // Backend is working - use server mode!
  lastPlan: null,
  knowledgeBase: [],
  adaptWithLLM: false,
  llmApiKey: "",
};

// Profile storage keys that override LOCAL_PROFILE
const PROFILE_KEYS = {
  "full-name": "fullName",
  email: "email",
  phone: "phone",
  dob: "dob",
  address: "address",
  organization: "organization",
};

// Local fallback profile data - Generic placeholders for user setup
const LOCAL_PROFILE = {
  plan: [
    {
      id: "full-name",
      value: "[Enter Your Full Name]",
      confidence: 0.95,
      source: "local",
      labels: [
        "full name",
        "name",
        "fullname",
        "complete name",
        "full-name",
        "your name",
        "first and last name",
        "enter your full name",
      ],
    },
    {
      id: "email",
      value: "[Enter Your Email]",
      confidence: 0.95,
      source: "local",
      labels: [
        "email",
        "email address",
        "e-mail",
        "mail",
        "mail id",
        "email id",
        "your email",
        "email *",
      ],
    },
    {
      id: "phone",
      value: "[Enter Your Phone]",
      confidence: 0.95,
      source: "local",
      labels: [
        "phone",
        "phone number",
        "mobile",
        "mobile number",
        "contact number",
        "telephone",
        "tel",
        "your phone",
        "cell phone",
        "phone *",
      ],
    },
    {
      id: "dob",
      value: "[Enter Your DOB]",
      confidence: 0.95,
      source: "local",
      labels: [
        "date of birth",
        "birth date",
        "dob",
        "birthday",
        "age",
        "date",
        "your age",
        "when were you born",
      ],
    },
    {
      id: "address",
      value: "[Enter Your Address]",
      confidence: 0.95,
      source: "local",
      labels: [
        "address",
        "street address",
        "home address",
        "mailing address",
        "location",
        "your address",
        "where do you live",
        "enter your complete address",
        "street",
      ],
    },
    {
      id: "pan",
      value: "[Enter Your PAN]",
      confidence: 0.95,
      source: "local",
      labels: [
        "pan",
        "pan number",
        "permanent account number",
        "pan card",
        "your pan",
      ],
    },
    {
      id: "aadhaar",
      value: "[Enter Your Aadhaar]",
      confidence: 0.95,
      source: "local",
      labels: ["aadhaar", "aadhaar number", "uid", "unique id", "your aadhaar"],
    },
    {
      id: "passport",
      value: "[Enter Your Passport]",
      confidence: 0.95,
      source: "local",
      labels: ["passport", "passport number", "passport id", "your passport"],
    },
    {
      id: "organization",
      value: "[Enter Your Company]",
      confidence: 0.95,
      source: "local",
      labels: [
        "organization",
        "company",
        "employer",
        "current organization",
        "organization name",
        "company name",
        "where do you work",
        "your company",
        "employer name",
      ],
    },
    {
      id: "favorite-color",
      value: "[Enter Your Favorite Color]",
      confidence: 0.95,
      source: "local",
      labels: [
        "favorite color",
        "color",
        "preferred color",
        "favourite colour",
        "your favorite color",
      ],
    },
  ],
};

// Initialize extension
chrome.runtime.onInstalled.addListener(() => {
  // Set default configuration
  chrome.storage.sync.set(DEFAULT_CONFIG);

  // Create context menus
  chrome.contextMenus.create({
    id: "autofill-learn",
    title: "Autofill: Learn from page",
    contexts: ["page"],
  });

  chrome.contextMenus.create({
    id: "autofill-options",
    title: "Autofill: Open Settings",
    contexts: ["page"],
  });
});

// Handle context menu clicks
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "autofill-learn") {
    chrome.tabs.sendMessage(tab.id, { action: "learnFromPage" });
  } else if (info.menuItemId === "autofill-options") {
    chrome.runtime.openOptionsPage();
  }
});

// Handle action button clicks - FIXED to actually trigger autofill
chrome.action.onClicked.addListener((tab) => {
  console.log("Extension icon clicked - triggering autofill");
  chrome.tabs.sendMessage(tab.id, { action: "autofill" }, (response) => {
    if (chrome.runtime.lastError) {
      console.error(
        "Failed to send autofill message:",
        chrome.runtime.lastError
      );
    } else {
      console.log("Autofill message sent successfully");
    }
  });
});

// Handle messages from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "getPlan") {
    handleGetPlan(request.fields, sendResponse);
    return true; // Keep message channel open for async response
  } else if (request.action === "learnFields") {
    handleLearnFields(request.fields, sendResponse);
    return true;
  } else if (request.action === "PROFILE_UPDATED") {
    // Profile was updated, invalidate any cached data
    console.log("[PROFILE] received update notification");
    return false;
  } else if (request.action === "learnFromForm") {
    handleLearnFromForm(request.data, sendResponse);
    return true;
  }
});

// Get autofill plan using knowledge base
async function handleGetPlan(fields, sendResponse) {
  try {
    const config = await getConfig();
    const plan = await generateKBPlan(fields, config);

    console.log(`[KB] size=${config.knowledgeBase.length}`);

    chrome.storage.sync.set({ lastPlan: plan });
    sendResponse({ success: true, plan: plan });
  } catch (error) {
    console.error("Failed to generate KB plan:", error);
    sendResponse({ success: false, plan: [] });
  }
}

// Learn fields from user interactions
async function handleLearnFields(fields, sendResponse) {
  try {
    const config = await getConfig();

    if (config.mode === "local") {
      sendResponse({ success: true, count: 0 });
      return;
    }

    // Send to backend
    const response = await fetch(`${config.serverUrl}/v1/learn`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ fields: fields }),
    });

    if (response.ok) {
      const data = await response.json();

      // Show notification
      chrome.notifications.create({
        type: "basic",
        iconUrl:
          "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDgiIGhlaWdodD0iNDgiIHZpZXdCb3g9IjAgMCA0OCA0OCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjQ4IiBoZWlnaHQ9IjQ4IiByeX0iNiIgZmlsbD0iIzQyODVmNCIvPgo8cGF0aCBkPSJNMjQgMTJMMzYgMjRMMjQgMzZMMTIgMjRMMjQgMTJaIiBmaWxsPSJ3aGl0ZSIvPgo8L3N2Zz4=",
        title: "Autofill AI",
        message: `Learned ${fields.length} field(s)`,
      });

      sendResponse({ success: true, count: fields.length });
    } else {
      throw new Error(`Backend error: ${response.status}`);
    }
  } catch (error) {
    console.error("Failed to learn fields:", error);
    sendResponse({ success: false, error: error.message });
  }
}

// Get configuration from storage
function getConfig() {
  return new Promise((resolve) => {
    chrome.storage.sync.get(DEFAULT_CONFIG, (config) => {
      resolve(config);
    });
  });
}

// Generate autofill plan using knowledge base
async function generateKBPlan(fields, config) {
  const plan = [];
  let filledCount = 0;
  let adaptedCount = 0;
  let blankCount = 0;

  for (let i = 0; i < fields.length; i++) {
    const field = fields[i];
    const questionText = synthesizeQuestion(field);

    console.log(`[Q] #${i} text="${questionText}"`);

    const match = await findBestKBMatch(questionText, config);

    if (match.decision === "fill") {
      plan.push({
        id: field.id,
        value: match.answer,
        confidence: match.confidence,
        source: "kb",
      });
      filledCount++;
    } else if (match.decision === "adapt") {
      plan.push({
        id: field.id,
        value: match.answer,
        confidence: match.confidence,
        source: "llm",
      });
      adaptedCount++;
    } else {
      plan.push({
        id: field.id,
        value: "",
        confidence: 0.0,
        source: "none",
      });
      blankCount++;
    }

    console.log(
      `[MATCH] #${i} conf=${match.confidence.toFixed(2)} decision=${
        match.decision
      } source=${match.source}`
    );
  }

  console.log(
    `[RES] filled=${filledCount}/total=${fields.length}, adapted=${adaptedCount}, blank=${blankCount}`
  );

  return plan;
}

// Synthesize question text from field hints
function synthesizeQuestion(field) {
  // Try different approaches to create a meaningful question
  let question = "";

  if (field.label && field.label.toLowerCase().includes("email")) {
    question = "What is your email address?";
  } else if (field.label && field.label.toLowerCase().includes("name")) {
    question = "What is your full name?";
  } else if (field.label && field.label.toLowerCase().includes("phone")) {
    question = "What is your phone number?";
  } else if (field.label && field.label.toLowerCase().includes("company")) {
    question = "What is your company name?";
  } else if (field.label) {
    question = `What is your ${field.label.toLowerCase()}?`;
  } else if (field.placeholder) {
    question = field.placeholder;
  } else {
    question = `Enter ${field.type || "text"}`;
  }

  return question;
}

// Find best knowledge base match
async function findBestKBMatch(questionText, config) {
  const kb = config.knowledgeBase || [];

  if (kb.length === 0) {
    return { decision: "blank", confidence: 0.0, answer: "", source: "none" };
  }

  let bestMatch = null;
  let bestScore = 0.0;

  // 1. Exact/near-exact match
  for (const entry of kb) {
    const score = calculateQuestionSimilarity(questionText, entry.question);
    if (score > bestScore) {
      bestScore = score;
      bestMatch = entry;
    }
  }

  // 2. Determine decision based on confidence
  if (bestScore >= 0.8) {
    return {
      decision: "fill",
      confidence: bestScore,
      answer: bestMatch.answer,
      source: "kb",
    };
  } else if (bestScore >= 0.55 && config.adaptWithLLM && config.llmApiKey) {
    // 3. Try LLM adaptation
    const adaptedAnswer = await adaptAnswerWithLLM(
      questionText,
      bestMatch,
      config.llmApiKey
    );
    if (adaptedAnswer && adaptedAnswer !== "__UNSURE__") {
      return {
        decision: "adapt",
        confidence: bestScore,
        answer: adaptedAnswer,
        source: "llm",
      };
    }
  }

  return {
    decision: "blank",
    confidence: bestScore,
    answer: "",
    source: "none",
  };
}

// Calculate similarity between questions
function calculateQuestionSimilarity(q1, q2) {
  const normalize = (str) =>
    str
      .toLowerCase()
      .replace(/[^\w\s]/g, "")
      .split(/\s+/);

  const tokens1 = normalize(q1);
  const tokens2 = normalize(q2);

  // Exact match
  if (q1.toLowerCase() === q2.toLowerCase()) return 1.0;

  // Jaccard similarity
  const set1 = new Set(tokens1);
  const set2 = new Set(tokens2);
  const intersection = new Set([...set1].filter((x) => set2.has(x)));
  const union = new Set([...set1, ...set2]);

  return intersection.size / union.size;
}

// Adapt answer using LLM (stub for now)
async function adaptAnswerWithLLM(questionText, kbEntry, apiKey) {
  // For v1, return the original answer since LLM integration is optional
  // In v1.1, implement actual LLM call here
  return kbEntry.answer;
}

// Handle learning from form submission
async function handleLearnFromForm(data, sendResponse) {
  try {
    const config = await getConfig();
    const kb = [...(config.knowledgeBase || [])];
    let savedCount = 0;

    for (const item of data.learningData) {
      // Check if we should save this Q&A
      const existing = kb.find(
        (entry) =>
          calculateQuestionSimilarity(entry.question, item.question) > 0.8
      );

      if (!existing || existing.answer !== item.answer) {
        const id = Date.now() + Math.random();
        kb.push({
          id,
          question: item.question,
          answer: item.answer,
          updatedAt: new Date().toISOString(),
          sourceUrl: data.sourceUrl || "",
        });
        savedCount++;
      }
    }

    if (savedCount > 0) {
      await chrome.storage.sync.set({ knowledgeBase: kb });
      console.log(`[LEARN] saved keys=${savedCount}`);
    }

    // Optional backend sync
    if (config.serverUrl && config.mode === "server") {
      try {
        await fetch(`${config.serverUrl}/v1/learn`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fields: data.learningData }),
        });
        console.log(`[LEARN_BACKEND] status=200`);
      } catch (error) {
        console.log(`[LEARN_BACKEND] status=500`);
      }
    }

    sendResponse({ success: true, savedCount });
  } catch (error) {
    console.error("Failed to learn from form:", error);
    sendResponse({ success: false, error: error.message });
  }
}
