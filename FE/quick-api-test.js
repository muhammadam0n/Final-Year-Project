// Quick API Test Tool
// Copy and paste this into your browser console to test your API key

async function quickAPITest() {
  const apiKey = prompt("Enter your Gemini API key:");
  
  if (!apiKey) {
    alert("No API key provided");
    return;
  }
  
  console.log("🧪 Testing API key:", apiKey.substring(0, 10) + "...");
  
  // Test different models
  const models = [
    "gemini-1.5-flash",
    "gemini-pro-vision", 
    "gemini-pro"
  ];
  
  for (const model of models) {
    console.log(`\n🔄 Testing model: ${model}`);
    
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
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
        console.log(`✅ ${model} is working!`, data);
        alert(`✅ ${model} is working! This model can be used for image analysis.`);
        return;
      } else {
        const error = await response.json();
        console.log(`❌ ${model} failed:`, response.status, error);
      }
    } catch (error) {
      console.log(`❌ ${model} error:`, error.message);
    }
  }
  
  alert("❌ None of the models are working. Please check your API key and internet connection.");
}

// Run the test
quickAPITest();
