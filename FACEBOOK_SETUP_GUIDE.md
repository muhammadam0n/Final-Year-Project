# Facebook API Setup Guide

## Issue Found
Facebook posting is not working because the required environment variables are missing:
- `META_PAGE_ID` is undefined
- `META_LONG_LIVED_ACCESS_TOKEN` is not set

## Solution Steps

### 1. Create .env file
Create a `.env` file in the `BE` directory with the following content:

```
# Facebook/Meta API Configuration
META_PAGE_ID=your_facebook_page_id_here
META_LONG_LIVED_ACCESS_TOKEN=your_long_lived_access_token_here

# Instagram Business Account (if using Instagram)
INTA_BUS_ACC_ID=your_instagram_business_account_id_here

# Database Configuration
MONGODB_URI=mongodb://localhost:27017/reachway

# JWT Configuration
JWT_SECRET=your_jwt_secret_here
JWT_EXPIRES_IN=7d

# Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

# Server Configuration
PORT=5000
BASE_URL=http://localhost:5000
NODE_ENV=development
```

### 2. Get Facebook API Credentials

#### Step 1: Create Facebook App
1. Go to [Facebook Developers](https://developers.facebook.com/)
2. Click "Create App" → "Business" → "Continue"
3. Fill in app details and create the app

#### Step 2: Get Page Access Token
1. In your Facebook App dashboard, go to "Tools" → "Graph API Explorer"
2. Select your app from the dropdown
3. Add these permissions:
   - `pages_manage_posts`
   - `pages_read_engagement`
   - `pages_show_list`
   - `instagram_basic`
   - `instagram_content_publish`
4. Click "Generate Access Token"
5. Copy the token

#### Step 3: Get Long-Lived Token
1. Use the Graph API Explorer to exchange short-lived token for long-lived:
   ```
   GET /oauth/access_token?grant_type=fb_exchange_token&client_id={app-id}&client_secret={app-secret}&fb_exchange_token={short-lived-token}
   ```
2. Copy the long-lived token

#### Step 4: Get Page ID
1. Go to your Facebook Page
2. Click "About" → "Page Info"
3. Copy the "Page ID" number

### 3. Update .env file
Replace the placeholder values in your `.env` file:
```
META_PAGE_ID=123456789012345
META_LONG_LIVED_ACCESS_TOKEN=EAABwzLixnjYBO...your_long_lived_token_here
```

### 4. Restart Server
After updating the `.env` file, restart your backend server:
```bash
cd BE
npm start
```

### 5. Test Facebook Posting
Try uploading a post to Facebook through your application. It should now work!

## Common Issues

### Token Expired
- Long-lived tokens expire after 60 days
- You may need to refresh the token periodically
- Consider implementing token refresh logic

### Permissions Missing
- Ensure your app has all required permissions
- Check that the page is properly connected to your app

### Page Not Connected
- Make sure your Facebook Page is connected to your app
- Verify the Page ID is correct

## Debugging
If issues persist, check the server logs for detailed error messages. The Facebook API will return specific error codes that can help identify the problem.
