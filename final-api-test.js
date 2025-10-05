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

async function runFinalTests() {
  console.log('🚀 Final API Test Results for Reach-Way Backend\n');
  console.log('=' .repeat(60));
  
  const token = await getAuthToken();
  if (!token) {
    console.log('❌ Cannot proceed without auth token');
    return;
  }
  
  console.log('✅ Authentication: Working\n');
  
  const results = {
    working: [],
    broken: [],
    needsConfig: []
  };
  
  // Test all APIs
  const tests = [
    // Authentication APIs
    { method: 'POST', endpoint: '/signup', data: { name: 'Test', email: 'test2@example.com', password: 'test123' }, name: 'User Signup', category: 'Auth' },
    { method: 'POST', endpoint: '/login', data: { email: 'test@example.com', password: 'testpassword123' }, name: 'User Login', category: 'Auth' },
    { method: 'GET', endpoint: '/users', name: 'Get Users', category: 'Auth' },
    
    // Post APIs
    { method: 'POST', endpoint: '/save-post', data: { userId: '507f1f77bcf86cd799439011', description: 'Test post', platform: 'facebook', postType: 'page', date: new Date() }, name: 'Save Post', category: 'Posts' },
    { method: 'GET', endpoint: '/posts', name: 'Get Posts', category: 'Posts' },
    { method: 'GET', endpoint: '/fetch-fb-posts-insights', name: 'Facebook Insights', category: 'Posts' },
    { method: 'GET', endpoint: '/analytics/posts', name: 'Post Analytics', category: 'Posts' },
    { method: 'GET', endpoint: '/analytics/dashboard', name: 'Analytics Dashboard', category: 'Posts' },
    
    // AI APIs
    { method: 'POST', endpoint: '/ai/generate-image', data: { prompt: 'A beautiful sunset over mountains' }, name: 'AI Generate Image', category: 'AI' },
    { method: 'POST', endpoint: '/ai/generate-prompts', data: { idea: 'Create content about nature photography' }, name: 'AI Generate Prompts', category: 'AI' },
    
    // Social Media APIs
    { method: 'POST', endpoint: '/social-media/save-post', data: { posts: [{ _id: '507f1f77bcf86cd799439011', platform: 'facebook', message: 'Test', image_url: 'https://example.com/test.jpg', scheduled_time: new Date(Date.now() + 3600000).toISOString(), page_id: 'test', access_token: 'test' }] }, name: 'Facebook Save Post', category: 'Social' },
    { method: 'GET', endpoint: '/getUserProfile', name: 'LinkedIn Profile', category: 'Social' },
    { method: 'POST', endpoint: '/post-thread', data: { content: 'Test thread content' }, name: 'Thread Post', category: 'Social' },
    
    // Multi-Platform APIs
    { method: 'POST', endpoint: '/post', data: { userId: '507f1f77bcf86cd799439011', description: 'Test', selectedAccounts: JSON.stringify([{ accountId: '507f1f77bcf86cd799439012', platform: 'facebook', accountName: 'Test' }]), postType: 'post' }, name: 'Multi-Platform Post', category: 'Multi-Platform' },
    { method: 'GET', endpoint: '/accounts/507f1f77bcf86cd799439011', name: 'Get Social Accounts', category: 'Multi-Platform' },
    
    // Dashboard APIs
    { method: 'GET', endpoint: '/multi-platform', name: 'Multi-Platform Dashboard', category: 'Dashboard' },
    { method: 'GET', endpoint: '/platform', name: 'Platform Insights', category: 'Dashboard' },
    
    // Reddit APIs
    { method: 'GET', endpoint: '/reddit/auth/url', name: 'Reddit Auth URL', category: 'Reddit' },
    { method: 'GET', endpoint: '/reddit/user/test-account-id', name: 'Reddit User Info', category: 'Reddit' },
    { method: 'GET', endpoint: '/reddit/subreddits/test-account-id', name: 'Reddit Subreddits', category: 'Reddit' },
    { method: 'POST', endpoint: '/reddit/post', data: { title: 'Test', text: 'Test content', subreddit: 'test' }, name: 'Reddit Post', category: 'Reddit' },
    
    // TikTok APIs
    { method: 'GET', endpoint: '/tiktok/auth/url', name: 'TikTok Auth URL', category: 'TikTok' },
    { method: 'GET', endpoint: '/tiktok/user/test-account-id', name: 'TikTok User Info', category: 'TikTok' },
    { method: 'GET', endpoint: '/tiktok/videos/test-account-id', name: 'TikTok Videos', category: 'TikTok' }
  ];
  
  for (const test of tests) {
    const result = await testEndpoint(test.method, test.endpoint, test.data, token);
    
    if (result.success) {
      results.working.push({ ...test, status: result.status });
    } else if (result.error.includes('Missing') || result.error.includes('API_KEY') || result.error.includes('credentials')) {
      results.needsConfig.push({ ...test, error: result.error });
    } else {
      results.broken.push({ ...test, error: result.error });
    }
  }
  
  // Print results
  console.log('✅ WORKING APIs:');
  console.log('=' .repeat(30));
  results.working.forEach(api => {
    console.log(`✅ ${api.category}: ${api.name} (${api.status})`);
  });
  
  console.log('\n⚠️  NEEDS CONFIGURATION:');
  console.log('=' .repeat(30));
  results.needsConfig.forEach(api => {
    console.log(`⚠️  ${api.category}: ${api.name} - ${api.error}`);
  });
  
  console.log('\n❌ BROKEN APIs:');
  console.log('=' .repeat(30));
  results.broken.forEach(api => {
    console.log(`❌ ${api.category}: ${api.name} - ${api.error}`);
  });
  
  console.log('\n📊 SUMMARY:');
  console.log('=' .repeat(30));
  console.log(`✅ Working: ${results.working.length}`);
  console.log(`⚠️  Needs Config: ${results.needsConfig.length}`);
  console.log(`❌ Broken: ${results.broken.length}`);
  console.log(`📈 Total APIs: ${results.working.length + results.needsConfig.length + results.broken.length}`);
  
  const workingPercentage = Math.round((results.working.length / (results.working.length + results.needsConfig.length + results.broken.length)) * 100);
  console.log(`🎯 Working Rate: ${workingPercentage}%`);
  
  console.log('\n✨ Final test completed!');
}

// Wait for server to start
setTimeout(runFinalTests, 3000);
