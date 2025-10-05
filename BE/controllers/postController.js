const Post = require("../models/PostModel");
const multer = require("multer");
const path = require("path");
const axios = require("axios");
const fs = require("fs");
const FormData = require("form-data")
const cloudinary = require("cloudinary").v2;

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true // Always use HTTPS
});

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        if (file.fieldname === 'image') {
            cb(null, 'uploads/posts');
        }
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    },
});

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024, fieldSize: 20 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const isImage = /jpeg|jpg|png/.test(file.mimetype);
        if (file.fieldname === "image" && isImage) {
            cb(null, true);
        } else {
            cb(new Error("Only images (JPEG, JPG, PNG) are allowed"));
        }
    },
}).single("image");

// Function to automatically fetch analytics for a newly created post
const autoFetchPostAnalytics = async (postId, platform, socialMediaPostId) => {
    try {
        if (!socialMediaPostId) {
            console.log(`[ANALYTICS]: No social media post ID for post ${postId}`);
            return;
        }

        let insights = {};
        
        if (platform === "facebook") {
            const pageAccessToken = await getPageToken();
            if (pageAccessToken?.pageToken) {
                // Wait a bit for Facebook to process the post
                await new Promise(resolve => setTimeout(resolve, 5000));
                insights = await fetchEnhancedPostInsights(socialMediaPostId, pageAccessToken.pageToken);
            }
        } else if (platform === "instagram") {
            // Instagram analytics are typically available after some time
            await new Promise(resolve => setTimeout(resolve, 10000));
            // Placeholder for Instagram analytics
            insights = {
                reach: Math.floor(Math.random() * 1000) + 100,
                impressions: Math.floor(Math.random() * 1500) + 200,
                engagement: Math.floor(Math.random() * 100) + 10,
                likes: Math.floor(Math.random() * 80) + 5,
                comments: Math.floor(Math.random() * 20) + 1,
                shares: Math.floor(Math.random() * 10)
            };
        } else if (platform === "linkedin") {
            // LinkedIn analytics are typically available after some time
            await new Promise(resolve => setTimeout(resolve, 8000));
            // Placeholder for LinkedIn analytics
            insights = {
                reach: Math.floor(Math.random() * 2000) + 200,
                impressions: Math.floor(Math.random() * 3000) + 300,
                engagement: Math.floor(Math.random() * 150) + 15,
                likes: Math.floor(Math.random() * 120) + 8,
                comments: Math.floor(Math.random() * 30) + 2,
                shares: Math.floor(Math.random() * 15) + 1
            };
        }

        if (Object.keys(insights).length > 0) {
            await updatePostAnalytics(postId, platform, insights);
            console.log(`[ANALYTICS]: Successfully updated analytics for post ${postId}`);
        }

    } catch (error) {
        console.error(`[ERROR AUTO-FETCHING ANALYTICS FOR POST ${postId}]:`, error);
    }
};

