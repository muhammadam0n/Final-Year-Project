import React, { useState } from "react";
import Container from "../../Components/Container";
import { showToast } from "../../Components/Toast";
import EnhancedBulkUpload from "./components/EnhancedBulkUpload";

const BulkPosting = () => {
  const [activeTab, setActiveTab] = useState("enhanced"); // "enhanced" or "csv"
  
  // Enhanced upload modal states
  const [showEnhancedUploadModal, setShowEnhancedUploadModal] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [selectedPlatforms, setSelectedPlatforms] = useState([]);
  const [postDescriptions, setPostDescriptions] = useState({});
  const [scheduledDate, setScheduledDate] = useState("");
  const [scheduledTime, setScheduledTime] = useState("");
  const [bulkUploading, setBulkUploading] = useState(false);

  // CSV upload states
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [csvFile, setCsvFile] = useState(null);
  const [bulkPosts, setBulkPosts] = useState([]);
  const [uploading, setUploading] = useState(false);

  const handleCSVUpload = (event) => {
    const file = event.target.files[0];
    if (file && file.type === "text/csv") {
      setCsvFile(file);
      parseCSV(file);
    } else {
      showToast({ message: "Please upload a valid CSV file", isError: true });
    }
  };

  const parseCSV = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target.result;
      const lines = text.split('\n');
      const headers = lines[0].split(',').map(h => h.trim());
      
      const parsedPosts = lines.slice(1).filter(line => line.trim()).map((line, index) => {
        const values = line.split(',').map(v => v.trim());
        const post = {};
        headers.forEach((header, i) => {
          post[header.toLowerCase()] = values[i] || '';
        });
        post.id = index;
        return post;
      });

      setBulkPosts(parsedPosts);
      setShowUploadModal(true);
    };
    reader.readAsText(file);
  };

  const handleBulkUpload = async () => {
    if (bulkPosts.length === 0) return;

    setUploading(true);
    try {
      // Process each post
      for (const post of bulkPosts) {
        const formData = new FormData();
        formData.append("description", post.description || post.caption || post.message || "");
        formData.append("platform", post.platform || "facebook");
        formData.append("postType", "image"); // Required field for backend
        formData.append("date", post.date || new Date().toISOString().split('T')[0]);
        formData.append("time", post.time || "12:00");
        formData.append("userId", localStorage.getItem("userId") || "1");
        formData.append("pageID", ""); // Page ID will be handled by backend
        
        // Handle image URL if provided
        if (post.image_url || post.image) {
          // Convert URL to blob for upload
          try {
            const response = await fetch(post.image_url || post.image);
            const blob = await response.blob();
            formData.append("image", blob, "image.jpg");
          } catch (error) {
            console.log("Image processing failed for:", post.image_url);
          }
        }

        await fetch("http://localhost:5000/api/save-post", {
          method: "POST",
          body: formData
        });
      }

      showToast({ message: `Successfully uploaded ${bulkPosts.length} posts`, isError: false });
      setShowUploadModal(false);
      setBulkPosts([]);
      setCsvFile(null);
    } catch (error) {
      console.error("Bulk upload error:", error);
      showToast({ message: "Bulk upload failed", isError: true });
    } finally {
      setUploading(false);
    }
  };

  const downloadCSVTemplate = () => {
    const template = `description,platform,date,time,image_url
"Your post description here",facebook,2024-01-15,14:30,https://example.com/image.jpg
"Another post description",instagram,2024-01-16,10:00,https://example.com/image2.jpg
"LinkedIn post",linkedin,2024-01-17,16:00,https://example.com/image3.jpg`;
    
    const blob = new Blob([template], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bulk_posts_template.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  // Enhanced bulk upload functions
  const handleFileSelect = (event) => {
    const files = Array.from(event.target.files);
    const validFiles = files.filter(file => {
      const isImage = file.type.startsWith('image/');
      const isVideo = file.type.startsWith('video/');
      // Additional format support
      const isMOV = file.name.toLowerCase().endsWith('.mov');
      const isGIF = file.name.toLowerCase().endsWith('.gif');
      const isWebM = file.name.toLowerCase().endsWith('.webm');
      const isMKV = file.name.toLowerCase().endsWith('.mkv');
      const isAVI = file.name.toLowerCase().endsWith('.avi');
      const isWMV = file.name.toLowerCase().endsWith('.wmv');
      
      return isImage || isVideo || isMOV || isGIF || isWebM || isMKV || isAVI || isWMV;
    });

    if (validFiles.length !== files.length) {
      showToast({ message: "Some files were skipped. Only supported image and video formats are allowed.", isError: true });
    }

    setSelectedFiles(prev => [...prev, ...validFiles]);
  };

  const removeFile = (index) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    // Also remove description if exists
    const fileId = `file_${index}`;
    setPostDescriptions(prev => {
      const newDescriptions = { ...prev };
      delete newDescriptions[fileId];
      return newDescriptions;
    });
  };

  const handlePlatformToggle = (platformName) => {
    setSelectedPlatforms(prev => 
      prev.includes(platformName) 
        ? prev.filter(p => p !== platformName)
        : [...prev, platformName]
    );
  };

  const handleDescriptionChange = (fileIndex, description) => {
    const fileId = `file_${fileIndex}`;
    setPostDescriptions(prev => ({
      ...prev,
      [fileId]: description
    }));
  };

  const handleEnhancedBulkUpload = async () => {
    if (selectedFiles.length === 0) {
      showToast({ message: "Please select at least one file", isError: true });
      return;
    }

    if (selectedPlatforms.length === 0) {
      showToast({ message: "Please select at least one platform", isError: true });
      return;
    }

    setBulkUploading(true);
    try {
      const uploadPromises = [];

      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        const fileId = `file_${i}`;
        const description = postDescriptions[fileId] || "";

        for (const platformName of selectedPlatforms) {
          const formData = new FormData();
          formData.append("description", description);
          formData.append("platform", platformName);
          formData.append("postType", "image"); // Required field for backend
          formData.append("date", scheduledDate || new Date().toISOString().split('T')[0]);
          formData.append("time", scheduledTime || "12:00");
          formData.append("userId", localStorage.getItem("userId") || "1");
          formData.append("image", file); // Changed from "media" to "image" to match backend
          formData.append("pageID", ""); // Page ID will be handled by backend

          uploadPromises.push(
            fetch("http://localhost:5000/api/save-post", {
              method: "POST",
              body: formData
            })
          );
        }
      }

      await Promise.all(uploadPromises);
      
      showToast({ 
        message: `Successfully uploaded ${selectedFiles.length} files to ${selectedPlatforms.length} platform(s)`, 
        isError: false 
      });
      
      // Reset form
      setShowEnhancedUploadModal(false);
      setSelectedFiles([]);
      setSelectedPlatforms([]);
      setPostDescriptions({});
      setScheduledDate("");
      setScheduledTime("");
    } catch (error) {
      console.error("Enhanced bulk upload error:", error);
      showToast({ message: "Bulk upload failed", isError: true });
    } finally {
      setBulkUploading(false);
    }
  };

  const resetEnhancedUpload = () => {
    setSelectedFiles([]);
    setSelectedPlatforms([]);
    setPostDescriptions({});
    setScheduledDate("");
    setScheduledTime("");
    setShowEnhancedUploadModal(false);
  };

  return (
    <Container>
      <div className="md:py-8 py-5">
        {/* Header Section */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-black dark:text-white mb-2">Bulk Posting</h1>
            <p className="text-gray-600 dark:text-gray-400">
              Upload and schedule multiple social media posts across all platforms at once
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-3">
            <button 
              onClick={downloadCSVTemplate}
              className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg border transition-colors"
            >
              📥 Download Template
            </button>
            <button 
              onClick={() => setShowUploadModal(true)}
              className="px-4 py-2 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded-lg border transition-colors"
            >
              📤 CSV Upload
            </button>
            <button 
              onClick={() => setShowEnhancedUploadModal(true)}
              className="px-6 py-2 bg-primaryColor hover:bg-primaryColor/90 text-white rounded-lg transition-colors"
            >
              🚀 Enhanced Upload
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="mb-8">
          <div className="border-b border-gray-200 dark:border-gray-700">
            <nav className="-mb-px flex space-x-8">
              <button
                onClick={() => setActiveTab("enhanced")}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === "enhanced"
                    ? "border-primaryColor text-primaryColor"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                }`}
              >
                🚀 Enhanced Upload
              </button>
              <button
                onClick={() => setActiveTab("csv")}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === "csv"
                    ? "border-primaryColor text-primaryColor"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                }`}
              >
                📊 CSV Upload
              </button>
            </nav>
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === "enhanced" && (
          <EnhancedBulkUpload onUploadComplete={() => {}} />
        )}

        {activeTab === "csv" && (
          <div className="space-y-6">
            <div className="text-center py-12">
              <div className="text-6xl mb-4">📊</div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">CSV Upload</h3>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                Upload a CSV file with multiple posts to schedule them all at once
              </p>
              <button 
                onClick={() => setShowUploadModal(true)}
                className="px-6 py-2 bg-primaryColor hover:bg-primaryColor/90 text-white rounded-lg transition-colors"
              >
                📤 Upload CSV File
              </button>
            </div>
          </div>
        )}

        {/* Bulk Upload Modal */}
        {showUploadModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Bulk Upload Posts</h2>
                <p className="text-gray-600 dark:text-gray-400 mt-1">
                  Upload a CSV file with multiple posts to schedule them all at once
                </p>
              </div>
              
              <div className="p-6">
                {!csvFile ? (
                  <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-8 text-center">
                    <div className="text-4xl mb-4">📁</div>
                    <p className="text-gray-600 dark:text-gray-400 mb-4">
                      Drag and drop your CSV file here, or click to browse
                    </p>
                    <input
                      type="file"
                      accept=".csv"
                      onChange={handleCSVUpload}
                      className="hidden"
                      id="csv-upload"
                    />
                    <label
                      htmlFor="csv-upload"
                      className="px-6 py-2 bg-primaryColor hover:bg-primaryColor/90 text-white rounded-lg cursor-pointer transition-colors"
                    >
                      Choose CSV File
                    </label>
                  </div>
                ) : (
                  <div>
                    <div className="mb-4">
                      <h3 className="font-medium text-gray-900 dark:text-white mb-2">
                        CSV File: {csvFile.name}
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {bulkPosts.length} posts found
                      </p>
                    </div>
                    
                    <div className="max-h-64 overflow-y-auto border rounded-lg">
                      <table className="w-full text-sm">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                          <tr>
                            <th className="px-4 py-2 text-left text-gray-700 dark:text-gray-300">Description</th>
                            <th className="px-4 py-2 text-left text-gray-700 dark:text-gray-300">Platform</th>
                            <th className="px-4 py-2 text-left text-gray-700 dark:text-gray-300">Date</th>
                          </tr>
                        </thead>
                        <tbody>
                          {bulkPosts.slice(0, 10).map((post, index) => (
                            <tr key={index} className="border-t dark:border-gray-600">
                              <td className="px-4 py-2 text-gray-900 dark:text-white">
                                {(post.description || post.caption || post.message || '').substring(0, 50)}...
                              </td>
                              <td className="px-4 py-2 text-gray-600 dark:text-gray-400">
                                {post.platform || 'facebook'}
                              </td>
                              <td className="px-4 py-2 text-gray-600 dark:text-gray-400">
                                {post.date || 'Today'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {bulkPosts.length > 10 && (
                        <div className="p-4 text-center text-gray-500">
                          ... and {bulkPosts.length - 10} more posts
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
              
              <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3">
                <button
                  onClick={() => {
                    setShowUploadModal(false);
                    setCsvFile(null);
                    setBulkPosts([]);
                  }}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
                >
                  Cancel
                </button>
                {csvFile && (
                  <button
                    onClick={handleBulkUpload}
                    disabled={uploading}
                    className="px-6 py-2 bg-primaryColor hover:bg-primaryColor/90 text-white rounded-lg transition-colors disabled:opacity-50"
                  >
                    {uploading ? "Uploading..." : `Upload ${bulkPosts.length} Posts`}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Enhanced Bulk Upload Modal */}
        {showEnhancedUploadModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Enhanced Bulk Upload</h2>
                <p className="text-gray-600 dark:text-gray-400 mt-1">
                  Upload multiple images/videos and select platforms for bulk posting
                </p>
              </div>
              
              <div className="p-6">
                {/* File Upload Section */}
                <div className="mb-6">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Select Media Files</h3>
                  <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-8 text-center">
                    <div className="text-4xl mb-4">📁</div>
                    <p className="text-gray-600 dark:text-gray-400 mb-4">
                      Drag and drop your images/videos here, or click to browse
                    </p>
                    <input
                      type="file"
                      accept="image/*,video/*,.mov,.gif,.webm,.mkv,.avi,.wmv"
                      multiple
                      onChange={handleFileSelect}
                      className="hidden"
                      id="media-upload"
                    />
                    <label
                      htmlFor="media-upload"
                      className="px-6 py-2 bg-primaryColor hover:bg-primaryColor/90 text-white rounded-lg cursor-pointer transition-colors"
                    >
                      Choose Files
                    </label>
                    <p className="text-sm text-gray-500 mt-2">
                      Supports images (JPG, PNG, GIF, WebP) and videos (MP4, MOV, AVI, WebM, MKV, WMV)
                    </p>
                  </div>
                  
                  {/* Selected Files Preview */}
                  {selectedFiles.length > 0 && (
                    <div className="mt-4">
                      <h4 className="font-medium text-gray-900 dark:text-white mb-2">
                        Selected Files ({selectedFiles.length})
                      </h4>
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {selectedFiles.map((file, index) => (
                          <div key={index} className="relative bg-gray-100 dark:bg-gray-700 rounded-lg overflow-hidden">
                            {file.type.startsWith('image/') ? (
                              <img
                                src={URL.createObjectURL(file)}
                                alt={`Preview ${index + 1}`}
                                className="w-full h-24 object-cover"
                              />
                            ) : (
                              <div className="w-full h-24 flex items-center justify-center bg-gray-200 dark:bg-gray-600">
                                <span className="text-2xl">🎥</span>
                              </div>
                            )}
                            <button
                              onClick={() => removeFile(index)}
                              className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600"
                            >
                              ×
                            </button>
                            <div className="p-2">
                              <p className="text-xs text-gray-600 dark:text-gray-400 truncate">
                                {file.name}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Platform Selection */}
                <div className="mb-6">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Select Platforms</h3>
                  <div className="flex flex-wrap gap-3">
                    {[
                      { name: 'facebook', label: 'Facebook', icon: '📘' },
                      { name: 'instagram', label: 'Instagram', icon: '📷' },
                      { name: 'linkedin', label: 'LinkedIn', icon: '💼' }
                    ].map((platform) => (
                      <button
                        key={platform.name}
                        onClick={() => handlePlatformToggle(platform.name)}
                        className={`px-4 py-2 rounded-lg border transition-colors flex items-center gap-2 ${
                          selectedPlatforms.includes(platform.name)
                            ? 'bg-primaryColor text-white border-primaryColor'
                            : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600'
                        }`}
                      >
                        <span>{platform.icon}</span>
                        <span>{platform.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Scheduling */}
                <div className="mb-6">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Schedule Posts</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Date
                      </label>
                      <input
                        type="date"
                        value={scheduledDate}
                        onChange={(e) => setScheduledDate(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primaryColor"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Time
                      </label>
                      <input
                        type="time"
                        value={scheduledTime}
                        onChange={(e) => setScheduledTime(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primaryColor"
                      />
                    </div>
                  </div>
                </div>

                {/* Descriptions */}
                {selectedFiles.length > 0 && (
                  <div className="mb-6">
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Post Descriptions</h3>
                    <div className="space-y-4">
                      {selectedFiles.map((file, index) => (
                        <div key={index} className="border border-gray-200 dark:border-gray-600 rounded-lg p-4">
                          <div className="flex items-center gap-3 mb-3">
                            {file.type.startsWith('image/') ? (
                              <img
                                src={URL.createObjectURL(file)}
                                alt={`Preview ${index + 1}`}
                                className="w-12 h-12 object-cover rounded"
                              />
                            ) : (
                              <div className="w-12 h-12 bg-gray-200 dark:bg-gray-600 rounded flex items-center justify-center">
                                <span className="text-lg">🎥</span>
                              </div>
                            )}
                            <div>
                              <p className="font-medium text-gray-900 dark:text-white">{file.name}</p>
                              <p className="text-sm text-gray-500">
                                {file.type.startsWith('image/') ? 'Image' : 'Video'} • {(file.size / 1024 / 1024).toFixed(1)} MB
                              </p>
                            </div>
                          </div>
                          <textarea
                            placeholder={`Enter description for ${file.name}...`}
                            value={postDescriptions[`file_${index}`] || ''}
                            onChange={(e) => handleDescriptionChange(index, e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primaryColor resize-none"
                            rows={3}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              
              <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3">
                <button
                  onClick={resetEnhancedUpload}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleEnhancedBulkUpload}
                  disabled={bulkUploading || selectedFiles.length === 0 || selectedPlatforms.length === 0}
                  className="px-6 py-2 bg-primaryColor hover:bg-primaryColor/90 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {bulkUploading 
                    ? "Uploading..." 
                    : `Post ${selectedFiles.length} files to ${selectedPlatforms.length} platform(s)`
                  }
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Container>
  );
};

export default BulkPosting;
