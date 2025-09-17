import React, { useState, useEffect, useCallback } from 'react';
import { AnimatePresence } from 'framer-motion';
import { ArgoMap } from '../Map/ArgoMap';
import { StatCards } from './StatCards';
import { FloatDetailsPane } from './FloatDetailsPane';
import { ArgoFloat, ArgoProfile } from '../../types/argo';
import { supabase } from '../../utils/supabase';

export const Dashboard: React.FC = () => {
  const [floats, setFloats] = useState<ArgoFloat[]>([]);
  const [selectedFloat, setSelectedFloat] = useState<ArgoFloat | null>(null);
  const [selectedProfile, setSelectedProfile] = useState<ArgoProfile | null>(null);
  const [loadingFloats, setLoadingFloats] = useState(true);
  const [loadingProfile, setLoadingProfile] = useState(false);

  const fetchFloats = useCallback(async () => {
    setLoadingFloats(true);
    try {
      const { data, error } = await supabase
        .from('argo_floats')
        .select('*')
        .limit(500);

      if (error) {
        console.error('Error fetching floats:', error);
        setFloats([]);
      } else {
        const formattedFloats = data.map(f => ({
          id: f.id,
          wmo: f.wmo,
          status: f.status,
          lastUpdate: new Date(f.last_update),
          cycleNumber: 0,
          platform: f.platform || 'N/A',
          institution: f.institution || 'N/A',
          hasBGC: f.has_bgc,
          latitude: f.latitude,
          longitude: f.longitude,
        }));
        setFloats(formattedFloats);
      }
    } catch (error) {
      console.error('Error fetching floats:', error);
      setFloats([]);
    }
    setLoadingFloats(false);
  }, []);

  useEffect(() => {
    fetchFloats();
  }, [fetchFloats]);

  const handleSelectFloat = async (float: ArgoFloat) => {
    if (selectedFloat?.id === float.id) return;

    setSelectedFloat(float);
    setSelectedProfile(null);
    setLoadingProfile(true);
    
    try {
      const { data, error } = await supabase
        .from('argo_profiles')
        .select(`
          id,
          cycle_number,
          date,
          qc_flags,
          argo_measurements ( measurements )
        `)
        .eq('float_id', float.id)
        .order('date', { ascending: false })
        .limit(1)
        .single();

      if (error) {
        console.error('Error fetching profile:', error);
      } else if (data) {
        const measurements = data.argo_measurements?.measurements as any;
        setSelectedProfile({
          id: data.id,
          floatId: float.id,
          cycle: data.cycle_number,
          date: new Date(data.date),
          latitude: float.latitude,
          longitude: float.longitude,
          qcFlags: data.qc_flags || [],
          pressures: measurements?.pressures || [],
          temperatures: measurements?.temperatures || [],
          salinities: measurements?.salinities || [],
          oxygens: measurements?.oxygens || [],
        });
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
    setLoadingProfile(false);
  };

  const handleCloseDetails = () => {
    setSelectedFloat(null);
    setSelectedProfile(null);
  };

  return (
    <div className="space-y-6">
      <StatCards key={floats.length} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className={`transition-all duration-300 ${selectedFloat ? 'lg:col-span-2' : 'lg:col-span-3'}`}>
          <ArgoMap 
            floats={floats}
            loading={loadingFloats}
            onFloatSelect={handleSelectFloat}
          />
        </div>
        
        <AnimatePresence>
          {selectedFloat && (
            <div className="lg:col-span-1">
              <FloatDetailsPane
                float={selectedFloat}
                profile={selectedProfile}
                loadingProfile={loadingProfile}
                onClose={handleCloseDetails}
              />
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
