const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';

// Test data
const testUser = {
  name: 'Test User',
  email: 'test@example.com',
  password: 'testpassword123'
};

const testPost = {
  title: 'Test Post',
  description: 'This is a test post',
  content: 'Test content for the post'
};

const testAI = {
  prompt: 'A beautiful sunset over mountains',
  idea: 'Create content about nature photography'
};

// Helper function to make API calls
async function testAPI(method, endpoint, data = null, headers = {}) {
  try {
    const config = {
      method,
      url: `${BASE_URL}${endpoint}`,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    };
    
    if (data) {
      config.data = data;
    }
    
    const response = await axios(config);
    return {
      success: true,
      status: response.status,
      data: response.data
    };
  } catch (error) {
    return {
      success: false,
      status: error.response?.status || 500,
      error: error.response?.data || error.message
    };
  }
}

// Test functions
async function testAuthentication() {
  console.log('\n🔐 Testing Authentication APIs...');
  
  // Test signup
  const signupResult = await testAPI('POST', '/signup', testUser);
  console.log('POST /signup:', signupResult.success ? '✅' : '❌', signupResult);
  
  // Test login
  const loginResult = await testAPI('POST', '/login', {
    email: testUser.email,
    password: testUser.password
  });
  console.log('POST /login:', loginResult.success ? '✅' : '❌', loginResult);
  
  // Test get users
  const usersResult = await testAPI('GET', '/users');
  console.log('GET /users:', usersResult.success ? '✅' : '❌', usersResult);
  
  return loginResult.success ? loginResult.data.token : null;
}

async function testPostAPIs(token) {
  console.log('\n📝 Testing Post APIs...');
  
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  
  // Test save post
  const savePostResult = await testAPI('POST', '/save-post', testPost, headers);
  console.log('POST /save-post:', savePostResult.success ? '✅' : '❌', savePostResult);
  
  // Test get posts
  const getPostsResult = await testAPI('GET', '/posts', null, headers);
  console.log('GET /posts:', getPostsResult.success ? '✅' : '❌', getPostsResult);
  
  // Test Facebook posts insights
  const fbInsightsResult = await testAPI('GET', '/fetch-fb-posts-insights', null, headers);
  console.log('GET /fetch-fb-posts-insights:', fbInsightsResult.success ? '✅' : '❌', fbInsightsResult);
  
  // Test analytics
  const analyticsResult = await testAPI('GET', '/analytics/posts', null, headers);
  console.log('GET /analytics/posts:', analyticsResult.success ? '✅' : '❌', analyticsResult);
  
  const dashboardResult = await testAPI('GET', '/analytics/dashboard', null, headers);
  console.log('GET /analytics/dashboard:', dashboardResult.success ? '✅' : '❌', dashboardResult);
}

async function testAIAPIs(token) {
  console.log('\n🤖 Testing AI APIs...');
  
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  
  // Test generate image
  const generateImageResult = await testAPI('POST', '/ai/generate-image', {
    prompt: testAI.prompt
  }, headers);
  console.log('POST /ai/generate-image:', generateImageResult.success ? '✅' : '❌', generateImageResult);
  
  // Test generate prompts
  const generatePromptsResult = await testAPI('POST', '/ai/generate-prompts', {
    idea: testAI.idea
  }, headers);
  console.log('POST /ai/generate-prompts:', generatePromptsResult.success ? '✅' : '❌', generatePromptsResult);
  
  // Test generate prompts from image
  const generatePromptsFromImageResult = await testAPI('POST', '/ai/generate-prompts-from-image', {
    imageUrl: 'https://example.com/test-image.jpg'
  }, headers);
  console.log('POST /ai/generate-prompts-from-image:', generatePromptsFromImageResult.success ? '✅' : '❌', generatePromptsFromImageResult);
}

async function testSocialMediaAPIs(token) {
  console.log('\n📱 Testing Social Media APIs...');
  
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  
  // Test Facebook post
  const fbPostResult = await testAPI('POST', '/social-media/save-post', testPost, headers);
  console.log('POST /social-media/save-post:', fbPostResult.success ? '✅' : '❌', fbPostResult);
  
  // Test LinkedIn APIs
  const linkedinPostResult = await testAPI('POST', '/uploadLinkedInImage', testPost, headers);
  console.log('POST /uploadLinkedInImage:', linkedinPostResult.success ? '✅' : '❌', linkedinPostResult);
  
  const linkedinPostToLinkedInResult = await testAPI('POST', '/postToLinkedIn', testPost, headers);
  console.log('POST /postToLinkedIn:', linkedinPostToLinkedInResult.success ? '✅' : '❌', linkedinPostToLinkedInResult);
  
  const linkedinProfileResult = await testAPI('GET', '/getUserProfile', null, headers);
  console.log('GET /getUserProfile:', linkedinProfileResult.success ? '✅' : '❌', linkedinProfileResult);
  
  // Test Thread post
  const threadPostResult = await testAPI('POST', '/post-thread', testPost, headers);
  console.log('POST /post-thread:', threadPostResult.success ? '✅' : '❌', threadPostResult);
}

