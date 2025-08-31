// External JavaScript for simple-test.html - fixes CSP issues

function testAutofill() {
  // Simulate clicking the extension icon
  if (
    typeof chrome !== "undefined" &&
    chrome.runtime &&
    chrome.runtime.sendMessage
  ) {
    chrome.runtime.sendMessage({ action: "autofill" });
    showStatus("Testing autofill... Check console for details.", "info");
  } else {
    showStatus(
      "Extension not detected. Load this page as an extension page.",
      "info"
    );
  }
}

function clearForm() {
  document.getElementById("name").value = "";
  document.getElementById("email").value = "";
  document.getElementById("phone").value = "";
  document.getElementById("organization").value = "";
  document.getElementById("color").value = "";
  showStatus("Form cleared!", "success");
}

function showStatus(message, type) {
  const status = document.getElementById("status");
  status.textContent = message;
  status.className = `status ${type}`;
  status.style.display = "block";

  setTimeout(() => {
    status.style.display = "none";
  }, 3000);
}

// Listen for autofill events
document.addEventListener("input", function (e) {
  if (e.target.value) {
    console.log(`Field ${e.target.id} filled with: ${e.target.value}`);
  }
});

// Add event listeners when DOM is loaded
document.addEventListener("DOMContentLoaded", function () {
  // Add click handlers to buttons
  const testButton = document.querySelector(".test-button");
  const clearButton = document.querySelector(".clear-button");

  if (testButton) {
    testButton.addEventListener("click", testAutofill);
  }

  if (clearButton) {
    clearButton.addEventListener("click", clearForm);
  }

  console.log("Simple test page loaded - ready for autofill testing!");
});
