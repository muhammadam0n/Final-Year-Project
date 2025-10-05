import React, { useState, useEffect, useRef } from 'react';
import { 
  FaRobot, 
  FaPaperPlane, 
  FaLightbulb, 
  FaChartLine, 
  FaHashtag,
  FaUsers,
  FaBullseye,
  FaGlobe,
  FaComments,
  FaTimes,
  FaMinus,
  FaExpand
} from 'react-icons/fa';

const SocialMediaBot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [userAnswers, setUserAnswers] = useState({});
  const [isTyping, setIsTyping] = useState(false);
  const [customMessage, setCustomMessage] = useState('');
  const [userSocialData, setUserSocialData] = useState(null);
  const [isHovered, setIsHovered] = useState(false);
  const messagesEndRef = useRef(null);

  const questions = [
    {
      id: 'business',
      question: "What is your business/industry?",
      icon: <FaChartLine className="text-blue-500" />,
      options: [
        "Fashion & Beauty", "Technology", "Food & Beverage", "E-commerce", 
        "Healthcare", "Education", "Finance", "Real Estate", "Travel", "Sports", "Other"
      ],
      placeholder: "e.g., Fashion, Tech, Food, E-commerce"
    },
    {
      id: 'audience',
      question: "Who is your target audience?",
      icon: <FaUsers className="text-green-500" />,
      options: [
        "Youth (18-25)", "Young Adults (25-35)", "Middle-aged (35-50)", 
        "Seniors (50+)", "Women", "Men", "Business Professionals", 
        "Students", "Parents", "General Audience"
      ],
      placeholder: "e.g., Youth, Women, Business Professionals"
    },
    {
      id: 'goal',
      question: "What is your main goal?",
      icon: <FaBullseye className="text-purple-500" />,
      options: [
        "Brand Awareness", "Engagement", "Sales", "Lead Generation", 
        "Community Building", "Customer Support", "Product Launch", 
        "Event Promotion", "Educational Content", "Entertainment"
      ],
      placeholder: "e.g., Brand Awareness, Engagement, Sales, Leads"
    },
    {
      id: 'platform',
      question: "Which platform do you want to focus on?",
      icon: <FaGlobe className="text-orange-500" />,
      options: [
        "Instagram", "Facebook", "Twitter", "LinkedIn", "TikTok", 
        "YouTube", "Pinterest", "Snapchat", "All Platforms"
      ],
      placeholder: "e.g., Instagram, Facebook, Twitter, LinkedIn"
    }
  ];

  const socialMediaTrends = {
    "Fashion & Beauty": [
      "Sustainable fashion content", "Behind-the-scenes beauty routines", 
      "User-generated content campaigns", "Micro-influencer partnerships",
      "AR try-on experiences", "Seasonal trend showcases"
    ],
    "Technology": [
      "Tech tutorials and demos", "Industry insights and predictions", 
      "Product comparison videos", "Developer community building",
      "AI and automation content", "Cybersecurity awareness"
    ],
    "Food & Beverage": [
      "Recipe tutorials and cooking tips", "Food photography and styling", 
      "Restaurant behind-the-scenes", "Local food discovery",
      "Healthy eating challenges", "Food waste reduction tips"
    ],
    "E-commerce": [
      "Product showcase videos", "Customer testimonials", 
      "Shopping hauls and reviews", "Seasonal promotions",
      "User-generated content", "Live shopping events"
    ]
  };

  const platformStrategies = {
    "Instagram": [
      "High-quality visual content", "Stories and Reels", "IGTV series", 
      "User-generated content", "Influencer collaborations", "Hashtag strategies"
    ],
    "Facebook": [
      "Community building", "Live videos", "Event promotion", 
      "Customer service", "Educational content", "Local business features"
    ],
    "Twitter": [
      "Real-time engagement", "Industry news sharing", "Customer support", 
      "Trending topics participation", "Thought leadership", "Quick updates"
    ],
    "LinkedIn": [
      "Professional insights", "Industry articles", "Company culture", 
      "B2B networking", "Career development", "Business announcements"
    ]
  };

  useEffect(() => {
    if (messages.length === 0) {
      addBotMessage("Hi! I'm your Social Media Strategy Bot 🤖✨\n\nI can analyze your current social media performance and suggest personalized strategies based on your actual account data!\n\nLet me help you optimize your social media presence!");
    }
    
    // Expose the openBot function globally so dashboard cards can call it
    window.openBot = () => {
      setIsOpen(true);
      setIsMinimized(false);
    };
    
    return () => {
      delete window.openBot;
    };
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const addBotMessage = (text, isTyping = false) => {
    const newMessage = {
      id: Date.now(),
      text,
      sender: 'bot',
      timestamp: new Date(),
      isTyping
    };
    setMessages(prev => [...prev, newMessage]);
  };

  const addUserMessage = (text) => {
    const newMessage = {
      id: Date.now(),
      text,
      sender: 'user',
      timestamp: new Date()
    };
    setMessages(prev => [...prev, newMessage]);
  };

  const simulateTyping = (callback) => {
    setIsTyping(true);
    setTimeout(() => {
      setIsTyping(false);
      callback();
    }, 1500);
  };

  const fetchUserSocialData = async () => {
    try {
      const userId = localStorage.getItem("userId");
      if (!userId) return null;

      const response = await fetch(`http://localhost:5000/api/multi-platform?userId=${userId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      });
      
      const data = await response.json();
      return data.success ? data.dashboard : null;
    } catch (error) {
      console.error("Error fetching social data:", error);
      return null;
    }
  };

  const handleAnswer = (questionId, answer) => {
    setUserAnswers(prev => ({ ...prev, [questionId]: answer }));
    addUserMessage(answer);
    
    simulateTyping(() => {
      if (currentQuestion < questions.length - 1) {
        setCurrentQuestion(prev => prev + 1);
        addBotMessage(`Great! Now let me ask you about ${questions[currentQuestion + 1].question.toLowerCase()}`);
      } else {
        generateRecommendations();
      }
    });
  };

  const generateRecommendations = async () => {
    const business = userAnswers.business;
    const audience = userAnswers.audience;
    const goal = userAnswers.goal;
    const platform = userAnswers.platform;

    // Fetch user's actual social media data
    const socialData = await fetchUserSocialData();
    setUserSocialData(socialData);

    let recommendations = "🎯 **Your Personalized Social Media Strategy**\n\n";
    
    // Analyze actual performance data
    if (socialData) {
      recommendations += `📊 **Your Current Performance Analysis:**\n`;
      recommendations += `• Total Posts: ${socialData.totalPosts || 0}\n`;
      recommendations += `• Total Engagement: ${socialData.totalEngagement || 0}\n`;
      recommendations += `• Average Engagement Rate: ${(socialData.averageEngagementRate || 0).toFixed(1)}%\n`;
      recommendations += `• Total Reach: ${socialData.totalReach || 0}\n\n`;
      
      // Performance-based recommendations
      if (socialData.averageEngagementRate < 3) {
        recommendations += `⚠️ **Low Engagement Alert:** Your engagement rate is below 3%. Consider:\n`;
        recommendations += `• Posting more interactive content\n`;
        recommendations += `• Using trending hashtags\n`;
        recommendations += `• Engaging with your audience more frequently\n\n`;
      } else if (socialData.averageEngagementRate > 5) {
        recommendations += `🎉 **Great Engagement!** Your engagement rate is above 5%. Keep up the good work!\n\n`;
      }
    }
    
    // Business-specific trends
    if (socialMediaTrends[business]) {
      recommendations += `📈 **Trending Content Ideas for ${business}:**\n`;
      socialMediaTrends[business].forEach((trend, index) => {
        recommendations += `${index + 1}. ${trend}\n`;
      });
      recommendations += "\n";
    }

    // Platform-specific strategies
    if (platformStrategies[platform]) {
      recommendations += `🚀 **${platform} Optimization Strategies:**\n`;
      platformStrategies[platform].forEach((strategy, index) => {
        recommendations += `${index + 1}. ${strategy}\n`;
      });
      recommendations += "\n";
    }

    // Goal-specific recommendations
    const goalRecommendations = {
      "Brand Awareness": [
        "Create shareable, memorable content",
        "Use consistent branding across all posts",
        "Collaborate with micro-influencers",
        "Share behind-the-scenes content",
        "Participate in trending challenges"
      ],
      "Engagement": [
        "Ask questions in your captions",
        "Use interactive polls and quizzes",
        "Respond to comments within 2 hours",
        "Create user-generated content campaigns",
        "Host live Q&A sessions"
      ],
      "Sales": [
        "Showcase product benefits clearly",
        "Use customer testimonials",
        "Create urgency with limited-time offers",
        "Use clear call-to-action buttons",
        "Share success stories and case studies"
      ],
      "Lead Generation": [
        "Offer valuable free resources",
        "Create lead magnets (e-books, guides)",
        "Use targeted advertising",
        "Host webinars and workshops",
        "Implement email capture strategies"
      ]
    };

    if (goalRecommendations[goal]) {
      recommendations += `🎯 **${goal} Focused Tactics:**\n`;
      goalRecommendations[goal].forEach((tactic, index) => {
        recommendations += `${index + 1}. ${tactic}\n`;
      });
      recommendations += "\n";
    }

    // Audience-specific content
    const audienceContent = {
      "Youth (18-25)": "Use trending audio, quick cuts, and authentic moments",
      "Young Adults (25-35)": "Focus on lifestyle, career, and aspirational content",
      "Middle-aged (35-50)": "Emphasize value, expertise, and practical benefits",
      "Business Professionals": "Share industry insights, professional tips, and networking content",
      "Women": "Create empowering, relatable, and supportive content",
      "Men": "Focus on achievement, adventure, and practical solutions"
    };

    if (audienceContent[audience]) {
      recommendations += `👥 **Content Style for ${audience}:**\n${audienceContent[audience]}\n\n`;
    }

    recommendations += `💡 **Pro Tips:**\n`;
    recommendations += `• Post consistently (3-5 times per week)\n`;
    recommendations += `• Use relevant hashtags (5-10 per post)\n`;
    recommendations += `• Engage with your audience within 2 hours\n`;
    recommendations += `• Analyze your top-performing content weekly\n`;
    recommendations += `• A/B test different content formats\n\n`;
    recommendations += `Would you like me to elaborate on any of these strategies or help you with something specific?`;

    addBotMessage(recommendations);
    setCurrentQuestion(0); // Reset for new conversation
  };

  const handleCustomMessage = async () => {
    if (customMessage.trim()) {
      addUserMessage(customMessage);
      const userQuestion = customMessage.toLowerCase();
      setCustomMessage('');
      
      simulateTyping(async () => {
        let response = "";
        
        // Get user's social media data for context
        const socialData = await fetchUserSocialData();
        
        if (userQuestion.includes('engagement') || userQuestion.includes('likes') || userQuestion.includes('comments')) {
          if (socialData) {
            const engagementRate = socialData.averageEngagementRate || 0;
            response = `Based on your current engagement rate of ${engagementRate.toFixed(1)}%, I recommend:\n\n`;
            if (engagementRate < 3) {
              response += `• Post more interactive content (polls, questions, quizzes)\n`;
              response += `• Use trending hashtags relevant to your niche\n`;
              response += `• Respond to comments within 2 hours\n`;
              response += `• Create user-generated content campaigns\n`;
            } else {
              response += `• Your engagement is good! Focus on maintaining consistency\n`;
              response += `• Try experimenting with new content formats\n`;
              response += `• Consider collaborating with micro-influencers\n`;
            }
          } else {
            response = "To improve engagement, focus on creating interactive content, using relevant hashtags, and responding quickly to comments. Would you like me to analyze your current performance data?";
          }
        } else if (userQuestion.includes('post') || userQuestion.includes('content')) {
          response = "For better content performance:\n\n";
          response += "• Post consistently (3-5 times per week)\n";
          response += "• Use high-quality visuals\n";
          response += "• Write compelling captions with clear CTAs\n";
          response += "• Share behind-the-scenes content\n";
          response += "• Create educational and entertaining content\n\n";
          if (socialData) {
            response += `Your current posting frequency shows ${socialData.totalPosts || 0} total posts. Consider maintaining this consistency!`;
          }
        } else if (userQuestion.includes('hashtag')) {
          response = "Hashtag strategy tips:\n\n";
          response += "• Use 5-10 relevant hashtags per post\n";
          response += "• Mix popular and niche hashtags\n";
          response += "• Research trending hashtags in your industry\n";
          response += "• Create branded hashtags for campaigns\n";
          response += "• Track hashtag performance with analytics";
        } else if (userQuestion.includes('analytics') || userQuestion.includes('data')) {
          if (socialData) {
            response = `Here's your current social media performance:\n\n`;
            response += `📊 **Performance Summary:**\n`;
            response += `• Total Posts: ${socialData.totalPosts || 0}\n`;
            response += `• Total Engagement: ${socialData.totalEngagement || 0}\n`;
            response += `• Engagement Rate: ${(socialData.averageEngagementRate || 0).toFixed(1)}%\n`;
            response += `• Total Reach: ${socialData.totalReach || 0}\n\n`;
            response += `Based on this data, focus on improving your engagement rate and reach through consistent posting and interactive content.`;
          } else {
            response = "I can analyze your social media performance data. Let me fetch your current metrics to provide personalized insights!";
          }
        } else {
          const responses = [
            "That's a great question! Based on current social media trends, I'd recommend focusing on authentic storytelling and user-generated content.",
            "Interesting point! For that specific challenge, I suggest creating a content calendar and using analytics to track what resonates most with your audience.",
            "Excellent idea! You should definitely leverage trending hashtags and consider collaborating with micro-influencers in your niche.",
            "I understand your concern. The key is to maintain consistency in your brand voice while adapting to platform-specific best practices.",
            "That's a common challenge! Try experimenting with different content formats and posting times to see what works best for your audience."
          ];
          response = responses[Math.floor(Math.random() * responses.length)];
        }
        
        addBotMessage(response);
      });
    }
  };

  const startNewConversation = () => {
    setMessages([]);
    setCurrentQuestion(0);
    setUserAnswers({});
    addBotMessage("Hi! I'm your Social Media Strategy Bot 🤖✨\n\nI'll help you discover trending content ideas and create a personalized strategy for your social media presence.\n\nLet's start with a few quick questions to understand your business better!");
  };

  const renderQuestion = () => {
    if (currentQuestion >= questions.length) return null;
    
    const question = questions[currentQuestion];
    
    return (
      <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-4 rounded-lg mb-4">
        <div className="flex items-center gap-3 mb-3">
          {question.icon}
          <h3 className="font-semibold text-gray-800">{question.question}</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {question.options.map((option, index) => (
            <button
              key={index}
              onClick={() => handleAnswer(question.id, option)}
              className="p-3 text-left bg-white hover:bg-blue-50 border border-gray-200 rounded-lg transition-colors text-sm font-medium"
            >
              {option}
            </button>
          ))}
        </div>
      </div>
    );
  };

  const renderMessage = (message) => {
    const isBot = message.sender === 'bot';
    
    return (
      <div key={message.id} className={`flex ${isBot ? 'justify-start' : 'justify-end'} mb-4`}>
        <div className={`max-w-[80%] p-3 rounded-lg ${
          isBot 
            ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white' 
            : 'bg-gray-100 text-gray-800'
        }`}>
          {isBot && (
            <div className="flex items-center gap-2 mb-2">
              <FaRobot className="text-sm" />
              <span className="text-xs font-medium">AI Assistant</span>
            </div>
          )}
          <div className="whitespace-pre-line text-sm">
            {message.text}
          </div>
          <div className={`text-xs mt-2 ${isBot ? 'text-blue-100' : 'text-gray-500'}`}>
            {message.timestamp.toLocaleTimeString()}
          </div>
        </div>
      </div>
    );
  };

  if (!isOpen) {
    return (
      <div className="fixed bottom-6 right-6 z-50">
        {/* Static Robot in Right Corner */}
        <button
          onClick={() => setIsOpen(true)}
          className="cursor-pointer"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          {/* Robot Body */}
          <div className="relative">
            {/* Robot Head */}
            <div className="w-12 h-12 bg-gradient-to-b from-gray-300 to-gray-400 rounded-lg mb-1 relative">
              {/* Eyes */}
              <div className="absolute top-2 left-2 w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
              <div className="absolute top-2 right-2 w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
              {/* Antenna */}
              <div className="absolute -top-2 left-1/2 transform -translate-x-1/2 w-1 h-3 bg-red-400 rounded-full">
                <div className="absolute -top-1 left-1/2 transform -translate-x-1/2 w-2 h-2 bg-yellow-300 rounded-full animate-pulse"></div>
              </div>
            </div>
            
            {/* Robot Body */}
            <div className="w-10 h-8 bg-gradient-to-b from-blue-500 to-blue-600 rounded-lg mx-auto relative">
              {/* Chest Panel */}
              <div className="absolute top-1 left-1 right-1 h-4 bg-blue-300 rounded flex items-center justify-center">
                <div className="w-1 h-1 bg-green-400 rounded-full animate-pulse"></div>
              </div>
            </div>
            
            {/* Robot Arms */}
            <div className="absolute -left-2 top-8 w-3 h-6 bg-gray-400 rounded-full transform rotate-12"></div>
            <div className={`absolute -right-2 top-8 w-3 h-6 bg-gray-400 rounded-full transform -rotate-12 ${isHovered ? 'animate-wave' : ''}`}></div>
            
            {/* Robot Legs */}
            <div className="flex justify-center gap-1 mt-1">
              <div className="w-3 h-4 bg-gray-500 rounded-full"></div>
              <div className="w-3 h-4 bg-gray-500 rounded-full"></div>
            </div>
          </div>
          
          {/* Speech Bubble */}
          <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 bg-white text-gray-800 px-3 py-2 rounded-lg shadow-lg text-xs font-medium">
            {isHovered ? "Hi! 👋" : "Hi! I'm your AI assistant 🤖"}
            <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-white"></div>
          </div>
        </button>
        
        {/* Custom CSS for Robot Animations */}
        <style jsx>{`
          @keyframes wave {
            0%, 100% { transform: rotate(-12deg); }
            25% { transform: rotate(15deg); }
            75% { transform: rotate(-30deg); }
          }
          
          .animate-wave {
            animation: wave 1s ease-in-out infinite;
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className={`fixed bottom-6 right-6 z-50 transition-all duration-300 ${
      isMinimized ? 'h-16' : 'h-[600px]'
    }`}>
      <div className="bg-white rounded-lg shadow-2xl border border-gray-200 w-96 h-full flex flex-col animate-slide-up">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-500 to-purple-500 text-white p-4 rounded-t-lg flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FaRobot className="animate-breathe" />
            <div>
              <h3 className="font-semibold">Social Media Bot</h3>
              <p className="text-xs text-blue-100 flex items-center gap-1">
                <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
                AI Strategy Assistant
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsMinimized(!isMinimized)}
              className="text-white hover:text-blue-200 transition-colors"
            >
              {isMinimized ? <FaExpand size={16} /> : <FaMinus size={16} />}
            </button>
            <button
              onClick={() => setIsOpen(false)}
              className="text-white hover:text-blue-200 transition-colors"
            >
              <FaTimes size={16} />
            </button>
          </div>
        </div>

        {!isMinimized && (
          <>
            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map(renderMessage)}
               {isTyping && (
                 <div className="flex justify-start">
                   <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-3 rounded-lg animate-breathe">
                     <div className="flex items-center gap-2">
                       <FaRobot className="text-sm text-blue-500 animate-pulse" />
                       <span className="text-xs text-gray-600 font-medium">AI is thinking...</span>
                       <div className="flex space-x-1 ml-2">
                         <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"></div>
                         <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                         <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                       </div>
                     </div>
                   </div>
                 </div>
               )}
              {renderQuestion()}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-4 border-t border-gray-200">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleCustomMessage()}
                  placeholder="Ask me anything about social media..."
                  className="flex-1 p-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
                <button
                  onClick={handleCustomMessage}
                  className="bg-gradient-to-r from-blue-500 to-purple-500 text-white p-2 rounded-lg hover:from-blue-600 hover:to-purple-600 transition-colors"
                >
                  <FaPaperPlane size={16} />
                </button>
              </div>
              <div className="flex justify-between mt-2">
                <button
                  onClick={startNewConversation}
                  className="text-xs text-gray-500 hover:text-gray-700 transition-colors"
                >
                  Start New Conversation
                </button>
                <div className="flex items-center gap-1 text-xs text-gray-500">
                  <FaLightbulb />
                  <span>Powered by AI</span>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default SocialMediaBot;
