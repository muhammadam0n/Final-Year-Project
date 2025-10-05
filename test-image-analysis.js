const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');

const BASE_URL = 'http://localhost:5000/api';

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

async function testImageAnalysis(token) {
  console.log('🖼️ Testing Image Analysis API...\n');
  
  try {
    // Create a simple test image (1x1 pixel PNG)
    const testImageBuffer = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
    
    const formData = new FormData();
    formData.append('image', testImageBuffer, {
      filename: 'test.png',
      contentType: 'image/png'
    });
    formData.append('idea', 'Test image analysis');
    
    const response = await axios.post(`${BASE_URL}/ai/generate-prompts-from-image`, formData, {
      headers: {
        'Authorization': `Bearer ${token}`,
        ...formData.getHeaders()
      },
      timeout: 30000
    });
    
    console.log('✅ Image Analysis Response:');
    console.log('Status:', response.status);
    console.log('Prompts:', response.data.prompts);
    console.log('Message:', response.data.message);
    
    return true;
  } catch (error) {
    console.log('❌ Image Analysis Failed:');
    console.log('Status:', error.response?.status || 'No response');
    console.log('Error:', error.response?.data?.message || error.message);
    
    return false;
  }
}

async function testWithRealImage(token) {
  console.log('\n🖼️ Testing with Real Image (if available)...\n');
  
  try {
    // Look for any existing image in the uploads folder
    const uploadsDir = './BE/uploads/posts';
    if (fs.existsSync(uploadsDir)) {
      const files = fs.readdirSync(uploadsDir);
      const imageFiles = files.filter(file => /\.(jpg|jpeg|png|gif)$/i.test(file));
      
      if (imageFiles.length > 0) {
        const testImagePath = `${uploadsDir}/${imageFiles[0]}`;
        console.log(`Using test image: ${testImagePath}`);
        
        const formData = new FormData();
        formData.append('image', fs.createReadStream(testImagePath));
        formData.append('idea', 'Real image analysis test');
        
        const response = await axios.post(`${BASE_URL}/ai/generate-prompts-from-image`, formData, {
          headers: {
            'Authorization': `Bearer ${token}`,
            ...formData.getHeaders()
          },
          timeout: 30000
        });
        
        console.log('✅ Real Image Analysis Response:');
        console.log('Status:', response.status);
        console.log('Prompts:', response.data.prompts);
        console.log('Message:', response.data.message);
        
        return true;
      } else {
        console.log('⚠️ No image files found in uploads folder');
        return false;
      }
    } else {
      console.log('⚠️ Uploads folder not found');
      return false;
    }
  } catch (error) {
    console.log('❌ Real Image Analysis Failed:');
    console.log('Status:', error.response?.status || 'No response');
    console.log('Error:', error.response?.data?.message || error.message);
    
    return false;
  }
}

async function runImageAnalysisTest() {
  console.log('🚀 Image Analysis Test for Reach-Way\n');
  console.log('=' .repeat(50));
  
  const token = await getAuthToken();
  if (!token) {
    console.log('❌ Cannot proceed without auth token');
    return;
  }
  
  console.log('✅ Auth token obtained\n');
  
  // Test with simple image
  const simpleTest = await testImageAnalysis(token);
  
  // Test with real image
  const realTest = await testWithRealImage(token);
  
  console.log('\n📊 IMAGE ANALYSIS TEST SUMMARY');
  console.log('=' .repeat(50));
  console.log(`✅ Simple Image Test: ${simpleTest ? 'PASSED' : 'FAILED'}`);
  console.log(`✅ Real Image Test: ${realTest ? 'PASSED' : 'FAILED'}`);
  
  if (simpleTest && realTest) {
    console.log('\n🎉 All image analysis tests passed!');
  } else if (simpleTest) {
    console.log('\n⚠️ Basic image analysis works, but real image test failed');
  } else {
    console.log('\n❌ Image analysis needs fixing');
  }
}

runImageAnalysisTest();
