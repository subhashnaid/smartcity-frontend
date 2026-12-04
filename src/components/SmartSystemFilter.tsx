import { useState, useEffect, useMemo } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Building, Home, MapPin } from 'lucide-react';
import { apiFetch } from '@/lib/auth';
import { BASE_URL } from '@/helper/base_url';

interface SmartSystemFilterProps {
  onFilterChange: (city: string | null, colony: string | null) => void;
  className?: string;
  apiBaseUrl?: string;
  type?: 'both' | 'city' | 'area' | 'badge';
  parentCity?: string; // Passed when type === 'area'
  initialCity?: string;
  initialArea?: string;
  includeAllWards?: boolean;
  defaultAllAreas?: boolean;
}

const FALLBACK_CITIES: Record<string, string[]> = {
  'Mangalagiri-Tadepalli': [
    'Rajarajeswari Nagar',
    'Bhetapudi',
    'Nidamarru-1',
    'Kaza-1',
    'Chinakakani-1',
    'Navodaya Colony',
    'Mahanadu-01',
    'Undavalli'
  ]
};

const SmartSystemFilter = ({
  onFilterChange,
  className = '',
  apiBaseUrl = '',
  type = 'both',
  parentCity = '',
  initialCity = '',
  initialArea = '',
  includeAllWards = false,
  defaultAllAreas = false,
}: SmartSystemFilterProps) => {
  const [selectedCity, setSelectedCity] = useState<string>(initialCity || '');
  const [selectedColony, setSelectedColony] = useState<string>(
    initialArea || (defaultAllAreas ? 'All Areas' : '')
  );
  const [cityOptions, setCityOptions] = useState<string[]>([]);
  const [areaOptions, setAreaOptions] = useState<string[]>([]);

  useEffect(() => {
    if (initialCity && initialCity !== selectedCity) {
      setSelectedCity(initialCity);
    }
  }, [initialCity]);

  useEffect(() => {
    if (initialArea && initialArea !== selectedColony) {
      setSelectedColony(initialArea);
    }
  }, [initialArea]);

  const activeCity = type === 'area' ? parentCity : selectedCity;

  useEffect(() => {
    if (type === 'area') return; // Area filter doesn't need to load cities
    if (!apiBaseUrl) {
      setCityOptions(Object.keys(FALLBACK_CITIES));
      return;
    }

    const loadCities = async () => {
      try {
        const response = await apiFetch(`${apiBaseUrl}/filters`);
        if (!response.ok) throw new Error('Failed to fetch cities');
        const data = await response.json();
        const rawCities = Array.isArray(data) ? data : data?.cities;
        const list: string[] = Array.isArray(rawCities) && rawCities.length > 0 ? rawCities : Object.keys(FALLBACK_CITIES);
        if (initialCity && !list.includes(initialCity)) {
          list.unshift(initialCity);
        }
        setCityOptions(list);
      } catch {
        const list = Object.keys(FALLBACK_CITIES);
        if (initialCity && !list.includes(initialCity)) {
          list.unshift(initialCity);
        }
        setCityOptions(list);
      }
    };

    loadCities();
  }, [apiBaseUrl, type, initialCity]);

  useEffect(() => {
    if (type === 'city') return; // City filter doesn't need to load areas
    if (!apiBaseUrl || !activeCity) {
      setAreaOptions(initialArea ? [initialArea] : []);
      return;
    }

    const loadAreas = async () => {
      try {
        const params = new URLSearchParams({ city: activeCity });
        if (includeAllWards) params.set('include_all_wards', 'true');
        const response = await apiFetch(`${apiBaseUrl}/filters?${params.toString()}`);
        if (!response.ok) throw new Error('Failed to fetch areas');
        const data = await response.json();
        const rawAreas = Array.isArray(data) ? data : data?.areas;
        let list: string[] = Array.isArray(rawAreas) ? rawAreas : [];

        // Fallback to /wards?format=names if includeAllWards is requested for Mangalagiri-Tadepalli and backend returns partial list
        if (includeAllWards && activeCity.toLowerCase() === 'mangalagiri-tadepalli' && list.length < 20) {
          try {
            const wardsRes = await apiFetch(`${BASE_URL}/wards?format=names`);
            if (wardsRes.ok) {
              const wardNames = await wardsRes.json();
              if (Array.isArray(wardNames) && wardNames.length > 0) {
                const seen = new Set(wardNames);
                list = [...wardNames, ...list.filter((item) => !seen.has(item))];
              }
            }
          } catch {
            // ignore wards fallback error
          }
        }

        if (initialArea && !list.includes(initialArea) && (activeCity === initialCity || !initialCity)) {
          list.unshift(initialArea);
        }
        setAreaOptions(list);
      } catch {
        setAreaOptions(initialArea && (activeCity === initialCity || !initialCity) ? [initialArea] : []);
      }
    };

    loadAreas();
  }, [apiBaseUrl, activeCity, type, initialArea, initialCity, includeAllWards]);

  const fallbackAreaOptions = activeCity ? FALLBACK_CITIES[activeCity] || [] : [];
  const baseColonies = areaOptions.length > 0 ? areaOptions : fallbackAreaOptions;

  const availableColonies = useMemo(() => {
    const list = [...baseColonies];
    if (initialArea && (activeCity === initialCity || !initialCity) && !list.includes(initialArea)) {
      list.unshift(initialArea);
    }
    return list;
  }, [baseColonies, initialArea, activeCity, initialCity]);

  // Auto-select city if not selected
  useEffect(() => {
    if (type === 'area') return;
    if (initialCity) {
      if (selectedCity !== initialCity) {
        setSelectedCity(initialCity);
      }
      return;
    }
    if (cityOptions.length > 0) {
      if (!selectedCity || (!cityOptions.includes(selectedCity) && selectedCity !== 'All Cities')) {
        if (cityOptions.includes('Mangalagiri-Tadepalli')) {
          setSelectedCity('Mangalagiri-Tadepalli');
        } else {
          setSelectedCity(cityOptions[0]);
        }
      }
    }
  }, [cityOptions, selectedCity, initialCity, type]);

  // Auto-select colony (always select default colony if empty or not in options)
  useEffect(() => {
    if (type === 'city') return;
    if (initialArea && (activeCity === initialCity || !initialCity)) {
      if (selectedColony !== initialArea) {
        setSelectedColony(initialArea);
      }
      return;
    }
    if (availableColonies.length > 0) {
      if (!selectedColony || (!availableColonies.includes(selectedColony) && selectedColony !== 'All Areas')) {
        setSelectedColony(defaultAllAreas ? 'All Areas' : availableColonies[0]);
      }
    } else if (defaultAllAreas) {
      if (selectedColony !== 'All Areas') {
        setSelectedColony('All Areas');
      }
    } else {
      if (selectedColony !== '' && !initialArea) {
        setSelectedColony('');
      }
    }
  }, [availableColonies, selectedColony, initialArea, activeCity, initialCity, type, defaultAllAreas]);

  // Notify parent on filter change
  useEffect(() => {
    if (type === 'both' || type === 'badge') {
      onFilterChange(selectedCity || null, selectedColony || null);
    } else if (type === 'city') {
      onFilterChange(selectedCity || null, null);
    } else if (type === 'area') {
      onFilterChange(activeCity || null, selectedColony || null);
    }
  }, [selectedCity, selectedColony, activeCity, onFilterChange, type]);

  const handleCityChange = (city: string) => {
    setSelectedCity(city);
    if (type === 'both' || type === 'badge') {
      setSelectedColony('');
    } else if (type === 'city') {
      onFilterChange(city, null);
    }
  };

  const handleColonyChange = (colony: string) => {
    setSelectedColony(colony);
    if (type === 'area') {
      onFilterChange(activeCity, colony);
    }
  };

  const renderCityFilter = () => (
    <div className="space-y-1.5 sm:space-y-2 w-full min-w-0">
      <label className="app-metadata-text sm:app-body-text font-medium text-foreground flex items-center space-x-1">
        <Building className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
        <span className="truncate">City</span>
      </label>
      <Select value={selectedCity} onValueChange={handleCityChange}>
        <SelectTrigger className="w-full h-9 text-xs sm:text-sm px-2.5 sm:px-3 border border-slate-300 dark:border-slate-700 bg-card text-foreground hover:border-slate-400 shadow-2xs">
          <SelectValue placeholder="All Cities" />
        </SelectTrigger>
        <SelectContent className="bg-card border-border shadow-lg z-50 max-h-72">
          <SelectItem value="All Cities" className="hover:bg-muted font-bold">All Cities</SelectItem>
          {cityOptions.map((city) => (
            <SelectItem key={city} value={city} className="hover:bg-muted">
              {city}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );

  const renderAreaFilter = () => (
    <div className="space-y-1.5 sm:space-y-2 w-full min-w-0">
      <label className="app-metadata-text sm:app-body-text font-medium text-foreground flex items-center space-x-1">
        <Home className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
        <span className="truncate">Area/Colony</span>
      </label>
      <Select
        value={selectedColony}
        onValueChange={handleColonyChange}
        disabled={!activeCity || activeCity === 'All Cities'}
      >
        <SelectTrigger className="w-full h-9 text-xs sm:text-sm px-2.5 sm:px-3 border border-slate-300 dark:border-slate-700 bg-card text-foreground hover:border-slate-400 shadow-2xs">
          <SelectValue placeholder={activeCity && activeCity !== 'All Cities' ? 'Select Colony' : 'Select City First'} />
        </SelectTrigger>
        <SelectContent className="bg-card border-border shadow-lg z-50 max-h-72">
          <SelectItem value="All Areas" className="hover:bg-muted font-bold">All Areas</SelectItem>
          {availableColonies.map((colony) => (
            <SelectItem key={colony} value={colony} className="hover:bg-muted">
              {colony}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );

  if (type === 'badge') {
    return (
      <Popover>
        <PopoverTrigger asChild>
          <button className={`inline-flex items-center gap-1.5 font-semibold text-primary bg-primary/10 hover:bg-primary/20 px-3 py-1.5 rounded-full app-body-text transition-colors mt-2 ${className}`}>
            <MapPin className="h-4 w-4" />
            {activeCity || 'All Cities'}
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-80 p-4" align="start">
          <div className="space-y-4">
            <h4 className="app-body-text font-medium leading-none mb-2 text-foreground">Select City</h4>
            {renderCityFilter()}
          </div>
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <div className={`h-fit ${className}`}>
      <div className={`space-y-4 ${type === 'both' ? '' : 'p-0'}`}>
        <div className={`grid gap-2 sm:gap-4 ${type === 'both' ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {(type === 'both' || type === 'city') && renderCityFilter()}
          {(type === 'both' || type === 'area') && renderAreaFilter()}
        </div>
      </div>
    </div>
  );
};

export default SmartSystemFilter;
