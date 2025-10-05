const SocialAccount = require("../models/SocialAccountModel");
const Post = require("../models/PostModel");
const axios = require("axios");

// Get comprehensive dashboard data from all platforms
const getMultiPlatformDashboard = async (req, res) => {
    try {
        const { userId } = req.query;

        if (!userId) {
            return res.status(400).json({ error: "User ID is required" });
        }

        // Get user's active social accounts
        const accounts = await SocialAccount.find({ 
            userId: userId, 
            isActive: true 
        });

        // Get posts from all platforms for this user
        const posts = await Post.find({ userId }).sort({ date: -1 });

        // Initialize dashboard data
        const dashboard = {
            totalAccounts: accounts.length,
            totalPosts: posts.length,
            totalReach: 0,
            totalImpressions: 0,
            totalEngagement: 0,
            totalLikes: 0,
            totalComments: 0,
            totalShares: 0,
            totalClicks: 0,
            averageEngagementRate: 0,
            platformBreakdown: {},
            recentPosts: [],
            topPerformingPosts: [],
            accountStatus: [],
            insights: {},
            performanceTrends: [],
            statusBreakdown: {
                posted: 0,
                scheduled: 0,
                pending: 0,
                failed: 0
            }
        };

        // If no accounts, return empty dashboard
        if (accounts.length === 0) {
            return res.status(200).json({
                success: true,
                dashboard
            });
        }

        // Process platform breakdown - initialize from accounts
        accounts.forEach(account => {
            if (!dashboard.platformBreakdown[account.platform]) {
                dashboard.platformBreakdown[account.platform] = {
                    accounts: 0,
                    posts: 0,
                    reach: 0,
                    impressions: 0,
                    engagement: 0,
                    likes: 0,
                    comments: 0,
                    shares: 0,
                    clicks: 0,
                    engagementRate: 0,
                    followers: 0
                };
            }
            dashboard.platformBreakdown[account.platform].accounts++;
            dashboard.platformBreakdown[account.platform].followers += account.followers || 0;
        });

        // Process posts data
        posts.forEach(post => {
            // Initialize platform if not exists (in case account was deleted)
            if (!dashboard.platformBreakdown[post.platform]) {
                dashboard.platformBreakdown[post.platform] = {
                    accounts: 0,
                    posts: 0,
                    reach: 0,
                    impressions: 0,
                    engagement: 0,
                    likes: 0,
                    comments: 0,
                    shares: 0,
                    clicks: 0,
                    engagementRate: 0,
                    followers: 0
                };
            }

            // Update platform metrics
            dashboard.platformBreakdown[post.platform].posts++;
            dashboard.platformBreakdown[post.platform].reach += post.analytics?.reach || 0;
            dashboard.platformBreakdown[post.platform].impressions += post.analytics?.impressions || 0;
            dashboard.platformBreakdown[post.platform].engagement += post.analytics?.engagement || 0;
            dashboard.platformBreakdown[post.platform].likes += post.analytics?.likes || 0;
            dashboard.platformBreakdown[post.platform].comments += post.analytics?.comments || 0;
            dashboard.platformBreakdown[post.platform].shares += post.analytics?.shares || 0;
            dashboard.platformBreakdown[post.platform].clicks += post.analytics?.clicks || 0;

            // Aggregate totals
            dashboard.totalReach += post.analytics?.reach || 0;
            dashboard.totalImpressions += post.analytics?.impressions || 0;
            dashboard.totalEngagement += post.analytics?.engagement || 0;
            dashboard.totalLikes += post.analytics?.likes || 0;
            dashboard.totalComments += post.analytics?.comments || 0;
            dashboard.totalShares += post.analytics?.shares || 0;
            dashboard.totalClicks += post.analytics?.clicks || 0;

            // Update status breakdown
            if (post.status) {
                dashboard.statusBreakdown[post.status] = (dashboard.statusBreakdown[post.status] || 0) + 1;
            }
        });

        // Calculate engagement rates for each platform
        Object.keys(dashboard.platformBreakdown).forEach(platform => {
            const platformData = dashboard.platformBreakdown[platform];
            if (platformData.reach > 0) {
                platformData.engagementRate = (platformData.engagement / platformData.reach) * 100;
            }
        });

        // Calculate overall engagement rate
        if (dashboard.totalReach > 0) {
            dashboard.averageEngagementRate = (dashboard.totalEngagement / dashboard.totalReach) * 100;
        }

        // Get recent posts (last 30 days)
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        
        const recentPosts = posts.filter(post => new Date(post.date) >= thirtyDaysAgo);
        dashboard.recentPosts = recentPosts.slice(0, 10).map(post => ({
            id: post._id,
            description: post.description?.substring(0, 100) + (post.description?.length > 100 ? '...' : ''),
            platform: post.platform,
            date: post.date,
            status: post.status,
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

        // Get top performing posts
        dashboard.topPerformingPosts = posts
            .filter(post => post.analytics?.reach > 0)
            .sort((a, b) => (b.analytics?.reach || 0) - (a.analytics?.reach || 0))
            .slice(0, 10)
            .map(post => ({
                id: post._id,
                description: post.description?.substring(0, 100) + (post.description?.length > 100 ? '...' : ''),
                platform: post.platform,
                date: post.date,
                status: post.status,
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

        // Account status and health
        dashboard.accountStatus = accounts.map(account => ({
            id: account._id,
            platform: account.platform,
            accountName: account.accountName || account.username || 'Unknown',
            accountType: account.accountType || 'personal',
            isActive: account.isActive,
            isVerified: account.isVerified || false,
            followers: account.followers || 0,
            lastSync: account.lastSync,
            profilePicture: account.profilePicture || null,
            connectionStatus: account.accessToken ? 'connected' : 'disconnected'
        }));

        // Performance trends (last 30 days)
        const dailyData = {};
        for (let i = 0; i < 30; i++) {
            const date = new Date(thirtyDaysAgo);
            date.setDate(date.getDate() + i);
            const dateStr = date.toISOString().split('T')[0];
            dailyData[dateStr] = { reach: 0, engagement: 0, posts: 0, impressions: 0 };
        }

        posts.forEach(post => {
            const postDate = new Date(post.date).toISOString().split('T')[0];
            if (dailyData[postDate]) {
                dailyData[postDate].reach += post.analytics?.reach || 0;
                dailyData[postDate].engagement += post.analytics?.engagement || 0;
                dailyData[postDate].impressions += post.analytics?.impressions || 0;
                dailyData[postDate].posts += 1;
            }
        });

        dashboard.performanceTrends = Object.keys(dailyData).map(date => ({
            date: date,
            reach: dailyData[date].reach,
            engagement: dailyData[date].engagement,
            impressions: dailyData[date].impressions,
            posts: dailyData[date].posts
        }));

        // Platform-specific insights
        const platformKeys = Object.keys(dashboard.platformBreakdown);
        dashboard.insights = {
            bestPerformingPlatform: platformKeys.length > 0 ? 
                platformKeys.reduce((best, platform) => {
                    const current = dashboard.platformBreakdown[platform];
                    const bestData = dashboard.platformBreakdown[best] || { engagementRate: 0 };
                    return (current.engagementRate > bestData.engagementRate) ? platform : best;
                }, platformKeys[0]) : null,
            mostActivePlatform: platformKeys.length > 0 ?
                platformKeys.reduce((most, platform) => {
                    const current = dashboard.platformBreakdown[platform];
                    const mostData = dashboard.platformBreakdown[most] || { posts: 0 };
                    return (current.posts > mostData.posts) ? platform : most;
                }, platformKeys[0]) : null,
            totalFollowers: accounts.reduce((sum, account) => sum + (account.followers || 0), 0),
            averagePostsPerDay: posts.length / 30,
            engagementGrowth: calculateEngagementGrowth(posts),
            bestPostingTime: getBestPostingTime(posts),
            topContentType: getTopContentType(posts),
            platformCount: platformKeys.length,
            activeAccountsCount: accounts.filter(acc => acc.isActive).length
        };

        res.status(200).json({
            success: true,
            dashboard
        });

    } catch (error) {
        console.error("[ERROR FETCHING MULTI-PLATFORM DASHBOARD]:", error);
        res.status(500).json({ error: error.message });
    }
};

// Get platform-specific insights
const getPlatformInsights = async (req, res) => {
    try {
        const { userId, platform } = req.query;

        if (!userId || !platform) {
            return res.status(400).json({ error: "User ID and platform are required" });
        }

        // Get platform-specific accounts
        const accounts = await SocialAccount.find({ 
            userId: userId, 
            platform: platform,
            isActive: true 
        });

        // Get platform-specific posts
        const posts = await Post.find({ 
            userId: userId, 
            platform: platform 
        }).sort({ date: -1 });

        const insights = {
            platform: platform,
            accounts: accounts.map(account => ({
                id: account._id,
                accountName: account.accountName || account.username || 'Unknown',
                accountType: account.accountType || 'personal',
                followers: account.followers || 0,
                isVerified: account.isVerified || false,
                isActive: account.isActive,
                profilePicture: account.profilePicture,
                lastSync: account.lastSync
            })),
            posts: posts.slice(0, 50).map(post => ({
                id: post._id,
                description: post.description?.substring(0, 100) + (post.description?.length > 100 ? '...' : ''),
                date: post.date,
                status: post.status,
                reach: post.analytics?.reach || 0,
                engagement: post.analytics?.engagement || 0,
                impressions: post.analytics?.impressions || 0,
                engagementRate: post.performance?.engagementRate || 0,
                likes: post.analytics?.likes || 0,
                comments: post.analytics?.comments || 0,
                shares: post.analytics?.shares || 0,
                clicks: post.analytics?.clicks || 0,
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
            })),
            totalPosts: posts.length,
            totalReach: posts.reduce((sum, post) => sum + (post.analytics?.reach || 0), 0),
            totalEngagement: posts.reduce((sum, post) => sum + (post.analytics?.engagement || 0), 0),
            totalImpressions: posts.reduce((sum, post) => sum + (post.analytics?.impressions || 0), 0),
            totalLikes: posts.reduce((sum, post) => sum + (post.analytics?.likes || 0), 0),
            totalComments: posts.reduce((sum, post) => sum + (post.analytics?.comments || 0), 0),
            totalShares: posts.reduce((sum, post) => sum + (post.analytics?.shares || 0), 0),
            totalClicks: posts.reduce((sum, post) => sum + (post.analytics?.clicks || 0), 0),
            totalFollowers: accounts.reduce((sum, account) => sum + (account.followers || 0), 0),
            engagementRate: 0,
            statusBreakdown: {
                posted: posts.filter(p => p.status === 'posted').length,
                scheduled: posts.filter(p => p.status === 'scheduled').length,
                pending: posts.filter(p => p.status === 'pending').length,
                failed: posts.filter(p => p.status === 'failed').length
            }
        };

        if (insights.totalReach > 0) {
            insights.engagementRate = (insights.totalEngagement / insights.totalReach) * 100;
        }

        // Get performance trends for this platform (last 30 days)
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        
        const recentPosts = posts.filter(post => new Date(post.date) >= thirtyDaysAgo);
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

        insights.performanceTrends = Object.keys(dailyData).map(date => ({
            date: date,
            reach: dailyData[date].reach,
            engagement: dailyData[date].engagement,
            impressions: dailyData[date].impressions,
            posts: dailyData[date].posts
        }));

        res.status(200).json({
            success: true,
            insights
        });

    } catch (error) {
        console.error("[ERROR FETCHING PLATFORM INSIGHTS]:", error);
        res.status(500).json({ error: error.message });
    }
};

// Get account-specific insights
const getAccountInsights = async (req, res) => {
    try {
        const { accountId } = req.params;

        if (!accountId) {
            return res.status(400).json({ error: "Account ID is required" });
        }

        // Get account details
        const account = await SocialAccount.findById(accountId);
        if (!account) {
            return res.status(404).json({ error: "Account not found" });
        }

        // Get account posts (using userId and platform since accountId might not be stored in posts)
        const posts = await Post.find({ 
            userId: account.userId,
            platform: account.platform
        }).sort({ date: -1 });

        const insights = {
            account: {
                id: account._id,
                platform: account.platform,
                accountName: account.accountName || account.username || 'Unknown',
                accountType: account.accountType || 'personal',
                followers: account.followers || 0,
                isVerified: account.isVerified || false,
                isActive: account.isActive,
                profilePicture: account.profilePicture,
                lastSync: account.lastSync,
                connectionStatus: account.accessToken ? 'connected' : 'disconnected'
            },
            posts: posts.slice(0, 50).map(post => ({
                id: post._id,
                description: post.description?.substring(0, 100) + (post.description?.length > 100 ? '...' : ''),
                date: post.date,
                status: post.status,
                reach: post.analytics?.reach || 0,
                engagement: post.analytics?.engagement || 0,
                impressions: post.analytics?.impressions || 0,
                engagementRate: post.performance?.engagementRate || 0,
                likes: post.analytics?.likes || 0,
                comments: post.analytics?.comments || 0,
                shares: post.analytics?.shares || 0,
                clicks: post.analytics?.clicks || 0,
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
            })),
            totalPosts: posts.length,
            totalReach: posts.reduce((sum, post) => sum + (post.analytics?.reach || 0), 0),
            totalEngagement: posts.reduce((sum, post) => sum + (post.analytics?.engagement || 0), 0),
            totalImpressions: posts.reduce((sum, post) => sum + (post.analytics?.impressions || 0), 0),
            averageEngagementRate: 0,
            bestPerformingPost: null,
            recentPerformance: [],
            statusBreakdown: {
                posted: posts.filter(p => p.status === 'posted').length,
                scheduled: posts.filter(p => p.status === 'scheduled').length,
                pending: posts.filter(p => p.status === 'pending').length,
                failed: posts.filter(p => p.status === 'failed').length
            }
        };

        if (insights.totalReach > 0) {
            insights.averageEngagementRate = (insights.totalEngagement / insights.totalReach) * 100;
        }

        // Find best performing post
        if (posts.length > 0) {
            const bestPost = posts
                .filter(post => post.analytics?.reach > 0)
                .sort((a, b) => (b.analytics?.reach || 0) - (a.analytics?.reach || 0))[0];
            
            if (bestPost) {
                insights.bestPerformingPost = {
                    id: bestPost._id,
                    description: bestPost.description?.substring(0, 100) + (bestPost.description?.length > 100 ? '...' : ''),
                    date: bestPost.date,
                    reach: bestPost.analytics?.reach || 0,
                    engagement: bestPost.analytics?.engagement || 0,
                    engagementRate: bestPost.performance?.engagementRate || 0,
                    image: (() => {
                        let img = bestPost.image || "";
                        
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
                };
            }
        }

        // Recent performance (last 7 days)
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        
        const recentPosts = posts.filter(post => new Date(post.date) >= sevenDaysAgo);
        insights.recentPerformance = recentPosts.map(post => ({
            date: post.date,
            reach: post.analytics?.reach || 0,
            engagement: post.analytics?.engagement || 0,
            impressions: post.analytics?.impressions || 0
        }));

        res.status(200).json({
            success: true,
            insights
        });

    } catch (error) {
        console.error("[ERROR FETCHING ACCOUNT INSIGHTS]:", error);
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

// Sync insights from social media platforms
const syncPlatformInsights = async (req, res) => {
    try {
        const { userId } = req.body;

        if (!userId) {
            return res.status(400).json({ error: "User ID is required" });
        }

        // Get user's active accounts
        const accounts = await SocialAccount.find({ 
            userId: userId, 
            isActive: true 
        });

        if (accounts.length === 0) {
            return res.status(200).json({
                success: true,
                message: "No active accounts found"
            });
        }

        let syncedCount = 0;
        let errorCount = 0;

        // Sync insights for each account
        for (const account of accounts) {
            try {
                await syncAccountInsights(account);
                syncedCount++;
            } catch (error) {
                console.error(`[ERROR SYNCING INSIGHTS FOR ACCOUNT ${account._id}]:`, error);
                errorCount++;
            }
        }

        res.status(200).json({
            success: true,
            message: `Insights sync completed. Synced: ${syncedCount}, Errors: ${errorCount}`,
            syncedCount,
            errorCount
        });

    } catch (error) {
        console.error("[ERROR SYNCING PLATFORM INSIGHTS]:", error);
        res.status(500).json({ error: error.message });
    }
};

// Helper function to sync individual account insights
const syncAccountInsights = async (account) => {
    try {
        switch (account.platform) {
            case 'facebook':
                await syncFacebookInsights(account);
                break;
            case 'instagram':
                await syncInstagramInsights(account);
                break;
            case 'linkedin':
                await syncLinkedInInsights(account);
                break;
            default:
                console.log(`[SYNC]: Platform ${account.platform} not supported yet`);
        }
        
        // Update last sync time
        await SocialAccount.findByIdAndUpdate(account._id, {
            lastSync: new Date()
        });
        
    } catch (error) {
        console.error(`[ERROR SYNCING ACCOUNT ${account._id}]:`, error);
        throw error;
    }
};

// Sync Facebook insights
const syncFacebookInsights = async (account) => {
    try {
        const accessToken = account.accessToken;
        const pageId = account.facebookPageId || account.accountId;

        if (!accessToken) return;

        // Get Facebook page insights
        const response = await axios.get(
            `https://graph.facebook.com/v19.0/${pageId}?fields=followers_count,fan_count&access_token=${accessToken}`
        );

        // Update account with new data
        await SocialAccount.findByIdAndUpdate(account._id, {
            followers: response.data.followers_count || response.data.fan_count || 0
        });

    } catch (error) {
        console.error(`[ERROR SYNCING FACEBOOK INSIGHTS]:`, error);
    }
};

// Sync Instagram insights
const syncInstagramInsights = async (account) => {
    try {
        const accessToken = account.accessToken;
        const instagramId = account.instagramBusinessAccountId || account.accountId;

        if (!accessToken) return;

        // Get Instagram insights
        const response = await axios.get(
            `https://graph.facebook.com/v19.0/${instagramId}?fields=followers_count,media_count&access_token=${accessToken}`
        );

        // Update account with new data
        await SocialAccount.findByIdAndUpdate(account._id, {
            followers: response.data.followers_count || 0,
            posts: response.data.media_count || 0
        });

    } catch (error) {
        console.error(`[ERROR SYNCING INSTAGRAM INSIGHTS]:`, error);
    }
};

// Sync LinkedIn insights
const syncLinkedInInsights = async (account) => {
    try {
        const accessToken = account.accessToken;
        const companyId = account.linkedinCompanyId || account.accountId;

        if (!accessToken) return;

        // Get LinkedIn company insights
        const response = await axios.get(
            `https://api.linkedin.com/v2/organizations/${companyId}?projection=(localizedName,industry,specialties)`,
            {
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                }
            }
        );

        // Update account metadata
        await SocialAccount.findByIdAndUpdate(account._id, {
            'metadata.industry': response.data.industry || '',
            'metadata.description': response.data.specialties?.join(', ') || ''
        });

    } catch (error) {
        console.error(`[ERROR SYNCING LINKEDIN INSIGHTS]:`, error);
    }
};

module.exports = {
    getMultiPlatformDashboard,
    getPlatformInsights,
    getAccountInsights,
    syncPlatformInsights
};