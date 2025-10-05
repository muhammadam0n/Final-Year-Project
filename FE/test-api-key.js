// API Key Testing Tool
// Add this to your browser console to test your API key

async function testGeminiAPIKey() {
  const apiKey = prompt("Enter your Gemini API key:");
  
  if (!apiKey || apiKey.length < 20) {
    alert("❌ Invalid API key format");
    return;
  }
  
  console.log("🧪 Testing API key:", apiKey.substring(0, 10) + "...");
  
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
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
      console.log("✅ API Key is working!", data);
      alert("✅ API Key is working! You can now use image analysis.");
    } else {
      const error = await response.json();
      console.error("❌ API Key test failed:", error);
      alert(`❌ API Key test failed: ${error.error?.message || 'Unknown error'}`);
    }
  } catch (error) {
    console.error("❌ Network error:", error);
    alert(`❌ Network error: ${error.message}`);
  }
}

// Run the test
testGeminiAPIKey();
