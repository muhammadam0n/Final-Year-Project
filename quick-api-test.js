const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';

// Get auth token first
async function getAuthToken() {
  try {
    const response = await axios.post(`${BASE_URL}/login`, {
      email: 'test@example.com',
      password: 'testpassword123'
    });
    return response.data.token;
  } catch (error) {
    console.log('❌ Failed to get auth token:', error.response?.data?.message || error.message);
    return null;
  }
}

// Test function
async function testEndpoint(method, endpoint, data = null, token = null) {
  try {
    const config = {
      method,
      url: `${BASE_URL}${endpoint}`,
      headers: { 'Content-Type': 'application/json' }
    };
    
    if (token) config.headers.Authorization = `Bearer ${token}`;
    if (data) config.data = data;
    
    const response = await axios(config);
    return { success: true, status: response.status };
  } catch (error) {
    return { 
      success: false, 
      status: error.response?.status || 500,
      error: error.response?.data?.message || error.message 
    };
  }
}

async function runTests() {
  console.log('🚀 Quick API Test Results:\n');
  
  const token = await getAuthToken();
  if (!token) {
    console.log('❌ Cannot proceed without auth token');
    return;
  }
  
  console.log('✅ Auth token obtained\n');
  
  // Test remaining APIs
  const tests = [
    // AI APIs
    { method: 'POST', endpoint: '/ai/generate-image', data: { prompt: 'test' }, name: 'AI Generate Image' },
    { method: 'POST', endpoint: '/ai/generate-prompts', data: { idea: 'test' }, name: 'AI Generate Prompts' },
    
    // Social Media APIs
    { method: 'POST', endpoint: '/social-media/save-post', data: { description: 'test' }, name: 'Facebook Save Post' },
    { method: 'GET', endpoint: '/getUserProfile', name: 'LinkedIn Profile' },
    { method: 'POST', endpoint: '/post-thread', data: { content: 'test' }, name: 'Thread Post' },
    
    // Multi-Platform APIs
    { method: 'POST', endpoint: '/post', data: { platforms: ['facebook'], content: 'test' }, name: 'Multi-Platform Post' },
    { method: 'GET', endpoint: '/accounts/test-user', name: 'Get Social Accounts' },
    
    // Dashboard APIs
    { method: 'GET', endpoint: '/multi-platform', name: 'Multi-Platform Dashboard' },
    { method: 'GET', endpoint: '/platform', name: 'Platform Insights' },
    
    // Reddit APIs
    { method: 'GET', endpoint: '/reddit/auth/url', name: 'Reddit Auth URL' },
    
    // TikTok APIs
    { method: 'GET', endpoint: '/tiktok/auth/url', name: 'TikTok Auth URL' }
  ];
  
  for (const test of tests) {
    const result = await testEndpoint(test.method, test.endpoint, test.data, token);
    const status = result.success ? '✅' : '❌';
    const message = result.success ? `Status: ${result.status}` : `Error: ${result.error}`;
    console.log(`${status} ${test.name}: ${message}`);
  }
  
  console.log('\n✨ Quick test completed!');
}

runTests();
