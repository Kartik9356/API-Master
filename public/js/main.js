// ==========================================
// main.js - Controller & Event Listeners
// ==========================================

import { sendApiRequest } from "./api.js";
import {
  DOM,
  currentTab,
  isValidJSON,
  switchToResponseTab,
  switchToCodeTab,
  updateSnippet,
  renderResponse,
} from "./ui.js";

// --- Tab Switching Events ---
DOM.tabResponse.addEventListener("click", switchToResponseTab);
DOM.tabCode.addEventListener("click", switchToCodeTab);
DOM.codeLang.addEventListener("change", updateSnippet);

// --- Send API Request Logic ---
DOM.sendBtn.addEventListener("click", async () => {
  const method = DOM.method.value;
  const url = DOM.url.value;
  let body = DOM.jsonBody.value;
  let headers = DOM.headers.value;

  // Validation
  if (!url) {
    alert("Please enter a URL");
    return;
  }
  if (!isValidJSON(body)) {
    alert("Invalid JSON in Request Body.");
    return;
  }
  if (!isValidJSON(headers)) {
    alert("Invalid JSON in Headers.");
    return;
  }

  // UI Feedback
  switchToResponseTab();
  DOM.sendBtn.innerText = "Sending...";
  DOM.sendBtn.disabled = true;
  DOM.responseOutput.innerText = "Loading...";
  DOM.responseOutput.removeAttribute("data-highlighted");

  // Fetch Data from Service
  const data = await sendApiRequest(
    method,
    url,
    body.trim() || "{}",
    headers.trim() || "{}",
  );

  // Update UI View
  renderResponse(data);

  // Reset Button
  DOM.sendBtn.innerText = "Send";
  DOM.sendBtn.disabled = false;
});

// --- Copy Button Logic ---
DOM.copyBtn.addEventListener("click", () => {
  const textToCopy =
    currentTab === "response"
      ? DOM.responseOutput.innerText
      : DOM.codeSnippet.innerText;

  navigator.clipboard.writeText(textToCopy).then(() => {
    const originalText = DOM.copyBtn.innerText;
    DOM.copyBtn.innerText = "Copied!";
    DOM.copyBtn.classList.replace("bg-gray-700", "bg-green-600");

    setTimeout(() => {
      DOM.copyBtn.innerText = originalText;
      DOM.copyBtn.classList.replace("bg-green-600", "bg-gray-700");
    }, 2000);
  });
});
