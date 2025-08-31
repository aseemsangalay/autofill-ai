// External JavaScript for test-form.html - fixes CSP issues

// Form submission handler
document.addEventListener("DOMContentLoaded", function () {
  const form = document.getElementById("testForm");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      alert("Form submitted! (This is a test form)");
    });
  }

  // Add click handlers to buttons
  const clearButton = document.querySelector('button[onclick="clearForm()"]');
  const infoButton = document.querySelector(
    'button[onclick="showFieldInfo()"]'
  );

  if (clearButton) {
    clearButton.removeAttribute("onclick");
    clearButton.addEventListener("click", clearForm);
  }

  if (infoButton) {
    infoButton.removeAttribute("onclick");
    infoButton.addEventListener("click", showFieldInfo);
  }

  console.log("Autofill AI Test Form loaded");
  console.log(
    "Load this page as an extension page to test autofill functionality"
  );
});

// Clear form
function clearForm() {
  const form = document.getElementById("testForm");
  if (form) {
    form.reset();
  }
}

// Show field information
function showFieldInfo() {
  const fields = document.querySelectorAll("input, select, textarea");
  let info = "Field Information:\n\n";

  fields.forEach((field) => {
    if (field.type !== "hidden" && field.type !== "password") {
      info += `ID: ${field.id || "none"}\n`;
      info += `Name: ${field.name || "none"}\n`;
      info += `Type: ${field.type || "text"}\n`;
      info += `Label: ${field.labels?.[0]?.textContent || "none"}\n`;
      info += `Value: ${field.value || "empty"}\n`;
      info += "---\n";
    }
  });

  console.log(info);
  alert("Field information logged to console. Press F12 to view.");
}
