// ==========================================
// main.js - Controller & Event Listeners
// ==========================================
import { sendApiRequest, saveToCollection, sendStressTest } from "./api.js";
import {
  DOM,
  currentTab,
  isValidJSON,
  getSafeJson, // <-- Make sure this is imported
  CookieJar, // <-- Make sure this is imported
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

DOM.sideTabHistory.addEventListener("click", () => {
  DOM.sideTabHistory.className =
    "flex-1 py-3 text-sm font-bold text-green-400 border-b-2 border-green-400 transition";
  DOM.sideTabCollections.className =
    "flex-1 py-3 text-sm font-bold text-gray-500 hover:text-gray-300 transition";
  DOM.historyList.classList.remove("hidden");
  DOM.collectionsList.classList.add("hidden");
});

DOM.sideTabCollections.addEventListener("click", () => {
  DOM.sideTabCollections.className =
    "flex-1 py-3 text-sm font-bold text-green-400 border-b-2 border-green-400 transition";
  DOM.sideTabHistory.className =
    "flex-1 py-3 text-sm font-bold text-gray-500 hover:text-gray-300 transition";
  DOM.collectionsList.classList.remove("hidden");
  DOM.historyList.classList.add("hidden");
});

// --- Save Modal Logic ---
DOM.openSaveModalBtn.addEventListener("click", () => {
  DOM.saveModal.classList.remove("hidden");
});

DOM.closeSaveModalBtn.addEventListener("click", () => {
  DOM.saveModal.classList.add("hidden");
});

DOM.confirmSaveBtn.addEventListener("click", async () => {
  const requestData = {
    collectionName: DOM.collectionName.value,
    requestName: DOM.requestName.value,
    method: DOM.method.value,
    url: DOM.url.value,
    headers: DOM.headers.value || "{}",
    body: DOM.jsonBody.value || "{}",
  };

  if (!requestData.collectionName || !requestData.requestName) {
    alert("Please provide both a Collection Name and a Request Name.");
    return;
  }

  DOM.confirmSaveBtn.innerText = "Saving...";

  const result = await saveToCollection(requestData);

  if (result.success) {
    DOM.confirmSaveBtn.innerText = "Saved!";
    DOM.confirmSaveBtn.classList.replace("bg-blue-600", "bg-green-600");

    setTimeout(() => {
      DOM.saveModal.classList.add("hidden");
      DOM.confirmSaveBtn.innerText = "Save to Collection";
      DOM.confirmSaveBtn.classList.replace("bg-green-600", "bg-blue-600");
      // Reload page to show new collection in sidebar (simple approach for now)
      window.location.reload();
    }, 1000);
  } else {
    alert("Error saving: " + result.error);
    DOM.confirmSaveBtn.innerText = "Save to Collection";
  }
});

// --- Load Saved Request Logic ---
document.querySelectorAll(".collection-item").forEach((item) => {
  item.addEventListener("click", (e) => {
    // 1. Get the clicked element
    const el = e.currentTarget;

    // 2. Read the hidden data attributes
    const savedMethod = el.getAttribute("data-method");
    const savedUrl = el.getAttribute("data-url");
    const savedHeaders = el.getAttribute("data-headers");
    const savedBody = el.getAttribute("data-body");

    // 3. Inject them into the UI inputs
    DOM.method.value = savedMethod;
    DOM.url.value = savedUrl;

    // Only inject headers/body if they aren't empty objects, to keep the UI clean
    DOM.headers.value = savedHeaders === "{}" ? "" : savedHeaders;
    DOM.jsonBody.value = savedBody === "{}" ? "" : savedBody;

    // 4. Switch to Response tab and give user feedback
    switchToResponseTab();
    DOM.responseOutput.innerText =
      "// Request loaded from collection.\n// Click 'Send' to execute.";
    DOM.responseOutput.removeAttribute("data-highlighted");

    // Reset stats
    DOM.resStatus.innerText = "Status: --";
    DOM.resTime.innerText = "Time: -- ms";
    DOM.resSize.innerText = "Size: -- KB";
  });
});

DOM.clearCookiesBtn.addEventListener("click", () => {
  CookieJar.clear();
});

DOM.sendBtn.addEventListener("click", async () => {
  const method = DOM.method.value;
  const url = DOM.url.value;
  let body = DOM.jsonBody.value;

  // --- COOKIE INJECTION MAGIC ---
  let parsedHeaders = getSafeJson(DOM.headers.value);
  const savedCookies = CookieJar.getCookieString();

  // If we have saved cookies, and the user hasn't manually typed a "Cookie" header, inject them!
  if (savedCookies && !parsedHeaders["Cookie"] && !parsedHeaders["cookie"]) {
    parsedHeaders["Cookie"] = savedCookies;
  }

  // Convert headers back to string for the API payload
  let finalHeaders = JSON.stringify(parsedHeaders);
  // ------------------------------

  // Validation
  if (!url) {
    alert("Please enter a URL");
    return;
  }
  if (!isValidJSON(body)) {
    alert("Invalid JSON in Request Body.");
    return;
  }
  if (!isValidJSON(DOM.headers.value)) {
    alert("Invalid JSON in Headers.");
    return;
  }

  switchToResponseTab();
  DOM.sendBtn.innerText = "Sending...";
  DOM.sendBtn.disabled = true;
  DOM.responseOutput.innerText = "Loading...";
  DOM.responseOutput.removeAttribute("data-highlighted");

  // Fetch Data
  const data = await sendApiRequest(
    method,
    url,
    body.trim() || "{}",
    finalHeaders, // Send the headers with the injected cookies
  );

  // --- SAVE NEW COOKIES ---
  // If the server responded with a 'set-cookie' header (like during login), save it!
  if (data.headers && data.headers["set-cookie"]) {
    CookieJar.save(data.headers["set-cookie"]);
  }
  // ------------------------

  renderResponse(data);

  DOM.sendBtn.innerText = "Send";
  DOM.sendBtn.disabled = false;
});

// ==========================================
// 4. STRESS TEST (Load Tester) LOGIC
// ==========================================

DOM.stressTestBtn.addEventListener("click", async () => {
  const method = DOM.method.value;
  const url = DOM.url.value;
  let body = DOM.jsonBody.value;
  let headers = DOM.headers.value;

  if (!url) {
    alert("Please enter a URL to stress test.");
    return;
  }

  // Ask user for the number of concurrent requests
  const countInput = prompt(
    "How many simultaneous requests do you want to send? (Max 50)",
    "10",
  );
  if (!countInput || isNaN(countInput)) return;

  const count = parseInt(countInput);

  // Update UI to show testing is in progress
  switchToResponseTab();
  DOM.stressTestBtn.innerText = "Testing...";
  DOM.stressTestBtn.disabled = true;
  DOM.sendBtn.disabled = true;
  DOM.responseOutput.innerText = `Firing ${count} requests simultaneously... Please wait.`;
  DOM.responseOutput.removeAttribute("data-highlighted");

  // Call the backend stress test API
  const data = await sendStressTest(
    method,
    url,
    body.trim() || "{}",
    headers.trim() || "{}",
    count,
  );

  // Render the analytics result in the Response window
  renderResponse(data);

  // Reset Buttons
  DOM.stressTestBtn.innerText = "🚀 Stress Test";
  DOM.stressTestBtn.disabled = false;
  DOM.sendBtn.disabled = false;
});
