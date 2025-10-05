const mongoose = require('mongoose');
const Post = require('./models/PostModel');

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/reachway', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

async function testMigration() {
  try {
    console.log('Testing post status migration...');
    
    // Find posts with old "post" status
    const postsToMigrate = await Post.find({ status: "post" });
    console.log(`Found ${postsToMigrate.length} posts with old "post" status`);
    
    if (postsToMigrate.length === 0) {
      console.log('No posts need migration. All posts have correct status values.');
      return;
    }
    
    // Show details of posts that need migration
    postsToMigrate.forEach((post, index) => {
      console.log(`\nPost ${index + 1}:`);
      console.log(`  ID: ${post._id}`);
      console.log(`  Platform: ${post.platform}`);
      console.log(`  Description: ${post.description?.substring(0, 50)}...`);
      console.log(`  Current Status: ${post.status}`);
      console.log(`  Social Media Post ID: ${post.socialMediaPostId || 'None'}`);
      console.log(`  Scheduled DateTime: ${post.scheduledDateTime || 'None'}`);
      
      // Determine what the new status should be
      let newStatus = "pending";
      if (post.socialMediaPostId) {
        newStatus = "posted";
      } else if (post.scheduledDateTime) {
        const now = new Date();
        const scheduledTime = new Date(post.scheduledDateTime);
        if (now >= scheduledTime) {
          newStatus = "posted";
        } else {
          newStatus = "scheduled";
        }
      }
      
      console.log(`  Should be migrated to: ${newStatus}`);
    });
    
    console.log('\nMigration test completed successfully!');
    
  } catch (error) {
    console.error('Migration test failed:', error);
  } finally {
    mongoose.connection.close();
  }
}

testMigration();
