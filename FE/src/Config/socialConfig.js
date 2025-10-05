// Social Media Platform Configuration
export const socialConfig = {
  facebook: {
    appId: import.meta.env.VITE_FACEBOOK_APP_ID || "your_facebook_app_id_here",
    version: "v19.0",
    permissions: ["pages_manage_posts", "pages_read_engagement", "instagram_basic", "instagram_content_publish"]
  },
  linkedin: {
    clientId: import.meta.env.VITE_LINKEDIN_CLIENT_ID || "your_linkedin_client_id_here",
    redirectUri: import.meta.env.VITE_LINKEDIN_REDIRECT_URI || "http://localhost:3001/linkedin-callback",
    scope: "r_liteprofile r_emailaddress w_member_social"
  },
  instagram: {
    apiVersion: "v19.0",
    permissions: ["instagram_basic", "instagram_content_publish"]
  },
  twitter: {
    apiVersion: "2",
    permissions: ["tweet.read", "tweet.write", "users.read"]
  },
  tiktok: {
    apiVersion: "v2",
    permissions: ["user.info.basic", "video.list", "video.publish"]
  },
  reddit: {
    apiVersion: "v1",
    permissions: ["identity", "submit", "read"]
  }
};

// Default configuration for development
export const defaultConfig = {
  development: {
    facebook: {
      appId: "123456789012345", // Replace with your actual Facebook App ID
      version: "v19.0"
    },
    linkedin: {
      clientId: "your_linkedin_client_id",
      redirectUri: "http://localhost:3001/linkedin-callback"
    }
  },
  production: {
    facebook: {
      appId: import.meta.env.VITE_FACEBOOK_APP_ID,
      version: "v19.0"
    },
    linkedin: {
      clientId: import.meta.env.VITE_LINKEDIN_CLIENT_ID,
      redirectUri: import.meta.env.VITE_LINKEDIN_REDIRECT_URI
    }
  }
};

// Helper function to get current environment config
export const getCurrentConfig = () => {
  const env = import.meta.env.MODE || 'development';
  return defaultConfig[env] || defaultConfig.development;
};

// Export default config
export default socialConfig;
