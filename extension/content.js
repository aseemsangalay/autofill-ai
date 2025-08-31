// Content script for Autofill AI Extension - FIXED to work everywhere!

let lastPlan = null;
let filledFields = new Map();



// Recursive field collection with shadow DOM and iframe support
function collectFieldsRecursive(root) {
  const elements = [];

  // Collect input, select, textarea elements
  const formElements = root.querySelectorAll("input, select, textarea");
  elements.push(...formElements);

  // Recursively traverse shadow roots
  const shadowRoots = root.querySelectorAll("*");
  shadowRoots.forEach((element) => {
    if (element.shadowRoot) {
      elements.push(...collectFieldsRecursive(element.shadowRoot));
    }
  });

  // Recursively traverse same-origin iframes
  const iframes = root.querySelectorAll("iframe");
  iframes.forEach((iframe) => {
    try {
      if (iframe.contentDocument && iframe.contentDocument !== document) {
        elements.push(...collectFieldsRecursive(iframe.contentDocument));
      }
    } catch (e) {
      // Cross-origin iframe - skip
    }
  });

  return elements;
}

// Auto-initialize when page loads
document.addEventListener("DOMContentLoaded", function () {
  console.log("Autofill AI: Page loaded, ready to autofill forms!");

  // Auto-detect if this page has forms
  const forms = document.querySelectorAll("form, input, select, textarea");
  if (forms.length > 0) {
    console.log(
      `Autofill AI: Found ${forms.length} form elements on this page`
    );
  }
});

// Listen for messages from background script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "autofill") {
    performAutofill();
  } else if (request.action === "learnFromPage") {
    learnFromPage();
  } else if (request.action === "PROFILE_UPDATED") {
    // Profile was updated, invalidate any cached data
    console.log("[PROFILE] received update notification, clearing cache");
    lastPlan = null;
    filledFields.clear();
  }
});

// Collect form fields from the page - IMPROVED to work everywhere
function collectFormFields() {
  const fields = [];
  const seenIds = new Set();

  // Enhanced field collection with shadow DOM and iframe traversal
  const formElements = collectFieldsRecursive(document);



  for (const element of formElements) {
    // Skip hidden, disabled, or password fields
    if (
      element.type === "hidden" ||
      element.type === "password" ||
      element.disabled ||
      element.style.display === "none" ||
      element.style.visibility === "hidden"
    ) {
      continue;
    }

    // Get field label - FIXED to prioritize actual labels over placeholder text
    let label = "";

    // Method 1: Check for labels array (HIGHEST PRIORITY)
    if (element.labels && element.labels.length > 0) {
      label = element.labels[0].textContent.trim();
    }
    // Method 2: Check for label by for attribute
    else if (element.id) {
      const labelElement = document.querySelector(`label[for="${element.id}"]`);
      if (labelElement) {
        label = labelElement.textContent.trim();
      }
    }
    // Method 3: Look for nearby text (Google Forms, most sites)
    else {
      const parent = element.parentElement;
      if (parent) {
        // Look for text nodes or divs with text above the input
        const textElements = parent.querySelectorAll(
          "div, span, p, label, h1, h2, h3, h4, h5, h6"
        );
        for (const textEl of textElements) {
          const text = textEl.textContent.trim();
          if (
            text &&
            text.length > 0 &&
            text.length < 100 &&
            !text.includes("@") &&
            !text.includes("+1")
          ) {
            label = text;
            break;
          }
        }
      }
    }
    // Method 4: Check for aria-label (Google Forms, modern sites)
    if (!label && element.getAttribute("aria-label")) {
      label = element.getAttribute("aria-label").trim();
    }
    // Method 5: Check for placeholder text (LOWEST PRIORITY)
    if (
      !label &&
      element.placeholder &&
      !element.placeholder.includes("@") &&
      !element.placeholder.includes("+1") &&
      !element.placeholder.includes("ABCDE")
    ) {
      label = element.placeholder.trim();
    }

    // Method 6: Use name attribute as fallback
    if (!label && element.name) {
      label = element.name
        .replace(/[_-]/g, " ")
        .replace(/\b\w/g, (l) => l.toUpperCase());
    }

    // Method 7: Use id as last resort
    if (!label && element.id) {
      label = element.id
        .replace(/[_-]/g, " ")
        .replace(/\b\w/g, (l) => l.toUpperCase());
    }

    // Skip if still no label found
    if (!label || label.length === 0) {
      continue;
    }

    // Generate a meaningful ID based on the label
    let fieldId = label
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")
      .replace(/\s+/g, "-")
      .substring(0, 30);

    // Ensure unique ID
    let counter = 1;
    let originalId = fieldId;
    while (seenIds.has(fieldId)) {
      fieldId = `${originalId}-${counter}`;
      counter++;
    }
    seenIds.add(fieldId);

    // Get current value
    let value = "";
    if (element.type === "checkbox" || element.type === "radio") {
      value = element.checked ? element.value || "true" : "";
    } else {
      value = element.value || "";
    }

    fields.push({
      id: fieldId,
      name: element.name || "",
      label: label,
      type: element.type || "text",
      value: value,
      element: element,
    });
  }

  return fields;
}

