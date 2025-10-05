const mongoose = require('mongoose');
const Post = require('./models/PostModel');

const checkDatabaseImages = async () => {
    try {
        // Connect to database
        await mongoose.connect('mongodb://localhost:27017/reach-way', {
            useNewUrlParser: true,
            useUnifiedTopology: true
        });
        
        console.log('Connected to database');
        
        // Get a few posts to check their image fields
        const posts = await Post.find({}).limit(5).select('_id platform status image');
        
        console.log('\nRaw database data:');
        posts.forEach((post, index) => {
            console.log(`\nPost ${index + 1}:`);
            console.log(`- ID: ${post._id}`);
            console.log(`- Platform: ${post.platform}`);
            console.log(`- Status: ${post.status}`);
            console.log(`- Image (raw): ${post.image}`);
            console.log(`- Image type: ${typeof post.image}`);
            console.log(`- Image length: ${post.image?.length || 0}`);
            
            if (post.image) {
                console.log(`- Starts with http: ${post.image.startsWith('http')}`);
                console.log(`- Starts with https: ${post.image.startsWith('https')}`);
                console.log(`- Contains localhost: ${post.image.includes('localhost')}`);
                console.log(`- Contains cloudinary: ${post.image.includes('cloudinary')}`);
            }
        });
        
        await mongoose.disconnect();
        console.log('\nDisconnected from database');
        
    } catch (error) {
        console.error('Error:', error);
    }
};

checkDatabaseImages();
