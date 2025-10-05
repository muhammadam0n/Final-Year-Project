import React, { useState, useEffect } from "react";
import { Line, Bar, Doughnut } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { showToast } from "../../../Components/Toast";
import { IMAGES } from "../../../Utils/images";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

const PostAnalytics = () => {
  const [dashboardData, setDashboardData] = useState(null);
  const [postsAnalytics, setPostsAnalytics] = useState([]);
  const [selectedPost, setSelectedPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [filter, setFilter] = useState({
    platform: "",
    dateRange: "",
    sortBy: "date",
    sortOrder: "desc"
  });
  const [query, setQuery] = useState("");

  useEffect(() => {
    fetchDashboardData();
    fetchPostsAnalytics();
  }, [filter]);

  const fetchDashboardData = async () => {
    try {
      const userId = localStorage.getItem("userId");
      if (!userId) {
        showToast({ message: "User ID not found. Please log in again.", isError: true });
        return;
      }

      const response = await fetch(`http://localhost:5000/api/analytics/dashboard?userId=${userId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      });
      
      const data = await response.json();
      
      if (data.success) {
        setDashboardData(data.dashboard);
      } else {
        throw new Error(data.error || 'Failed to fetch dashboard data');
      }
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
      showToast({ message: "Failed to fetch dashboard data", isError: true });
    }
  };

  const fetchPostsAnalytics = async () => {
    try {
      setLoading(true);
      const userId = localStorage.getItem("userId");
      if (!userId) {
        showToast({ message: "User ID not found. Please log in again.", isError: true });
        return;
      }

      const params = new URLSearchParams({
        userId,
        ...filter
      });

      const response = await fetch(`http://localhost:5000/api/analytics/posts?${params}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      });
      
      const data = await response.json();
      
      if (data.success) {
        setPostsAnalytics(data.posts || []);
      } else {
        throw new Error(data.error || 'Failed to fetch posts analytics');
      }
    } catch (error) {
      console.error("Error fetching posts analytics:", error);
      showToast({ message: "Failed to fetch posts analytics", isError: true });
    } finally {
      setLoading(false);
    }
  };

  const syncAnalytics = async () => {
    try {
      setSyncing(true);
      const response = await fetch('http://localhost:5000/api/analytics/sync/all', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        }
      });
      
      const data = await response.json();
      
      if (data.success) {
        showToast({ message: data.message, isError: false });
        await fetchDashboardData();
        await fetchPostsAnalytics();
      } else {
        throw new Error(data.error || 'Failed to sync analytics');
      }
    } catch (error) {
      console.error("Error syncing analytics:", error);
      showToast({ message: "Failed to sync analytics", isError: true });
    } finally {
      setSyncing(false);
    }
  };

  const syncPostAnalytics = async (postId) => {
    try {
      const response = await fetch(`http://localhost:5000/api/analytics/sync/post/${postId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        }
      });
      
      const data = await response.json();
      
      if (data.success) {
        showToast({ message: "Post analytics synced successfully", isError: false });
        await fetchPostsAnalytics();
      } else {
        throw new Error(data.error || 'Failed to sync post analytics');
      }
    } catch (error) {
      console.error("Error syncing post analytics:", error);
      showToast({ message: "Failed to sync post analytics", isError: true });
    }
  };

  const handleFilterChange = (key, value) => {
    setFilter(prev => ({ ...prev, [key]: value }));
  };

  const handleSort = (sortBy) => {
    const newSortOrder = filter.sortBy === sortBy && filter.sortOrder === "desc" ? "asc" : "desc";
    setFilter(prev => ({ ...prev, sortBy, sortOrder: newSortOrder }));
  };

  const formatNumber = (num) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + "M";
    if (num >= 1000) return (num / 1000).toFixed(1) + "K";
    return num?.toString() || "0";
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getPlatformIcon = (platform) => {
    switch (platform?.toLowerCase()) {
      case "facebook":
        return IMAGES.FACEBOOK;
      case "instagram":
        return IMAGES.INSTA;
      case "linkedin":
        return IMAGES.LINKEDIN;
      case "twitter":
        return IMAGES.TWITTER;
      default:
        return IMAGES.CHAIN;
    }
  };

  const getPlatformColor = (platform) => {
    switch (platform?.toLowerCase()) {
      case "facebook":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "instagram":
        return "bg-pink-100 text-pink-800 border-pink-200";
      case "linkedin":
        return "bg-blue-600 text-white border-blue-700";
      case "twitter":
        return "bg-sky-100 text-sky-800 border-sky-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getEngagementChart = () => {
    if (!dashboardData?.recentPerformance || dashboardData.recentPerformance.length === 0) {
      return {
        labels: [],
        datasets: []
      };
    }

    const recentData = dashboardData.recentPerformance.slice(-14); // Last 14 days
    const labels = recentData.map(item => new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));

    return {
      labels,
      datasets: [
        {
          label: "Reach",
          data: recentData.map(item => item.reach),
          borderColor: "rgb(59, 130, 246)",
          backgroundColor: "rgba(59, 130, 246, 0.1)",
          tension: 0.3,
        },
        {
          label: "Engagement",
          data: recentData.map(item => item.engagement),
          borderColor: "rgb(236, 72, 153)",
          backgroundColor: "rgba(236, 72, 153, 0.1)",
          tension: 0.3,
        },
        {
          label: "Impressions",
          data: recentData.map(item => item.impressions),
          borderColor: "rgb(34, 197, 94)",
          backgroundColor: "rgba(34, 197, 94, 0.1)",
          tension: 0.3,
        }
      ]
    };
  };

  const getPlatformPerformanceChart = () => {
    if (!dashboardData?.platformPerformance) {
      return {
        labels: [],
        datasets: []
      };
    }

    const platforms = Object.keys(dashboardData.platformPerformance);
    const engagementData = platforms.map(platform => dashboardData.platformPerformance[platform].engagement);
    const reachData = platforms.map(platform => dashboardData.platformPerformance[platform].reach);

    return {
      labels: platforms.map(p => p.charAt(0).toUpperCase() + p.slice(1)),
      datasets: [
        {
          label: "Engagement",
          data: engagementData,
          backgroundColor: "rgba(236, 72, 153, 0.8)",
          borderColor: "rgb(236, 72, 153)",
          borderWidth: 1,
        },
        {
          label: "Reach",
          data: reachData,
          backgroundColor: "rgba(59, 130, 246, 0.8)",
          borderColor: "rgb(59, 130, 246)",
          borderWidth: 1,
        }
      ]
    };
  };

  const filteredPosts = postsAnalytics.filter(post => 
    post.description?.toLowerCase().includes(query.toLowerCase()) ||
    post.platform?.toLowerCase().includes(query.toLowerCase())
  );

  if (loading && !dashboardData) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Post Analytics</h2>
          <p className="text-gray-600">Detailed insights and performance metrics for your posts</p>
        </div>
        <button
          onClick={syncAnalytics}
          disabled={syncing}
          className={`px-6 py-3 rounded-lg font-medium transition-colors shadow-sm ${
            syncing
              ? "bg-gray-400 cursor-not-allowed"
              : "bg-green-600 hover:bg-green-700 text-white hover:shadow-md"
          }`}
        >
          {syncing ? "Syncing..." : "🔄 Sync All Analytics"}
        </button>
      </div>

      {/* Dashboard Overview */}
      {dashboardData && (
        <div className="bg-white p-6 rounded-lg shadow-custom border border-gray-100">
          <h3 className="text-lg font-semibold mb-6 text-gray-900">Analytics Overview</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-900">{formatNumber(dashboardData.totalPosts)}</p>
              <p className="text-sm text-gray-600">Total Posts</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-blue-600">{formatNumber(dashboardData.totalReach)}</p>
              <p className="text-sm text-gray-600">Total Reach</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-purple-600">{formatNumber(dashboardData.totalImpressions)}</p>
              <p className="text-sm text-gray-600">Impressions</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-pink-600">{formatNumber(dashboardData.totalEngagement)}</p>
              <p className="text-sm text-gray-600">Engagement</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-green-600">{formatNumber(dashboardData.totalLikes)}</p>
              <p className="text-sm text-gray-600">Likes</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-orange-600">{formatNumber(dashboardData.totalComments)}</p>
              <p className="text-sm text-gray-600">Comments</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-indigo-600">{(dashboardData.averageEngagementRate || 0).toFixed(1)}%</p>
              <p className="text-sm text-gray-600">Avg Rate</p>
            </div>
          </div>
        </div>
      )}

      {/* Charts */}
      {dashboardData && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Performance Trends */}
          <div className="bg-white p-6 rounded-lg shadow-custom border border-gray-100">
            <h3 className="text-lg font-semibold mb-6 text-gray-900">Performance Trends</h3>
            <div className="h-64">
              <Line
                data={getEngagementChart()}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: {
                    y: {
                      beginAtZero: true,
                      ticks: {
                        callback: function(value) {
                          return formatNumber(value);
                        }
                      }
                    }
                  },
                  plugins: {
                    legend: {
                      position: "top",
                    },
                    tooltip: {
                      callbacks: {
                        label: function(context) {
                          return context.dataset.label + ': ' + formatNumber(context.parsed.y);
                        }
                      }
                    }
                  }
                }}
              />
            </div>
          </div>

          {/* Platform Performance */}
          <div className="bg-white p-6 rounded-lg shadow-custom border border-gray-100">
            <h3 className="text-lg font-semibold mb-6 text-gray-900">Platform Performance</h3>
            <div className="h-64">
              <Bar
                data={getPlatformPerformanceChart()}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: {
                    y: {
                      beginAtZero: true,
                      ticks: {
                        callback: function(value) {
                          return formatNumber(value);
                        }
                      }
                    }
                  },
                  plugins: {
                    legend: {
                      position: "top",
                    },
                    tooltip: {
                      callbacks: {
                        label: function(context) {
                          return context.dataset.label + ': ' + formatNumber(context.parsed.y);
                        }
                      }
                    }
                  }
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Filters and Search */}
      <div className="bg-white p-6 rounded-lg shadow-custom border border-gray-100">
        <div className="flex flex-col lg:flex-row gap-4 items-center justify-between mb-6">
          <div className="flex flex-wrap gap-4">
            <select
              value={filter.platform}
              onChange={(e) => handleFilterChange("platform", e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Platforms</option>
              <option value="facebook">Facebook</option>
              <option value="instagram">Instagram</option>
              <option value="linkedin">LinkedIn</option>
              <option value="twitter">Twitter</option>
            </select>

            <select
              value={filter.dateRange}
              onChange={(e) => handleFilterChange("dateRange", e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Time</option>
              <option value="today">Today</option>
              <option value="week">Last Week</option>
              <option value="month">Last Month</option>
              <option value="3months">Last 3 Months</option>
              <option value="year">Last Year</option>
            </select>

            <select
              value={`${filter.sortBy}-${filter.sortOrder}`}
              onChange={(e) => {
                const [sortBy, sortOrder] = e.target.value.split('-');
                setFilter(prev => ({ ...prev, sortBy, sortOrder }));
              }}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="date-desc">Newest First</option>
              <option value="date-asc">Oldest First</option>
              <option value="reach-desc">Highest Reach</option>
              <option value="engagement-desc">Highest Engagement</option>
              <option value="engagementRate-desc">Highest Rate</option>
            </select>
          </div>

          <input
            type="text"
            placeholder="Search posts..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 w-full lg:w-64"
          />
        </div>

        {/* Posts Table */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : filteredPosts.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500">No posts found matching your criteria.</p>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-medium text-gray-900">Post</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-900">Platform</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-900">Date</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-900 cursor-pointer" onClick={() => handleSort("reach")}>
                    Reach {filter.sortBy === "reach" && (filter.sortOrder === "desc" ? "↓" : "↑")}
                  </th>
                  <th className="text-left py-3 px-4 font-medium text-gray-900 cursor-pointer" onClick={() => handleSort("engagement")}>
                    Engagement {filter.sortBy === "engagement" && (filter.sortOrder === "desc" ? "↓" : "↑")}
                  </th>
                  <th className="text-left py-3 px-4 font-medium text-gray-900 cursor-pointer" onClick={() => handleSort("engagementRate")}>
                    Rate {filter.sortBy === "engagementRate" && (filter.sortOrder === "desc" ? "↓" : "↑")}
                  </th>
                  <th className="text-left py-3 px-4 font-medium text-gray-900">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPosts.map((post) => (
                  <tr key={post._id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4">
                      <div className="flex items-start space-x-3">
                        {post.image && (
                          <img 
                            src={post.image} 
                            alt="Post" 
                            className="w-12 h-12 object-cover rounded" 
                            onError={(e) => {
                              e.target.src = "https://via.placeholder.com/48x48?text=No+Image";
                            }}
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-gray-900 truncate max-w-xs">{post.description}</p>
                          <p className="text-xs text-gray-500 mt-1">
                            Status: <span className={`px-2 py-1 rounded-full text-xs ${
                              post.status === 'posted' ? 'bg-green-100 text-green-700' :
                              post.status === 'scheduled' ? 'bg-blue-100 text-blue-700' :
                              post.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                              'bg-red-100 text-red-700'
                            }`}>
                              {post.status}
                            </span>
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-2">
                        <img src={getPlatformIcon(post.platform)} alt={post.platform} className="w-5 h-5" />
                        <span className="text-sm text-gray-900 capitalize">{post.platform}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-600">{formatDate(post.date)}</td>
                    <td className="py-3 px-4 text-sm font-medium text-blue-600">{formatNumber(post.analytics?.reach || 0)}</td>
                    <td className="py-3 px-4 text-sm font-medium text-pink-600">{formatNumber(post.analytics?.engagement || 0)}</td>
                    <td className="py-3 px-4 text-sm font-medium text-green-600">{(post.performance?.engagementRate || 0).toFixed(1)}%</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => setSelectedPost(post)}
                          className="text-blue-600 hover:text-blue-800 text-sm"
                        >
                          View
                        </button>
                        {post.socialMediaPostId && (
                          <button
                            onClick={() => syncPostAnalytics(post._id)}
                            className="text-green-600 hover:text-green-800 text-sm"
                          >
                            Sync
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Selected Post Details Modal */}
      {selectedPost && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">Post Analytics Details</h3>
                <button
                  onClick={() => setSelectedPost(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ✕
                </button>
              </div>
            </div>
            
            <div className="p-6">
              <div className="flex items-start space-x-4 mb-6">
                <img src={getPlatformIcon(selectedPost.platform)} alt={selectedPost.platform} className="w-8 h-8" />
                <div className="flex-1">
                  <p className="text-gray-900 mb-2">{selectedPost.description}</p>
                  <div className="flex items-center space-x-4 text-sm text-gray-600">
                    <span className="capitalize">{selectedPost.platform}</span>
                    <span>{formatDate(selectedPost.date)}</span>
                    <span className={`px-2 py-1 rounded-full text-xs ${
                      selectedPost.status === 'posted' ? 'bg-green-100 text-green-700' :
                      selectedPost.status === 'scheduled' ? 'bg-blue-100 text-blue-700' :
                      selectedPost.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-red-100 text-red-700'
                    }`}>
                      {selectedPost.status}
                    </span>
                  </div>
                </div>
              </div>

              {selectedPost.image && (
                <div className="mb-6">
                  <img 
                    src={selectedPost.image} 
                    alt="Post" 
                    className="w-full max-w-md mx-auto rounded-lg" 
                    onError={(e) => {
                      e.target.src = "https://via.placeholder.com/400x300?text=Image+Not+Found";
                    }}
                  />
                </div>
              )}

              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <p className="text-2xl font-bold text-blue-600">{formatNumber(selectedPost.analytics?.reach || 0)}</p>
                  <p className="text-sm text-gray-600">Reach</p>
                </div>
                <div className="text-center p-4 bg-purple-50 rounded-lg">
                  <p className="text-2xl font-bold text-purple-600">{formatNumber(selectedPost.analytics?.impressions || 0)}</p>
                  <p className="text-sm text-gray-600">Impressions</p>
                </div>
                <div className="text-center p-4 bg-pink-50 rounded-lg">
                  <p className="text-2xl font-bold text-pink-600">{formatNumber(selectedPost.analytics?.engagement || 0)}</p>
                  <p className="text-sm text-gray-600">Engagement</p>
                </div>
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <p className="text-2xl font-bold text-green-600">{formatNumber(selectedPost.analytics?.likes || 0)}</p>
                  <p className="text-sm text-gray-600">Likes</p>
                </div>
                <div className="text-center p-4 bg-orange-50 rounded-lg">
                  <p className="text-2xl font-bold text-orange-600">{formatNumber(selectedPost.analytics?.comments || 0)}</p>
                  <p className="text-sm text-gray-600">Comments</p>
                </div>
                <div className="text-center p-4 bg-indigo-50 rounded-lg">
                  <p className="text-2xl font-bold text-indigo-600">{(selectedPost.performance?.engagementRate || 0).toFixed(1)}%</p>
                  <p className="text-sm text-gray-600">Engagement Rate</p>
                </div>
              </div>

              {selectedPost.socialMediaPostId && (
                <div className="flex justify-center">
                  <button
                    onClick={() => {
                      syncPostAnalytics(selectedPost._id);
                      setSelectedPost(null);
                    }}
                    className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    Sync Latest Analytics
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PostAnalytics;