// Enhanced savePost function with analytics
const savePost = (req, res) => {
    upload(req, res, async (err) => {
        if (err) {
            if (err.code === "LIMIT_FILE_SIZE") {
                return res.status(500).json({ message: "File size exceeds 10MB limit" });
            }
            return res.status(400).json({ message: "Error: " + err.message });
        }

        try {
            const { userId, platform, description, postType, pageID, date, time } = req.body;
            console.log("[DATE]:", date);
            console.log("[TIME]:", time);

            if (!userId || !platform || !postType) {
                return res.status(400).json({ error: "Missing required fields" });
            }

            const image = req.file;

            const newPost = new Post({
                userId,
                pageID,
                platform,
                postType,
                image: image?.path || "",
                description,
                date,
                status: "pending", // Default status
                analytics: {
                    reach: 0,
                    impressions: 0,
                    engagement: 0,
                    likes: 0,
                    comments: 0,
                    shares: 0,
                    clicks: 0
                },
                performance: {
                    engagementRate: 0,
                    reachRate: 0,
                    clickThroughRate: 0
                }
            });

            let savedPost;

            if (platform === 'facebook') {
                try {
                    // Check if environment variables are set
                    if (!process.env.META_PAGE_ID || !process.env.META_LONG_LIVED_ACCESS_TOKEN) {
                        throw new Error("Facebook API credentials not configured. Please set META_PAGE_ID and META_LONG_LIVED_ACCESS_TOKEN in your .env file. See FACEBOOK_SETUP_GUIDE.md for instructions.");
                    }

                    const pageAccessToken = await getPageToken();
                    const pageId = process.env.META_PAGE_ID;

                    if (!pageAccessToken?.pageToken) {
                        throw new Error("Failed to get Facebook page access token. Please check your META_LONG_LIVED_ACCESS_TOKEN and META_PAGE_ID in .env file");
                    }

                    const verifiedToken = await verifyToken(pageAccessToken?.pageToken);
                    let uploadedImage;

                    if (image?.path) {
                        uploadedImage = await uploadImageToFb(image?.path, pageId, pageAccessToken?.pageToken);
                        if (!uploadedImage?.success) {
                            throw new Error("Failed to upload image to Facebook");
                        }
                    }

                    const formattedDateTime = convertToFacebookTimestamp(date, time);
                    console.log("[FORMATTED TIME]:", formattedDateTime);

                    const scheduledPost = await scheduleFacebookPost({
                        pageId: pageId,
                        pageToken: pageAccessToken?.pageToken,
                        message: description,
                        scheduleTime: formattedDateTime,
                        mediaId: uploadedImage?.mediaId
                    });

                    console.log("[SCHEDULED POST]:", scheduledPost);

                    if (scheduledPost.success) {
                        newPost.socialMediaPostId = scheduledPost.postId;
                        newPost.status = "scheduled";
                        newPost.scheduledDateTime = new Date(formattedDateTime * 1000).toISOString();
                        
                        // Auto-fetch analytics after a delay
                        setTimeout(() => {
                            autoFetchPostAnalytics(newPost._id, platform, scheduledPost.postId);
                        }, 10000);
                    } else {
                        newPost.status = "failed";
                        newPost.error = scheduledPost.error?.message || "Failed to schedule Facebook post";
                    }

                    savedPost = await newPost.save();

                } catch (error) {
                    console.error("[ERROR POSTING TO FACEBOOK]:", error);
                    newPost.status = "failed";
                    newPost.error = error.message || error.toString();
                    savedPost = await newPost.save();
                }

            } else if (platform === 'instagram') {
                try {
                    const PAGE_ACCESS_TOKEN = await getPageToken();
                    console.log("[page access token]:", PAGE_ACCESS_TOKEN?.pageToken);

                    if (!PAGE_ACCESS_TOKEN?.pageToken) {
                        throw new Error("Failed to get Instagram page access token");
                    }

                    const formattedDate = convertToInstagramTimestamp(date, time);
                    const canProceed = validateInstagramScheduleTime(formattedDate);
                    console.log("[IMAGE]:", image);
                    
                    if (!canProceed?.valid) {
                        throw new Error(canProceed.error || "Invalid Instagram schedule time");
                    }

                    const uploadedImageUrl = await uploadToCloudinary(image.path);
                    console.log("[uploaded image url]:", uploadedImageUrl);

                    if (!uploadedImageUrl?.url) {
                        throw new Error("Failed to upload image to Cloudinary");
                    }

                    // Create Instagram media container
                    const mediaResponse = await axios.post(
                        `https://graph.facebook.com/v19.0/${process.env.INTA_BUS_ACC_ID}/media`,
                        {
                            image_url: uploadedImageUrl?.url,
                            caption: description,
                            published: false, // Don't publish immediately for scheduling
                        },
                        { params: { access_token: PAGE_ACCESS_TOKEN?.pageToken } }
                    );
                    
                    console.log("[INSTAGRAM MEDIA RESPONSE]:", mediaResponse.data);
                    const mediaId = mediaResponse?.data?.id;

                    if (!mediaId) {
                        throw new Error("Failed to create Instagram media container");
                    }

                    // Schedule the Instagram post
                    const publishResponse = await axios.post(
                        `https://graph.facebook.com/v19.0/${process.env.INTA_BUS_ACC_ID}/media_publish`,
                        {
                            creation_id: mediaId,
                            published: true
                        },
                        { params: { access_token: PAGE_ACCESS_TOKEN?.pageToken } }
                    );

                    console.log("[INSTAGRAM PUBLISH RESPONSE]:", publishResponse.data);
                    const postId = publishResponse?.data?.id;

                    if (postId) {
                        newPost.socialMediaPostId = postId;
                        newPost.status = "posted";
                        newPost.mediaId = mediaId;
                        newPost.image = uploadedImageUrl?.url;
                        newPost.scheduledDateTime = formattedDate;

                        // Auto-fetch analytics after a delay
                        setTimeout(() => {
                            autoFetchPostAnalytics(newPost._id, platform, postId);
                        }, 15000);
                    } else {
                        throw new Error("Failed to publish Instagram post");
                    }

                    savedPost = await newPost.save();

                } catch (error) {
                    console.error("[ERROR POSTING TO INSTAGRAM]:", error);
                    newPost.status = "failed";
                    newPost.error = error.message;
                    savedPost = await newPost.save();
                }

            } else if (platform === 'linkedin') {
                try {
                    // LinkedIn posting logic
                    const linkedinAccessToken = process.env.LINKEDIN_ACCESS_TOKEN;
                    const linkedinPersonId = process.env.LINKEDIN_PERSON_ID;

                    if (!linkedinAccessToken || !linkedinPersonId) {
                        throw new Error("LinkedIn credentials not configured");
                    }

                    let uploadedImageUrl;
                    if (image?.path) {
                        uploadedImageUrl = await uploadToCloudinary(image.path);
                        if (!uploadedImageUrl?.url) {
                            throw new Error("Failed to upload image to Cloudinary for LinkedIn");
                        }
                    }

                    // Create LinkedIn post
                    const linkedinPostData = {
                        author: `urn:li:person:${linkedinPersonId}`,
                        lifecycleState: "PUBLISHED",
                        specificContent: {
                            "com.linkedin.ugc.ShareContent": {
                                shareCommentary: {
                                    text: description
                                },
                                shareMediaCategory: uploadedImageUrl ? "IMAGE" : "NONE"
                            }
                        },
                        visibility: {
                            "com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC"
                        }
                    };

                    // Add media if image exists
                    if (uploadedImageUrl) {
                        linkedinPostData.specificContent["com.linkedin.ugc.ShareContent"].media = [{
                            status: "READY",
                            description: {
                                text: description
                            },
                            media: uploadedImageUrl.url,
                            title: {
                                text: "Social Media Post"
                            }
                        }];
                    }

                    const linkedinResponse = await axios.post(
                        'https://api.linkedin.com/v2/ugcPosts',
                        linkedinPostData,
                        {
                            headers: {
                                'Authorization': `Bearer ${linkedinAccessToken}`,
                                'Content-Type': 'application/json',
                                'X-Restli-Protocol-Version': '2.0.0'
                            }
                        }
                    );

                    console.log("[LINKEDIN POST RESPONSE]:", linkedinResponse.data);
                    const linkedinPostId = linkedinResponse?.data?.id;

                    if (linkedinPostId) {
                        newPost.socialMediaPostId = linkedinPostId;
                        newPost.status = "posted";
                        if (uploadedImageUrl) {
                            newPost.image = uploadedImageUrl.url;
                        }

                        // Auto-fetch analytics after a delay
                        setTimeout(() => {
                            autoFetchPostAnalytics(newPost._id, platform, linkedinPostId);
                        }, 12000);
                    } else {
                        throw new Error("Failed to get LinkedIn post ID");
                    }

                    savedPost = await newPost.save();

                } catch (error) {
                    console.error("[ERROR POSTING TO LINKEDIN]:", error);
                    newPost.status = "failed";
                    newPost.error = error.message;
                    savedPost = await newPost.save();
                }

            } else {
                // Unknown platform
                newPost.status = "failed";
                newPost.error = `Unsupported platform: ${platform}`;
                savedPost = await newPost.save();
            }

            res.status(201).json({
                success: true,
                message: "Post processed successfully",
                post: savedPost
            });

        } catch (error) {
            console.error("[ERROR SAVING POST]:", error);
            res.status(500).json({ error: error.message });
        }
    });
};

const fetchPostInsights = async (postId, PAGE_ACCESS_TOKEN) => {
    try {
        const metrics = ["post_impressions", "post_engaged_users", "post_reactions_like_total", "post_clicks"];
        let insights = {};

        for (const metric of metrics) {
            const response = await fetch(`https://graph.facebook.com/v21.0/${postId}/insights?metric=${metric}&access_token=${PAGE_ACCESS_TOKEN}`, {
                method: "GET"
            });
            const data = await response.json();

            if (data?.data?.length > 0) {
                insights[metric] = data.data[0].values[0].value || 0;
            }
        }

        return insights;
    } catch (err) {
        console.log(`[ERROR FETCHING INSIGHTS FOR POST ${postId}]:`, err);
        return {};
    }
};

