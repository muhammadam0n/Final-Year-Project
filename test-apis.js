const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';

// Test data
const testUser = {
  name: 'Test User',
  email: 'test@example.com',
  password: 'testpassword123'
};

const testPost = {
  userId: '507f1f77bcf86cd799439011', // Sample ObjectId
  description: 'Test post description',
  platform: 'facebook',
  postType: 'page',
  date: new Date()
};

async function testAPI(endpoint, method = 'GET', data = null) {
  try {
    const config = {
      method,
      url: `${BASE_URL}${endpoint}`,
      headers: {
        'Content-Type': 'application/json'
      }
    };
    
    if (data) {
      config.data = data;
    }
    
    const response = await axios(config);
    console.log(`✅ ${method} ${endpoint} - Status: ${response.status}`);
    return { success: true, data: response.data };
  } catch (error) {
    console.log(`❌ ${method} ${endpoint} - Error: ${error.response?.status || error.message}`);
    return { success: false, error: error.response?.data || error.message };
  }
}

async function runTests() {
  console.log('🚀 Starting API Tests...\n');
  
  // Test User APIs
  console.log('📝 Testing User APIs:');
  await testAPI('/users', 'GET');
  await testAPI('/signup', 'POST', testUser);
  await testAPI('/login', 'POST', { email: testUser.email, password: testUser.password });
  
  // Test Post APIs
  console.log('\n📄 Testing Post APIs:');
  await testAPI('/posts', 'GET');
  await testAPI('/save-post', 'POST', testPost);
  await testAPI('/fetch-fb-posts-insights', 'GET');
  
  // Test Analytics APIs
  console.log('\n📊 Testing Analytics APIs:');
  await testAPI('/analytics/posts', 'GET');
  await testAPI('/analytics/dashboard', 'GET');
  
  // Test Dashboard APIs
  console.log('\n📈 Testing Dashboard APIs:');
  await testAPI('/multi-platform', 'GET');
  await testAPI('/platform', 'GET');
  
  // Test LinkedIn APIs
  console.log('\n💼 Testing LinkedIn APIs:');
  await testAPI('/getUserProfile', 'GET');
  
  // Test AI APIs
  console.log('\n🤖 Testing AI APIs:');
  await testAPI('/ai/generate-prompts', 'POST', { idea: 'Test idea for prompts' });
  
  // Test Multi-platform APIs
  console.log('\n🌐 Testing Multi-platform APIs:');
  await testAPI('/post', 'POST', { platforms: ['facebook'], content: 'Test content' });
  
  // Test Reddit APIs
  console.log('\n🔴 Testing Reddit APIs:');
  await testAPI('/reddit/auth/url', 'GET');
  
  // Test TikTok APIs
  console.log('\n🎵 Testing TikTok APIs:');
  await testAPI('/tiktok/auth/url', 'GET');
  
  // Test Thread APIs
  console.log('\n🧵 Testing Thread APIs:');
  await testAPI('/post-thread', 'POST', { content: 'Test thread content' });
  
  console.log('\n✨ API Testing Complete!');
}

// Wait for server to start, then run tests
setTimeout(runTests, 3000);
