import React, { useState } from "react";
import { MdKeyboardArrowDown, MdKeyboardArrowUp } from "react-icons/md";
import { FaRobot, FaLightbulb, FaChartLine } from "react-icons/fa";
import AnalyticsDetails from "./AnalyticsDetails";
import SocialMediaBot from "./SocialMediaBot";

const SelectedCards = () => {
  const [selected, setSelected] = useState("User Engagement");
  const [showBot, setShowBot] = useState(false);

  const handleChange = (selectedTab) => {
    setSelected(selectedTab);
  };

  return (
    <div className='md:p-4 p-2'>
      <div className="flex md:items-center md:justify-center gap-4 overflow-x-auto scroll-snap-x py-4">
        <div
          onClick={() => handleChange("User Engagement")}
          className="w-full bg-whiteColor flex items-center justify-between p-6 cursor-pointer rounded-lg shadow-md scroll-snap-start hover:shadow-lg transition-shadow"
        >
          <span className='text9 font-medium'>User Engagement</span>
          <span className="text-gray-600">
            {selected === "User Engagement" ? (
              <MdKeyboardArrowUp size={24} />
            ) : (
              <MdKeyboardArrowDown size={24} />
            )}
          </span>
        </div>

        <div
          onClick={() => handleChange("Follower Analysis")}
          className="w-full bg-whiteColor flex items-center justify-between p-6 cursor-pointer rounded-lg shadow-md scroll-snap-start hover:shadow-lg transition-shadow"
        >
          <span className='text9 font-medium'>Follower Analysis</span>
          <span className="text-gray-600">
            {selected === "Follower Analysis" ? (
              <MdKeyboardArrowUp size={24} />
            ) : (
              <MdKeyboardArrowDown size={24} />
            )}
          </span>
        </div>

        <div
          onClick={() => setShowBot(!showBot)}
          className="w-full bg-gradient-to-r from-blue-500 to-purple-500 text-white flex items-center justify-between p-6 cursor-pointer rounded-lg shadow-md scroll-snap-start hover:shadow-lg transition-shadow"
        >
          <div className="flex items-center gap-3">
            <FaRobot size={20} />
            <span className='text9 font-medium'>AI Strategy Bot</span>
          </div>
          <span className="text-white">
            {showBot ? (
              <MdKeyboardArrowUp size={24} />
            ) : (
              <MdKeyboardArrowDown size={24} />
            )}
          </span>
        </div>
      </div>

      {/* AI Bot Recommendations Section */}
      {showBot && (
        <div className="mb-6 p-6 bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl shadow-lg">
          <div className="flex items-center gap-3 mb-4">
            <FaRobot className="text-blue-500" size={24} />
            <h2 className="text-xl font-bold text-gray-800">AI-Powered Social Media Strategy</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="bg-white p-4 rounded-lg shadow-sm hover:shadow-md transition-shadow cursor-pointer" onClick={() => window.openBot?.()}>
              <div className="flex items-center gap-2 mb-2">
                <FaLightbulb className="text-yellow-500" />
                <h3 className="font-semibold text-gray-800">Content Ideas</h3>
              </div>
              <p className="text-sm text-gray-600 mb-3">Get personalized content recommendations based on trending topics and your industry.</p>
              <button className="w-full bg-gradient-to-r from-yellow-400 to-yellow-500 text-white py-2 px-3 rounded-lg text-sm font-medium hover:from-yellow-500 hover:to-yellow-600 transition-colors">
                Get Ideas
              </button>
            </div>
            
            <div className="bg-white p-4 rounded-lg shadow-sm hover:shadow-md transition-shadow cursor-pointer" onClick={() => window.openBot?.()}>
              <div className="flex items-center gap-2 mb-2">
                <FaChartLine className="text-green-500" />
                <h3 className="font-semibold text-gray-800">Strategy Planning</h3>
              </div>
              <p className="text-sm text-gray-600 mb-3">Receive tailored strategies for your target audience and business goals.</p>
              <button className="w-full bg-gradient-to-r from-green-400 to-green-500 text-white py-2 px-3 rounded-lg text-sm font-medium hover:from-green-500 hover:to-green-600 transition-colors">
                Plan Strategy
              </button>
            </div>
            
            <div className="bg-white p-4 rounded-lg shadow-sm hover:shadow-md transition-shadow cursor-pointer" onClick={() => window.openBot?.()}>
              <div className="flex items-center gap-2 mb-2">
                <FaRobot className="text-purple-500" />
                <h3 className="font-semibold text-gray-800">24/7 Assistant</h3>
              </div>
              <p className="text-sm text-gray-600 mb-3">Ask questions anytime about social media trends, best practices, and optimization tips.</p>
              <button className="w-full bg-gradient-to-r from-purple-400 to-purple-500 text-white py-2 px-3 rounded-lg text-sm font-medium hover:from-purple-500 hover:to-purple-600 transition-colors">
                Chat Now
              </button>
            </div>
          </div>

          <div className="bg-white p-4 rounded-lg shadow-sm">
            <p className="text-sm text-gray-500 italic">
              Click the bot icon in the bottom-right corner to start your personalized consultation!
            </p>
          </div>
        </div>
      )}

      {/* Pass the selected analytics type to AnalyticsDetails */}
      <AnalyticsDetails selected={selected} />
    </div>
  );
};

export default SelectedCards;