// Perform autofill on the page - SIMPLIFIED and FIXED
async function performAutofill() {
  try {
    const fields = collectFormFields();

    console.log(`Autofill AI: Found ${fields.length} form fields`);

    if (fields.length === 0) {
      console.log("Autofill AI: No form fields found on this page");
      showNotification("No form fields found on this page", "info");
      return;
    }

    console.log(
      "Autofill AI: Found fields:",
      fields.map((f) => ({ id: f.id, label: f.label }))
    );

    // Get autofill plan from background script
    const response = await new Promise((resolve) => {
      chrome.runtime.sendMessage(
        {
          action: "getPlan",
          fields: fields.map((f) => ({
            id: f.id,
            label: f.label,
            type: f.type,
            nameAttr: f.name,
          })),
        },
        resolve
      );
    });

    if (!response.success) {
      console.error(
        "Autofill AI: Failed to get autofill plan:",
        response.error
      );
      showNotification("Failed to get autofill plan", "error");
      return;
    }

    console.log("Autofill AI: Received plan:", response.plan);
    lastPlan = response.plan;
    filledFields.clear();

    // Apply autofill plan
    let filledCount = 0;
    for (const planItem of response.plan) {
      const field = fields.find((f) => f.id === planItem.id);
      if (!field || !field.element) {
        console.log(`Autofill AI: Field not found for plan item:`, planItem);
        continue;
      }

      const confidence = planItem.confidence || 0;

      // Skip if confidence is too low
      if (confidence < 0.3) {
        console.log(
          `Autofill AI: Skipping ${field.label} - confidence too low: ${confidence}`
        );
        continue;
      }

      // Fill the field only if it's empty
      const element = field.element;
      const originalValue = element.value;

      // Skip if field already has content
      if (originalValue && originalValue.trim() !== "") {
        console.log(`Skipping "${field.label}" - already filled`);
        continue;
      }

      if (element.type === "checkbox" || element.type === "radio") {
        element.checked =
          planItem.value === "true" ||
          planItem.value === "1" ||
          planItem.value === "on";
      } else {
        element.value = planItem.value;
      }

      // Dispatch events
      element.dispatchEvent(new Event("input", { bubbles: true }));
      element.dispatchEvent(new Event("change", { bubbles: true }));

      // Highlight the field based on confidence
      highlightField(element, confidence);

      // Track filled fields for learning
      filledFields.set(field.id, {
        originalValue: originalValue,
        filledValue: planItem.value,
        confidence: confidence,
        source: planItem.source,
      });

      filledCount++;
      console.log(`Filled "${field.label}" with "${planItem.value}"`);
    }

    // Show a simple notification
    if (filledCount > 0) {
      showNotification(`Autofilled ${filledCount} fields! ✨`, "success");
    } else {
      showNotification("No fields matched for autofill", "info");
    }
  } catch (error) {
    console.error("Autofill AI: Autofill failed:", error);
    showNotification("Autofill failed: " + error.message, "error");
  }
}

