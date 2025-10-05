const express = require("express");
const router = express.Router();
const { 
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
} = require("../controllers/postController");

router.post("/save-post", savePost);
router.get("/posts", getPosts);
router.get("/fetch-fb-posts-insights", getFbPagePostsService);

// Post management routes
router.put("/posts/:postId", editPost);
router.post("/posts/:postId/retry", retryPost);
router.delete("/posts/:postId", deletePost);

// New Analytics Routes
router.get("/analytics/post/:postId", getPostAnalytics);
router.get("/analytics/posts", getAllPostsAnalytics);
router.get("/analytics/dashboard", getAnalyticsDashboard);
router.put("/analytics/post/:postId", updatePostAnalytics);

// Analytics Sync Routes
router.post("/analytics/sync/all", syncAllPostsAnalytics);
router.post("/analytics/sync/post/:postId", syncPostAnalytics);

// Migration Route
router.post("/posts/migrate-statuses", migratePostStatuses);

module.exports = router;