async function testMultiPlatformAPIs(token) {
  console.log('\n🌐 Testing Multi-Platform APIs...');
  
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  
  // Test multi-platform post
  const multiPostResult = await testAPI('POST', '/post', testPost, headers);
  console.log('POST /post:', multiPostResult.success ? '✅' : '❌', multiPostResult);
  
  // Test get user social accounts
  const accountsResult = await testAPI('GET', '/accounts/test-user-id', null, headers);
  console.log('GET /accounts/:userId:', accountsResult.success ? '✅' : '❌', accountsResult);
  
  // Test add social account
  const addAccountResult = await testAPI('POST', '/accounts', {
    userId: 'test-user-id',
    platform: 'facebook',
    accessToken: 'test-token'
  }, headers);
  console.log('POST /accounts:', addAccountResult.success ? '✅' : '❌', addAccountResult);
}

async function testDashboardAPIs(token) {
  console.log('\n📊 Testing Dashboard APIs...');
  
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  
  // Test multi-platform dashboard
  const dashboardResult = await testAPI('GET', '/multi-platform', null, headers);
  console.log('GET /multi-platform:', dashboardResult.success ? '✅' : '❌', dashboardResult);
  
  // Test platform insights
  const platformResult = await testAPI('GET', '/platform', null, headers);
  console.log('GET /platform:', platformResult.success ? '✅' : '❌', platformResult);
  
  // Test account insights
  const accountResult = await testAPI('GET', '/account/test-account-id', null, headers);
  console.log('GET /account/:accountId:', accountResult.success ? '✅' : '❌', accountResult);
}

async function testRedditAPIs(token) {
  console.log('\n🔴 Testing Reddit APIs...');
  
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  
  // Test Reddit auth URL
  const authUrlResult = await testAPI('GET', '/reddit/auth/url', null, headers);
  console.log('GET /reddit/auth/url:', authUrlResult.success ? '✅' : '❌', authUrlResult);
  
  // Test Reddit user info
  const userInfoResult = await testAPI('GET', '/reddit/user/test-account-id', null, headers);
  console.log('GET /reddit/user/:accountId:', userInfoResult.success ? '✅' : '❌', userInfoResult);
  
  // Test Reddit subreddits
  const subredditsResult = await testAPI('GET', '/reddit/subreddits/test-account-id', null, headers);
  console.log('GET /reddit/subreddits/:accountId:', subredditsResult.success ? '✅' : '❌', subredditsResult);
  
  // Test Reddit post
  const redditPostResult = await testAPI('POST', '/reddit/post', testPost, headers);
  console.log('POST /reddit/post:', redditPostResult.success ? '✅' : '❌', redditPostResult);
}

async function testTikTokAPIs(token) {
  console.log('\n🎵 Testing TikTok APIs...');
  
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  
  // Test TikTok auth URL
  const authUrlResult = await testAPI('GET', '/tiktok/auth/url', null, headers);
  console.log('GET /tiktok/auth/url:', authUrlResult.success ? '✅' : '❌', authUrlResult);
  
  // Test TikTok user info
  const userInfoResult = await testAPI('GET', '/tiktok/user/test-account-id', null, headers);
  console.log('GET /tiktok/user/:accountId:', userInfoResult.success ? '✅' : '❌', userInfoResult);
  
  // Test TikTok videos
  const videosResult = await testAPI('GET', '/tiktok/videos/test-account-id', null, headers);
  console.log('GET /tiktok/videos/:accountId:', videosResult.success ? '✅' : '❌', videosResult);
}

// Main test function
async function runAllTests() {
  console.log('🚀 Starting API Tests for Reach-Way Backend...\n');
  
  try {
    // Test authentication and get token
    const token = await testAuthentication();
    
    // Test all other APIs
    await testPostAPIs(token);
    await testAIAPIs(token);
    await testSocialMediaAPIs(token);
    await testMultiPlatformAPIs(token);
    await testDashboardAPIs(token);
    await testRedditAPIs(token);
    await testTikTokAPIs(token);
    
    console.log('\n✅ All API tests completed!');
    
  } catch (error) {
    console.error('\n❌ Test execution failed:', error.message);
  }
}

// Run the tests
runAllTests();