// Simple notification function
function showNotification(message, type = "info") {
  const notification = document.createElement("div");
  notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 12px 20px;
        border-radius: 6px;
        color: white;
        font-family: Arial, sans-serif;
        font-size: 14px;
        z-index: 10000;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        transition: opacity 0.3s ease;
    `;

  if (type === "success") {
    notification.style.backgroundColor = "#4CAF50";
  } else if (type === "error") {
    notification.style.backgroundColor = "#f44336";
  } else {
    notification.style.backgroundColor = "#2196F3";
  }

  notification.textContent = message;
  document.body.appendChild(notification);

  setTimeout(() => {
    notification.style.opacity = "0";
    setTimeout(() => document.body.removeChild(notification), 300);
  }, 3000);
}

// Highlight field based on confidence
function highlightField(element, confidence) {
  // Remove existing highlights
  element.style.outline = "";
  element.style.outlineOffset = "";

  if (confidence >= 0.8) {
    // Green for high confidence
    element.style.outline = "3px solid #4CAF50";
    element.style.outlineOffset = "2px";
  } else if (confidence >= 0.5) {
    // Yellow for medium confidence
    element.style.outline = "3px solid #FFC107";
    element.style.outlineOffset = "2px";
  } else {
    // Blue for low confidence
    element.style.outline = "2px solid #2196F3";
    element.style.outlineOffset = "2px";
  }

  // Remove highlight after 5 seconds
  setTimeout(() => {
    element.style.outline = "";
    element.style.outlineOffset = "";
  }, 5000);
}

// Learn from form submission
async function learnFromPage() {
  try {
    const fields = collectFormFields();
    const learningData = [];

    console.log("Autofill AI: Learning from form submission...");

    // Collect Q&A pairs for non-empty fields
    for (const field of fields) {
      if (field.value && field.value.trim() !== "") {
        const questionText = synthesizeQuestionFromField(field);

        // Check if this is a significant change or new information
        const shouldLearn = await shouldLearnField(field, questionText);

        if (shouldLearn) {
          learningData.push({
            question: questionText,
            answer: field.value.trim(),
          });
        }
      }
    }

    if (learningData.length === 0) {
      console.log("Autofill AI: No new information to learn");
      showNotification("No new information to learn", "info");
      return;
    }

    // Prompt user for each Q&A pair
    const confirmedData = [];
    for (const item of learningData) {
      const shouldSave = confirm(
        `Save to KB? ${item.question} → ${item.answer}`
      );
      if (shouldSave) {
        confirmedData.push(item);
      }
    }

    if (confirmedData.length > 0) {
      // Send to background for KB storage
      const response = await new Promise((resolve) => {
        chrome.runtime.sendMessage(
          {
            action: "learnFromForm",
            data: {
              learningData: confirmedData,
              sourceUrl: window.location.href,
            },
          },
          resolve
        );
      });

      if (response.success) {
        showNotification(
          `Saved ${response.savedCount} new Q&A pairs! 🧠`,
          "success"
        );
      } else {
        showNotification("Failed to save learning data", "error");
      }
    }
  } catch (error) {
    console.error("Autofill AI: Learning failed:", error);
    showNotification("Learning failed: " + error.message, "error");
  }
}

// Synthesize question from field
function synthesizeQuestionFromField(field) {
  if (field.label && field.label.toLowerCase().includes("email")) {
    return "What is your email address?";
  } else if (field.label && field.label.toLowerCase().includes("name")) {
    return "What is your full name?";
  } else if (field.label && field.label.toLowerCase().includes("phone")) {
    return "What is your phone number?";
  } else if (field.label && field.label.toLowerCase().includes("company")) {
    return "What is your company name?";
  } else if (field.label) {
    return `What is your ${field.label.toLowerCase()}?`;
  } else if (field.element.placeholder) {
    return field.element.placeholder;
  } else {
    return `Enter ${field.type || "text"}`;
  }
}

// Check if we should learn this field
async function shouldLearnField(field, questionText) {
  // For v1, always allow learning if field has value and question is meaningful
  return questionText.length > 5 && !questionText.includes("undefined");
}

// Map field label to canonical key
function mapLabelToCanonicalKey(label) {
  const labelLower = label.toLowerCase();

  if (
    labelLower.includes("name") &&
    !labelLower.includes("first") &&
    !labelLower.includes("last")
  ) {
    return "fullName";
  } else if (labelLower.includes("email") || labelLower.includes("mail")) {
    return "email";
  } else if (
    labelLower.includes("phone") ||
    labelLower.includes("mobile") ||
    labelLower.includes("tel")
  ) {
    return "phone";
  } else if (
    labelLower.includes("dob") ||
    labelLower.includes("birth") ||
    labelLower.includes("date")
  ) {
    return "dob";
  } else if (labelLower.includes("address") || labelLower.includes("street")) {
    return "address";
  } else if (
    labelLower.includes("company") ||
    labelLower.includes("organization") ||
    labelLower.includes("employer")
  ) {
    return "organization";
  }

  return null;
}

// Prompt user to update profile
function promptUserForProfileUpdate(key, value) {
  return new Promise((resolve) => {
    const message = `Update profile ${key} to "${value}"?`;
    const shouldUpdate = confirm(message);
    resolve(shouldUpdate);
  });
}

// Update profile in storage
async function updateProfileInStorage(key, value) {
  return new Promise((resolve) => {
    chrome.storage.sync.set({ [key]: value }, () => {
      // Broadcast profile update
      chrome.runtime.sendMessage({ action: "PROFILE_UPDATED" });
      resolve();
    });
  });
}

// Listen for user changes to track learning opportunities
document.addEventListener("input", (event) => {
  const element = event.target;
  const fieldId = element.id || element.name;

  if (fieldId && filledFields.has(fieldId)) {
    const filledField = filledFields.get(fieldId);
    const currentValue =
      element.type === "checkbox" || element.type === "radio"
        ? element.checked
          ? element.value || "true"
          : ""
        : element.value;

    // If user changed the autofilled value, mark for potential learning
    if (currentValue !== filledField.filledValue) {
      filledField.userChanged = true;
      filledField.newValue = currentValue;
    }
  }
});



console.log("Autofill AI content script loaded - WORKS EVERYWHERE NOW! 🚀");
