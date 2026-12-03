import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Building, Home } from 'lucide-react';
import { useFilter } from '@/contexts/FilterContext';

interface GlobalFilterProps {
  className?: string;
}

const GlobalFilter = ({ className = "" }: GlobalFilterProps) => {
  const { selectedCity, selectedColony, handleFilterChange } = useFilter();

  const cities = {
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

  const availableColonies = selectedCity ? cities[selectedCity as keyof typeof cities] || [] : [];

  const handleCityChange = (city: string) => {
    handleFilterChange(city, null);
  };

  const handleColonyChange = (colony: string) => {
    handleFilterChange(selectedCity, colony);
  };

  return (
    <Card className={`glass sticky top-20 h-fit ${className} p-2 z-30`}>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          {/* City Selection */}
          <div className="space-y-2 min-w-0">
            <label className="app-body-text font-medium text-foreground flex items-center space-x-1">
              <Building className="h-4 w-4 shrink-0" />
              <span className="truncate">City</span>
            </label>
            <Select value={selectedCity || ''} onValueChange={handleCityChange}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="All Cities" />
              </SelectTrigger>
              <SelectContent className="bg-card border-border shadow-lg z-50">
                {Object.keys(cities).map((city) => (
                  <SelectItem key={city} value={city} className="hover:bg-muted">
                    {city}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Colony Selection */}
          <div className="space-y-2 min-w-0">
            <label className="app-body-text font-medium text-foreground flex items-center space-x-1">
              <Home className="h-4 w-4 shrink-0" />
              <span className="truncate">Colony</span>
            </label>
            <Select 
              value={selectedColony || ''} 
              onValueChange={handleColonyChange}
              disabled={!selectedCity}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder={selectedCity ? "Select Colony" : "Select City First"} />
              </SelectTrigger>
              <SelectContent className="bg-card border-border shadow-lg z-50">
                {availableColonies.map((colony) => (
                  <SelectItem key={colony} value={colony} className="hover:bg-muted">
                    {colony}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default GlobalFilter;