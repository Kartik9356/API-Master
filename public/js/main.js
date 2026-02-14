// Helper to check if text is valid JSON
function isValidJSON(text) {
  if (!text.trim()) return true; // Empty is okay
  try {
    JSON.parse(text);
    return true;
  } catch (e) {
    return false;
  }
}

document.getElementById("sendBtn").addEventListener("click", async () => {
  const method = document.getElementById("method").value;
  const url = document.getElementById("url").value;
  let body = document.getElementById("jsonBody").value;
  let headers = document.getElementById("headers").value;

  const sendBtn = document.getElementById("sendBtn");
  const output = document.getElementById("responseOutput");

  // 1. Validate URL
  if (!url) {
    alert("Please enter a URL");
    return;
  }

  // 2. Validate Body JSON
  if (!isValidJSON(body)) {
    alert(
      "Invalid JSON in Request Body. Please check your syntax (e.g., ensure keys have double quotes).",
    );
    return;
  }

  // 3. Validate Headers JSON
  if (!isValidJSON(headers)) {
    alert("Invalid JSON in Headers. Please check your syntax.");
    return;
  }

  // UI Feedback
  sendBtn.innerText = "Sending...";
  sendBtn.disabled = true;
  output.innerText = "Loading...";
  output.removeAttribute("data-highlighted");

  try {
    const res = await fetch("/api/send-request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // Send empty object {} if the box is empty
      body: JSON.stringify({
        method,
        url,
        body: body.trim() || "{}",
        headers: headers.trim() || "{}",
      }),
    });

    const data = await res.json();

    if (data.error) {
      output.innerHTML = `<span class="text-red-400">Error: ${data.error}</span>`;
    } else {
      // Pretty Print the Response
      let finalData = data.data;
      if (typeof finalData === "string") {
        try {
          finalData = JSON.parse(finalData);
        } catch (e) {}
      }
      output.textContent = JSON.stringify(finalData, null, 2);
      hljs.highlightElement(output);

      // Update Stats
      document.getElementById("resStatus").innerText =
        `Status: ${data.status} ${data.statusText}`;
      document.getElementById("resStatus").className =
        data.status >= 200 && data.status < 300
          ? "text-green-400"
          : "text-red-400";
      document.getElementById("resTime").innerText =
        `Time: ${data.duration} ms`;
      document.getElementById("resSize").innerText =
        `Size: ${(JSON.stringify(data.data).length / 1024).toFixed(2)} KB`;
    }
  } catch (err) {
    console.error(err);
    output.innerText = "Network Error: Could not connect to server.";
  }

  sendBtn.innerText = "Send";
  sendBtn.disabled = false;
});
