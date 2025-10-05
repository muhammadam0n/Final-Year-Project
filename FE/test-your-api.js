// Simple API Test - Copy this into your browser console
async function testMyAPIKey() {
  const apiKey = "AIzaSyB7ukScxv7Qgt6uO9L8obvCPrGjzW0D7MI"; // Your API key
  
  console.log("🧪 Testing your API key:", apiKey.substring(0, 10) + "...");
  
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          role: "user",
          parts: [{ text: "Hello, respond with 'API working' if you can see this." }]
        }],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 10
        }
      })
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log("✅ Your API key is working!", data);
      alert("✅ API key is working! The issue might be with the code. Let me fix it.");
    } else {
      const error = await response.json();
      console.error("❌ API key test failed:", response.status, error);
      alert(`❌ API key test failed: ${error.error?.message || 'Unknown error'}`);
    }
  } catch (error) {
    console.error("❌ Network error:", error);
    alert(`❌ Network error: ${error.message}`);
  }
}

testMyAPIKey();
