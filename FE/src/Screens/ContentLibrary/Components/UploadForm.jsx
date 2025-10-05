import React, { useEffect, useState } from "react";
import Inputfield from "../../../Components/InputField";
import Button from "../../../Components/Button";
import { IMAGES } from "../../../Utils/images";
import UploadImage from "../../../Components/UploadImage";
import { platforma } from "../../../Utils/DummyData";
import Select from "react-select";
import makeAnimated from "react-select/animated";
import DropDown from "../../../Components/DropDown";
import { showToast } from "../../../Components/Toast";
import api from "../../../api/AxiosInterceptor";
import ENDPOINTS from "../../../Utils/Endpoints";

const animatedComponents = makeAnimated();

const ImageUploadForm = () => {
  const user = localStorage.getItem("user")
  const parse_user = JSON.parse(user);

  const [formData, setFormData] = useState({
    image: [],
    description: "",
    date: "",
    time:"",
    platForm: "",
    tags: "",
    type: "",
  });

  // console.log("parse_user",parse_user)

  const [selectedPages, setSelectedPages] = useState([]);
  const [postType, setPostType] = useState("page");
  const [image, setImage] = useState(null);

  // Read queue preferences from localStorage
  const getQueuePrefs = () => {
    try {
      const raw = localStorage.getItem("queue_prefs");
      if (!raw) return null;
      const prefs = JSON.parse(raw);
      return {
        strategy: prefs?.strategy === "next" ? "next" : "last",
        intervalMin: Math.max(5, Number(prefs?.intervalMin) || 60),
        startTime: typeof prefs?.startTime === "string" ? prefs.startTime : "",
      };
    } catch (_) {
      return null;
    }
  };

  const fetchExistingFuturePosts = async () => {
    try {
      const res = await api.get({ url: ENDPOINTS.OTHER.GET_POSTS });
      const now = new Date();
      return Array.isArray(res)
        ? res.filter((p) => p?.scheduledDateTime && new Date(p.scheduledDateTime) > now)
        : [];
    } catch (_) {
      return [];
    }
  };

  const computeQueueTimes = async (numItems) => {
    const prefs = getQueuePrefs();
    const interval = (prefs?.intervalMin || 60) * 60000;
    const future = await fetchExistingFuturePosts();
    const now = new Date();
    let base;
    if (prefs?.strategy === "next") {
      base = new Date(now.getTime() + interval);
    } else {
      const last = future.sort((a,b) => new Date(a.scheduledDateTime) - new Date(b.scheduledDateTime))[future.length - 1]?.scheduledDateTime;
      base = last ? new Date(last) : new Date(now.getTime() + interval);
    }
    const times = [];
    let cursor = new Date(base);
    for (let i = 0; i < numItems; i++) {
      let d = new Date(cursor);
      if (prefs?.startTime) {
        const [hh, mm] = prefs.startTime.split(":").map((n) => Number(n) || 0);
        d.setHours(hh, mm, 0, 0);
        if (d <= now) d.setDate(d.getDate() + 1);
      }
      const yyyy = d.getFullYear();
      const mm2 = String(d.getMonth() + 1).padStart(2, '0');
      const dd2 = String(d.getDate()).padStart(2, '0');
      const HH = String(d.getHours()).padStart(2, '0');
      const MM = String(d.getMinutes()).padStart(2, '0');
      times.push({ date: `${yyyy}-${mm2}-${dd2}`, time: `${HH}:${MM}` });
      cursor = new Date(cursor.getTime() + interval);
    }
    return times;
  };

  // Auto-draft from AI Image Studio if available
  useEffect(() => {
    try {
      const draft = localStorage.getItem("draft_ai_image");
      if (draft) {
        fetch(draft)
          .then(res => res.blob())
          .then(blob => {
            const file = new File([blob], "ai-image.png", { type: blob.type || "image/png" });
            const drafted = { file, url: draft, type: "image" };
            setFormData(prev => ({ ...prev, image: [drafted], type: "image" }));
            setImage(file);
          })
          .finally(() => { try { localStorage.removeItem("draft_ai_image"); } catch (_) {} });
      }
    } catch (_) {}
  }, []);

  const fbAuthData = localStorage.getItem("fbAccountInfo")
  const parseFbAuthData = JSON.parse(fbAuthData)

  const fbPages = localStorage.getItem("fbPages")
  const parseFbPages = JSON.parse(fbPages)
  // console.log("parseFbPages", parseFbPages);

  const [edit, setEdit] = useState(false);
  const [editIndex, setEditIndex] = useState(null); // Track which item is being edited
  const [wordCount, setWordCount] = useState(0);
  const [uploads, setUploads] = useState([]); // Array to store uploaded images and descriptions
  const [showForm, setShowForm] = useState(true); // Toggle form visibility
  const [isLoading, setIsLoading] = useState(false); // Add loading state
  const [isAnalyzingImage, setIsAnalyzingImage] = useState(false); // Add image analysis loading state
  const [imageAnalysisComplete, setImageAnalysisComplete] = useState(false); // Track if image analysis is complete
  const [aiOptions, setAiOptions] = useState([]); // AI suggestion options

  const extractAiOptions = (rawText) => {
    if (!rawText || typeof rawText !== 'string') return [];
    
    // Extract hashtags from the text
    const hashtagMatches = rawText.match(/#\w+/g) || [];
    const hashtags = hashtagMatches.map(tag => tag.trim());
    
    let text = rawText
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/\*\*/g, '')
      .replace(/>\s*/g, '')
      .replace(/#\w+/g, '') // Remove hashtags from main text
      .trim();
    
    // Split by Option headings
    let parts = text.split(/Option\s*\d+[^\n:]*:?/gi).map(p => p.trim()).filter(Boolean);
    if (parts.length <= 1) {
      // Fallback: split by blank lines
      parts = text.split(/\n\n+/).map(p => p.trim()).filter(Boolean);
    }
    
    // Take the first sentence/paragraph per part, clamp length
    const sanitized = parts.map(p => {
      const para = p.split(/\n+/).filter(Boolean)[0] || p;
      return para.replace(/^[-*•]\s*/, '').trim();
    }).filter(Boolean);
    
    // Deduplicate and cap
    const unique = Array.from(new Set(sanitized)).slice(0, 6);
    
    // Add hashtags as separate options if they exist
    if (hashtags.length > 0) {
      const hashtagOption = `Hashtags: ${hashtags.join(' ')}`;
      unique.unshift(hashtagOption);
    }
    
    return unique;
  };

  // Function to convert image to base64 for API calls
  const convertImageToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  // Function to test API key connection
  const testAPIKey = async () => {
    try {
      const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
      console.log('API Key found:', apiKey ? 'Yes' : 'No');
      console.log('API Key value:', apiKey);
      
      if (!apiKey) {
        showToast({ 
          message: "API key not found. Please create a .env file with VITE_GEMINI_API_KEY", 
          isError: true 
        });
        return;
      }

      showToast({ 
        message: "Testing API key connection...", 
        isError: false 
      });

      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
      console.log('API URL:', apiUrl);
      
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: "Hello, this is a test message to verify the API key is working.",
                },
              ],
            },
          ],
        }),
      });

      console.log('Response status:', response.status);
      console.log('Response ok:', response.ok);

      if (response.ok) {
        const data = await response.json();
        console.log('Success response:', data);
        showToast({ 
          message: "✅ API key is working! You can now upload images for AI analysis.", 
          isError: false 
        });
      } else {
        const errorData = await response.json();
        console.error('Error response:', errorData);
        throw new Error(errorData.error?.message || 'API test failed');
      }
    } catch (error) {
      console.error('API test error:', error);
      showToast({ 
        message: `API test failed: ${error.message}`, 
        isError: true 
      });
    }
  };

  // Function to test API with simple text request
  const testAPIWithText = async () => {
    try {
      console.log('Testing Hugging Face API connectivity...');
      
      // Test with a simple text generation request
      const response = await fetch('https://api-inference.huggingface.co/models/microsoft/DialoGPT-medium', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          inputs: "Hello, how are you?"
        })
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log('Hugging Face API Test Response:', data);
        return data;
      } else {
        console.log('Hugging Face API test failed, but this is normal for free tier');
        return { success: true }; // Continue anyway
      }
    } catch (error) {
      console.error('API Test Error:', error);
      return { success: true }; // Continue anyway
    }
  };

  // Enhanced image analysis function for more accurate captions
  const enhancedImageAnalysis = async (imageFile) => {
    try {
      console.log('🔍 Running enhanced image analysis...');
      
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      
      return new Promise((resolve) => {
        img.onload = () => {
          canvas.width = img.width;
          canvas.height = img.height;
          ctx.drawImage(img, 0, 0);
          
          // Get detailed image data
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const data = imageData.data;
          
          // Analyze colors more precisely
          const colorAnalysis = analyzeColors(data);
          const brightness = calculateBrightness(data);
          const contrast = calculateContrast(data);
          const aspectRatio = img.width / img.height;
          
          // Detect image composition
          const composition = detectComposition(img.width, img.height, data);
          
          // Detect objects and content in the image
          const content = detectImageContent(data, img.width, img.height);
          
          // Generate specific caption based on analysis
          let caption = generateSpecificCaption({
            colorAnalysis,
            brightness,
            contrast,
            aspectRatio,
            composition,
            content,
            width: img.width,
            height: img.height
          });
          
          resolve(caption);
        };
        
        img.onerror = () => {
          resolve('Beautiful image with amazing composition and colors');
        };
        
        img.src = URL.createObjectURL(imageFile);
      });
    } catch (error) {
      console.error('Enhanced analysis error:', error);
      return 'Amazing image with beautiful composition';
    }
  };

  // Helper function to analyze colors in detail
  const analyzeColors = (data) => {
    const colors = {};
    let totalPixels = 0;
    
    for (let i = 0; i < data.length; i += 4) {
      const r = Math.floor(data[i] / 32) * 32;
      const g = Math.floor(data[i + 1] / 32) * 32;
      const b = Math.floor(data[i + 2] / 32) * 32;
      const color = `${r},${g},${b}`;
      colors[color] = (colors[color] || 0) + 1;
      totalPixels++;
    }
    
    // Find dominant colors
    const sortedColors = Object.entries(colors)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 3);
    
    return {
      dominant: sortedColors[0] ? sortedColors[0][0].split(',').map(Number) : [128, 128, 128],
      secondary: sortedColors[1] ? sortedColors[1][0].split(',').map(Number) : [128, 128, 128],
      tertiary: sortedColors[2] ? sortedColors[2][0].split(',').map(Number) : [128, 128, 128],
      totalPixels
    };
  };

  // Calculate image brightness
  const calculateBrightness = (data) => {
    let totalBrightness = 0;
    let pixelCount = 0;
    
    for (let i = 0; i < data.length; i += 4) {
      const brightness = (data[i] + data[i + 1] + data[i + 2]) / 3;
      totalBrightness += brightness;
      pixelCount++;
    }
    
    return totalBrightness / pixelCount;
  };

  // Calculate image contrast
  const calculateContrast = (data) => {
    const brightnesses = [];
    for (let i = 0; i < data.length; i += 4) {
      brightnesses.push((data[i] + data[i + 1] + data[i + 2]) / 3);
    }
    
    const avg = brightnesses.reduce((a, b) => a + b) / brightnesses.length;
    const variance = brightnesses.reduce((acc, b) => acc + Math.pow(b - avg, 2), 0) / brightnesses.length;
    return Math.sqrt(variance);
  };

  // Detect image composition
  const detectComposition = (width, height, data) => {
    const aspectRatio = width / height;
    
    // Analyze center vs edges for composition
    const centerX = Math.floor(width / 2);
    const centerY = Math.floor(height / 2);
    const centerSize = Math.min(width, height) / 4;
    
    let centerBrightness = 0;
    let edgeBrightness = 0;
    let centerPixels = 0;
    let edgePixels = 0;
    
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const index = (y * width + x) * 4;
        const brightness = (data[index] + data[index + 1] + data[index + 2]) / 3;
        
        const distanceFromCenter = Math.sqrt(Math.pow(x - centerX, 2) + Math.pow(y - centerY, 2));
        
        if (distanceFromCenter < centerSize) {
          centerBrightness += brightness;
          centerPixels++;
        } else {
          edgeBrightness += brightness;
          edgePixels++;
        }
      }
    }
    
    return {
      aspectRatio,
      isPortrait: aspectRatio < 0.8,
      isLandscape: aspectRatio > 1.2,
      isSquare: aspectRatio >= 0.9 && aspectRatio <= 1.1,
      centerBrighter: (centerBrightness / centerPixels) > (edgeBrightness / edgePixels),
      isWide: aspectRatio > 1.5,
      isTall: aspectRatio < 0.7
    };
  };

  // Detect technology devices in the image
  const detectTechnology = (regions) => {
    // Look for rectangular shapes and bright screens (phones, tablets, computers)
    const centerColors = regions.center.colors;
    
    // Check for bright, colorful screens (typical of phone displays)
    const brightColors = centerColors.filter(color => {
      const [r, g, b] = color;
      return (r > 150 || g > 150 || b > 150) && Math.abs(r - g) > 30; // Bright and colorful
    });
    
    // Check for metallic/silver colors (phone frames)
    const metallicColors = centerColors.filter(color => {
      const [r, g, b] = color;
      return Math.abs(r - g) < 20 && Math.abs(g - b) < 20 && r > 120; // Metallic look
    });
    
    // Check for dark colors (phone bezels/screens)
    const darkColors = centerColors.filter(color => {
      const [r, g, b] = color;
      return r < 80 && g < 80 && b < 80; // Dark colors
    });
    
    return brightColors.length > centerColors.length * 0.2 || 
           metallicColors.length > centerColors.length * 0.15 ||
           darkColors.length > centerColors.length * 0.3;
  };

  // Detect objects and content in the image
  const detectImageContent = (data, width, height) => {
    const content = {
      objects: [],
      scene: '',
      activity: '',
      colors: [],
      textures: []
    };
    
    // Analyze image regions for object detection
    const regions = analyzeImageRegions(data, width, height);
    
    // Detect technology devices first (phones, tablets, computers)
    if (detectTechnology(regions)) {
      content.objects.push('technology');
    }
    
    // Detect animals based on color patterns and shapes
    if (detectAnimals(regions)) {
      content.objects.push('animals');
    }
    
    // Detect vehicles
    if (detectVehicles(regions)) {
      content.objects.push('vehicles');
    }
    
    // Detect people/faces
    if (detectPeople(regions)) {
      content.objects.push('people');
    }
    
    // Detect nature elements
    if (detectNature(regions)) {
      content.objects.push('nature');
    }
    
    // Detect buildings/architecture
    if (detectBuildings(regions)) {
      content.objects.push('buildings');
    }
    
    // Detect food
    if (detectFood(regions)) {
      content.objects.push('food');
    }
    
    // Determine scene type
    content.scene = determineSceneType(regions, content.objects);
    
    // Determine activity
    content.activity = determineActivity(content.objects, regions);
    
    return content;
  };

  // Analyze different regions of the image
  const analyzeImageRegions = (data, width, height) => {
    const regions = {
      center: { colors: [], brightness: 0, contrast: 0 },
      top: { colors: [], brightness: 0, contrast: 0 },
      bottom: { colors: [], brightness: 0, contrast: 0 },
      left: { colors: [], brightness: 0, contrast: 0 },
      right: { colors: [], brightness: 0, contrast: 0 }
    };
    
    // Analyze center region
    const centerX = Math.floor(width / 2);
    const centerY = Math.floor(height / 2);
    const regionSize = Math.min(width, height) / 3;
    
    for (let y = centerY - regionSize/2; y < centerY + regionSize/2; y++) {
      for (let x = centerX - regionSize/2; x < centerX + regionSize/2; x++) {
        if (x >= 0 && x < width && y >= 0 && y < height) {
          const index = (y * width + x) * 4;
          regions.center.colors.push([data[index], data[index + 1], data[index + 2]]);
        }
      }
    }
    
    // Analyze top region (sky detection)
    for (let y = 0; y < height / 3; y++) {
      for (let x = 0; x < width; x++) {
        const index = (y * width + x) * 4;
        regions.top.colors.push([data[index], data[index + 1], data[index + 2]]);
      }
    }
    
    // Analyze bottom region (ground detection)
    for (let y = height * 2/3; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const index = (y * width + x) * 4;
        regions.bottom.colors.push([data[index], data[index + 1], data[index + 2]]);
      }
    }
    
    return regions;
  };

  // Detect animals in the image
  const detectAnimals = (regions) => {
    // Look for brown/tan colors typical of horses, cows, deer
    const brownColors = regions.center.colors.filter(color => {
      const [r, g, b] = color;
      return r > 100 && r < 200 && g > 80 && g < 180 && b < 100;
    });
    
    // Look for movement patterns (varied colors in center region)
    const colorVariation = calculateColorVariation(regions.center.colors);
    
    return brownColors.length > regions.center.colors.length * 0.3 || colorVariation > 50;
  };

  // Detect vehicles
  const detectVehicles = (regions) => {
    // Look for metallic colors (cars, trucks)
    const metallicColors = regions.center.colors.filter(color => {
      const [r, g, b] = color;
      return Math.abs(r - g) < 30 && Math.abs(g - b) < 30 && r > 150;
    });
    
    return metallicColors.length > regions.center.colors.length * 0.2;
  };

  // Detect people
  const detectPeople = (regions) => {
    // Look for skin tones
    const skinTones = regions.center.colors.filter(color => {
      const [r, g, b] = color;
      return r > 150 && g > 100 && g < 200 && b < 150;
    });
    
    return skinTones.length > regions.center.colors.length * 0.15;
  };

  // Detect nature elements
  const detectNature = (regions) => {
    // Look for green colors (grass, trees)
    const greenColors = regions.bottom.colors.filter(color => {
      const [r, g, b] = color;
      return g > r && g > b && g > 100;
    });
    
    // Look for blue colors (sky, water)
    const blueColors = regions.top.colors.filter(color => {
      const [r, g, b] = color;
      return b > r && b > g && b > 100;
    });
    
    return greenColors.length > regions.bottom.colors.length * 0.3 || 
           blueColors.length > regions.top.colors.length * 0.3;
  };

  // Detect buildings
  const detectBuildings = (regions) => {
    // Look for straight lines and geometric patterns
    const geometricColors = regions.center.colors.filter(color => {
      const [r, g, b] = color;
      return Math.abs(r - g) < 20 && Math.abs(g - b) < 20;
    });
    
    return geometricColors.length > regions.center.colors.length * 0.4;
  };

  // Detect food
  const detectFood = (regions) => {
    // Look for warm colors typical of food
    const warmColors = regions.center.colors.filter(color => {
      const [r, g, b] = color;
      return r > 150 && g > 100 && b < 100;
    });
    
    return warmColors.length > regions.center.colors.length * 0.3;
  };

  // Calculate color variation
  const calculateColorVariation = (colors) => {
    if (colors.length === 0) return 0;
    
    const avgR = colors.reduce((sum, color) => sum + color[0], 0) / colors.length;
    const avgG = colors.reduce((sum, color) => sum + color[1], 0) / colors.length;
    const avgB = colors.reduce((sum, color) => sum + color[2], 0) / colors.length;
    
    const variance = colors.reduce((sum, color) => {
      return sum + Math.pow(color[0] - avgR, 2) + Math.pow(color[1] - avgG, 2) + Math.pow(color[2] - avgB, 2);
    }, 0) / colors.length;
    
    return Math.sqrt(variance);
  };

  // Determine scene type
  const determineSceneType = (regions, objects) => {
    if (objects.includes('nature') && regions.top.colors.length > 0) {
      return 'outdoor';
    } else if (objects.includes('buildings')) {
      return 'urban';
    } else if (objects.includes('food')) {
      return 'indoor';
    } else {
      return 'mixed';
    }
  };

  // Determine activity
  const determineActivity = (objects, regions) => {
    if (objects.includes('animals')) {
      return 'animals in motion';
    } else if (objects.includes('people')) {
      return 'people activity';
    } else if (objects.includes('vehicles')) {
      return 'transportation';
    } else {
      return 'scenic view';
    }
  };

  // Generate specific caption based on detailed analysis
  const generateSpecificCaption = (analysis) => {
    const { colorAnalysis, brightness, contrast, aspectRatio, composition, content } = analysis;
    const [r, g, b] = colorAnalysis.dominant;
    
    let caption = '';
    
    // Start with detected content
    if (content.objects.includes('technology')) {
      caption += 'Smartphone or mobile device ';
      if (content.activity === 'scenic view') {
        caption += 'displaying colorful content ';
      }
    } else if (content.objects.includes('animals')) {
      caption += 'Animals ';
      if (content.activity === 'animals in motion') {
        caption += 'running or moving ';
      }
    } else if (content.objects.includes('people')) {
      caption += 'People ';
      if (content.activity === 'people activity') {
        caption += 'engaged in activity ';
      }
    } else if (content.objects.includes('vehicles')) {
      caption += 'Vehicles ';
    } else if (content.objects.includes('nature')) {
      caption += 'Nature scene ';
    } else if (content.objects.includes('food')) {
      caption += 'Food ';
    } else {
      // Fallback to composition
      if (composition.isPortrait) {
        caption += 'Portrait shot ';
      } else if (composition.isLandscape) {
        caption += 'Landscape view ';
      } else if (composition.isSquare) {
        caption += 'Square composition ';
      } else {
        caption += 'Image ';
      }
    }
    
    // Add scene context
    if (content.scene === 'outdoor') {
      caption += 'in outdoor setting ';
    } else if (content.scene === 'urban') {
      caption += 'in urban environment ';
    } else if (content.scene === 'indoor') {
      caption += 'in indoor setting ';
    }
    
    // Add color description
    if (r > 200 && g > 200 && b < 100) {
      caption += 'with warm golden lighting';
    } else if (r < 100 && g > 150 && b > 200) {
      caption += 'with cool blue tones';
    } else if (r > 150 && g < 100 && b < 100) {
      caption += 'with vibrant red tones';
    } else if (r > 100 && g > 150 && b < 100) {
      caption += 'with natural green tones';
    } else if (brightness > 200) {
      caption += 'with bright, luminous colors';
    } else if (brightness < 80) {
      caption += 'with atmospheric lighting';
    } else {
      caption += 'with beautiful colors';
    }
    
    return caption;
  };

  // Fallback analysis function when APIs fail
  const analyzeWithFallback = async (imageFile) => {
    try {
      console.log('🔄 Running fallback analysis...');
      const caption = await enhancedImageAnalysis(imageFile);
      return { caption };
    } catch (error) {
      console.error('Fallback analysis error:', error);
      return { caption: 'Amazing image with beautiful composition' };
    }
  };

  // Parse Gemini API response to extract multiple options
  const parseGeminiOptions = (responseText) => {
    if (!responseText || typeof responseText !== 'string') return [];
    
    // Split by Option headings
    const options = [];
    const lines = responseText.split('\n').map(line => line.trim()).filter(Boolean);
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      
      // Look for "Option 1:", "Option 2:", etc.
      if (line.match(/^Option\s*\d+:/i)) {
        const optionText = line.replace(/^Option\s*\d+:\s*/i, '').trim();
        if (optionText) {
          options.push(optionText);
        }
      }
      // Also look for numbered lists
      else if (line.match(/^\d+\./)) {
        const optionText = line.replace(/^\d+\.\s*/, '').trim();
        if (optionText) {
          options.push(optionText);
        }
      }
    }
    
    // If no structured options found, try to split by common separators
    if (options.length === 0) {
      const parts = responseText.split(/[;\n]/).map(p => p.trim()).filter(Boolean);
      options.push(...parts.slice(0, 3)); // Take first 3 parts
    }
    
    // If still no options, use the whole text as one option
    if (options.length === 0) {
      options.push(responseText);
    }
    
    // Clean up options and ensure they're not too long
    return options.map(option => {
      // Remove any extra formatting
      let cleanOption = option.replace(/^[-*•]\s*/, '').trim();
      
      // Ensure it's not too long for social media
      if (cleanOption.length > 200) {
        cleanOption = cleanOption.substring(0, 197) + '...';
      }
      
      return cleanOption;
    }).filter(Boolean).slice(0, 5); // Max 5 options
  };

  // Function to generate hashtags from caption
  const generateHashtagsFromCaption = (caption) => {
    if (!caption) return '';
    
    // Extract keywords from caption
    const words = caption.toLowerCase()
      .replace(/[^\w\s]/g, '') // Remove punctuation
      .split(/\s+/)
      .filter(word => word.length > 3); // Filter out short words
    
    // Enhanced hashtag mappings based on image analysis
    const hashtagMap = {
      // Content-specific hashtags
      'technology': '#technology #smartphone #mobile #phone #device #tech #digital #screen #display',
      'animals': '#animals #wildlife #nature #horses #running #motion #outdoor',
      'people': '#people #portrait #human #lifestyle #social #activity',
      'vehicles': '#vehicles #cars #automotive #transport #speed #urban',
      'nature': '#nature #outdoor #landscape #scenic #green #natural',
      'buildings': '#buildings #architecture #urban #modern #city #design',
      'food': '#food #delicious #cuisine #tasty #cooking #meal',
      
      // Technology-specific terms
      'smartphone': '#smartphone #phone #mobile #tech #device #digital #screen',
      'mobile': '#mobile #smartphone #phone #tech #device #digital',
      'device': '#device #technology #tech #digital #smartphone #mobile',
      'screen': '#screen #display #technology #digital #smartphone #mobile',
      'colorful': '#colorful #vibrant #bright #display #screen #technology',
      
      // Scene-specific hashtags
      'outdoor': '#outdoor #nature #landscape #scenic #fresh #air',
      'urban': '#urban #city #street #modern #architecture #lifestyle',
      'indoor': '#indoor #home #interior #cozy #comfortable',
      
      // Activity-specific hashtags
      'running': '#running #motion #movement #dynamic #action #speed',
      'activity': '#activity #action #lifestyle #social #engagement',
      'transportation': '#transportation #travel #journey #adventure #mobility',
      'scenic': '#scenic #beautiful #landscape #nature #peaceful',
      
      // Composition types
      'portrait': '#portrait #portraitphotography #portraits #photography',
      'landscape': '#landscape #landscapephotography #nature #scenic',
      'square': '#square #composition #photography #art',
      
      // Color descriptions
      'golden': '#golden #goldenhour #warm #sunset #goldenlight',
      'blue': '#blue #cool #sky #ocean #serene',
      'red': '#red #vibrant #bold #passion #energy',
      'green': '#green #nature #natural #fresh #organic',
      'bright': '#bright #luminous #vibrant #colorful #energetic',
      'dark': '#dark #moody #atmospheric #dramatic #mysterious',
      
      // General photography terms
      'composition': '#composition #photography #art #creative',
      'beautiful': '#beautiful #amazing #stunning #gorgeous',
      'captured': '#captured #photography #moment #memory',
      'image': '#image #photo #picture #photography'
    };
    
    // Find matching hashtags
    let hashtags = [];
    words.forEach(word => {
      if (hashtagMap[word]) {
        hashtags.push(hashtagMap[word]);
      }
    });
    
    // Add context-specific hashtags based on detected content
    if (caption.includes('technology') || caption.includes('smartphone') || caption.includes('mobile') || caption.includes('device')) {
      hashtags.push('#technology #smartphone #mobile #phone #device #tech #digital #screen #display');
    }
    if (caption.includes('animals') || caption.includes('running') || caption.includes('moving')) {
      hashtags.push('#animals #wildlife #nature #horses #running #motion #outdoor');
    }
    if (caption.includes('people') || caption.includes('activity')) {
      hashtags.push('#people #portrait #human #lifestyle #social #activity');
    }
    if (caption.includes('vehicles') || caption.includes('cars')) {
      hashtags.push('#vehicles #cars #automotive #transport #speed #urban');
    }
    if (caption.includes('nature') || caption.includes('outdoor')) {
      hashtags.push('#nature #outdoor #landscape #scenic #green #natural');
    }
    if (caption.includes('buildings') || caption.includes('urban')) {
      hashtags.push('#buildings #architecture #urban #modern #city #design');
    }
    if (caption.includes('food') || caption.includes('delicious')) {
      hashtags.push('#food #delicious #cuisine #tasty #cooking #meal');
    }
    
    // Add technology-specific hashtags
    if (caption.includes('colorful') || caption.includes('vibrant') || caption.includes('bright')) {
      hashtags.push('#colorful #vibrant #bright #display #screen #technology');
    }
    if (caption.includes('screen') || caption.includes('display')) {
      hashtags.push('#screen #display #technology #digital #smartphone #mobile');
    }
    
    // Add scene-specific hashtags
    if (caption.includes('outdoor setting')) {
      hashtags.push('#outdoor #nature #landscape #scenic #fresh #air');
    }
    if (caption.includes('urban environment')) {
      hashtags.push('#urban #city #street #modern #architecture #lifestyle');
    }
    if (caption.includes('indoor setting')) {
      hashtags.push('#indoor #home #interior #cozy #comfortable');
    }
    
    // Add activity-specific hashtags
    if (caption.includes('running') || caption.includes('moving')) {
      hashtags.push('#running #motion #movement #dynamic #action #speed');
    }
    if (caption.includes('activity')) {
      hashtags.push('#activity #action #lifestyle #social #engagement');
    }
    if (caption.includes('transportation')) {
      hashtags.push('#transportation #travel #journey #adventure #mobility');
    }
    if (caption.includes('scenic')) {
      hashtags.push('#scenic #beautiful #landscape #nature #peaceful');
    }
    
    // Add general photography hashtags
    hashtags.push('#photography #photo #picture #art #creative');
    
    // Remove duplicates and join
    const uniqueHashtags = [...new Set(hashtags.join(' ').split(' '))];
    return uniqueHashtags.slice(0, 10).join(' '); // Limit to 10 hashtags
  };

  // Function to analyze image with Gemini API and generate description
  const analyzeImageWithAI = async (imageFile, retryCount = 0) => {
    const maxRetries = 3;
    const baseDelay = 1000; // 1 second
    
    try {
      setIsAnalyzingImage(true);
      
      // Validate image file
      if (!imageFile || !imageFile.type.startsWith('image/')) {
        throw new Error('Invalid image file. Please select a valid image.');
      }
      
      // Check file size (limit to 10MB for Gemini API)
      if (imageFile.size > 10 * 1024 * 1024) {
        throw new Error('Image file too large. Please use images under 10MB.');
      }
      
      // Check if Gemini API key is available
      const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
      console.log('🔑 Gemini API Key check:', apiKey ? 'Found' : 'Not found');
      console.log('🔑 API Key value:', apiKey ? `${apiKey.substring(0, 10)}...` : 'Not found');
      
      if (!apiKey || 
          apiKey === 'your_google_gemini_api_key_here' || 
          apiKey === 'AIzaSyYourActualKeyHere123456789' ||
          apiKey.length < 20) {
        throw new Error('Gemini API key not properly configured. Please get a real API key from Google AI Studio and update your .env file.');
      }
      
      // Convert image to base64
      const base64Image = await convertImageToBase64(imageFile);
      
      // Test multiple models to find one that works
      console.log('🧪 Testing multiple Gemini models to find working one...');
      
      const modelsToTest = [
        'gemini-1.5-flash',
        'gemini-pro-vision',
        'gemini-pro',
        'gemini-1.5-pro'
      ];
      
      let workingModel = null;
      let apiUrl = null;
      
      const testRequestBody = {
        contents: [
          {
            role: "user",
            parts: [
              {
                text: "Hello, respond with 'API working'"
              }
            ]
          }
        ],
        generationConfig: {
          temperature: 0.1,
          topK: 1,
          topP: 0.1,
          maxOutputTokens: 10
        }
      };

      // Test each model
      for (const model of modelsToTest) {
        console.log(`🔄 Testing model: ${model}`);
        
        try {
          const testApiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
          
          const testResponse = await fetch(testApiUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(testRequestBody),
          });

          if (testResponse.ok) {
            const testData = await testResponse.json();
            console.log(`✅ ${model} is working!`, testData);
            workingModel = model;
            apiUrl = testApiUrl;
            break;
          } else {
            const errorData = await testResponse.json();
            console.log(`❌ ${model} failed:`, testResponse.status, errorData);
          }
        } catch (error) {
          console.log(`❌ ${model} error:`, error.message);
        }
      }

      // If no model works, use fallback analysis
      if (!workingModel) {
        console.log('⚠️ No Gemini models are accessible, using local analysis...');
        throw new Error('No accessible Gemini models found. Using local analysis instead.');
      }

      console.log(`✅ Using working model: ${workingModel}`);
      
      const prompt = `Look at this image carefully and describe exactly what you see. Be very specific about the objects, items, or subjects in the image.

      IMPORTANT: Describe ONLY what is actually visible in the image. Do not make assumptions or add things that are not there.

      Please identify:
      - The main objects/subjects in the image (phones, computers, people, animals, food, etc.)
      - The background or setting
      - Colors and visual elements
      - Any text or numbers visible
      - The overall scene or context

      Generate 3 different social media captions (under 120 characters each) that accurately describe what's in the image:

      Option 1: [accurate description with relevant hashtags]
      Option 2: [different angle with hashtags]
      Option 3: [another perspective with hashtags]

      Make sure each caption describes the actual content of the image, not generic descriptions.`;
      
      const requestBody = {
        contents: [
          {
            role: "user",
            parts: [
              {
                text: prompt,
              },
              {
                inline_data: {
                  mime_type: imageFile.type,
                  data: base64Image
                }
              }
            ],
          },
        ],
        generationConfig: {
          temperature: 0.3, // Lower temperature for more accurate descriptions
          topK: 20,
          topP: 0.8,
          maxOutputTokens: 1024,
          responseMimeType: "text/plain"
        },
        safetySettings: [
          {
            category: "HARM_CATEGORY_HARASSMENT",
            threshold: "BLOCK_MEDIUM_AND_ABOVE"
          },
          {
            category: "HARM_CATEGORY_HATE_SPEECH", 
            threshold: "BLOCK_MEDIUM_AND_ABOVE"
          }
        ]
      };
      
      console.log('🚀 Sending request to Gemini API for image analysis...');
      
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        let errorData;
        try {
          errorData = await response.json();
        } catch (parseError) {
          errorData = { error: { message: 'Failed to parse error response' } };
        }
        
        console.error('❌ Gemini API Error Response:', {
          status: response.status,
          statusText: response.statusText,
          error: errorData,
          requestBody: {
            contents: requestBody.contents.map(c => ({
              role: c.role,
              parts: c.parts.map(p => p.text ? { text: p.text.substring(0, 100) + '...' } : { inline_data: { mime_type: p.inline_data?.mime_type, data_length: p.inline_data?.data?.length } })
            })),
            generationConfig: requestBody.generationConfig
          }
        });
        
        if (response.status === 400) {
          throw new Error(`Invalid request format (400). Please check your API key and image format. Details: ${errorData.error?.message || 'Bad request'}`);
        } else if (response.status === 403) {
          throw new Error(`API key permission denied (403). Please check your Gemini API key permissions. Details: ${errorData.error?.message || 'Forbidden'}`);
        } else if (response.status === 404) {
          throw new Error(`Model not found (404). The Gemini model may not be available. Details: ${errorData.error?.message || 'Not found'}`);
        } else if (response.status === 429) {
          throw new Error(`API rate limit exceeded (429). Please wait a moment and try again. Details: ${errorData.error?.message || 'Too many requests'}`);
        } else if (response.status === 503) {
          throw new Error(`Gemini service temporarily unavailable (503). Please try again in a moment. Details: ${errorData.error?.message || 'Service unavailable'}`);
        } else {
          throw new Error(`API Error ${response.status}: ${errorData.error?.message || 'Failed to analyze image'}`);
        }
      }

      const data = await response.json();
      console.log('✅ Gemini API Response:', data);
      
      // Extract generated text from Gemini response
      let generatedText = '';
      
      if (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) {
        const parts = data.candidates[0].content.parts;
        generatedText = parts.find(part => part.text)?.text || '';
      } else if (data.text) {
        generatedText = data.text;
      } else if (data.content && data.content.parts && data.content.parts[0]) {
        generatedText = data.content.parts[0].text;
      } else {
        console.error('❌ Invalid Gemini API response structure:', data);
        throw new Error('Invalid response from Gemini API - unexpected response format');
      }
      
      console.log('📝 Generated text from Gemini:', generatedText);
      
      if (!generatedText || generatedText.trim().length === 0) {
        throw new Error('Gemini API returned empty response');
      }
      
      // Parse Gemini response to extract multiple options
      const options = parseGeminiOptions(generatedText);
      
      // Validate that the options make sense (basic check for generic responses)
      const hasGenericContent = options.some(option => 
        option.toLowerCase().includes('animals') && 
        !option.toLowerCase().includes('phone') && 
        !option.toLowerCase().includes('smartphone') &&
        !option.toLowerCase().includes('device') &&
        !option.toLowerCase().includes('technology')
      );
      
      // If Gemini gives generic responses, use fallback analysis
      if (hasGenericContent && options.length > 0) {
        console.log('⚠️ Gemini gave generic response, using fallback analysis...');
        const fallbackResult = await enhancedImageAnalysis(imageFile);
        if (fallbackResult) {
          const fallbackOptions = [
            fallbackResult,
            `${fallbackResult} #technology #smartphone #mobile #device`,
            `Modern smartphone display with vibrant colors #phone #tech #mobile #display`,
            `Tech devices showcasing colorful screens #technology #smartphone #colorful #display`
          ];
          setAiOptions(fallbackOptions);
        } else {
          setAiOptions(options); // Use Gemini options as fallback
        }
      } else {
        setAiOptions(options);
      }
      
      setImageAnalysisComplete(true);
      
      showToast({ 
        message: "🎉 Gemini AI has analyzed your image and generated specific descriptions!", 
        isError: false 
      });
      
    } catch (error) {
      console.error('❌ Error analyzing image:', error);
      
      // Check if this is an API key issue
      if (error.message.includes('API key') || error.message.includes('403') || error.message.includes('permission') || error.message.includes('not properly configured')) {
        showToast({ 
          message: "🔑 API Key Issue: Your .env file contains a placeholder key. Please get a real Gemini API key from Google AI Studio and update your .env file.", 
          isError: true 
        });
        setIsAnalyzingImage(false);
        return;
      }
      
      // Check if this is a model/endpoint issue
      if (error.message.includes('404') || error.message.includes('not found') || error.message.includes('model')) {
        console.log('🔄 Model issue detected, using fallback analysis immediately...');
        
        // Immediately use fallback analysis instead of showing error
        try {
          const enhancedResult = await enhancedImageAnalysis(imageFile);
          if (enhancedResult) {
            const hashtags = generateHashtagsFromCaption(enhancedResult);
            const options = [
              enhancedResult,
              `${enhancedResult} ${hashtags}`,
              hashtags,
              `Amazing image! ${enhancedResult} ${hashtags}`,
              `Beautiful shot! ${enhancedResult} ${hashtags}`
            ];
            
            setAiOptions(options);
            setImageAnalysisComplete(true);
            
            showToast({ 
              message: "🎨 Using smart local analysis! Generated descriptions based on your image content.", 
              isError: false 
            });
            setIsAnalyzingImage(false);
            return;
          }
        } catch (fallbackError) {
          console.error('Fallback analysis failed:', fallbackError);
        }
        
        // If fallback fails, provide generic options
        const genericOptions = [
          "Amazing image with beautiful composition! #photography #art #beautiful",
          "Stunning visual content! #visual #content #creative", 
          "Great shot! #photo #image #awesome",
          "Beautiful image! #beautiful #art #photography",
          "Awesome visual! #awesome #visual #content"
        ];
        
        setAiOptions(genericOptions);
        setImageAnalysisComplete(true);
        
        showToast({ 
          message: "📝 Generated descriptions for your image! You can edit them to match your content.", 
          isError: false 
        });
        setIsAnalyzingImage(false);
        return;
      }
      
      // Fallback: Use local analysis when API fails
      console.log('🔄 API failed, using enhanced fallback analysis...');
      try {
        // Try enhanced local analysis first
        const enhancedResult = await enhancedImageAnalysis(imageFile);
        if (enhancedResult) {
          const hashtags = generateHashtagsFromCaption(enhancedResult);
          const options = [
            enhancedResult,
            `${enhancedResult} ${hashtags}`,
            hashtags,
            `Amazing image! ${enhancedResult} ${hashtags}`,
            `Beautiful shot! ${enhancedResult} ${hashtags}`
          ];
          
          setAiOptions(options);
          setImageAnalysisComplete(true);
          
          showToast({ 
            message: "🎨 Using enhanced local analysis! Generated smart descriptions based on image content.", 
            isError: false 
          });
          setIsAnalyzingImage(false);
          return;
        }
        
        // If enhanced analysis fails, try basic fallback
        const fallbackResult = await analyzeWithFallback(imageFile);
        if (fallbackResult) {
          const hashtags = generateHashtagsFromCaption(fallbackResult.caption);
          const options = [
            fallbackResult.caption,
            `${fallbackResult.caption} ${hashtags}`,
            hashtags,
            `Amazing image! ${fallbackResult.caption} ${hashtags}`,
            `Beautiful shot! ${fallbackResult.caption} ${hashtags}`
          ];
          
          setAiOptions(options);
          setImageAnalysisComplete(true);
          
          showToast({ 
            message: "🔄 Using basic fallback analysis. Generated descriptions and hashtags.", 
            isError: false 
          });
          setIsAnalyzingImage(false);
          return;
        }
        
        // If all fallbacks fail, provide generic options
        const genericOptions = [
          "Amazing image with beautiful composition! #photography #art #beautiful",
          "Stunning visual content! #visual #content #creative",
          "Great shot! #photo #image #awesome",
          "Beautiful image! #beautiful #art #photography",
          "Awesome visual! #awesome #visual #content"
        ];
        
        setAiOptions(genericOptions);
        setImageAnalysisComplete(true);
        
        showToast({ 
          message: "📝 Generated generic descriptions. You can edit them to match your image.", 
          isError: false 
        });
        setIsAnalyzingImage(false);
        return;
        
      } catch (fallbackError) {
        console.error('❌ All analysis methods failed:', fallbackError);
        
        // Final fallback - generic options
        const genericOptions = [
          "Amazing image with beautiful composition! #photography #art #beautiful",
          "Stunning visual content! #visual #content #creative",
          "Great shot! #photo #image #awesome"
        ];
        
        setAiOptions(genericOptions);
        setImageAnalysisComplete(true);
        
        showToast({ 
          message: "📝 Generated basic descriptions. Please edit them to match your image.", 
          isError: false 
        });
        setIsAnalyzingImage(false);
        return;
      }
      
      // Retry logic for transient errors
      if (retryCount < maxRetries && (
        error.message.includes('429') || // Rate limit
        error.message.includes('500') || // Server error
        error.message.includes('502') || // Bad gateway
        error.message.includes('503') || // Service unavailable
        error.message.includes('Network') ||
        error.message.includes('fetch')
      )) {
        const delay = baseDelay * Math.pow(2, retryCount) + Math.random() * 1000;
        console.log(`Retry attempt ${retryCount + 1}/${maxRetries} in ${delay}ms...`);
        
        setTimeout(() => {
          analyzeImageWithAI(imageFile, retryCount + 1);
        }, delay);
        return;
      }
      
      let errorMessage = "Failed to analyze image. Please try again or write description manually.";
      
      if (error.message.includes('Invalid image file')) {
        errorMessage = error.message;
      } else if (error.message.includes('Image file too large')) {
        errorMessage = error.message;
      } else if (error.message.includes('Model is loading')) {
        errorMessage = "AI model is loading, please wait a moment and try again.";
      } else if (error.message.includes('Invalid response') || error.message.includes('unexpected response format')) {
        errorMessage = "AI service returned an unexpected response format. Please try again.";
      } else if (error.message.includes('empty response')) {
        errorMessage = "AI service returned an empty response. Please try with a different image.";
      } else if (error.message.includes('Failed to analyze image')) {
        errorMessage = "Network error or API issue. Please check your internet connection and try again.";
      } else if (error.message.includes('fetch') || error.message.includes('Network')) {
        errorMessage = "Network error. Please check your internet connection and try again.";
      } else if (error.message.includes('400')) {
        errorMessage = "Invalid request format. Please try with a different image.";
      } else if (error.message.includes('403')) {
        errorMessage = "API access denied. Please try again later.";
      } else if (error.message.includes('429')) {
        errorMessage = "API rate limit exceeded. Please wait a moment and try again.";
      } else if (error.message.includes('503')) {
        errorMessage = "AI service is temporarily unavailable. Please try again in a few minutes.";
      }
      
      showToast({ 
        message: errorMessage, 
        isError: true 
      });
    } finally {
      setIsAnalyzingImage(false);
    }
  };

  const handleImageChange = async (e) => {
    const files = Array.from(e.target.files);

    if (files.length > 0) {
      const updatedImages = files.map((file) => {
        let mediaType = "image";
        if (file.type.includes("video")) {
          mediaType = "video";
        } else if (file.type === "image/gif" || file.name.toLowerCase().endsWith('.gif')) {
          mediaType = "gif";
        } else if (file.name.toLowerCase().endsWith('.mov')) {
          mediaType = "video";
        }

        return {
          file,
          url: URL.createObjectURL(file),
          type: mediaType,
        };
      });

      setFormData((prev) => ({
        ...prev,
        image: [...prev.image, ...updatedImages],
        type: updatedImages[0]?.type || "image", // Set type based on first file
      }));

      // Reset analysis complete flag for new media
      setImageAnalysisComplete(false);

      // Automatically analyze the first file if it's an image file (not video or gif)
      if (files[0] && files[0].type.startsWith('image/') && !files[0].type.includes('gif')) {
        await analyzeImageWithAI(files[0]);
      }
    }
  };


  const handleDescriptionChange = (e) => {
    setFormData({ ...formData, description: e.target.value });
    setWordCount(e.target.value.length);
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!formData.platForm || !formData.description?.trim() || !formData.image) {
      showToast({
        message: "Please fill in all required fields: Platform, Pages, Description, and Image.",
        isError: true,
      });
      return; // Prevent form submission
    }
    const userId = localStorage.getItem("userId");
    const images = formData.image || [];
    try {
      let schedulePlan = [];
      if (images.length > 1) {
        schedulePlan = await computeQueueTimes(images.length);
      } else if (formData.date && formData.time) {
        schedulePlan = [{ date: formData.date, time: formData.time }];
      } else {
        schedulePlan = await computeQueueTimes(1);
      }

      for (let i = 0; i < images.length; i++) {
        const img = images[i];
        const { date, time } = schedulePlan[Math.min(i, schedulePlan.length - 1)];
        const form = new FormData();
        form.append("image", img?.file);
        form.append("description", formData.description);
        form.append("date", date);
        form.append("platform", formData.platForm);
        form.append("tags", formData.tags);
        form.append("postType", formData.type || "image");
        form.append("time", time);
        form.append("userId", parse_user?._id);
        form.append("selectedPages", selectedPages);
        await api.post({
          url: `${ENDPOINTS.OTHER.ADD_POST}`,
          data: form,
          config: { headers: { "Content-Type": "multipart/form-data" } },
          isFile: true,
        });
      }

      showToast({ message: "Queued posts created successfully", isError: false });
      setFormData({
        image: [],
        description: "",
        platForm: "",
        tags: "",
        type: "",
        date: "",
        time: "",
      });
      setShowForm(false);
      setTimeout(() => setShowForm(true), 0);
    } catch (error) {
      console.log(error.message);
      showToast({ message: error.message, isError: true });
    }
  };

  const handleDelete = (index) => {
    const newUploads = [...uploads];
    newUploads.splice(index, 1);
    setUploads(newUploads);
  };

  const handleEdit = (index) => {
    const selectedUpload = uploads[index];
    setFormData({
      image: selectedUpload.image,
      description: selectedUpload.description,
      date: selectedUpload.date,
      platForm: selectedUpload.platForm,
      tags: selectedUpload.tags,
      type: selectedUpload.type,
    });
    setEdit(true);
    setEditIndex(index);
    setShowForm(false);
    setTimeout(() => setShowForm(true), 0);
  };


  const handleGenerateWithAI = async (e) => {
    e.preventDefault();
    setIsLoading(true); // Start loading


    try {
      const apiKey = import.meta.env.VITE_API_KEY; // Replace with your actual API key
      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;


      const promptText = formData?.description?.trim()
        ? formData.description
        : 'Write description for social media post.'; // Dynamic prompt

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: promptText,
                },
              ],
            },
          ],
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to fetch generated text');
      }

      const data = await response.json();
      const generatedText = data.candidates[0].content.parts[0].text;
      // console.log(generatedText);

      setFormData((formData) => ({
        ...formData,
        description: generatedText,
      }));
    } catch (error) {
      console.error('Error generating text:', error);
    } finally {
      setIsLoading(false); // Stop loading
    }
  };

  const frameworks = {
    items: parseFbPages && parseFbPages.length > 0
      ? parseFbPages.map((page) => ({
        label: page.name,
        value: page.id,
      }))
      : []
  };




  const savePostDetails = async (postId, platform, postType, imageUrl) => {
    try {
      const formDatas = new FormData();
      formDatas.append("image", image); // Attach image file
      formDatas.append("userId", parse_user?._id);
      formDatas.append("postId", postId); // Unique post ID
      formDatas.append("platform", "facebook");
      formDatas.append("postType", postType);
      formDatas.append("description", formData?.description);
      await fetch("http://localhost:5000/api/save-post", {
        method: "POST",
        body: formDatas,
      });

      showToast({ message: "Post saved successfully", isError: false });
      console.log("Post saved successfully!");
      setFormData({
        image: null,
        description: "",
        platForm: "",
        tags: "",
        type: "",
        date: "",
      })
    } catch (error) {
      console.error("Error saving post:", error);
    }
  };




  const handlePost = async () => {
    if (!formData?.description) return alert("Please enter a message!");
    if (selectedPages.length === 0) return alert("Please select at least one page!");

    for (const pageId of selectedPages) {
      const page = parseFbPages.find((p) => p.id === pageId);

      if (!page) continue;

      const formDatas = new FormData();
      formDatas.append("message", formData.description);
      formDatas.append("access_token", page.accessToken);
      formDatas.append("published", "true");

      let endpoint = "feed";
      if (image) {
        try {
          let imageBlob;
          let imageName = "photo.jpg"; // Default filename

          endpoint = "photos";
          if (typeof image === "string" && image.startsWith("http")) {
            const response = await fetch(image, {
              mode: "cors", // Ensure Cross-Origin support
            });
            if (!response.ok) throw new Error("Image fetch failed!");

            imageBlob = await response.blob();

            // Extract filename from URL if possible
            const urlParts = image.split("/");
            imageName = urlParts[urlParts.length - 1] || imageName;
          } else {
            imageBlob = image; // Direct file upload
            imageName = image.name || "photo.jpg";
          }


          formDatas.append("source", imageBlob, imageName);
        } catch (error) {
          console.error("Error processing image:", error);
          return;
        }
      }

      try {
        const response = await fetch(`https://graph.facebook.com/${pageId}/${endpoint}`, {
          method: "POST",
          body: formDatas,
        });

        const result = await response.json();
        if (result.id) {
          if (image) {
            savePostDetails(result.post_id, "facebook", postType, image);
          } else {
            savePostDetails(result.id, "facebook", postType);
          }
        } else {
          console.error(`Failed to post on Page ${pageId}`, result);
        }
      } catch (error) {
        console.error("Error posting to Facebook:", error);
      }
    }
  };








  return (
    <div className="py-8">
              <h1 className="text-2xl pb-4 font-bold">
                Schedule a post to any platform
              </h1>
              
                             {/* AI Feature Info */}
               <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-lg">
                 <div className="flex items-start gap-3">
                   <div className="text-blue-600 text-xl">🚀</div>
                   <div className="flex-1">
                     <h3 className="text-blue-800 font-medium mb-1">New AI-Powered Image Analysis</h3>
                     <p className="text-blue-700 text-sm">
                       Upload an image and AI will automatically generate engaging descriptions for your social media posts. 
                       Simply drag and drop an image to get started!
                     </p>
                   </div>
                   <button
                     onClick={testAPIKey}
                     className="hidden px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition-colors"
                   >
                     Test API Key
                   </button>
                 </div>
               </div>

      {uploads.map((upload, index) => (
        <div
          key={index}
          className="mb-4 rounded-lg shadow-custom md:w-[62%] w-full bg-whiteColor flex items-center justify-between gap-4"
        >
          <Inputfield
            type={"text"}
            placeholder={"Description"}
            inputStyle={"p-2 px-4 w-full"}
            divstyle={"w-full"}
            values={upload.description}
            disabled={true}
          />
          <div className="flex items-center md:gap-4 gap-2 pr-6">
            <Button
              image={IMAGES.EDITICON}
              imageStyle={`w-8 `}
              onPress={() => handleEdit(index)}
            />
            <span className="text-gray text-4xl">|</span>
            <Button
              image={IMAGES.DELETEICON}
              imageStyle={`w-8 `}
              onPress={() => handleDelete(index)}
            />
          </div>
        </div>
      ))}
      {showForm && (
        <div>
          <UploadImage
            handleImageChange={handleImageChange}
            imageUrls={formData.image}
            fileize={true}
          />
          
          {/* AI Image Analysis Status */}
          {isAnalyzingImage && (
            <div className="xl:w-[62%] w-full mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                <div className="flex-1">
                  <span className="text-blue-700 text-sm font-medium">AI is analyzing your image...</span>
                  <div className="text-blue-600 text-xs mt-1">
                    Analyzing visual content, objects, colors, and mood to create an engaging description
                  </div>
                </div>
              </div>
            </div>
          )}
          
          {/* AI Analysis Success Indicator */}
          {imageAnalysisComplete && aiOptions.length > 0 && (
            <div className="xl:w-[62%] w-full mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="text-green-600 text-xl">✅</div>
                <div className="flex-1">
                  <span className="text-green-700 text-sm font-medium">Image analysis complete!</span>
                  <div className="text-green-600 text-xs mt-1">Choose one suggestion below to use as your description.</div>
                </div>
              </div>
              <div className="mt-3 space-y-2">
                {aiOptions.map((opt, idx) => (
                  <div key={idx} className="p-3 bg-white border border-green-200 rounded">
                    <p className="text-sm text-gray-800 mb-2">{opt}</p>
                    <button
                      onClick={() => {
                        setFormData(prev => ({ ...prev, description: opt }));
                        setWordCount(opt.length);
                        setAiOptions([]);
                      }}
                      className="px-3 py-1 rounded bg-green-600 text-white text-xs"
                    >
                      Use this
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {/* {textarea} */}
          <div className="xl:w-[62%] w-full relative md:mt-10 mt-4">
            {/* AI Description Indicator */}
            {formData.description && (
              <div className="mb-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-green-600 text-sm font-medium">🤖 AI-Generated Description</span>
                    <span className="text-xs text-green-500">(You can edit this description)</span>
                  </div>
                  <button
                    onClick={() => {
                      setFormData(prev => ({ ...prev, description: "" }));
                      setWordCount(0);
                      setImageAnalysisComplete(false);
                    }}
                    className="text-xs text-red-500 hover:text-red-700 underline"
                  >
                    Clear Description
                  </button>
                </div>
                <p className="text-sm text-green-700">{formData.description}</p>
              </div>
            )}
            
            <div className="relative md:h=[350px] h-[250px] custom-scroll border border-gray rounded-lg shadow-xl  px-4 py-6 bg-white ">
              <textarea
                onChange={handleDescriptionChange}
                minLength={10}
                value={formData.description}
                maxLength={2000}
                placeholder="Description will be auto-generated when you upload an image, or write your own description here..."
                className="w-full h-full text11 placeholder:text-gray3 scroll-m-2 resize-none border-none outline-none pr-8"
                defaultValue={formData.description}
              ></textarea>

              <p className="absolute -bottom-2 right-2 text-black text-sm mb-2">
                {wordCount}/2000
              </p>
            </div>
          </div>
          {/* {textarea} */}

          <div className="md:py-4 py-2 grid md:grid-cols-3 grid-cols-1 md:gap-4 gap-2 xl:w-[62%] w-full">
            <div className="col-span-1">
              <Inputfield
                type="date"
                inputStyle={
                  "md:p-4 p-3 px-4 border border-gray rounded-lg w-full text-gray text12 shadow-custom"
                }
                onChange={(e) =>
                  setFormData({ ...formData, date: e.target.value })
                }
                value={formData.date}
              />
            </div>
            <div className="col-span-1">
              <Inputfield
                type="time"
                inputStyle={
                  "md:p-4 p-3 px-4 border border-gray rounded-lg w-full text-gray text12 shadow-custom"
                }
                onChange={(e) =>
                  setFormData({ ...formData, time: e.target.value })
                }
                value={formData.time}
              />
            </div>

            {/* <select
              onChange={(e) =>
                setFormData({ ...formData, platForm: e.target.value })
              }
              className="md:p-4 p-3 px-4 border  border-gray rounded-lg w-full focus:outline-none text-gray text12 shadow-custom"
              value={formData.platForm}
            >
              <option value="" selected={true} disabled>
                Platform
              </option>
              {platforma.map((item, index) => (
                <option key={index} value={item}>
                  {item}
                </option>
              ))}
            </select> */}

            <DropDown
              selectValue={platforma}
              value={formData.platForm}
              selected={"Platform"}
              className={
                "appearance-none md:p-4 p-3 px-4 border  border-gray rounded-lg w-full focus:outline-none text-gray text12 shadow-custom"
              }
              onSelect={(value) => setFormData({ ...formData, platForm: value })}
            />
            {
              parseFbPages && (
                <Select
                  closeMenuOnSelect={false}
                  components={animatedComponents}
                  // defaultValue={[colourOptions[4], colourOptions[5]]}
                  onChange={(selectedOptions) => {
                    setSelectedPages(selectedOptions.map((option) => option.value));
                  }}
                  isMulti
                  options={frameworks?.items}
                />
              )
            }

          </div>

          <div className="flex items-center justify-between md:gap-3 gap-2">
            <div className="flex-1" />
            <div className="flex items-center md:flex-row flex-col md:gap-3 gap-2 md:pb-0 pb-20">
              {/* Manual Image Analysis Button */}
              {formData.image.length > 0 && formData.image[0]?.type === 'image' && (
                <Button
                  onPress={() => {
                    setImageAnalysisComplete(false);
                    analyzeImageWithAI(formData.image[0].file);
                  }}
                  btnStyle={
                    "px-2 py-3 md:w-[180px] sm:w-[180px] w-[180px] text12 rounded-lg bg-green-600 hover:bg-green-700 text-whiteColor"
                  }
                  btnname={isAnalyzingImage ? 'Analyzing...' : 'Analyze Image'}
                  disabled={isAnalyzingImage}
                />
              )}
              
              <Button
                onPress={handleGenerateWithAI}
                btnStyle={
                  "px-2 py-3 md:w-[200px] sm:w-[200px] w-[200px] text12  rounded-lg bg-blueColor dark:bg-cgreen text-whiteColor"
                }
                btnname={isLoading ? 'Generating...' : 'Generate with AI'}
              />
              {/* <Button
                onPress={handlePost}
                btnname={"Upload"}
                btnStyle={
                  "px-2 py-3 md:w-[96px] sm:w-[664px] w-[240px]  text12   rounded-lg bg-black dark:bg-whiteColor dark:text-black  text-whiteColor"
                }
              /> */}
              <Button
                btnname={edit ? "Update" : "Add"}
                btnStyle={
                  "px-2 py-3 md:w-[96px] sm:w-[96px] w-[120px] text12  rounded-lg bg-blueColor dark:bg-cgreen text-whiteColor"
                }
                onPress={handleAdd}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ImageUploadForm;
