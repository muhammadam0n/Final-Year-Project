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
  console.log('🚀 Fixed API Test Results:\n');
  
  const token = await getAuthToken();
  if (!token) {
    console.log('❌ Cannot proceed without auth token');
    return;
  }
  
  console.log('✅ Auth token obtained\n');
  
  // Test remaining APIs with proper data
  const tests = [
    // AI APIs
    { method: 'POST', endpoint: '/ai/generate-image', data: { prompt: 'A beautiful sunset over mountains' }, name: 'AI Generate Image' },
    { method: 'POST', endpoint: '/ai/generate-prompts', data: { idea: 'Create content about nature photography' }, name: 'AI Generate Prompts' },
    
    // Social Media APIs with proper data structure
    { 
      method: 'POST', 
      endpoint: '/social-media/save-post', 
      data: { 
        posts: [{
          _id: '507f1f77bcf86cd799439011',
          platform: 'facebook',
          message: 'Test post message',
          image_url: 'https://example.com/test.jpg',
          scheduled_time: new Date(Date.now() + 3600000).toISOString(),
          page_id: 'test_page_id',
          access_token: 'test_token'
        }]
      }, 
      name: 'Facebook Save Post' 
    },
    
    // LinkedIn APIs
    { method: 'GET', endpoint: '/getUserProfile', name: 'LinkedIn Profile' },
    
    // Thread APIs with proper data
    { method: 'POST', endpoint: '/post-thread', data: { content: 'Test thread content' }, name: 'Thread Post' },
    
    // Multi-Platform APIs with proper data structure
    { 
      method: 'POST', 
      endpoint: '/post', 
      data: { 
        userId: '507f1f77bcf86cd799439011',
        description: 'Test multi-platform post',
        selectedAccounts: JSON.stringify([{
          accountId: '507f1f77bcf86cd799439012',
          platform: 'facebook',
          accountName: 'Test Account'
        }]),
        postType: 'post'
      }, 
      name: 'Multi-Platform Post' 
    },
    
    // Get Social Accounts with proper user ID
    { method: 'GET', endpoint: '/accounts/507f1f77bcf86cd799439011', name: 'Get Social Accounts' },
    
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
  
  console.log('\n✨ Fixed test completed!');
}

runTests();
