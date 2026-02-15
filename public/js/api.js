// ==========================================
// api.js - Handles Backend Communication
// ==========================================

export async function sendApiRequest(method, url, body, headers) {
  try {
    const res = await fetch("/api/send-request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ method, url, body, headers }),
    });
    return await res.json();
  } catch (err) {
    console.error(err);
    return { error: "Network Error: Could not connect to server." };
  }
}

export async function saveToCollection(data) {
  try {
    const res = await fetch("/api/collections/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return await res.json();
  } catch (err) {
    console.error(err);
    return { error: "Failed to save collection." };
  }
}

// Run the Stress Test
export async function sendStressTest(method, url, body, headers, count) {
  try {
    const res = await fetch("/api/stress-test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ method, url, body, headers, count }),
    });
    return await res.json();
  } catch (err) {
    console.error(err);
    return { error: "Failed to run stress test." };
  }
}
