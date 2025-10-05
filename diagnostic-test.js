const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';

async function testServerConnection() {
  console.log('🔍 Testing Server Connection...');
  try {
    const response = await axios.get(`${BASE_URL}/users`, { timeout: 5000 });
    console.log('✅ Server is running and responding');
    return true;
  } catch (error) {
    console.log('❌ Server connection failed:', error.message);
    return false;
  }
}

async function testAuthentication() {
  console.log('\n🔐 Testing Authentication...');
  try {
    // Test login
    const loginResponse = await axios.post(`${BASE_URL}/login`, {
      email: 'test@example.com',
      password: 'testpassword123'
    });
    console.log('✅ Login successful');
    return loginResponse.data.token;
  } catch (error) {
    console.log('❌ Login failed:', error.response?.data?.message || error.message);
    
    // Try to create a test user
    try {
      console.log('🔄 Attempting to create test user...');
      await axios.post(`${BASE_URL}/signup`, {
        name: 'Test User',
        email: 'test@example.com',
        password: 'testpassword123'
      });
      console.log('✅ Test user created');
      
      // Try login again
      const loginResponse = await axios.post(`${BASE_URL}/login`, {
        email: 'test@example.com',
        password: 'testpassword123'
      });
      console.log('✅ Login successful after user creation');
      return loginResponse.data.token;
    } catch (signupError) {
      console.log('❌ User creation failed:', signupError.response?.data?.message || signupError.message);
      return null;
    }
  }
}

async function testAPIsWithToken(token) {
  console.log('\n🧪 Testing APIs with authentication...');
  
  const tests = [
    { method: 'GET', endpoint: '/users', name: 'Get Users' },
    { method: 'GET', endpoint: '/posts', name: 'Get Posts' },
    { method: 'POST', endpoint: '/save-post', data: { userId: '507f1f77bcf86cd799439011', description: 'Test post', platform: 'facebook', postType: 'page', date: new Date() }, name: 'Save Post' },
    { method: 'GET', endpoint: '/fetch-fb-posts-insights', name: 'Facebook Insights' },
    { method: 'GET', endpoint: '/analytics/posts', name: 'Post Analytics' },
    { method: 'GET', endpoint: '/analytics/dashboard', name: 'Analytics Dashboard' },
    { method: 'POST', endpoint: '/ai/generate-image', data: { prompt: 'A beautiful sunset' }, name: 'AI Generate Image' },
    { method: 'POST', endpoint: '/ai/generate-prompts', data: { idea: 'Nature photography' }, name: 'AI Generate Prompts' },
    { method: 'GET', endpoint: '/reddit/auth/url', name: 'Reddit Auth URL' },
    { method: 'GET', endpoint: '/tiktok/auth/url', name: 'TikTok Auth URL' }
  ];
  
  const results = { working: [], broken: [], needsConfig: [] };
  
  for (const test of tests) {
    try {
      const config = {
        method: test.method,
        url: `${BASE_URL}${test.endpoint}`,
        headers: { 'Content-Type': 'application/json' }
      };
      
      if (token) config.headers.Authorization = `Bearer ${token}`;
      if (test.data) config.data = test.data;
      
      const response = await axios(config);
      results.working.push({ ...test, status: response.status });
      console.log(`✅ ${test.name}: Working (${response.status})`);
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message;
      if (errorMsg.includes('Missing') || errorMsg.includes('API_KEY') || errorMsg.includes('credentials')) {
        results.needsConfig.push({ ...test, error: errorMsg });
        console.log(`⚠️  ${test.name}: Needs Configuration - ${errorMsg}`);
      } else {
        results.broken.push({ ...test, error: errorMsg });
        console.log(`❌ ${test.name}: Broken - ${errorMsg}`);
      }
    }
  }
  
  return results;
}

async function runDiagnostic() {
  console.log('🚀 Reach-Way API Diagnostic Test\n');
  console.log('=' .repeat(50));
  
  // Test server connection
  const serverRunning = await testServerConnection();
  if (!serverRunning) {
    console.log('\n❌ Server is not running. Please start the server first.');
    return;
  }
  
  // Test authentication
  const token = await testAuthentication();
  if (!token) {
    console.log('\n❌ Authentication failed. Cannot proceed with API tests.');
    return;
  }
  
  // Test APIs
  const results = await testAPIsWithToken(token);
  
  // Summary
  console.log('\n📊 DIAGNOSTIC SUMMARY');
  console.log('=' .repeat(50));
  console.log(`✅ Working APIs: ${results.working.length}`);
  console.log(`⚠️  Needs Configuration: ${results.needsConfig.length}`);
  console.log(`❌ Broken APIs: ${results.broken.length}`);
  
  if (results.broken.length > 0) {
    console.log('\n🔧 BROKEN APIs TO FIX:');
    results.broken.forEach(api => {
      console.log(`❌ ${api.name}: ${api.error}`);
    });
  }
  
  if (results.needsConfig.length > 0) {
    console.log('\n⚙️  APIs NEEDING CONFIGURATION:');
    results.needsConfig.forEach(api => {
      console.log(`⚠️  ${api.name}: ${api.error}`);
    });
  }
  
  const totalAPIs = results.working.length + results.needsConfig.length + results.broken.length;
  const workingPercentage = Math.round((results.working.length / totalAPIs) * 100);
  console.log(`\n🎯 Overall Health: ${workingPercentage}% (${results.working.length}/${totalAPIs} APIs working)`);
  
  if (results.broken.length === 0) {
    console.log('\n✨ All APIs are either working or just need configuration!');
  } else {
    console.log('\n🔧 Some APIs need fixes. See details above.');
  }
}

runDiagnostic();
