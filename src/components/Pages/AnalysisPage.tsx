import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  Filter, 
  Download, 
  Calendar,
  MapPin,
  Thermometer,
  Droplets,
  Activity,
  Loader
} from 'lucide-react';
import { LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ScatterChart, Scatter } from 'recharts';
import { motion } from 'framer-motion';
import { supabase } from '../../utils/supabase';
import { subMonths, format } from 'date-fns';

export const AnalysisPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [selectedRegion, setSelectedRegion] = useState('global');
  const [selectedTimeRange, setSelectedTimeRange] = useState('1year');

  const [temperatureTrends, setTemperatureTrends] = useState<any[]>([]);
  const [salinityData, setSalinityData] = useState<any[]>([]);
  const [regionalStats, setRegionalStats] = useState<any[]>([]);
  const [correlationData, setCorrelationData] = useState<any[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      
      const timeFilter = subMonths(new Date(), 12).toISOString();

      // Fetch data for all charts
      const { data: profileData, error } = await supabase
        .from('argo_profiles')
        .select(`
          date,
          argo_measurements ( measurements )
        `)
        .gte('date', timeFilter);

      if (error) {
        console.error("Error fetching analysis data:", error);
        setLoading(false);
        return;
      }

      // Process Temperature Trends
      const monthlyTemps: { [key: string]: { surface: number[], deep: number[] } } = {};
      profileData.forEach(p => {
        const month = format(new Date(p.date), 'MMM');
        const measurements = p.argo_measurements?.measurements as any;
        if (!measurements) return;

        if (!monthlyTemps[month]) monthlyTemps[month] = { surface: [], deep: [] };
        
        const surfaceTemp = measurements.temperatures?.[0];
        if (surfaceTemp) monthlyTemps[month].surface.push(surfaceTemp);

        const deepIndex = measurements.pressures?.findIndex((pr: number) => pr >= 1800);
        if (deepIndex > -1) {
            const deepTemp = measurements.temperatures?.[deepIndex];
            if(deepTemp) monthlyTemps[month].deep.push(deepTemp);
        }
      });

      const trendData = Object.keys(monthlyTemps).map(month => ({
        month,
        surface: monthlyTemps[month].surface.reduce((a, b) => a + b, 0) / monthlyTemps[month].surface.length,
        deep: monthlyTemps[month].deep.reduce((a, b) => a + b, 0) / monthlyTemps[month].deep.length,
      }));
      setTemperatureTrends(trendData);

      // Process Correlation Data (T-S Diagram)
      const tsData = profileData.slice(0, 100).map(p => {
        const m = p.argo_measurements?.measurements as any;
        if (!m || !m.temperatures || !m.salinities) return null;
        return { temp: m.temperatures[5], salinity: m.salinities[5] }; // sample at 5th depth level
      }).filter(Boolean);
      setCorrelationData(tsData as any[]);

      // Fetch Regional Stats
      const { data: regionData, error: regionError } = await supabase
        .from('argo_floats')
        .select('institution');
      
      if (regionError) console.error(regionError);
      else {
        const counts: { [key: string]: number } = {};
        regionData.forEach(f => {
            if (f.institution) {
                counts[f.institution] = (counts[f.institution] || 0) + 1;
            }
        });
        const regionalChartData = Object.keys(counts).map(key => ({ region: key, floats: counts[key] }));
        setRegionalStats(regionalChartData);
      }
      
      setLoading(false);
    };

    fetchData();
  }, [selectedRegion, selectedTimeRange]);

  const regions = [
    { value: 'global', label: 'Global Ocean' },
    { value: 'pacific', label: 'Pacific Ocean' },
    { value: 'atlantic', label: 'Atlantic Ocean' },
    { value: 'indian', label: 'Indian Ocean' },
    { value: 'southern', label: 'Southern Ocean' },
  ];

  const timeRanges = [
    { value: '3months', label: 'Last 3 Months' },
    { value: '6months', label: 'Last 6 Months' },
    { value: '1year', label: 'Last Year' },
    { value: '5years', label: 'Last 5 Years' },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader className="h-12 w-12 text-primary-500 animate-spin" />
        <p className="ml-4 text-lg text-gray-600">Analyzing ocean data...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 h-full overflow-y-auto pr-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center">
            <TrendingUp className="h-8 w-8 text-primary-500 mr-3" />
            Ocean Data Analysis
          </h1>
          <p className="text-gray-600 mt-1">Deep insights into global ocean conditions and trends</p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-2 mt-4 sm:mt-0">
          <button className="flex items-center px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors">
            <Download className="h-4 w-4 mr-2" />
            Export Analysis
          </button>
          <button className="flex items-center px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
            <Filter className="h-4 w-4 mr-2" />
            Advanced Filters
          </button>
        </div>
      </div>

      {/* Filter Controls */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-lg shadow-sm border border-gray-200 p-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
              <MapPin className="h-4 w-4 mr-1" />
              Region
            </label>
            <select
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              {regions.map(region => (
                <option key={region.value} value={region.value}>{region.label}</option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
              <Calendar className="h-4 w-4 mr-1" />
              Time Range
            </label>
            <select
              value={selectedTimeRange}
              onChange={(e) => setSelectedTimeRange(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              {timeRanges.map(range => (
                <option key={range.value} value={range.value}>{range.label}</option>
              ))}
            </select>
          </div>
        </div>
      </motion.div>

      {/* Main Analysis Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Temperature Trends */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-lg shadow-sm border border-gray-200 p-6"
        >
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Temperature Trends (Last 12 Months)</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={temperatureTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} unit="°C" />
                <Tooltip />
                <Line type="monotone" dataKey="surface" stroke="#ef4444" strokeWidth={2} name="Surface Avg" />
                <Line type="monotone" dataKey="deep" stroke="#3b82f6" strokeWidth={2} name="Deep (1800m+) Avg" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Parameter Correlation */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-white rounded-lg shadow-sm border border-gray-200 p-6"
        >
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Temperature vs Salinity Correlation</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="temp" name="Temperature" unit="°C" tick={{ fontSize: 12 }} type="number" domain={['dataMin - 1', 'dataMax + 1']} />
                <YAxis dataKey="salinity" name="Salinity" unit="PSU" tick={{ fontSize: 12 }} type="number" domain={['dataMin - 0.1', 'dataMax + 0.1']} />
                <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                <Scatter data={correlationData} fill="rgb(37, 150, 190)" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Regional Statistics */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white rounded-lg shadow-sm border border-gray-200 p-6"
        >
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Float Distribution by Institution</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={regionalStats} layout="vertical" margin={{left: 20}}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis type="number" tick={{ fontSize: 12 }} />
                <YAxis dataKey="region" type="category" tick={{ fontSize: 12 }} width={80} />
                <Tooltip />
                <Bar dataKey="floats" fill="#3b82f6" name="Active Floats" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>
    </div>
  );
};