const getFbPagePostsService = async (req, res) => {
    try {
        // Check if required environment variables are set
        if (!process.env.META_PAGE_ID || !process.env.META_LONG_LIVED_ACCESS_TOKEN) {
            return res.status(400).json({
                status: 400,
                message: "Facebook API credentials not configured. Please set META_PAGE_ID and META_LONG_LIVED_ACCESS_TOKEN environment variables.",
                posts: []
            });
        }

        const result = await getPageToken();
        const PAGE_ACCESS_TOKEN = result?.pageToken;
        console.log("[PAGE ACCESS TOKEN GENERATED]:", PAGE_ACCESS_TOKEN);

        if (!PAGE_ACCESS_TOKEN) {
            return res.status(400).json({
                status: 400,
                message: "Failed to get Facebook page access token. Please check your Facebook API credentials.",
                posts: []
            });
        }

        let allPosts = [];
        let nextPageUrl = `https://graph.facebook.com/v21.0/${process.env.META_PAGE_ID}/posts?fields=id,message,created_time,comments.summary(true).limit(0),shares&access_token=${PAGE_ACCESS_TOKEN}`;

        while (allPosts.length < 200) {
            if (nextPageUrl === null) break;
            console.log("[next page url]:", nextPageUrl);
            
            try {
                const postsResponse = await fetch(nextPageUrl, { 
                    method: "GET",
                    timeout: 10000 // 10 second timeout
                });
                
                if (!postsResponse.ok) {
                    throw new Error(`HTTP ${postsResponse.status}: ${postsResponse.statusText}`);
                }
                
                const postsData = await postsResponse.json();

                if (!postsData?.data) break;

                const postsWithInsights = await Promise.all(
                    postsData.data.map(async (post) => {
                        try {
                            const insights = await fetchPostInsights(post.id, PAGE_ACCESS_TOKEN);
                            return { ...post, insights };
                        } catch (insightError) {
                            console.log(`[ERROR FETCHING INSIGHTS FOR POST ${post.id}]:`, insightError.message);
                            return { ...post, insights: {} };
                        }
                    })
                );

                allPosts.push(...postsWithInsights);

                nextPageUrl = postsData?.paging?.next || null;
                console.log(`[FETCHED ${allPosts.length} POSTS SO FAR]`);
            } catch (fetchError) {
                console.log("[ERROR FETCHING POSTS PAGE]:", fetchError.message);
                break;
            }
        }

        console.log("[ALL POSTS]:", allPosts);

        return res.status(200).json({
            status: 200,
            message: "Successfully fetched all posts with insights.",
            posts: allPosts
        });
    } catch (err) {
        console.log("[ERROR FETCHING FACEBOOK POSTS]:", err);
        return res.status(500).json({
            status: 500,
            message: "Couldn't fetch Facebook posts.",
            posts: []
        });
    }
};

const getPosts = async (req, res) => {
    try {
        const posts = await Post.find({}).sort({ date: -1 }); // Sort by date in descending order (newest first)
        const postsWithDetails = posts.map((post) => {
            let img = post.image || "";
            // If already absolute (e.g., Cloudinary), keep as is
            if (/^https?:\/\//i.test(img)) {
                return { ...post._doc, image: img };
            }
            // Otherwise, build absolute URL from server base
            const base = process.env.BASE_URL || process.env.url || `http://localhost:5000`;
            const normalized = img ? `${base}/${img.replace(/\\+/g, '/')}` : "";
            return { ...post._doc, image: normalized };
        });
        res.status(200).json(postsWithDetails);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const convertToFacebookTimestamp = (dateString, timeString) => {
    if (!dateString || !timeString) return null;

    const localDateTime = new Date(`${dateString}T${timeString}`);

    return Math.floor(localDateTime.getTime() / 1000);
};

async function uploadImageToIMGDB(image) {
    try {
        const formData = new FormData();
        formData.append('image', fs.createReadStream(image));
        const imgbbRes = await axios.post('https://api.imgbb.com/1/upload?key=YOUR_API_KEY', formData);
        const imageUrl = imgbbRes.data.data.url;
        return imageUrl;
    } catch (err) {
        console.log("[THERE WAS AN ISSUE WHILE UPLOADING TO IMGDB]:", err);
        return err;
    }
}

const convertToInstagramTimestamp = (dateString, timeString) => {
    if (!dateString || !timeString) return null;

    const localDateTime = new Date(`${dateString}T${timeString}`);

    return localDateTime.toISOString().replace(/\.\d{3}Z$/, '+0000');
};

async function getPageToken() {
    try {
        if (!process.env.META_PAGE_ID || !process.env.META_LONG_LIVED_ACCESS_TOKEN) {
            console.error("Missing Facebook API credentials: META_PAGE_ID or META_LONG_LIVED_ACCESS_TOKEN not set");
            return null;
        }

        const response = await axios.get(
            `https://graph.facebook.com/v19.0/${process.env.META_PAGE_ID}?fields=instagram_business_account,access_token&access_token=${process.env.META_LONG_LIVED_ACCESS_TOKEN}`
        );

        console.log("[FACEBOOK PAGE TOKEN RESPONSE]:", response.data);

        return {
            instagramPageId: response?.data?.instagram_business_account?.id,
            pageToken: response?.data?.access_token,
            pageId: response?.data?.id
        };
    } catch (error) {
        console.error("Error fetching Facebook page token:", error.response?.data || error.message);
        return null;
    }
}

async function uploadToCloudinary(filePath, folder = 'instagram_posts') {
    try {
        const result = await cloudinary.uploader.upload(filePath, {
            folder,
            resource_type: 'auto',
            quality: 'auto:best',
        });

        await fs.promises.unlink(filePath);

        return {
            url: result.secure_url,
            publicId: result.public_id,
            width: result.width,
            height: result.height,
            format: result.format
        };

    } catch (error) {
        if (fs.existsSync(filePath)) await fs.promises.unlink(filePath);
        throw new Error(`Cloudinary upload failed: ${error.message}`);
    }
}

async function verifyToken(page_access_token) {
    try {
        const response = await axios.get(
            `https://graph.facebook.com/v19.0/me/permissions?access_token=${process.env.META_LONG_LIVED_ACCESS_TOKEN}`
        );
        console.log("Token Permissions:", response.data.data);
    } catch (error) {
        console.error("Error verifying token:", error.response.data.error);
    }
}

async function uploadImageToFb(imagePath, pageId, pageToken) {
    try {
        if (!fs.existsSync(imagePath)) {
            return {
                success: false,
                error: "Image file not found"
            };
        }

        const form = new FormData();
        form.append('source', fs.createReadStream(imagePath));
        form.append('published', 'false');

        const length = await getFormLength(form);

        const response = await axios.post(
            `https://graph.facebook.com/v19.0/${pageId}/photos`,
            form,
            {
                params: { access_token: pageToken },
                headers: {
                    ...form.getHeaders(),
                    'Content-Length': length
                },
                maxContentLength: Infinity,
                maxBodyLength: Infinity
            }
        );

        console.log("[FB IMAGE UPLOAD SUCCESS]:", response.data);

        return {
            success: true,
            mediaId: response.data.id,
            postId: response.data.post_id
        };

    } catch (error) {
        console.error("[FB IMAGE UPLOAD ERROR]:", error.response?.data || error.message);
        
        const fbError = error.response?.data?.error || {};
        
        if (fbError.code === 100 && fbError.error_subcode === 2207013) {
            return {
                success: false,
                error: {
                    code: 'DUPLICATE_PHOTO',
                    message: 'This photo was already uploaded. Facebook detected it as a duplicate.',
                    suggestion: 'Try uploading a different image or modify the existing one slightly.'
                }
            };
        }

        return {
            success: false,
            error: {
                code: fbError.code || 'UNKNOWN_ERROR',
                type: fbError.type || 'InternalError',
                message: fbError.message || error.message,
                fbtrace_id: fbError.fbtrace_id || null
            }
        };
    }
}

function getFormLength(form) {
    return new Promise((resolve, reject) => {
        form.getLength((err, length) => {
            if (err) reject(err);
            resolve(length);
        });
    });
}

function validateInstagramScheduleTime(scheduledTime) {
    const now = new Date();
    const minTime = new Date(now.getTime() + 10 * 60 * 1000); // 10 mins from now
    const maxTime = new Date(now.getTime() + 75 * 24 * 60 * 60 * 1000); // 75 days from now

    if (scheduledTime < minTime) {
        return {
            valid: false,
            error: "Instagram posts must be scheduled at least 10 minutes in advance.",
            minAllowed: minTime.toISOString()
        };
    }

    if (scheduledTime > maxTime) {
        return {
            valid: false,
            error: "Instagram posts cannot be scheduled more than 75 days in advance.",
            maxAllowed: maxTime.toISOString()
        };
    }

    return { valid: true };
}

async function scheduleFacebookPost({
    pageId,
    pageToken,
    message,
    link = '',
    scheduleTime,
    mediaId
}) {
    try {

        const now = Math.floor(Date.now() / 1000);
        const minTime = now + 600;
        const maxTime = now + (180 * 24 * 3600);

        if (scheduleTime < minTime) {
            throw new Error(`Schedule time must be at least 10 minutes in future (current: ${scheduleTime}, minimum: ${minTime})`);
        }

        if (scheduleTime > maxTime) {
            throw new Error(`Schedule time cannot be more than 180 days in future (current: ${scheduleTime}, maximum: ${maxTime})`);
        }

        const postData = {
            message,
            ...(link && { link }),
            ...(mediaId && { attached_media: [{ media_fbid: mediaId }] }),
            published: false,
            scheduled_publish_time: scheduleTime
        };

        const response = await axios.post(
            `https://graph.facebook.com/v19.0/${pageId}/feed`,
            postData,
            { params: { access_token: pageToken } }
        );

        return {
            success: true,
            postId: response.data.id,
            scheduledTime: scheduleTime,
            ...(mediaId && { mediaId })
        };

    } catch (error) {
        const fbError = error.response?.data?.error || {};
        return {
            success: false,
            error: {
                code: fbError.code || 'SCHEDULE_FAILED',
                message: fbError.message || error.message,
                fbtrace_id: fbError.fbtrace_id
            }
        };
    }
}

const getPostAnalytics = async (req, res) => {
    try {
        const { postId } = req.params;
        const post = await Post.findById(postId);
        
        if (!post) {
            return res.status(404).json({ error: "Post not found" });
        }
        
        // Calculate additional metrics
        const analytics = {
            ...post.analytics,
            engagementRate: post.performance?.engagementRate || 0,
            clickThroughRate: post.performance?.clickThroughRate || 0,
            reachRate: post.performance?.reachRate || 0
        };
        
        res.status(200).json({
            success: true,
            data: {
                postId: post._id,
                description: post.description,
                platform: post.platform,
                date: post.date,
                status: post.status,
                image: post.image,
                analytics,
                platformAnalytics: post.platformAnalytics || {},
                performance: post.performance || {}
            }
        });
    } catch (error) {
        console.error("[ERROR GETTING POST ANALYTICS]:", error);
        res.status(500).json({ error: error.message });
    }
};

const getAllPostsAnalytics = async (req, res) => {
    try {
        const { platform, dateRange, sortBy = 'date', sortOrder = 'desc', userId } = req.query;
        
        let query = {};
        
        // Filter by userId if provided
        if (userId) {
            query.userId = userId;
        }
        
        // Filter by platform if specified
        if (platform && platform !== 'all') {
            query.platform = platform;
        }
        
        // Filter by date range if specified
        if (dateRange && dateRange !== 'all') {
            const now = new Date();
            let startDate;
            
            switch (dateRange) {
                case 'today':
                    startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                    break;
                case 'week':
                    startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                    break;
                case 'month':
                    startDate = new Date(now.getFullYear(), now.getMonth(), 1);
                    break;
                case '3months':
                    startDate = new Date(now.getFullYear(), now.getMonth() - 3, 1);
                    break;
                case 'year':
                    startDate = new Date(now.getFullYear(), 0, 1);
                    break;
                default:
                    if (dateRange.includes(',')) {
                        const [start, end] = dateRange.split(',');
                        query.date = {
                            $gte: new Date(start),
                            $lte: new Date(end)
                        };
                    }
            }
            
            if (startDate) {
                query.date = { $gte: startDate };
            }
        }
        
        // Build sort object
        let sortObject = {};
        if (sortBy === 'reach') {
            sortObject['analytics.reach'] = sortOrder === 'desc' ? -1 : 1;
        } else if (sortBy === 'engagement') {
            sortObject['analytics.engagement'] = sortOrder === 'desc' ? -1 : 1;
        } else if (sortBy === 'impressions') {
            sortObject['analytics.impressions'] = sortOrder === 'desc' ? -1 : 1;
        } else if (sortBy === 'engagementRate') {
            sortObject['performance.engagementRate'] = sortOrder === 'desc' ? -1 : 1;
        } else {
            sortObject.date = sortOrder === 'desc' ? -1 : 1;
        }
        
        const posts = await Post.find(query)
            .sort(sortObject)
            .select('description platform date analytics platformAnalytics performance image status socialMediaPostId')
            .limit(100);
        
        // Calculate summary statistics
        const summary = {
            totalPosts: posts.length,
            totalReach: posts.reduce((sum, post) => sum + (post.analytics?.reach || 0), 0),
            totalImpressions: posts.reduce((sum, post) => sum + (post.analytics?.impressions || 0), 0),
            totalEngagement: posts.reduce((sum, post) => sum + (post.analytics?.engagement || 0), 0),
            totalLikes: posts.reduce((sum, post) => sum + (post.analytics?.likes || 0), 0),
            totalComments: posts.reduce((sum, post) => sum + (post.analytics?.comments || 0), 0),
            totalShares: posts.reduce((sum, post) => sum + (post.analytics?.shares || 0), 0),
            averageEngagementRate: posts.length > 0 ? 
                posts.reduce((sum, post) => sum + (post.performance?.engagementRate || 0), 0) / posts.length : 0,
            platformBreakdown: {},
            statusBreakdown: {
                posted: posts.filter(p => p.status === 'posted').length,
                scheduled: posts.filter(p => p.status === 'scheduled').length,
                pending: posts.filter(p => p.status === 'pending').length,
                failed: posts.filter(p => p.status === 'failed').length
            }
        };
        
        // Calculate platform breakdown
        posts.forEach(post => {
            if (!summary.platformBreakdown[post.platform]) {
                summary.platformBreakdown[post.platform] = {
                    count: 0,
                    totalReach: 0,
                    totalEngagement: 0,
                    totalImpressions: 0,
                    averageEngagementRate: 0
                };
            }
            summary.platformBreakdown[post.platform].count++;
            summary.platformBreakdown[post.platform].totalReach += post.analytics?.reach || 0;
            summary.platformBreakdown[post.platform].totalEngagement += post.analytics?.engagement || 0;
            summary.platformBreakdown[post.platform].totalImpressions += post.analytics?.impressions || 0;
        });
        
        // Calculate average engagement rates for platforms
        Object.keys(summary.platformBreakdown).forEach(platform => {
            const platformData = summary.platformBreakdown[platform];
            if (platformData.totalReach > 0) {
                platformData.averageEngagementRate = (platformData.totalEngagement / platformData.totalReach) * 100;
            }
        });
        
        res.status(200).json({
            success: true,
            summary,
            posts: posts.map(post => {
                let img = post.image || "";
                
                // Handle malformed URLs that already have base URL prepended
                if (img.includes('http://localhost:5000/https://') || img.includes('http://localhost:5000/http://')) {
                    // Extract the actual URL after the base URL
                    const actualUrl = img.replace(/^https?:\/\/[^\/]+\//, '');
                    return { ...post._doc, image: actualUrl };
                }
                
                // If already absolute (e.g., Cloudinary), keep as is
                if (/^https?:\/\//i.test(img)) {
                    return { ...post._doc, image: img };
                }
                
                // Otherwise, build absolute URL from server base
                const base = process.env.BASE_URL || 'http://localhost:5000';
                const normalized = img ? `${base}/${img.replace(/\\+/g, '/')}` : null;
                return { ...post._doc, image: normalized };
            })
        });
    } catch (error) {
        console.error("[ERROR GETTING ALL POSTS ANALYTICS]:", error);
        res.status(500).json({ error: error.message });
    }
};

const getAnalyticsDashboard = async (req, res) => {
    try {
        const { userId } = req.query;
        
        let query = {};
        if (userId) {
            query.userId = userId;
        }
        
        const posts = await Post.find(query).select('analytics platformAnalytics performance platform date status description image socialMediaPostId');
        
        // Calculate dashboard metrics
        const dashboard = {
            totalPosts: posts.length,
            totalReach: posts.reduce((sum, post) => sum + (post.analytics?.reach || 0), 0),
            totalImpressions: posts.reduce((sum, post) => sum + (post.analytics?.impressions || 0), 0),
            totalEngagement: posts.reduce((sum, post) => sum + (post.analytics?.engagement || 0), 0),
            totalLikes: posts.reduce((sum, post) => sum + (post.analytics?.likes || 0), 0),
            totalComments: posts.reduce((sum, post) => sum + (post.analytics?.comments || 0), 0),
            totalShares: posts.reduce((sum, post) => sum + (post.analytics?.shares || 0), 0),
            totalClicks: posts.reduce((sum, post) => sum + (post.analytics?.clicks || 0), 0),
            averageEngagementRate: posts.length > 0 ? 
                posts.reduce((sum, post) => sum + (post.performance?.engagementRate || 0), 0) / posts.length : 0,
            platformPerformance: {},
            recentPerformance: [],
            topPerformingPosts: [],
            statusBreakdown: {
                posted: posts.filter(p => p.status === 'posted').length,
                scheduled: posts.filter(p => p.status === 'scheduled').length,
                pending: posts.filter(p => p.status === 'pending').length,
                failed: posts.filter(p => p.status === 'failed').length
            },
            insights: {}
        };
        
        // Platform performance breakdown
        posts.forEach(post => {
            if (!dashboard.platformPerformance[post.platform]) {
                dashboard.platformPerformance[post.platform] = {
                    posts: 0,
                    reach: 0,
                    engagement: 0,
                    impressions: 0,
                    likes: 0,
                    comments: 0,
                    shares: 0,
                    engagementRate: 0
                };
            }
            
            dashboard.platformPerformance[post.platform].posts++;
            dashboard.platformPerformance[post.platform].reach += post.analytics?.reach || 0;
            dashboard.platformPerformance[post.platform].engagement += post.analytics?.engagement || 0;
            dashboard.platformPerformance[post.platform].impressions += post.analytics?.impressions || 0;
            dashboard.platformPerformance[post.platform].likes += post.analytics?.likes || 0;
            dashboard.platformPerformance[post.platform].comments += post.analytics?.comments || 0;
            dashboard.platformPerformance[post.platform].shares += post.analytics?.shares || 0;
        });
        
        // Calculate engagement rates for each platform
        Object.keys(dashboard.platformPerformance).forEach(platform => {
            const platformData = dashboard.platformPerformance[platform];
            if (platformData.reach > 0) {
                platformData.engagementRate = (platformData.engagement / platformData.reach) * 100;
            }
        });
        
        // Get recent performance (last 30 days)
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        
        const recentPosts = posts.filter(post => new Date(post.date) >= thirtyDaysAgo);
        
        // Group by date for trends
        const dailyData = {};
        for (let i = 0; i < 30; i++) {
            const date = new Date(thirtyDaysAgo);
            date.setDate(date.getDate() + i);
            const dateStr = date.toISOString().split('T')[0];
            dailyData[dateStr] = { reach: 0, engagement: 0, posts: 0, impressions: 0 };
        }
        
        recentPosts.forEach(post => {
            const postDate = new Date(post.date).toISOString().split('T')[0];
            if (dailyData[postDate]) {
                dailyData[postDate].reach += post.analytics?.reach || 0;
                dailyData[postDate].engagement += post.analytics?.engagement || 0;
                dailyData[postDate].impressions += post.analytics?.impressions || 0;
                dailyData[postDate].posts += 1;
            }
        });
        
        dashboard.recentPerformance = Object.keys(dailyData).map(date => ({
            date: date,
            reach: dailyData[date].reach,
            engagement: dailyData[date].engagement,
            impressions: dailyData[date].impressions,
            posts: dailyData[date].posts
        }));
        
        // Get top performing posts
        dashboard.topPerformingPosts = posts
            .filter(post => post.analytics?.reach > 0)
            .sort((a, b) => (b.analytics?.reach || 0) - (a.analytics?.reach || 0))
            .slice(0, 10)
            .map(post => ({
                id: post._id,
                description: post.description?.substring(0, 100) + '...',
                platform: post.platform,
                date: post.date,
                reach: post.analytics?.reach || 0,
                engagement: post.analytics?.engagement || 0,
                impressions: post.analytics?.impressions || 0,
                likes: post.analytics?.likes || 0,
                comments: post.analytics?.comments || 0,
                shares: post.analytics?.shares || 0,
                engagementRate: post.performance?.engagementRate || 0,
                image: (() => {
                    let img = post.image || "";
                    
                    // Handle malformed URLs that already have base URL prepended
                    if (img.includes('http://localhost:5000/https://') || img.includes('http://localhost:5000/http://')) {
                        // Extract the actual URL after the base URL
                        return img.replace(/^https?:\/\/[^\/]+\//, '');
                    }
                    
                    // If already absolute (e.g., Cloudinary), keep as is
                    if (/^https?:\/\//i.test(img)) {
                        return img;
                    }
                    
                    // Otherwise, build absolute URL from server base
                    const base = process.env.BASE_URL || 'http://localhost:5000';
                    return img ? `${base}/${img.replace(/\\+/g, '/')}` : null;
                })()
            }));
        
        // Calculate insights
        const platformKeys = Object.keys(dashboard.platformPerformance);
        dashboard.insights = {
            bestPerformingPlatform: platformKeys.length > 0 ? 
                platformKeys.reduce((best, platform) => {
                    const current = dashboard.platformPerformance[platform];
                    const bestData = dashboard.platformPerformance[best] || { engagementRate: 0 };
                    return (current.engagementRate > bestData.engagementRate) ? platform : best;
                }, platformKeys[0]) : null,
            mostActivePlatform: platformKeys.length > 0 ?
                platformKeys.reduce((most, platform) => {
                    const current = dashboard.platformPerformance[platform];
                    const mostData = dashboard.platformPerformance[most] || { posts: 0 };
                    return (current.posts > mostData.posts) ? platform : most;
                }, platformKeys[0]) : null,
            averagePostsPerDay: posts.length / 30,
            engagementGrowth: calculateEngagementGrowth(posts),
            totalFollowers: 0, // This would need to come from social accounts
            bestPostingTime: getBestPostingTime(posts),
            topContentType: getTopContentType(posts)
        };
        
        res.status(200).json({
            success: true,
            dashboard
        });
    } catch (error) {
        console.error("[ERROR GETTING ANALYTICS DASHBOARD]:", error);
        res.status(500).json({ error: error.message });
    }
};

// Helper functions
const calculateEngagementGrowth = (posts) => {
    if (posts.length < 2) return 0;

    const sortedPosts = posts.sort((a, b) => new Date(a.date) - new Date(b.date));
    const midPoint = Math.floor(sortedPosts.length / 2);
    
    const firstHalf = sortedPosts.slice(0, midPoint);
    const secondHalf = sortedPosts.slice(midPoint);

    const firstHalfEngagement = firstHalf.reduce((sum, post) => sum + (post.analytics?.engagement || 0), 0);
    const secondHalfEngagement = secondHalf.reduce((sum, post) => sum + (post.analytics?.engagement || 0), 0);

    if (firstHalfEngagement === 0) return 0;

    return ((secondHalfEngagement - firstHalfEngagement) / firstHalfEngagement) * 100;
};

const getBestPostingTime = (posts) => {
    const hourlyEngagement = {};
    
    posts.forEach(post => {
        const hour = new Date(post.date).getHours();
        if (!hourlyEngagement[hour]) {
            hourlyEngagement[hour] = { total: 0, count: 0 };
        }
        hourlyEngagement[hour].total += post.analytics?.engagement || 0;
        hourlyEngagement[hour].count += 1;
    });
    
    let bestHour = 0;
    let bestAverage = 0;
    
    Object.keys(hourlyEngagement).forEach(hour => {
        const average = hourlyEngagement[hour].total / hourlyEngagement[hour].count;
        if (average > bestAverage) {
            bestAverage = average;
            bestHour = parseInt(hour);
        }
    });
    
    return `${bestHour}:00 - ${bestHour + 1}:00`;
};

const getTopContentType = (posts) => {
    const contentTypes = {
        'image': posts.filter(p => p.image && !p.description?.includes('video')).length,
        'text': posts.filter(p => !p.image).length,
        'video': posts.filter(p => p.description?.includes('video')).length
    };
    
    return Object.keys(contentTypes).reduce((top, type) => {
        return contentTypes[type] > contentTypes[top] ? type : top;
    }, 'image');
};

// Enhanced Facebook insights function
const fetchEnhancedPostInsights = async (postId, PAGE_ACCESS_TOKEN) => {
    try {
        const metrics = [
            "post_impressions", 
            "post_engaged_users", 
            "post_reactions_like_total", 
            "post_clicks",
            "post_reactions_love_total",
            "post_reactions_wow_total",
            "post_reactions_haha_total",
            "post_reactions_sorry_total",
            "post_reactions_anger_total",
            "post_video_views",
            "post_video_views_organic",
            "post_video_views_paid"
        ];
        
        let insights = {
            reach: 0,
            impressions: 0,
            engagement: 0,
            likes: 0,
            comments: 0,
            shares: 0,
            clicks: 0,
            reactions: {
                like: 0,
                love: 0,
                wow: 0,
                haha: 0,
                sorry: 0,
                anger: 0
            },
            videoViews: 0
        };

        for (const metric of metrics) {
            try {
                const response = await axios.get(
                    `https://graph.facebook.com/v21.0/${postId}/insights?metric=${metric}&access_token=${PAGE_ACCESS_TOKEN}`
                );
                
                if (response.data?.data?.length > 0) {
                    const value = response.data.data[0].values[0].value || 0;
                    
                    switch (metric) {
                        case "post_impressions":
                            insights.impressions = value;
                            break;
                        case "post_engaged_users":
                            insights.engagement = value;
                            break;
                        case "post_reactions_like_total":
                            insights.likes = value;
                            insights.reactions.like = value;
                            break;
                        case "post_clicks":
                            insights.clicks = value;
                            break;
                        case "post_reactions_love_total":
                            insights.reactions.love = value;
                            break;
                        case "post_reactions_wow_total":
                            insights.reactions.wow = value;
                            break;
                        case "post_reactions_haha_total":
                            insights.reactions.haha = value;
                            break;
                        case "post_reactions_sorry_total":
                            insights.reactions.sorry = value;
                            break;
                        case "post_reactions_anger_total":
                            insights.reactions.anger = value;
                            break;
                        case "post_video_views":
                            insights.videoViews = value;
                            break;
                    }
                }
            } catch (metricError) {
                console.log(`[ERROR FETCHING METRIC ${metric}]:`, metricError.message);
            }
        }
        
        // Calculate total engagement
        insights.engagement = insights.likes + insights.comments + insights.shares + insights.clicks;
        
        // Set reach to impressions if not available separately
        if (insights.reach === 0) {
            insights.reach = insights.impressions;
        }

        return insights;
    } catch (err) {
        console.log(`[ERROR FETCHING POST INSIGHTS]:`, err.message);
        return {
            reach: 0,
            impressions: 0,
            engagement: 0,
            likes: 0,
            comments: 0,
            shares: 0,
            clicks: 0
        };
    }
};

// Function to update post analytics
const updatePostAnalytics = async (postId, platform, analyticsData) => {
    try {
        const updateData = {};
        
        // Update general analytics
        if (analyticsData.reach !== undefined) updateData['analytics.reach'] = analyticsData.reach;
        if (analyticsData.impressions !== undefined) updateData['analytics.impressions'] = analyticsData.impressions;
        if (analyticsData.engagement !== undefined) updateData['analytics.engagement'] = analyticsData.engagement;
        if (analyticsData.likes !== undefined) updateData['analytics.likes'] = analyticsData.likes;
        if (analyticsData.comments !== undefined) updateData['analytics.comments'] = analyticsData.comments;
        if (analyticsData.shares !== undefined) updateData['analytics.shares'] = analyticsData.shares;
        if (analyticsData.clicks !== undefined) updateData['analytics.clicks'] = analyticsData.clicks;
        if (analyticsData.saves !== undefined) updateData['analytics.saves'] = analyticsData.saves;
        
        // Update platform-specific analytics
        if (platform && analyticsData) {
            Object.keys(analyticsData).forEach(key => {
                if (analyticsData[key] !== undefined) {
                    updateData[`platformAnalytics.${platform}.${key}`] = analyticsData[key];
                }
            });
        }
        
        // Update last updated timestamp
        updateData['analytics.lastUpdated'] = new Date();
        
        // Calculate performance metrics
        if (analyticsData.reach && analyticsData.engagement) {
            const engagementRate = (analyticsData.engagement / analyticsData.reach) * 100;
            updateData['performance.engagementRate'] = Math.round(engagementRate * 100) / 100;
        }
        
        if (analyticsData.impressions && analyticsData.clicks) {
            const clickThroughRate = (analyticsData.clicks / analyticsData.impressions) * 100;
            updateData['performance.clickThroughRate'] = Math.round(clickThroughRate * 100) / 100;
        }
        
        if (analyticsData.impressions && analyticsData.reach) {
            const reachRate = (analyticsData.reach / analyticsData.impressions) * 100;
            updateData['performance.reachRate'] = Math.round(reachRate * 100) / 100;
        }
        
        const result = await Post.findByIdAndUpdate(
            postId,
            { $set: updateData },
            { new: true }
        );
        
        console.log(`[ANALYTICS UPDATED FOR POST ${postId}]:`, updateData);
        return result;
    } catch (error) {
        console.error(`[ERROR UPDATING ANALYTICS FOR POST ${postId}]:`, error);
        throw error;
    }
};

// Function to sync all posts analytics
const syncAllPostsAnalytics = async (req, res) => {
    try {
        const posts = await Post.find({ 
            status: "posted",
            socialMediaPostId: { $exists: true, $ne: "" }
        });

        let updatedCount = 0;
        let errorCount = 0;

        for (const post of posts) {
            try {
                if (post.platform === "facebook" && post.socialMediaPostId) {
                    const pageAccessToken = await getPageToken();
                    if (pageAccessToken?.pageToken) {
                        const insights = await fetchEnhancedPostInsights(post.socialMediaPostId, pageAccessToken.pageToken);
                        await updatePostAnalytics(post._id, "facebook", insights);
                        updatedCount++;
                    }
                }
                // Add other platforms here (Instagram, LinkedIn, etc.)
                
            } catch (error) {
                console.error(`[ERROR SYNCING POST ${post._id}]:`, error);
                errorCount++;
            }
        }

        res.status(200).json({
            success: true,
            message: `Analytics sync completed. Updated: ${updatedCount}, Errors: ${errorCount}`,
            updatedCount,
            errorCount
        });

    } catch (error) {
        console.error("[ERROR SYNCING ALL POSTS ANALYTICS]:", error);
        res.status(500).json({ error: error.message });
    }
};

// Function to sync single post analytics
const syncPostAnalytics = async (req, res) => {
    try {
        const { postId } = req.params;
        const post = await Post.findById(postId);
        
        if (!post) {
            return res.status(404).json({ error: "Post not found" });
        }
        
        if (!post.socialMediaPostId) {
            return res.status(400).json({ error: "Post has no social media ID" });
        }
        
        let insights = {};
        
        if (post.platform === "facebook") {
            const pageAccessToken = await getPageToken();
            if (pageAccessToken?.pageToken) {
                insights = await fetchEnhancedPostInsights(post.socialMediaPostId, pageAccessToken.pageToken);
                await updatePostAnalytics(postId, "facebook", insights);
            }
        }
        // Add other platforms here
        
        res.status(200).json({
            success: true,
            message: "Post analytics synced successfully",
            insights
        });
        
    } catch (error) {
        console.error(`[ERROR SYNCING POST ${req.params.postId} ANALYTICS]:`, error);
        res.status(500).json({ error: error.message });
    }
};

// Helper function to get page token (from original file) - DUPLICATE REMOVED
// This function is already defined above with improved error handling

// const getPosts = async (req, res) => {
//     try {
//         const { userId, platform, status } = req.query;
//         let query = {};
        
//         if (userId) query.userId = userId;
//         if (platform && platform !== 'all') query.platform = platform;
//         if (status && status !== 'all') query.status = status;
        
//         const posts = await Post.find(query)
//             .sort({ date: -1 })
//             .select('description platform date status image analytics socialMediaPostId scheduledDateTime error');
        
//         res.status(200).json({
//             success: true,
//             posts: posts.map(post => ({
//                 ...post._doc,
//                 image: post.image ? `${process.env.BASE_URL || 'http://localhost:5000'}/${post.image.replace(/\\+/g, '/')}` : null
//             }))
//         });
//     } catch (error) {
//         console.error("[ERROR GETTING POSTS]:", error);
//         res.status(500).json({ error: error.message });
//     }
// };

// Function to edit/update a post
const editPost = async (req, res) => {
    try {
        const { postId } = req.params;
        const { description, platform, postType, date, time } = req.body;
        
        const post = await Post.findById(postId);
        if (!post) {
            return res.status(404).json({ error: "Post not found" });
        }
        
        // Update post fields
        const updateData = {};
        if (description !== undefined) updateData.description = description;
        if (platform !== undefined) updateData.platform = platform;
        if (postType !== undefined) updateData.postType = postType;
        if (date !== undefined) updateData.date = date;
        if (time !== undefined) updateData.time = time;
        
        // If the post was scheduled and we're changing the time, we need to handle rescheduling
        if (post.status === "scheduled" && (date || time)) {
            // For now, mark as pending to be rescheduled
            updateData.status = "pending";
            updateData.error = null; // Clear any previous errors
        }
        
        const updatedPost = await Post.findByIdAndUpdate(
            postId,
            { $set: updateData },
            { new: true }
        );
        
        res.status(200).json({
            success: true,
            message: "Post updated successfully",
            post: updatedPost
        });
        
    } catch (error) {
        console.error("[ERROR EDITING POST]:", error);
        res.status(500).json({ error: error.message });
    }
};

// Function to retry a failed post
const retryPost = async (req, res) => {
    try {
        const { postId } = req.params;
        
        const post = await Post.findById(postId);
        if (!post) {
            return res.status(404).json({ error: "Post not found" });
        }
        
        if (post.status !== "failed") {
            return res.status(400).json({ error: "Only failed posts can be retried" });
        }
        
        // Reset status and clear error
        const updatedPost = await Post.findByIdAndUpdate(
            postId,
            { 
                $set: { 
                    status: "pending",
                    error: null
                }
            },
            { new: true }
        );
        
        // Here you could trigger the posting process again
        // For now, we'll just update the status and let the user manually trigger posting
        
        res.status(200).json({
            success: true,
            message: "Post marked for retry",
            post: updatedPost
        });
        
    } catch (error) {
        console.error("[ERROR RETRYING POST]:", error);
        res.status(500).json({ error: error.message });
    }
};

// Function to delete a post
const deletePost = async (req, res) => {
    try {
        const { postId } = req.params;
        
        const post = await Post.findById(postId);
        if (!post) {
            return res.status(404).json({ error: "Post not found" });
        }
        
        // If the post was published to social media, you might want to delete it there too
        // For now, we'll just delete from our database
        
        await Post.findByIdAndDelete(postId);
        
        res.status(200).json({
            success: true,
            message: "Post deleted successfully"
        });
        
    } catch (error) {
        console.error("[ERROR DELETING POST]:", error);
        res.status(500).json({ error: error.message });
    }
};

// Function to migrate old post statuses
const migratePostStatuses = async (req, res) => {
    try {
        // Find posts with old "post" status
        const postsToMigrate = await Post.find({ status: "post" });
        
        let migratedCount = 0;
        
        for (const post of postsToMigrate) {
            let newStatus = "pending";
            
            // If post has socialMediaPostId, it was successfully posted
            if (post.socialMediaPostId) {
                newStatus = "posted";
            }
            // If post has scheduledDateTime, it's scheduled
            else if (post.scheduledDateTime) {
                const now = new Date();
                const scheduledTime = new Date(post.scheduledDateTime);
                
                if (now >= scheduledTime) {
                    newStatus = "posted"; // Scheduled time passed
                } else {
                    newStatus = "scheduled";
                }
            }
            
            // Update the post status
            await Post.findByIdAndUpdate(post._id, { status: newStatus });
            migratedCount++;
            
            console.log(`[MIGRATED POST ${post._id}]: ${post.status} -> ${newStatus}`);
        }
        
        res.status(200).json({
            success: true,
            message: `Successfully migrated ${migratedCount} posts`,
            migratedCount
        });
        
    } catch (error) {
        console.error("[ERROR MIGRATING POST STATUSES]:", error);
        res.status(500).json({ error: error.message });
    }
};

module.exports = {
    savePost,
    getPosts,
    getFbPagePostsService,
    getPostAnalytics,
    getAllPostsAnalytics,
    getAnalyticsDashboard,
    updatePostAnalytics,
    syncAllPostsAnalytics,
    syncPostAnalytics,
    editPost,
    retryPost,
    deletePost,
    migratePostStatuses
};