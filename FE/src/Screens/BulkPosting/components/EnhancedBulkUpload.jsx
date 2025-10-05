import React, { useState, useRef, useCallback } from 'react';
import { showToast } from '../../../Components/Toast';
import { IMAGES } from '../../../Utils/images';

const EnhancedBulkUpload = ({ onUploadComplete }) => {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [selectedPlatforms, setSelectedPlatforms] = useState({
    facebook: false,
    instagram: false,
    linkedin: false,
    threads: false
  });
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [isPosting, setIsPosting] = useState(false);
  const [posts, setPosts] = useState([]);
  const [queuedPosts, setQueuedPosts] = useState([]);
  const fileInputRef = useRef(null);

  const platforms = [
    { key: 'facebook', name: 'Facebook', icon: IMAGES.FACEBOOK, color: '#1877F2' },
    { key: 'instagram', name: 'Instagram', icon: IMAGES.INSTA, color: '#E4405F' },
    { key: 'linkedin', name: 'LinkedIn', icon: IMAGES.LINKEDIN, color: '#0A66C2' },
    { key: 'threads', name: 'Threads', icon: IMAGES.THREADS, color: '#000000' }
  ];

  const handleDrag = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFiles(e.dataTransfer.files);
    }
  }, []);

  const handleFiles = (files) => {
    const fileArray = Array.from(files);
    const validFiles = fileArray.filter(file => {
      const isValidImage = file.type.startsWith('image/');
      const isValidVideo = file.type.startsWith('video/');
      // Additional format support
      const isMOV = file.name.toLowerCase().endsWith('.mov');
      const isGIF = file.name.toLowerCase().endsWith('.gif');
      const isWebM = file.name.toLowerCase().endsWith('.webm');
      const isMKV = file.name.toLowerCase().endsWith('.mkv');
      const isAVI = file.name.toLowerCase().endsWith('.avi');
      const isWMV = file.name.toLowerCase().endsWith('.wmv');
      const isValidSize = file.size <= 100 * 1024 * 1024; // 100MB limit
      
      if (!isValidImage && !isValidVideo && !isMOV && !isGIF && !isWebM && !isMKV && !isAVI && !isWMV) {
        showToast({ message: `${file.name} is not a valid image or video file`, isError: true });
        return false;
      }
      if (!isValidSize) {
        showToast({ message: `${file.name} exceeds 100MB size limit`, isError: true });
        return false;
      }
      return true;
    });

    const newPosts = validFiles.map((file, index) => ({
      id: Date.now() + index,
      file,
      description: '',
      platforms: { ...selectedPlatforms },
      scheduledDate: new Date().toISOString().split('T')[0],
      scheduledTime: '12:00',
      status: 'pending'
    }));

    setPosts(prev => [...prev, ...newPosts]);
    setSelectedFiles(prev => [...prev, ...validFiles]);
  };

  const handleFileInput = (e) => {
    if (e.target.files) {
      handleFiles(e.target.files);
    }
  };

  const removePost = (postId) => {
    setPosts(prev => prev.filter(post => post.id !== postId));
    setSelectedFiles(prev => prev.filter((_, index) => {
      const postIndex = posts.findIndex(p => p.id === postId);
      return index !== postIndex;
    }));
  };

  const removeQueuedPost = (postId) => {
    setQueuedPosts(prev => prev.filter(post => post.id !== postId));
  };

  const clearQueue = () => {
    setQueuedPosts([]);
    showToast({ message: 'Queue cleared', isError: false });
  };

  const updatePost = (postId, updates) => {
    setPosts(prev => prev.map(post => 
      post.id === postId ? { ...post, ...updates } : post
    ));
  };

  const togglePlatform = (platformKey) => {
    const newValue = !selectedPlatforms[platformKey];
    setSelectedPlatforms(prev => ({
      ...prev,
      [platformKey]: newValue
    }));
    
    // Also update all existing posts with this platform selection
    setPosts(prev => prev.map(post => ({
      ...post,
      platforms: {
        ...post.platforms,
        [platformKey]: newValue
      }
    })));
  };

  const togglePostPlatform = (postId, platformKey) => {
    setPosts(prev => prev.map(post => 
      post.id === postId 
        ? { 
            ...post, 
            platforms: { 
              ...post.platforms, 
              [platformKey]: !post.platforms[platformKey] 
            } 
          }
        : post
    ));
  };

  const handleQueuePosts = () => {
    if (posts.length === 0) {
      showToast({ message: 'No posts to queue', isError: true });
      return;
    }

    // Check if any post has at least one platform selected
    const hasSelectedPlatforms = posts.some(post => 
      Object.values(post.platforms).some(Boolean)
    );
    if (!hasSelectedPlatforms) {
      showToast({ message: 'Please select at least one platform for your posts', isError: true });
      return;
    }

    // Move posts to queue
    const postsToQueue = posts.map(post => ({
      ...post,
      status: 'queued',
      queuedAt: new Date().toISOString()
    }));

    setQueuedPosts(prev => [...prev, ...postsToQueue]);
    setPosts([]);
    setSelectedFiles([]);
    
    showToast({ 
      message: `Successfully queued ${postsToQueue.length} posts`, 
      isError: false 
    });
  };

  const handlePostQueuedPosts = async () => {
    if (queuedPosts.length === 0) {
      showToast({ message: 'No posts in queue to publish', isError: true });
      return;
    }

    setIsPosting(true);
    setUploadProgress(0);

    try {
      const totalPosts = queuedPosts.length;
      let successCount = 0;
      let failCount = 0;

      for (let i = 0; i < queuedPosts.length; i++) {
        const post = queuedPosts[i];
        const progress = ((i + 1) / totalPosts) * 100;
        setUploadProgress(progress);

        try {
          // Upload to selected platforms
          const selectedPlatformsForPost = Object.entries(post.platforms)
            .filter(([_, selected]) => selected)
            .map(([platform, _]) => platform);

          for (const platform of selectedPlatformsForPost) {
            const formData = new FormData();
            formData.append('image', post.file);
            formData.append('description', post.description || '');
            formData.append('userId', localStorage.getItem('userId') || '1');
            formData.append('platform', platform);
            formData.append('postType', 'image'); // Required field for backend
            formData.append('date', post.scheduledDate);
            formData.append('time', post.scheduledTime);
            formData.append('pageID', ''); // Page ID will be handled by backend
            
            const response = await fetch('http://localhost:5000/api/save-post', {
              method: 'POST',
              body: formData
            });

            if (response.ok) {
              successCount++;
            } else {
              const errorData = await response.text();
              console.error(`Upload failed for ${platform}:`, errorData);
              failCount++;
            }
          }
        } catch (error) {
          console.error('Upload error:', error);
          failCount++;
        }
      }

      showToast({ 
        message: `Publishing complete! ${successCount} successful, ${failCount} failed`, 
        isError: failCount > 0 
      });

      if (onUploadComplete) {
        onUploadComplete();
      }

      // Clear queue after successful posting
      if (successCount > 0) {
        setQueuedPosts([]);
        setUploadProgress(0);
      }
    } catch (error) {
      console.error('Posting error:', error);
      showToast({ message: 'Posting failed', isError: true });
    } finally {
      setIsPosting(false);
    }
  };

  const handleBulkUpload = async () => {
    if (posts.length === 0) {
      showToast({ message: 'No posts to upload', isError: true });
      return;
    }

    // Check if any post has at least one platform selected
    const hasSelectedPlatforms = posts.some(post => 
      Object.values(post.platforms).some(Boolean)
    );
    if (!hasSelectedPlatforms) {
      showToast({ message: 'Please select at least one platform for your posts', isError: true });
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    try {
      const totalPosts = posts.length;
      let successCount = 0;
      let failCount = 0;

      for (let i = 0; i < posts.length; i++) {
        const post = posts[i];
        const progress = ((i + 1) / totalPosts) * 100;
        setUploadProgress(progress);

        try {
          // Upload to selected platforms
          const selectedPlatformsForPost = Object.entries(post.platforms)
            .filter(([_, selected]) => selected)
            .map(([platform, _]) => platform);

          for (const platform of selectedPlatformsForPost) {
            const formData = new FormData();
            formData.append('image', post.file);
            formData.append('description', post.description || '');
            formData.append('userId', localStorage.getItem('userId') || '1');
            formData.append('platform', platform);
            formData.append('postType', 'image'); // Required field for backend
            formData.append('date', post.scheduledDate);
            formData.append('time', post.scheduledTime);
            formData.append('pageID', ''); // Page ID will be handled by backend
            
            const response = await fetch('http://localhost:5000/api/save-post', {
              method: 'POST',
              body: formData
            });

            if (response.ok) {
              successCount++;
              updatePost(post.id, { status: 'success' });
            } else {
              const errorData = await response.text();
              console.error(`Upload failed for ${platform}:`, errorData);
              failCount++;
              updatePost(post.id, { status: 'failed' });
            }
          }
        } catch (error) {
          console.error('Upload error:', error);
          failCount++;
          updatePost(post.id, { status: 'failed' });
        }
      }

      showToast({ 
        message: `Upload complete! ${successCount} successful, ${failCount} failed`, 
        isError: failCount > 0 
      });

      if (onUploadComplete) {
        onUploadComplete();
      }

      // Reset after successful upload
      if (successCount > 0) {
        setPosts([]);
        setSelectedFiles([]);
        setUploadProgress(0);
      }
    } catch (error) {
      console.error('Bulk upload error:', error);
      showToast({ message: 'Bulk upload failed', isError: true });
    } finally {
      setIsUploading(false);
    }
  };

  const getFilePreview = (file) => {
    if (file.type.startsWith('image/')) {
      return URL.createObjectURL(file);
    }
    return null;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'success': return 'text-green-600';
      case 'failed': return 'text-red-600';
      case 'uploading': return 'text-blue-600';
      case 'queued': return 'text-purple-600';
      case 'posting': return 'text-orange-600';
      default: return 'text-gray-600';
    }
  };

  return (
    <div className="space-y-6">
      {/* Platform Selector */}
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Select Platforms for Bulk Upload
        </h3>
        <div className="flex flex-wrap gap-4">
          {platforms.map((platform) => (
            <button
              key={platform.key}
              onClick={() => togglePlatform(platform.key)}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg border-2 transition-all ${
                selectedPlatforms[platform.key]
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                  : 'border-gray-200 dark:border-gray-600 hover:border-gray-300'
              }`}
            >
              <img 
                src={platform.icon} 
                alt={platform.name}
                className="w-6 h-6 rounded"
              />
              <span className="font-medium text-gray-900 dark:text-white">
                {platform.name}
              </span>
              {selectedPlatforms[platform.key] && (
                <span className="text-blue-500">✓</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* File Upload Area */}
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
        <div
          className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
            dragActive 
              ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' 
              : 'border-gray-300 dark:border-gray-600 hover:border-gray-400'
          }`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <div className="text-4xl mb-4">📁</div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Drag & Drop Files Here
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            Upload multiple images and videos (max 100MB each)
          </p>
          <p className="text-sm text-gray-500 mb-4">
            Supports: JPG, PNG, GIF, WebP, MP4, MOV, AVI, WebM, MKV, WMV
          </p>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-6 py-2 bg-primaryColor hover:bg-primaryColor/90 text-white rounded-lg transition-colors"
          >
            Choose Files
          </button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,video/*,.mov,.gif,.webm,.mkv,.avi,.wmv"
            onChange={handleFileInput}
            className="hidden"
          />
        </div>
      </div>

      {/* Upload Progress */}
      {isUploading && (
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-900 dark:text-white">
              Uploading Posts...
            </span>
            <span className="text-sm text-gray-600 dark:text-gray-400">
              {Math.round(uploadProgress)}%
            </span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <div 
              className="bg-primaryColor h-2 rounded-full transition-all duration-300"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Posts Preview */}
      {posts.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Posts Preview ({posts.length} posts)
          </h3>
          <div className="grid gap-4">
            {posts.map((post) => (
              <div key={post.id} className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                <div className="flex gap-4">
                  {/* File Preview */}
                  <div className="flex-shrink-0">
                    {getFilePreview(post.file) ? (
                      <img
                        src={getFilePreview(post.file)}
                        alt="Preview"
                        className="w-20 h-20 object-cover rounded-lg"
                      />
                    ) : (
                      <div className="w-20 h-20 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                        <span className="text-2xl">🎥</span>
                      </div>
                    )}
                  </div>

                  {/* Post Details */}
                  <div className="flex-1 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-900 dark:text-white">
                        {post.file.name}
                      </span>
                      <button
                        onClick={() => removePost(post.id)}
                        className="text-red-500 hover:text-red-700"
                      >
                        ✕
                      </button>
                    </div>

                    {/* Description Input */}
                    <textarea
                      value={post.description}
                      onChange={(e) => updatePost(post.id, { description: e.target.value })}
                      placeholder="Add description for this post..."
                      className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
                      rows={2}
                    />

                    {/* Platform Selection for Individual Post */}
                    <div className="flex gap-2">
                      {platforms.map((platform) => (
                        <button
                          key={platform.key}
                          onClick={() => togglePostPlatform(post.id, platform.key)}
                          className={`flex items-center gap-1 px-2 py-1 rounded text-xs ${
                            post.platforms[platform.key]
                              ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/20'
                              : 'bg-gray-100 text-gray-600 dark:bg-gray-700'
                          }`}
                        >
                          <img src={platform.icon} alt={platform.name} className="w-3 h-3" />
                          {platform.name}
                        </button>
                      ))}
                    </div>

                    {/* Schedule Settings */}
                    <div className="flex gap-2">
                      <input
                        type="date"
                        value={post.scheduledDate}
                        onChange={(e) => updatePost(post.id, { scheduledDate: e.target.value })}
                        className="px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                      />
                      <input
                        type="time"
                        value={post.scheduledTime}
                        onChange={(e) => updatePost(post.id, { scheduledTime: e.target.value })}
                        className="px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                      />
                    </div>

                    {/* Status */}
                    <div className={`text-sm font-medium ${getStatusColor(post.status)}`}>
                      Status: {post.status}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      {posts.length > 0 && (
        <div className="flex justify-center gap-4">
          <button
            onClick={handleQueuePosts}
            className="px-8 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold transition-colors"
          >
            📋 Queue {posts.length} Posts
          </button>
          <button
            onClick={handleBulkUpload}
            disabled={isUploading}
            className="px-8 py-3 bg-primaryColor hover:bg-primaryColor/90 text-white rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isUploading ? 'Uploading...' : `🚀 Upload ${posts.length} Posts`}
          </button>
        </div>
      )}

      {/* Queue Section */}
      {queuedPosts.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              📋 Queue ({queuedPosts.length} posts)
            </h3>
            <div className="flex gap-2">
              <button
                onClick={handlePostQueuedPosts}
                disabled={isPosting}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isPosting ? 'Posting...' : '🚀 Post All'}
              </button>
              <button
                onClick={clearQueue}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors"
              >
                🗑️ Clear Queue
              </button>
            </div>
          </div>

          {/* Queue Progress */}
          {isPosting && (
            <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-900 dark:text-white">
                  Publishing Posts...
                </span>
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  {Math.round(uploadProgress)}%
                </span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div 
                  className="bg-green-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Queued Posts */}
          <div className="grid gap-4">
            {queuedPosts.map((post) => (
              <div key={post.id} className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                <div className="flex gap-4">
                  {/* File Preview */}
                  <div className="flex-shrink-0">
                    {getFilePreview(post.file) ? (
                      <img
                        src={getFilePreview(post.file)}
                        alt="Preview"
                        className="w-20 h-20 object-cover rounded-lg"
                      />
                    ) : (
                      <div className="w-20 h-20 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                        <span className="text-2xl">🎥</span>
                      </div>
                    )}
                  </div>

                  {/* Post Details */}
                  <div className="flex-1 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-900 dark:text-white">
                        {post.file.name}
                      </span>
                      <button
                        onClick={() => removeQueuedPost(post.id)}
                        className="text-red-500 hover:text-red-700"
                      >
                        ✕
                      </button>
                    </div>

                    {/* Description */}
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {post.description || 'No description'}
                    </p>

                    {/* Platform Selection */}
                    <div className="flex gap-2">
                      {platforms.map((platform) => (
                        <span
                          key={platform.key}
                          className={`flex items-center gap-1 px-2 py-1 rounded text-xs ${
                            post.platforms[platform.key]
                              ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/20'
                              : 'bg-gray-100 text-gray-600 dark:bg-gray-700'
                          }`}
                        >
                          <img src={platform.icon} alt={platform.name} className="w-3 h-3" />
                          {platform.name}
                        </span>
                      ))}
                    </div>

                    {/* Schedule Settings */}
                    <div className="flex gap-2 text-sm text-gray-600 dark:text-gray-400">
                      <span>📅 {post.scheduledDate}</span>
                      <span>🕐 {post.scheduledTime}</span>
                    </div>

                    {/* Status */}
                    <div className={`text-sm font-medium ${getStatusColor(post.status)}`}>
                      Status: {post.status}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default EnhancedBulkUpload;
