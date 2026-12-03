import React, { createContext, useContext, useState, ReactNode } from 'react';

interface FilterContextType {
  selectedCity: string | null;
  selectedColony: string | null;
  setSelectedCity: (city: string | null) => void;
  setSelectedColony: (colony: string | null) => void;
  handleFilterChange: (city: string | null, colony: string | null) => void;
}

const FilterContext = createContext<FilterContextType | undefined>(undefined);

export const useFilter = () => {
  const context = useContext(FilterContext);
  if (context === undefined) {
    throw new Error('useFilter must be used within a FilterProvider');
  }
  return context;
};

interface FilterProviderProps {
  children: ReactNode;
}

export const FilterProvider: React.FC<FilterProviderProps> = ({ children }) => {
  const [selectedCity, setSelectedCity] = useState<string | null>(null);
  const [selectedColony, setSelectedColony] = useState<string | null>(null);

  const handleFilterChange = (city: string | null, colony: string | null) => {
    setSelectedCity(city);
    setSelectedColony(colony);
  };

  return (
    <FilterContext.Provider value={{
      selectedCity,
      selectedColony,
      setSelectedCity,
      setSelectedColony,
      handleFilterChange,
    }}>
      {children}
    </FilterContext.Provider>
  );
};