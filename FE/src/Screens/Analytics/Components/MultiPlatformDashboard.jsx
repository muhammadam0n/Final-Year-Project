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

const MultiPlatformDashboard = () => {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState("all");
  const [selectedTimeRange, setSelectedTimeRange] = useState("30days");

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const userId = localStorage.getItem("userId");
      
      if (!userId) {
        showToast({ message: "User ID not found. Please log in again.", isError: true });
        return;
      }
      
      const response = await fetch(`http://localhost:5000/api/multi-platform?userId=${userId}`, {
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
    } finally {
      setLoading(false);
    }
  };

  const syncInsights = async () => {
    try {
      setSyncing(true);
      const userId = localStorage.getItem("userId");
      
      const response = await fetch('http://localhost:5000/api/sync-insights', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId })
      });
      
      const data = await response.json();
      
      if (data.success) {
        showToast({ message: data.message, isError: false });
        await fetchDashboardData(); // Refresh data
      } else {
        throw new Error(data.error || 'Failed to sync insights');
      }
    } catch (error) {
      console.error("Error syncing insights:", error);
      showToast({ message: "Failed to sync insights", isError: true });
    } finally {
      setSyncing(false);
    }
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
    if (!platform) return IMAGES.CHAIN;
    
    switch (platform.toLowerCase()) {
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
    if (!platform) return "bg-gray-100 text-gray-800 border-gray-200";
    
    switch (platform.toLowerCase()) {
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

  // Get chart data from real dashboard data
  const getPerformanceTrendsChart = () => {
    if (!dashboardData?.performanceTrends || dashboardData.performanceTrends.length === 0) {
      return {
        labels: [],
        datasets: []
      };
    }

    const trends = dashboardData.performanceTrends.slice(-30); // Last 30 days
    const labels = trends.map(trend => new Date(trend.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
    
    return {
      labels,
      datasets: [
        {
          label: "Reach",
          data: trends.map(trend => trend.reach),
          borderColor: "rgb(59, 130, 246)",
          backgroundColor: "rgba(59, 130, 246, 0.1)",
          tension: 0.3,
          pointBackgroundColor: "rgb(59, 130, 246)",
          pointBorderColor: "#fff",
          pointBorderWidth: 2,
          pointRadius: 4,
          pointHoverRadius: 6,
        },
        {
          label: "Engagement",
          data: trends.map(trend => trend.engagement),
          borderColor: "rgb(236, 72, 153)",
          backgroundColor: "rgba(236, 72, 153, 0.1)",
          tension: 0.3,
          pointBackgroundColor: "rgb(236, 72, 153)",
          pointBorderColor: "#fff",
          pointBorderWidth: 2,
          pointRadius: 4,
          pointHoverRadius: 6,
        },
        {
          label: "Impressions",
          data: trends.map(trend => trend.impressions),
          borderColor: "rgb(34, 197, 94)",
          backgroundColor: "rgba(34, 197, 94, 0.1)",
          tension: 0.3,
          pointBackgroundColor: "rgb(34, 197, 94)",
          pointBorderColor: "#fff",
          pointBorderWidth: 2,
          pointRadius: 4,
          pointHoverRadius: 6,
        }
      ]
    };
  };

  // Get platform breakdown chart
  const getPlatformBreakdownChart = () => {
    if (!dashboardData?.platformBreakdown) {
      return {
        labels: [],
        datasets: []
      };
    }

    const platforms = Object.keys(dashboardData.platformBreakdown);
    const data = platforms.map(platform => dashboardData.platformBreakdown[platform].engagement);
    const colors = platforms.map(platform => {
      switch (platform.toLowerCase()) {
        case 'facebook': return '#1877F2';
        case 'instagram': return '#E4405F';
        case 'linkedin': return '#0A66C2';
        case 'twitter': return '#1DA1F2';
        default: return '#6B7280';
      }
    });

    return {
      labels: platforms.map(p => p.charAt(0).toUpperCase() + p.slice(1)),
      datasets: [
        {
          data,
          backgroundColor: colors,
          borderColor: colors.map(color => color + '80'),
          borderWidth: 2,
        }
      ]
    };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!dashboardData) {
    return (
      <div className="text-center py-12">
        <img src={IMAGES.CHAIN} alt="No data" className="w-24 h-24 mx-auto mb-4 opacity-50" />
        <h3 className="text-xl font-semibold text-gray-900 mb-2">No Data Available</h3>
        <p className="text-gray-600 mb-6">Unable to load dashboard data. Please try again.</p>
        <button
          onClick={fetchDashboardData}
          className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  if (dashboardData.totalAccounts === 0) {
    return (
      <div className="text-center py-12">
        <img src={IMAGES.CHAIN} alt="No accounts" className="w-24 h-24 mx-auto mb-4 opacity-50" />
        <h3 className="text-xl font-semibold text-gray-900 mb-2">No Social Media Accounts Connected</h3>
        <p className="text-gray-600 mb-6">Connect your social media accounts to see analytics and insights</p>
        <button
          onClick={() => showToast({ message: "Navigate to Integrations to connect accounts", isError: false })}
          className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Connect Accounts
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header with Sync Button */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Multi-Platform Dashboard</h2>
          <p className="text-gray-600">Comprehensive insights from all your social media accounts</p>
        </div>
        <button
          onClick={syncInsights}
          disabled={syncing}
          className={`px-6 py-3 rounded-lg font-medium transition-colors shadow-sm ${
            syncing
              ? "bg-gray-400 cursor-not-allowed"
              : "bg-green-600 hover:bg-green-700 text-white hover:shadow-md"
          }`}
        >
          {syncing ? "Syncing..." : "🔄 Sync Insights"}
        </button>
      </div>

      {/* Performance Overview Section */}
      <div className="bg-white p-6 rounded-lg shadow-custom border border-gray-100">
        <h3 className="text-lg font-semibold mb-6 text-gray-900">Performance Overview</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
          <div className="text-center">
            <div className="flex items-center justify-center mb-2">
              <span className="text-2xl">👥</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{formatNumber(dashboardData.insights?.totalFollowers || 0)}</p>
            <p className="text-sm text-gray-600 mb-1">Followers</p>
            <p className="text-xs text-green-500">+{(dashboardData.insights?.engagementGrowth || 0).toFixed(1)}%</p>
          </div>
          
          <div className="text-center">
            <div className="flex items-center justify-center mb-2">
              <span className="text-2xl">📊</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{formatNumber(dashboardData.totalImpressions)}</p>
            <p className="text-sm text-gray-600 mb-1">Impressions</p>
            <p className="text-xs text-blue-500">Total</p>
          </div>
          
          <div className="text-center">
            <div className="flex items-center justify-center mb-2">
              <span className="text-2xl">📈</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{formatNumber(dashboardData.totalReach)}</p>
            <p className="text-sm text-gray-600 mb-1">Reach</p>
            <p className="text-xs text-purple-500">Total</p>
          </div>
          
          <div className="text-center">
            <div className="flex items-center justify-center mb-2">
              <span className="text-2xl">💬</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{formatNumber(dashboardData.totalEngagement)}</p>
            <p className="text-sm text-gray-600 mb-1">Engagement</p>
            <p className="text-xs text-pink-500">Total</p>
          </div>
          
          <div className="text-center">
            <div className="flex items-center justify-center mb-2">
              <span className="text-2xl">📝</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{formatNumber(dashboardData.totalPosts)}</p>
            <p className="text-sm text-gray-600 mb-1">Posts</p>
            <p className="text-xs text-orange-500">Total</p>
          </div>
          
          <div className="text-center">
            <div className="flex items-center justify-center mb-2">
              <span className="text-2xl">📱</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{dashboardData.totalAccounts}</p>
            <p className="text-sm text-gray-600 mb-1">Accounts</p>
            <p className="text-xs text-indigo-500">Connected</p>
          </div>
        </div>
      </div>

      {/* Performance Trends Chart */}
      {dashboardData.performanceTrends && dashboardData.performanceTrends.length > 0 && (
        <div className="bg-white p-6 rounded-lg shadow-custom border border-gray-100">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-semibold text-gray-900">Performance Trends (Last 30 Days)</h3>
            <div className="flex items-center space-x-2">
              <label className="text-sm text-gray-600">Time Range:</label>
              <select
                value={selectedTimeRange}
                onChange={(e) => setSelectedTimeRange(e.target.value)}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="7days">Last 7 Days</option>
                <option value="30days">Last 30 Days</option>
                <option value="90days">Last 90 Days</option>
              </select>
            </div>
          </div>
          <div className="h-80">
            <Line
              data={getPerformanceTrendsChart()}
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
                  },
                  x: {
                    grid: {
                      display: false
                    }
                  }
                },
                plugins: {
                  legend: {
                    position: "top",
                    labels: {
                      usePointStyle: true,
                      padding: 20,
                      font: {
                        size: 12
                      }
                    }
                  },
                  tooltip: {
                    callbacks: {
                      label: function(context) {
                        return context.dataset.label + ': ' + formatNumber(context.parsed.y);
                      }
                    }
                  }
                },
                elements: {
                  point: {
                    hoverBackgroundColor: function(context) {
                      return context.dataset.borderColor;
                    },
                    hoverBorderColor: "#fff",
                    hoverBorderWidth: 2
                  }
                }
              }}
            />
          </div>
        </div>
      )}

      {/* Platform Performance and Status Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Platform Performance */}
        {Object.keys(dashboardData.platformBreakdown || {}).length > 0 && (
          <div className="bg-white p-6 rounded-lg shadow-custom border border-gray-100">
            <h3 className="text-lg font-semibold mb-6 text-gray-900">Platform Performance</h3>
            <div className="space-y-4">
              {Object.entries(dashboardData.platformBreakdown).map(([platform, data]) => (
                <div key={platform} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <img src={getPlatformIcon(platform)} alt={platform} className="w-8 h-8" />
                    <div>
                      <p className="font-medium text-gray-900 capitalize">{platform}</p>
                      <p className="text-sm text-gray-600">{data.posts} posts • {formatNumber(data.followers)} followers</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-gray-900">{formatNumber(data.engagement)}</p>
                    <p className="text-sm text-gray-600">Engagement</p>
                    <p className="text-xs text-green-500">{data.engagementRate.toFixed(1)}% rate</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Platform Engagement Distribution */}
        {Object.keys(dashboardData.platformBreakdown || {}).length > 0 && (
          <div className="bg-white p-6 rounded-lg shadow-custom border border-gray-100">
            <h3 className="text-lg font-semibold mb-6 text-gray-900">Engagement Distribution</h3>
            <div className="h-64 flex items-center justify-center">
              <Doughnut
                data={getPlatformBreakdownChart()}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      position: "bottom",
                      labels: {
                        padding: 20,
                        font: {
                          size: 12
                        }
                      }
                    },
                    tooltip: {
                      callbacks: {
                        label: function(context) {
                          const total = context.dataset.data.reduce((a, b) => a + b, 0);
                          const percentage = ((context.parsed / total) * 100).toFixed(1);
                          return context.label + ': ' + formatNumber(context.parsed) + ' (' + percentage + '%)';
                        }
                      }
                    }
                  }
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Key Insights Section */}
      <div className="bg-white p-6 rounded-lg shadow-custom border border-gray-100">
        <h3 className="text-lg font-semibold mb-6 text-gray-900">Key Insights</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="text-center p-6 bg-blue-50 rounded-lg border border-blue-200 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-center mb-3">
              <img src={getPlatformIcon(dashboardData.insights?.bestPerformingPlatform)} alt="Best Platform" className="w-8 h-8" />
            </div>
            <p className="text-2xl font-bold text-blue-600 mb-2 capitalize">
              {dashboardData.insights?.bestPerformingPlatform || 'N/A'}
            </p>
            <p className="text-sm text-gray-600">Best Performing Platform</p>
            <p className="text-xs text-green-500 mt-1">Highest engagement rate</p>
          </div>
          
          <div className="text-center p-6 bg-green-50 rounded-lg border border-green-200 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-center mb-3">
              <span className="text-2xl">👥</span>
            </div>
            <p className="text-2xl font-bold text-green-600 mb-2">
              {formatNumber(dashboardData.insights?.totalFollowers || 0)}
            </p>
            <p className="text-sm text-gray-600">Total Followers</p>
            <p className="text-xs text-green-500 mt-1">Across all platforms</p>
          </div>
          
          <div className="text-center p-6 bg-purple-50 rounded-lg border border-purple-200 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-center mb-3">
              <span className="text-2xl">📊</span>
            </div>
            <p className="text-2xl font-bold text-purple-600 mb-2">
              {(dashboardData.insights?.averagePostsPerDay || 0).toFixed(1)}
            </p>
            <p className="text-sm text-gray-600">Avg Posts/Day</p>
            <p className="text-xs text-purple-500 mt-1">Last 30 days</p>
          </div>
          
          <div className="text-center p-6 bg-orange-50 rounded-lg border border-orange-200 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-center mb-3">
              <span className="text-2xl">📈</span>
            </div>
            <p className="text-2xl font-bold text-orange-600 mb-2">
              {(dashboardData.averageEngagementRate || 0).toFixed(1)}%
            </p>
            <p className="text-sm text-gray-600">Avg Engagement Rate</p>
            <p className="text-xs text-orange-500 mt-1">Overall performance</p>
          </div>
        </div>
        
        {/* Additional Insights */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="font-semibold text-gray-900 mb-2">Top Content Type</h4>
            <p className="text-2xl font-bold text-blue-600 capitalize">{dashboardData.insights?.topContentType || 'Image'}</p>
            <p className="text-sm text-gray-600">Most engaging content</p>
          </div>
          
          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="font-semibold text-gray-900 mb-2">Best Posting Time</h4>
            <p className="text-2xl font-bold text-green-600">{dashboardData.insights?.bestPostingTime || '7-9 PM'}</p>
            <p className="text-sm text-gray-600">Peak engagement hours</p>
          </div>
          
          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="font-semibold text-gray-900 mb-2">Growth Trend</h4>
            <p className="text-2xl font-bold text-purple-600">
              {dashboardData.insights?.engagementGrowth > 0 ? '+' : ''}{(dashboardData.insights?.engagementGrowth || 0).toFixed(1)}%
            </p>
            <p className="text-sm text-gray-600">Engagement growth</p>
          </div>
        </div>
      </div>

      {/* Recent Posts and Top Performing Posts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Posts */}
        {dashboardData.recentPosts && dashboardData.recentPosts.length > 0 && (
          <div className="bg-white p-6 rounded-lg shadow-custom border border-gray-100">
            <h3 className="text-lg font-semibold mb-6 text-gray-900">Recent Posts</h3>
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {dashboardData.recentPosts.map((post) => (
                <div key={post.id} className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-2">
                    <img src={getPlatformIcon(post.platform)} alt={post.platform} className="w-6 h-6" />
                    {post.image && (
                      <img 
                        src={post.image} 
                        alt="Post" 
                        className="w-8 h-8 object-cover rounded" 
                        onError={(e) => {
                          e.target.src = "https://via.placeholder.com/32x32?text=No+Image";
                        }}
                      />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-900 truncate">{post.description}</p>
                    <div className="flex items-center space-x-4 mt-2 text-xs text-gray-600">
                      <span>{formatDate(post.date)}</span>
                      <span>{formatNumber(post.reach)} reach</span>
                      <span>{formatNumber(post.engagement)} engagement</span>
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        post.status === 'posted' ? 'bg-green-100 text-green-700' :
                        post.status === 'scheduled' ? 'bg-blue-100 text-blue-700' :
                        post.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                        'bg-red-100 text-red-700'
                      }`}>
                        {post.status}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Top Performing Posts */}
        {dashboardData.topPerformingPosts && dashboardData.topPerformingPosts.length > 0 && (
          <div className="bg-white p-6 rounded-lg shadow-custom border border-gray-100">
            <h3 className="text-lg font-semibold mb-6 text-gray-900">Top Performing Posts</h3>
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {dashboardData.topPerformingPosts.map((post, index) => (
                <div key={post.id} className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-2">
                    <span className="text-sm font-bold text-gray-500">#{index + 1}</span>
                    <img src={getPlatformIcon(post.platform)} alt={post.platform} className="w-6 h-6" />
                    {post.image && (
                      <img 
                        src={post.image} 
                        alt="Post" 
                        className="w-8 h-8 object-cover rounded" 
                        onError={(e) => {
                          e.target.src = "https://via.placeholder.com/32x32?text=No+Image";
                        }}
                      />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-900 truncate">{post.description}</p>
                    <div className="flex items-center space-x-4 mt-2 text-xs text-gray-600">
                      <span>{formatDate(post.date)}</span>
                      <span className="font-medium text-blue-600">{formatNumber(post.reach)} reach</span>
                      <span className="font-medium text-pink-600">{formatNumber(post.engagement)} engagement</span>
                      <span className="font-medium text-green-600">{post.engagementRate.toFixed(1)}% rate</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Account Status */}
      {dashboardData.accountStatus && dashboardData.accountStatus.length > 0 && (
        <div className="bg-white p-6 rounded-lg shadow-custom border border-gray-100">
          <h3 className="text-lg font-semibold mb-6 text-gray-900">Connected Accounts</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {dashboardData.accountStatus.map((account) => (
              <div key={account.id} className="flex items-center space-x-3 p-4 bg-gray-50 rounded-lg">
                <img src={getPlatformIcon(account.platform)} alt={account.platform} className="w-8 h-8" />
                <div className="flex-1">
                  <p className="font-medium text-gray-900">{account.accountName}</p>
                  <p className="text-sm text-gray-600 capitalize">{account.accountType}</p>
                  <div className="flex items-center space-x-2 mt-1">
                    <span className={`w-2 h-2 rounded-full ${account.isActive ? 'bg-green-500' : 'bg-red-500'}`}></span>
                    <span className="text-xs text-gray-500">{account.isActive ? 'Active' : 'Inactive'}</span>
                    {account.isVerified && <span className="text-xs text-blue-500">✓ Verified</span>}
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900">{formatNumber(account.followers)}</p>
                  <p className="text-xs text-gray-600">followers</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default MultiPlatformDashboard;