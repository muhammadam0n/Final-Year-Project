import React, { useState, useEffect } from "react";
import Container from "../../Components/Container";
import { format } from 'date-fns';
import { showToast } from "../../Components/Toast";

const PostManagement = () => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [platform, setPlatform] = useState("");

  const fetchPosts = async () => {
    try {
      setLoading(true);
      const response = await fetch("http://localhost:5000/api/posts", { method: "GET" });
      const data = await response.json();
      setPosts(Array.isArray(data) ? data : []);
    } catch (err) {
      console.log("[ERROR]:", err);
      showToast({ message: "Failed to fetch posts", isError: true });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchPosts(); }, []);

  const getPostStatus = (post) => {
    const now = new Date();
    
    // Check if post has explicit status from backend
    if (post.status) {
      switch (post.status.toLowerCase()) {
        case "posted":
          return "Posted";
        case "scheduled":
          // Check if scheduled time has passed
          if (post.scheduledDateTime) {
            const scheduledTime = new Date(post.scheduledDateTime);
            if (now >= scheduledTime) {
              return "Posted"; // Scheduled time passed and should be posted
            }
            return "Scheduled";
          }
          return "Scheduled";
        case "pending":
          return "Pending";
        case "failed":
          return "Failed";
        case "post": // Legacy status - treat as posted if has social media ID
          if (post.socialMediaPostId) {
            return "Posted";
          }
          return "Pending";
        default:
          break;
      }
    }
    
    // Fallback logic for posts without explicit status
    if (post.socialMediaPostId) {
      // Has social media post ID, likely posted successfully
      return "Posted";
    }
    
    if (post.scheduledDateTime) {
      const scheduledTime = new Date(post.scheduledDateTime);
      if (now >= scheduledTime) {
        return "Posted"; // Scheduled time passed, should be posted
      }
      return "Scheduled";
    }
    
    // Default fallback
    return "Pending";
  };

  const statusClass = (status) => {
    switch (status) {
      case "Posted":
        return "bg-green-100 text-green-700";
      case "Scheduled":
        return "bg-blue-100 text-blue-700";
      case "Pending":
        return "bg-yellow-100 text-yellow-700";
      case "Failed":
        return "bg-red-100 text-red-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const retryFailedPost = async (postId) => {
    try {
      const response = await fetch(`http://localhost:5000/api/posts/${postId}/retry`, {
        method: "POST"
      });
      
      if (response.ok) {
        showToast({ message: "Post retry initiated", isError: false });
        fetchPosts(); // Refresh posts
      } else {
        showToast({ message: "Failed to retry post", isError: true });
      }
    } catch (error) {
      console.error("Retry error:", error);
      showToast({ message: "Failed to retry post", isError: true });
    }
  };

  const editPost = async (postId, updatedData) => {
    try {
      const response = await fetch(`http://localhost:5000/api/posts/${postId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updatedData),
      });
      
      if (response.ok) {
        showToast({ message: "Post updated successfully", isError: false });
        fetchPosts(); // Refresh posts
      } else {
        showToast({ message: "Failed to update post", isError: true });
      }
    } catch (error) {
      console.error("Edit error:", error);
      showToast({ message: "Failed to update post", isError: true });
    }
  };

  const deletePost = async (postId) => {
    try {
      console.log("PostManagement: Attempting to delete post:", postId);
      const response = await fetch(`http://localhost:5000/api/posts/${postId}`, {
        method: "DELETE"
      });
      
      console.log("PostManagement: Delete response status:", response.status);
      
      if (response.ok) {
        const result = await response.json();
        console.log("PostManagement: Delete response:", result);
        showToast({ message: "Post deleted successfully", isError: false });
        fetchPosts(); // Refresh posts
      } else {
        const errorText = await response.text();
        console.error("PostManagement: Delete failed:", response.status, response.statusText, errorText);
        showToast({ message: "Failed to delete post", isError: true });
      }
    } catch (error) {
      console.error("PostManagement: Delete error:", error);
      showToast({ message: "Failed to delete post", isError: true });
    }
  };

  const migratePostStatuses = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/posts/migrate-statuses", {
        method: "POST"
      });
      
      if (response.ok) {
        const result = await response.json();
        showToast({ 
          message: `Successfully migrated ${result.migratedCount} posts`, 
          isError: false 
        });
        fetchPosts(); // Refresh posts
      } else {
        showToast({ message: "Failed to migrate post statuses", isError: true });
      }
    } catch (error) {
      console.error("Migration error:", error);
      showToast({ message: "Failed to migrate post statuses", isError: true });
    }
  };

  const filtered = posts.filter(p => (platform ? p.platform === platform : true));

  return (
    <Container>
      <div className="md:py-8 py-5">
        {/* Header Section */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-black dark:text-white mb-2">Post Management</h1>
            <p className="text-gray-600 dark:text-gray-400">
              View, edit, and manage your scheduled social media posts
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-3">
            <button 
              onClick={migratePostStatuses}
              className="px-4 py-2 bg-yellow-100 hover:bg-yellow-200 text-yellow-700 rounded-lg border transition-colors"
            >
              🔄 Fix Statuses
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <span className="text-2xl">📊</span>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Posts</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{posts.length}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <span className="text-2xl">✅</span>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Posted</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {posts.filter(p => getPostStatus(p) === "Posted").length}
                </p>
              </div>
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <span className="text-2xl">⏰</span>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Scheduled</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {posts.filter(p => getPostStatus(p) === "Scheduled").length}
                </p>
              </div>
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border">
            <div className="flex items-center">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <span className="text-2xl">🔄</span>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Pending</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {posts.filter(p => getPostStatus(p) === "Pending").length}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border">
            <div className="flex items-center">
              <div className="p-2 bg-red-100 rounded-lg">
                <span className="text-2xl">❌</span>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Failed</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {posts.filter(p => getPostStatus(p) === "Failed").length}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters and Controls */}
        <div className="flex flex-col sm:flex-row items-center justify-between mb-6 gap-4">
          <div className="flex items-center gap-3">
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              className="px-4 py-2 rounded-lg border border-gray-300 bg-white dark:bg-gray-800 dark:border-gray-600 outline-none focus:ring-2 focus:ring-primaryColor"
            >
              <option value="">All Platforms</option>
              <option value="facebook">Facebook</option>
              <option value="instagram">Instagram</option>
              <option value="linkedin">LinkedIn</option>
            </select>
            <button 
              onClick={fetchPosts} 
              className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg border transition-colors"
            >
              🔄 Refresh
            </button>
          </div>
          
          <div className="text-sm text-gray-600 dark:text-gray-400">
            Showing {filtered.length} of {posts.length} posts
          </div>
        </div>

        {/* Posts Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primaryColor"></div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">📝</div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">No posts found</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              {platform ? `No posts found for ${platform}` : "No posts have been created yet"}
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((post) => {
              const status = getPostStatus(post);
              return (
                <div key={post._id} className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-md transition-shadow">
                  {post.image ? (
                    <div className="h-48 w-full overflow-hidden">
                      <img 
                        src={post.image} 
                        alt="post" 
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.target.src = "https://via.placeholder.com/400x300?text=Image+Not+Found";
                        }}
                      />
                    </div>
                  ) : (
                    <div className="h-48 w-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                      <span className="text-gray-400 text-4xl">📷</span>
                    </div>
                  )}
                  
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-3">
                      <span className={`text-xs px-3 py-1 rounded-full font-medium ${statusClass(status)}`}>
                        {status}
                      </span>
                      <span className="text-xs capitalize px-3 py-1 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300">
                        {post.platform}
                      </span>
                    </div>
                    
                    <p className="text-sm text-gray-900 dark:text-white line-clamp-3 mb-4 leading-relaxed">
                      {post.description || 'No description provided'}
                    </p>

                    {/* Show error message for failed posts */}
                    {status === "Failed" && post.error && (
                      <div className="mb-4 p-2 bg-red-50 border border-red-200 rounded text-xs text-red-700">
                        Error: {post.error}
                      </div>
                    )}
                    
                    <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-400">
                      <span>
                        {post.scheduledDateTime
                          ? `Scheduled: ${format(new Date(post.scheduledDateTime), 'PP p')}`
                          : post.date 
                            ? `Created: ${format(new Date(post.date), 'PP')}`
                          : 'Created'}
                      </span>
                      
                      <div className="flex items-center gap-2">
                        {status === "Failed" && (
                          <button 
                            onClick={() => retryFailedPost(post._id)}
                            className="px-3 py-1 rounded border border-blue-300 text-blue-600 hover:bg-blue-50 transition-colors"
                          >
                            🔄 Retry
                          </button>
                        )}
                        <button 
                          onClick={() => {
                            const newDescription = prompt("Edit post description:", post.description);
                            if (newDescription !== null && newDescription !== post.description) {
                              editPost(post._id, { description: newDescription });
                            }
                          }}
                          className="px-3 py-1 rounded border border-gray-300 hover:bg-gray-50 transition-colors"
                        >
                          ✏️ Edit
                        </button>
                        <button 
                          onClick={() => {
                            if (window.confirm("Are you sure you want to delete this post?")) {
                              deletePost(post._id);
                            }
                          }}
                          className="px-3 py-1 rounded border border-red-300 text-red-600 hover:bg-red-50 transition-colors"
                        >
                          🗑️ Delete
                        </button>
                      </div>
                    </div>

                    {/* Show social media post ID for debugging */}
                    {post.socialMediaPostId && (
                      <div className="mt-2 text-xs text-gray-500">
                        ID: {post.socialMediaPostId.substring(0, 20)}...
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Container>
  );
};

export default PostManagement;