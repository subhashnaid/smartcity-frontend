import { useState, useMemo } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar as CalendarIcon } from 'lucide-react';

export type TimeRange = '1d' | '7d' | '1m';

interface TimeRangeFilterProps {
  value: string;
  onChange: (value: string) => void;
}

export const TimeRangeFilter = ({ value, onChange }: TimeRangeFilterProps) => {
  return (
    <div className="flex items-center gap-2">
      <CalendarIcon className="h-4 w-4 text-muted-foreground" />
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="w-[140px] h-8 text-xs border border-slate-300 dark:border-slate-700 bg-card text-foreground hover:border-slate-400">
          <SelectValue placeholder="Select time range" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="1d">Last 1 Day</SelectItem>
          <SelectItem value="7d">Last 7 Days</SelectItem>
          <SelectItem value="1m">Last 1 Month</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
};

/**
 * Generic hook to manage trend data based on a selected time range.
 * Dynamically scales a baseline 7-day dataset into 1-day (24h) or 1-month (30d) mock datasets.
 */
export function useTrendData<T extends Record<string, any>>(
  initialData: T[],
  initialRange: TimeRange = '7d'
) {
  const [timeRange, setTimeRange] = useState<TimeRange>(initialRange);

  const data = useMemo(() => {
    if (timeRange === '7d' || !initialData || initialData.length === 0) {
      return initialData;
    }

    const isDay = timeRange === '1d';
    const count = isDay ? 24 : 30; // 24 hours or 30 days
    const numericKeys = Object.keys(initialData[0]).filter(
      (k) => typeof initialData[0][k] === 'number'
    );

    const result: T[] = [];
    for (let i = 0; i < count; i++) {
      const baseItem = initialData[i % initialData.length];
      const item = { ...baseItem } as any;

      // Determine the 'date' or 'time' label format
      const labelKey = ('time' in item) ? 'time' : 'date';
      if (isDay) {
        // Hourly format: "00:00", "01:00", etc.
        item[labelKey] = `${String(i).padStart(2, '0')}:00`;
      } else {
        // Daily format: "May X"
        const d = new Date();
        d.setDate(d.getDate() - (count - i - 1));
        item[labelKey] = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      }

      // Slightly randomize numeric values (-15% to +15% of the baseline)
      for (const key of numericKeys) {
        const baseVal = item[key];
        const variation = baseVal * 0.15;
        const newVal = baseVal + (Math.random() * variation * 2 - variation);
        item[key] = isDay ? parseFloat(newVal.toFixed(1)) : Math.round(newVal);
      }

      result.push(item as T);
    }

    return result;
  }, [timeRange, initialData]);

  return { timeRange, setTimeRange, data };
}
