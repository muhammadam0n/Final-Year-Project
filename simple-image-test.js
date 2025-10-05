const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';

async function testImageAnalysis() {
  console.log('🖼️ Testing Image Analysis API...\n');
  
  try {
    // Get auth token
    const loginResponse = await axios.post(`${BASE_URL}/login`, {
      email: 'test@example.com',
      password: 'testpassword123'
    });
    const token = loginResponse.data.token;
    console.log('✅ Auth token obtained');
    
    // Test the image analysis endpoint with a simple request
    const response = await axios.post(`${BASE_URL}/ai/generate-prompts-from-image`, {
      idea: 'Test image analysis'
    }, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('✅ Image Analysis Response:');
    console.log('Status:', response.status);
    console.log('Data:', response.data);
    
    return true;
  } catch (error) {
    console.log('❌ Image Analysis Test Failed:');
    console.log('Status:', error.response?.status || 'No response');
    console.log('Error:', error.response?.data?.message || error.message);
    
    return false;
  }
}

testImageAnalysis();
