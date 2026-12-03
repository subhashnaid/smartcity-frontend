import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, CalendarIcon, CheckCircle2, Lock } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { fetchAvailability, bookSlot } from "@/lib/api/parkingApi";

type AvailabilityStatus = "green" | "orange" | "red";

interface BookingWindow {
  id: string;
  booking_date: string; // "YYYY-MM-DD"
  from_time: string; // "HH:MM:SS"
  to_time: string; // "HH:MM:SS"
}

interface SlotAvailability {
  device_id: string;
  title?: string | null;
  parking_tariff_per_hour: number;
  bookings_for_date: BookingWindow[];
  booked_hours: number;
  availability_status: AvailabilityStatus;
}

// State handed off by SmartParking.tsx when navigating to /dashboard/parking/book
interface BookParkingState {
  zoneName: string;
  city: string;
  area: string;
  zone: string;
  ratePerHour: number;
  availableSpots: number;
}

// --- Time helpers (24-hour throughout the booking flow) — identical to BookingDialog ---

const formatTime24 = (time: string): string => {
  if (!time) return "";
  const [h, m] = time.split(":");
  return `${h.padStart(2, "0")}:${(m || "00").padStart(2, "0")}`;
};

const formatWindow = (booking: BookingWindow): string =>
  `${formatTime24(booking.from_time.slice(0, 5))} – ${formatTime24(booking.to_time.slice(0, 5))}`;

const timeToMinutes = (t: string): number => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

const minutesToTime = (mins: number): string => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
};

// Returns the first existing booking that overlaps [fromTime, toTime), or null if clear.
const getConflict = (
  bookings: BookingWindow[],
  fromTime: string,
  toTime: string,
): BookingWindow | null => {
  if (!fromTime || !toTime) return null;
  const reqStart = timeToMinutes(fromTime);
  const reqEnd = timeToMinutes(toTime);
  return (
    bookings.find((b) => {
      const bStart = timeToMinutes(b.from_time.slice(0, 5));
      const bEnd = timeToMinutes(b.to_time.slice(0, 5));
      return reqStart < bEnd && reqEnd > bStart;
    }) ?? null
  );
};

// --- 24-hour visual availability strip — identical to BookingDialog ---

const DAY_MINUTES = 24 * 60;

function DayAvailabilityBar({
  bookings,
  fromTime,
  toTime,
  hasConflict,
  onPickStart,
}: {
  bookings: BookingWindow[];
  fromTime: string;
  toTime: string;
  hasConflict: boolean;
  onPickStart: (time: string) => void;
}) {
  const pct = (mins: number) => (mins / DAY_MINUTES) * 100;

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(
      1,
      Math.max(0, (e.clientX - rect.left) / rect.width),
    );
    const snapped = Math.round((ratio * DAY_MINUTES) / 15) * 15;
    onPickStart(minutesToTime(Math.min(23 * 60 + 45, snapped)));
  };

  const selStart = fromTime ? timeToMinutes(fromTime) : null;
  const selEnd = toTime ? timeToMinutes(toTime) : null;

  return (
    <div className="space-y-1">
      <div
        className="relative h-7 cursor-pointer overflow-hidden rounded-md border border-success/30 bg-success/15"
        onClick={handleClick}
        role="button"
        aria-label="Click to set start time"
      >
        {bookings.map((b) => {
          const bStart = timeToMinutes(b.from_time.slice(0, 5));
          const bEnd = timeToMinutes(b.to_time.slice(0, 5));
          return (
            <div
              key={b.id}
              title={formatWindow(b)}
              className="absolute bottom-0 top-0 bg-destructive/60"
              style={{
                left: `${pct(bStart)}%`,
                width: `${Math.max(pct(bEnd - bStart), 0.5)}%`,
              }}
            />
          );
        })}
        {selStart !== null && selEnd !== null && selEnd > selStart && (
          <div
            className={cn(
              "absolute bottom-0 top-0 rounded-sm border-2",
              hasConflict
                ? "border-destructive bg-destructive/30"
                : "border-primary bg-primary/30",
            )}
            style={{
              left: `${pct(selStart)}%`,
              width: `${Math.max(pct(selEnd - selStart), 0.5)}%`,
            }}
          />
        )}
      </div>
      <div className="flex justify-between px-0.5 app-metadata-text text-muted-foreground">
        <span>00:00</span>
        <span>06:00</span>
        <span>12:00</span>
        <span>18:00</span>
        <span>24:00</span>
      </div>
    </div>
  );
}

// --- Custom time picker (24-hour Hour / Minute selects) — identical to BookingDialog ---

const HOURS_24 = Array.from({ length: 24 }, (_, i) =>
  String(i).padStart(2, "0"),
);
const MINUTES_5 = [
  "00", "05", "10", "15", "20", "25", "30", "35", "40", "45", "50", "55",
];

function TimePickerField({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  const [hourStr, minuteStr] = value ? value.split(":") : ["", ""];

  const commit = (h: string, m: string) => {
    if (!h || !m) return;
    onChange(`${h}:${m}`);
  };

  return (
    <div className="grid grid-cols-2 gap-2">
      <Select
        value={hourStr}
        onValueChange={(h) => commit(h, minuteStr || "00")}
        disabled={disabled}
      >
        <SelectTrigger>
          <SelectValue placeholder="HH" />
        </SelectTrigger>
        <SelectContent>
          {HOURS_24.map((h) => (
            <SelectItem key={h} value={h}>
              {h}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select
        value={minuteStr}
        onValueChange={(m) => commit(hourStr || "00", m)}
        disabled={disabled}
      >
        <SelectTrigger>
          <SelectValue placeholder="MM" />
        </SelectTrigger>
        <SelectContent>
          {MINUTES_5.map((m) => (
            <SelectItem key={m} value={m}>
              {m}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

const BookParking = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as BookParkingState | null;

  const [submitting, setSubmitting] = useState(false);
  const [date, setDate] = useState<Date>(new Date());
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    vehicleNumber: "",
    fromTime: "",
    duration: "2",
  });

  const [slots, setSlots] = useState<SlotAvailability[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);

  // Guard against landing on this route without the zone context (e.g. a
  // refresh, or someone typing the URL directly) — router state is lost then.
  useEffect(() => {
    if (!state) {
      toast.error("No parking zone selected. Please pick a zone first.");
      navigate("/parking", { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const selectedSlot =
    slots.find((s) => s.device_id === selectedDeviceId) || null;
  const effectiveRate = selectedSlot?.parking_tariff_per_hour ?? state?.ratePerHour ?? 0;

  const loadAvailability = async (forDate: Date) => {
    if (!state) return;
    setLoadingSlots(true);
    try {
      const res = await fetchAvailability(
        state.city,
        state.area,
        state.zone,
        format(forDate, "yyyy-MM-dd"),
      );
      if (!res.ok) throw new Error("Failed to load slot availability.");
      const data = await res.json();
      setSlots(data.slots || []);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load slot availability.");
    } finally {
      setLoadingSlots(false);
    }
  };

  // Refetch whenever the page loads or the booking date changes — a slot's
  // availability is meaningless without knowing which date it's for.
  useEffect(() => {
    if (state) {
      loadAvailability(date);
      setSelectedDeviceId(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, state]);

  // Derives the booking's end time from the selected start time + duration.
  const computeToTime = (fromTime: string, durationHours: number): string => {
    if (!fromTime) return "";
    const [h, m] = fromTime.split(":").map(Number);
    const totalMinutes = h * 60 + m + durationHours * 60;
    const endH = Math.floor(totalMinutes / 60) % 24;
    const endM = totalMinutes % 60;
    return `${String(endH).padStart(2, "0")}:${String(endM).padStart(2, "0")}`;
  };

  const toTime = computeToTime(formData.fromTime, parseInt(formData.duration));
  const totalAmount = parseInt(formData.duration) * effectiveRate;
  const conflict = selectedSlot
    ? getConflict(selectedSlot.bookings_for_date, formData.fromTime, toTime)
    : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!state) return;

    if (!selectedDeviceId) {
      toast.error("Please select a parking slot");
      return;
    }
    if (!formData.fromTime) {
      toast.error("Please select a start time");
      return;
    }
    if (conflict) {
      toast.error(
        `That time conflicts with an existing booking (${formatWindow(conflict)}).`,
      );
      return;
    }

    setSubmitting(true);
    try {
      const response = await bookSlot(selectedDeviceId, {
        customer_name: formData.name,
        customer_email: formData.email,
        customer_phone: formData.phone,
        vehicle_number: formData.vehicleNumber,
        booking_date: format(date, "yyyy-MM-dd"),
        from_time: formData.fromTime,
        to_time: toTime,
      });
      const result = await response.json();
      if (!response.ok) {
        if (response.status === 409) {
          toast.error(
            result.detail ||
              "That time overlaps an existing booking on this slot.",
          );
          loadAvailability(date);
          return;
        }
        throw new Error(result.detail || "Failed to book parking spot.");
      }

      toast.success(
        `Parking booked at ${state.zoneName} (slot ${result.device_id}) for ${format(date, "PPP")}, ${formatTime24(formData.fromTime)} - ${formatTime24(toTime)}`,
      );
      navigate("/parking");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to book parking spot.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!state) return null;

  const { zoneName, availableSpots } = state;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="space-y-1 sm:space-y-2 w-full min-w-0">
        <div className="flex flex-row items-center gap-2 sm:gap-3 w-full min-w-0">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => navigate(-1)} 
            className="shrink-0 h-9 w-9 sm:h-10 sm:w-10 -ml-2 sm:ml-0"
          >
            <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5" />
          </Button>
          <h1 className="app-page-title sm:app-page-title font-bold text-foreground truncate">
            Book Parking Spot
          </h1>
        </div>
        <p className="app-body-text text-muted-foreground pl-9 sm:pl-13 pr-2">
          Reserve your parking spot at{" "}
          <span className="font-semibold">{zoneName}</span>.{" "}
          {availableSpots} spots available.
        </p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* --- Booking Date (comes first — slot availability below depends on it) --- */}
            <div className="space-y-2">
              <Label>Booking Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left font-normal"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {format(date, "PPP")}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={date}
                    onSelect={(d) => d && setDate(d)}
                    initialFocus
                    disabled={(d) => {
                      const startOfToday = new Date();
                      startOfToday.setHours(0, 0, 0, 0);
                      return d < startOfToday;
                    }}
                    className="pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>

            {/* --- Slot Picker (colored by that date's availability) --- */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Select a Slot</Label>
                <div className="flex items-center gap-3 app-metadata-text text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <span className="inline-block h-2 w-2 rounded-full bg-success" />{" "}
                    Free all day
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="inline-block h-2 w-2 rounded-full bg-warning" />{" "}
                    Partially booked
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="inline-block h-2 w-2 rounded-full bg-destructive" />{" "}
                    Fully booked
                  </span>
                </div>
              </div>
              {loadingSlots && (
                <p className="app-body-text text-muted-foreground">Loading slots...</p>
              )}
              {!loadingSlots && slots.length === 0 && (
                <p className="app-body-text text-muted-foreground">
                  No slot devices found for this zone.
                </p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-2">
                {slots.map((slot) => {
                  const status = slot.availability_status;
                  const isRed = status === "red";
                  const isOrange = status === "orange";
                  const isSelected = selectedDeviceId === slot.device_id;
                  return (
                    <button
                      type="button"
                      key={slot.device_id}
                      disabled={isRed}
                      onClick={() => setSelectedDeviceId(slot.device_id)}
                      className={cn(
                        "rounded-lg border p-3 text-left transition-colors",
                        isRed
                          ? "cursor-not-allowed border-destructive/30 bg-destructive/5 opacity-80"
                          : isOrange
                            ? isSelected
                              ? "border-warning bg-warning/10 ring-2 ring-warning"
                              : "cursor-pointer border-warning/40 bg-warning/5 hover:border-warning"
                            : isSelected
                              ? "border-primary bg-primary/5 ring-2 ring-primary"
                              : "cursor-pointer border-success/40 hover:border-success hover:bg-success/5",
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate app-body-text font-medium">
                          {slot.title || slot.device_id}
                        </span>
                        {isRed ? (
                          <Lock className="h-3.5 w-3.5 shrink-0 text-destructive" />
                        ) : isSelected ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-primary" />
                        ) : null}
                      </div>

                      {isRed && (
                        <p className="mt-1 app-metadata-text text-destructive">
                          Fully booked all day
                        </p>
                      )}
                      {isOrange && (
                        <div className="mt-1">
                          <p className="app-metadata-text font-medium text-warning">
                            {(24 - slot.booked_hours).toFixed(1)}h free — ₹
                            {slot.parking_tariff_per_hour}/hr
                          </p>
                          <p className="mt-0.5 app-metadata-text text-muted-foreground">
                            Booked:{" "}
                            {slot.bookings_for_date.map(formatWindow).join(", ")}
                          </p>
                        </div>
                      )}
                      {status === "green" && (
                        <p className="mt-1 app-metadata-text text-success">
                          Free all day — ₹{slot.parking_tariff_per_hour}/hr
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="name">Full Name</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="John Doe"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2 min-w-0">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  placeholder="john@example.com"
                  required
                />
              </div>
              <div className="space-y-2 min-w-0">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData({ ...formData, phone: e.target.value })
                  }
                  placeholder="+91 98765 43210"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="vehicle">Vehicle Number</Label>
              <Input
                id="vehicle"
                value={formData.vehicleNumber}
                onChange={(e) =>
                  setFormData({ ...formData, vehicleNumber: e.target.value })
                }
                placeholder="KA 01 AB 1234"
                required
              />
            </div>

            {selectedSlot && (
              <div className="space-y-2">
                <Label>Availability on {format(date, "MMM d")}</Label>
                <DayAvailabilityBar
                  bookings={selectedSlot.bookings_for_date}
                  fromTime={formData.fromTime}
                  toTime={toTime}
                  hasConflict={!!conflict}
                  onPickStart={(v) => setFormData({ ...formData, fromTime: v })}
                />
                <p className="app-metadata-text text-muted-foreground">
                  Click the bar to set your start time.
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2 min-w-0">
                <Label>From Time</Label>
                <TimePickerField
                  value={formData.fromTime}
                  onChange={(v) => setFormData({ ...formData, fromTime: v })}
                />
              </div>

              <div className="space-y-2 min-w-0">
                <Label htmlFor="duration">Duration (hours)</Label>
                <Select
                  value={formData.duration}
                  onValueChange={(value) =>
                    setFormData({ ...formData, duration: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select duration" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1 hour</SelectItem>
                    <SelectItem value="2">2 hours</SelectItem>
                    <SelectItem value="4">4 hours</SelectItem>
                    <SelectItem value="8">8 hours</SelectItem>
                    <SelectItem value="24">24 hours</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div
              className={cn(
                "flex flex-col sm:flex-row sm:items-center justify-between rounded-lg border px-3 py-2 text-sm gap-2 sm:gap-0",
                conflict
                  ? "border-destructive/40 bg-destructive/5"
                  : "bg-muted/40",
              )}
            >
              <span
                className={
                  conflict ? "text-destructive" : "text-muted-foreground"
                }
              >
                {conflict
                  ? `Conflicts with ${formatWindow(conflict)}`
                  : "Ends at"}
              </span>
              <span className={cn("font-medium", conflict && "text-destructive")}>
                {toTime ? formatTime24(toTime) : "—"}
              </span>
            </div>

            <div className="space-y-1 rounded-lg bg-muted p-3">
              <div className="flex justify-between app-body-text">
                <span className="text-muted-foreground">Rate per hour:</span>
                <span className="font-medium">₹{effectiveRate}</span>
              </div>
              <div className="flex justify-between app-body-text font-bold">
                <span>Total Amount:</span>
                <span className="text-primary">₹{totalAmount}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate(-1)}
                className="w-full sm:flex-1"
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="w-full sm:flex-1"
                disabled={submitting || !selectedDeviceId || !!conflict}
              >
                {submitting ? "Booking..." : "Confirm Booking"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default BookParking;