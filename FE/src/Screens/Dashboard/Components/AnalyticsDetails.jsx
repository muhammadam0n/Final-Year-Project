import React, { useState, useEffect } from 'react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import { showToast } from '../../../Components/Toast';

ChartJS.register(ArcElement, Tooltip, Legend);

const AnalyticsDetails = ({ selected }) => {
    const [analyticsData, setAnalyticsData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [selectedPlatform, setSelectedPlatform] = useState('all');

    useEffect(() => {
        fetchAnalyticsData();
    }, [selected, selectedPlatform]);

    const fetchAnalyticsData = async () => {
        try {
            setLoading(true);
            const userId = localStorage.getItem("userId");
            
            if (!userId) {
                showToast({ message: "User ID not found. Please log in again.", isError: true });
                return;
            }

            let url = '';
            if (selectedPlatform === 'all') {
                url = `http://localhost:5000/api/multi-platform?userId=${userId}`;
            } else {
                url = `http://localhost:5000/api/platform?userId=${userId}&platform=${selectedPlatform}`;
            }

            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                }
            });
            
            const data = await response.json();
            
            if (data.success) {
                setAnalyticsData(selectedPlatform === 'all' ? data.dashboard : data.insights);
            } else {
                throw new Error(data.error || 'Failed to fetch analytics data');
            }
        } catch (error) {
            console.error("Error fetching analytics data:", error);
            showToast({ message: "Failed to fetch analytics data", isError: true });
        } finally {
            setLoading(false);
        }
    };

    const formatNumber = (num) => {
        if (num >= 1000000) return (num / 1000000).toFixed(1) + "M";
        if (num >= 1000) return (num / 1000).toFixed(1) + "K";
        return num?.toString() || "0";
    };

    const getEngagementData = () => {
        if (!analyticsData) return { labels: [], datasets: [] };

        if (selected === "User Engagement") {
            const totalEngagement = analyticsData.totalEngagement || 0;
            const totalLikes = analyticsData.totalLikes || 0;
            const totalComments = analyticsData.totalComments || 0;
            const totalShares = analyticsData.totalShares || 0;
            const otherEngagement = Math.max(0, totalEngagement - totalLikes - totalComments - totalShares);

            return {
                labels: ['Likes', 'Comments', 'Shares', 'Other'],
                datasets: [
                    {
                        label: 'Engagement Breakdown',
                        data: [totalLikes, totalComments, totalShares, otherEngagement],
                        backgroundColor: ['#042EFE', '#048EFE', '#0EAEFE', '#7EC8FE'],
                        borderColor: ['#fff'],
                        borderWidth: 2,
                    },
                ],
            };
        } else {
            // Follower Analysis
            const totalFollowers = analyticsData.insights?.totalFollowers || analyticsData.totalFollowers || 0;
            const activeFollowers = Math.floor(totalFollowers * 0.65); // Estimate 65% active
            const inactiveFollowers = totalFollowers - activeFollowers;

            return {
                labels: ['Active Followers', 'Inactive Followers'],
                datasets: [
                    {
                        label: 'Follower Analysis',
                        data: [activeFollowers, inactiveFollowers],
                        backgroundColor: ['#042EFE', '#048EFE'],
                        borderColor: ['#fff'],
                        borderWidth: 2,
                    },
                ],
            };
        }
    };

    const getInsightsData = () => {
        if (!analyticsData) return [];

        if (selected === "User Engagement") {
            return [
                {
                    title: "Total Engagement",
                    qyt: formatNumber(analyticsData.totalEngagement || 0),
                    percent: "100%"
                },
                {
                    title: "Likes",
                    qyt: formatNumber(analyticsData.totalLikes || 0),
                    percent: analyticsData.totalEngagement > 0 ? 
                        `${((analyticsData.totalLikes || 0) / analyticsData.totalEngagement * 100).toFixed(1)}%` : "0%"
                },
                {
                    title: "Comments",
                    qyt: formatNumber(analyticsData.totalComments || 0),
                    percent: analyticsData.totalEngagement > 0 ? 
                        `${((analyticsData.totalComments || 0) / analyticsData.totalEngagement * 100).toFixed(1)}%` : "0%"
                },
                {
                    title: "Shares",
                    qyt: formatNumber(analyticsData.totalShares || 0),
                    percent: analyticsData.totalEngagement > 0 ? 
                        `${((analyticsData.totalShares || 0) / analyticsData.totalEngagement * 100).toFixed(1)}%` : "0%"
                },
                {
                    title: "Engagement Rate",
                    qyt: `${(analyticsData.averageEngagementRate || 0).toFixed(1)}%`,
                    percent: "Average"
                },
                {
                    title: "Total Reach",
                    qyt: formatNumber(analyticsData.totalReach || 0),
                    percent: "All Posts"
                }
            ];
        } else {
            // Follower Analysis
            const totalFollowers = analyticsData.insights?.totalFollowers || analyticsData.totalFollowers || 0;
            const activeFollowers = Math.floor(totalFollowers * 0.65);
            const newFollowers = Math.floor(totalFollowers * 0.15); // Estimate 15% new this month

            return [
                {
                    title: "Total Followers",
                    qyt: formatNumber(totalFollowers),
                    percent: "100%"
                },
                {
                    title: "Active Followers",
                    qyt: formatNumber(activeFollowers),
                    percent: "65.0%"
                },
                {
                    title: "New This Month",
                    qyt: formatNumber(newFollowers),
                    percent: "15.0%"
                },
                {
                    title: "Connected Accounts",
                    qyt: analyticsData.totalAccounts || analyticsData.accounts?.length || 0,
                    percent: "Platforms"
                },
                {
                    title: "Best Platform",
                    qyt: analyticsData.insights?.bestPerformingPlatform || 'N/A',
                    percent: "Top Performer"
                },
                {
                    title: "Growth Rate",
                    qyt: `${(analyticsData.insights?.engagementGrowth || 0).toFixed(1)}%`,
                    percent: "Monthly"
                }
            ];
        }
    };

    const getCenterValue = () => {
        if (!analyticsData) return { value: "0", label: "Loading..." };

        if (selected === "User Engagement") {
            return {
                value: formatNumber(analyticsData.totalEngagement || 0),
                label: "Total Engagement"
            };
        } else {
            return {
                value: formatNumber(analyticsData.insights?.totalFollowers || analyticsData.totalFollowers || 0),
                label: "Total Followers"
            };
        }
    };

    const getPercentageData = () => {
        if (!analyticsData) return { primary: "0%", secondary: "0%" };

        if (selected === "User Engagement") {
            const totalEngagement = analyticsData.totalEngagement || 0;
            const totalLikes = analyticsData.totalLikes || 0;
            const totalComments = analyticsData.totalComments || 0;
            
            const likesPercent = totalEngagement > 0 ? (totalLikes / totalEngagement * 100).toFixed(1) : 0;
            const commentsPercent = totalEngagement > 0 ? (totalComments / totalEngagement * 100).toFixed(1) : 0;

            return {
                primary: `${likesPercent}%`,
                secondary: `${commentsPercent}%`,
                primaryLabel: "Likes",
                secondaryLabel: "Comments"
            };
        } else {
            return {
                primary: "65.0%",
                secondary: "35.0%",
                primaryLabel: "Active Followers",
                secondaryLabel: "Inactive Followers"
            };
        }
    };

    if (loading) {
        return (
            <div className="p-8 rounded-xl shadow-lg bg-whiteColor">
                <div className="flex items-center justify-center h-64">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                </div>
            </div>
        );
    }

    const insightsData = getInsightsData();
    const chartData = getEngagementData();
    const centerValue = getCenterValue();
    const percentageData = getPercentageData();

    return (
        <div className="p-8 rounded-xl shadow-lg bg-whiteColor">
            {/* Platform Selector */}
            <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">Select Platform:</label>
                <select
                    value={selectedPlatform}
                    onChange={(e) => setSelectedPlatform(e.target.value)}
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                    <option value="all">All Platforms</option>
                    <option value="facebook">Facebook</option>
                    <option value="instagram">Instagram</option>
                    <option value="linkedin">LinkedIn</option>
                    <option value="twitter">Twitter</option>
                </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 items-start gap-10">
                {/* Analytics Text */}
                <div className='md:w-[80%]'>
                    <h2 className="preheading font-semibold">Insights</h2>
                    <div className="space-y-6 mt-4">
                        {insightsData.map((insight, index) => (
                            <div key={index} className="flex justify-between text10">
                                <p className="flex-1 break-words">{insight.title}</p>
                                <div>
                                    <div className="flex flex-col items-end gap-1">
                                        <p className="text10 font-semibold">{insight.qyt}</p>
                                        <p className="text-lightblueColor text11">{insight.percent}</p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Analytics Graph */}
                <div className='rounded-lg p-8 bg-whiteColor shadow-[0px_0px_4px_2px_rgba(80,80,80,0.20)]'>
                    <div className='text-center'>
                        <span className='text9 font-semibold text-center'>{centerValue.value}</span>
                        <p className='text8'>{centerValue.label}</p>
                    </div>

                    <div className="flex flex-col xl:flex-row justify-around gap-2 items-center md:mt-10 mt-4">
                        <div className="mb-6 md:mb-0 text-center">
                            <span className='text8 font-semibold'>{percentageData.primary}</span>
                            <div className='flex items-center gap-2'>
                                <p className='text10'>{percentageData.primaryLabel}</p>
                                <div className='md:p-2 p-1 rounded-full bg-lightblueColor'></div>
                            </div>
                        </div>

                        <div className="w-[90%] max-w-[400px] md:w-[200px]">
                            <Doughnut
                                data={chartData}
                                options={{
                                    maintainAspectRatio: false,
                                    plugins: { 
                                        legend: { display: false },
                                        tooltip: {
                                            callbacks: {
                                                label: function(context) {
                                                    const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                                    const percentage = total > 0 ? ((context.parsed / total) * 100).toFixed(1) : 0;
                                                    return context.label + ': ' + formatNumber(context.parsed) + ' (' + percentage + '%)';
                                                }
                                            }
                                        }
                                    },
                                    responsive: true,
                                }}
                            />
                        </div>

                        <div className="mb-6 md:mb-0 text-center">
                            <span className='text8 font-semibold'>{percentageData.secondary}</span>
                            <div className='flex items-center gap-2'>
                                <p className='text10'>{percentageData.secondaryLabel}</p>
                                <div className='md:p-2 p-1 rounded-full bg-blue-400'></div>
                            </div>
                        </div>
                    </div>

                    {/* Additional Metrics */}
                    {analyticsData && (
                        <div className="mt-8 grid grid-cols-2 gap-4 text-center">
                            <div className="bg-gray-50 p-3 rounded-lg">
                                <p className="text-sm font-semibold text-gray-900">
                                    {formatNumber(analyticsData.totalPosts || 0)}
                                </p>
                                <p className="text-xs text-gray-600">Total Posts</p>
                            </div>
                            <div className="bg-gray-50 p-3 rounded-lg">
                                <p className="text-sm font-semibold text-gray-900">
                                    {formatNumber(analyticsData.totalReach || 0)}
                                </p>
                                <p className="text-xs text-gray-600">Total Reach</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AnalyticsDetails;