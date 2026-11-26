
"use client";

import AirAssistant, {
  type HouseholdProfile,
} from "@/components/AirAssistant";
import IndoorAirGuardian from "@/components/IndoorAirGuardian";
import CommuteImpactExplorer from "@/components/CommuteImpactExplorer";
import { useEffect, useState } from "react";
import { generateRecommendations } from "@/lib/recommendations";
import {
  Activity,
  Wind,
  MapPin,
  Search,
  RefreshCw,
  Leaf,
  Sun,
  Cloud,
  AlertTriangle,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface Place {
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  region: string;
}

interface AirData {
  location: {
    latitude: number;
    longitude: number;
  };
  timezone: string;
  timezoneAbbreviation: string;
  utcOffsetSeconds: number;
  current: {
    time: string;
    pm2_5: number;
    pm10: number;
    nitrogen_dioxide: number;
    ozone: number;
    european_aqi: number;
  };
  hourly: {
    time: string[];
    pm2_5: number[];
    pm10: number[];
    european_aqi: number[];
  };
  updatedAt: string;
}

function getAQIStatus(aqi: number) {
  if (aqi <= 20) return { label: "Good", color: "#238653" };
  if (aqi <= 40) return { label: "Fair", color: "#81a83b" };
  if (aqi <= 60) return { label: "Moderate", color: "#d6a32c" };
  if (aqi <= 80) return { label: "Poor", color: "#d97732" };
  if (aqi <= 100) return { label: "Very Poor", color: "#c64d43" };
  return { label: "Extremely Poor", color: "#863b55" };
}

export default function Home() {
  const [city, setCity] = useState("Pune");
  const [search, setSearch] = useState("");
  const [places, setPlaces] = useState<Place[]>([]);
  const [air, setAir] = useState<AirData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lifestyle, setLifestyle] = useState<HouseholdProfile>({
    hasChildren: false,
    hasOlderAdults: false,
    respiratoryOrHeartSensitivity: false,
    hasDailyCommute: true,
    commuteMethod: "Car",
  });

  async function loadAir(latitude: number, longitude: number) {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/air?lat=${latitude}&lon=${longitude}`
      );

      if (!response.ok) {
        throw new Error("Unable to load air-quality data.");
      }

      const data: AirData = await response.json();
      setAir(data);
    } catch {
      setError("Could not retrieve air-quality data. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function searchCity() {
    if (search.trim().length < 2) return;

    setError("");

    try {
      const response = await fetch(
        `/api/geocode?name=${encodeURIComponent(search.trim())}`
      );

      if (!response.ok) {
        throw new Error("Location search failed.");
      }

      const data = await response.json();
      const results: Place[] = data.results ?? [];

      // Prioritise Indian locations while retaining other matches.
      const sortedResults = results.sort((a, b) => {
        if (a.country === "India" && b.country !== "India") return -1;
        if (a.country !== "India" && b.country === "India") return 1;
        return 0;
      });

      setPlaces(sortedResults);

      if (!sortedResults.length) {
        setError("No matching city found. Try another name.");
      }
    } catch {
      setError("Unable to search for this city.");
    }
  }

  function selectCity(place: Place) {
    setCity(place.name);
    setSearch("");
    setPlaces([]);
    loadAir(place.latitude, place.longitude);
  }

  useEffect(() => {
    const controller = new AbortController();

    async function fetchInitialAir() {
      try {
        const response = await fetch(
          "/api/air?lat=18.5204&lon=73.8567",
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error("Unable to load air-quality data.");
        }

        const data: AirData = await response.json();

        if (!controller.signal.aborted) {
          setAir(data);
          setError("");
          setLoading(false);
        }
      } catch {
        if (!controller.signal.aborted) {
          setError("Could not retrieve air-quality data. Please try again.");
          setLoading(false);
        }
      }
    }

    fetchInitialAir();

    return () => controller.abort();
  }, []);

  const status = air
    ? getAQIStatus(air.current.european_aqi)
    : null;

  const recommendations = air
    ? generateRecommendations(air.current)
    : [];

  const forecastStartIndex = air
    ? air.hourly.time.findIndex(
        (time) => time >= air.current.time
      )
    : -1;

  const forecast =
    air && forecastStartIndex !== -1
      ? air.hourly.time
          .slice(forecastStartIndex, forecastStartIndex + 24)
          .map((time, index) => {
            const actualIndex = forecastStartIndex + index;

            return {
              time: time.split("T")[1],
              pm25: air.hourly.pm2_5[actualIndex],
              aqi: air.hourly.european_aqi[actualIndex],
            };
          })
      : [];

  const assistantForecast =
    air && forecastStartIndex !== -1
      ? air.hourly.time
          .slice(forecastStartIndex, forecastStartIndex + 24)
          .map((time, index) => {
            const actualIndex = forecastStartIndex + index;

            return {
              time,
              pm2_5: air.hourly.pm2_5[actualIndex],
              european_aqi: air.hourly.european_aqi[actualIndex],
            };
          })
      : [];

  // Select the three lowest European AQI hours.
  // PM2.5 is used as a tie-breaker.
  const bestOutdoorHours = [...assistantForecast]
    .filter(
      (hour) =>
        Number.isFinite(hour.european_aqi) &&
        Number.isFinite(hour.pm2_5)
    )
    .sort((a, b) => {
      if (a.european_aqi !== b.european_aqi) {
        return a.european_aqi - b.european_aqi;
      }

      return a.pm2_5 - b.pm2_5;
    })
    .slice(0, 3)
    .sort((a, b) => a.time.localeCompare(b.time));

  // Check whether even the lowest selected forecast AQI is Poor or worse.
  const lowestForecastAQI =
    bestOutdoorHours.length > 0
      ? Math.min(
          ...bestOutdoorHours.map((hour) => hour.european_aqi)
        )
      : null;

  const outdoorForecastWarning =
    lowestForecastAQI !== null && lowestForecastAQI > 60;

  const lowestForecastStatus =
    lowestForecastAQI !== null
      ? getAQIStatus(lowestForecastAQI)
      : null;

  const pollutants = air
    ? [
        {
          name: "PM2.5",
          value: air.current.pm2_5,
          unit: "µg/m³",
          description: "Fine particulate matter",
        },
        {
          name: "PM10",
          value: air.current.pm10,
          unit: "µg/m³",
          description: "Coarse particulate matter",
        },
        {
          name: "Nitrogen Dioxide",
          value: air.current.nitrogen_dioxide,
          unit: "µg/m³",
          description: "Traffic and combustion emissions",
        },
        {
          name: "Ozone",
          value: air.current.ozone,
          unit: "µg/m³",
          description: "Ground-level ozone",
        },
      ]
    : [];

  return (
    <main className="min-h-screen">
      <header className="border-b border-[#e4eae5] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#e8f2eb] p-2">
              <Leaf className="h-6 w-6 text-[#176b4b]" />
            </div>

            <div>
              <h1 className="text-xl font-bold tracking-tight text-[#172b22]">
                BreatheWise
              </h1>
              <p className="text-xs text-[#718078]">
                Smarter choices for cleaner air
              </p>
            </div>
          </div>

          <div className="hidden items-center gap-2 text-sm text-[#718078] sm:flex">
            <Activity className="h-4 w-4 text-[#176b4b]" />
            Live air intelligence
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-8">
        <section className="mb-8">
          <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-[#176b4b]">
            Your everyday air companion
          </p>

          <h2 className="text-3xl font-bold tracking-tight text-[#172b22] md:text-4xl">
            Make every breath a better choice.
          </h2>

          <p className="mt-3 max-w-2xl text-[#718078]">
            Understand your local air quality, plan outdoor activities
            and make informed decisions for your family.
          </p>
        </section>

        <section className="mb-7 rounded-2xl border border-[#e4eae5] bg-white p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <MapPin className="h-4 w-4 text-[#176b4b]" />
            Explore air quality by city
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") searchCity();
              }}
              placeholder="Search a city, e.g. Mumbai, Delhi..."
              className="min-w-0 flex-1 rounded-xl border border-[#e4eae5] bg-[#f7f9f6] px-4 py-3 text-sm outline-none focus:border-[#176b4b]"
            />

            <button
              onClick={searchCity}
              className="flex items-center justify-center gap-2 rounded-xl bg-[#176b4b] px-6 py-3 text-sm font-semibold text-white hover:bg-[#104c37]"
            >
              <Search className="h-4 w-4" />
              Search
            </button>
          </div>

          {places.length > 0 && (
            <div className="mt-4 space-y-4">
              {places.some((place) => place.country === "India") && (
                <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#176b4b]">
                    Locations in India
                  </p>

                  <div className="space-y-2">
                    {places
                      .filter((place) => place.country === "India")
                      .map((place, index) => (
                        <button
                          key={`${place.name}-${place.latitude}-${index}`}
                          onClick={() => selectCity(place)}
                          className="block w-full rounded-xl border border-[#b9d8c4] bg-[#f2f8f3] p-4 text-left hover:bg-[#e8f2eb]"
                        >
                          <span className="block font-semibold text-[#172b22]">
                            {place.name}
                          </span>
                          <span className="mt-1 block text-xs text-[#718078]">
                            {place.region}, {place.country}
                          </span>
                        </button>
                      ))}
                  </div>
                </div>
              )}

              {places.some((place) => place.country !== "India") && (
                <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#718078]">
                    Other locations worldwide
                  </p>

                  <div className="space-y-2">
                    {places
                      .filter((place) => place.country !== "India")
                      .map((place, index) => (
                        <button
                          key={`${place.name}-${place.latitude}-${index}`}
                          onClick={() => selectCity(place)}
                          className="block w-full rounded-xl border border-[#e4eae5] bg-white p-4 text-left hover:bg-[#f7f9f6]"
                        >
                          <span className="block font-semibold text-[#172b22]">
                            {place.name}
                          </span>
                          <span className="mt-1 block text-xs text-[#718078]">
                            {place.region}, {place.country}
                          </span>
                        </button>
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {error && (
          <div className="mb-6 flex items-center gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {loading && (
          <div className="rounded-2xl border border-[#e4eae5] bg-white p-12 text-center">
            <RefreshCw className="mx-auto mb-3 h-7 w-7 animate-spin text-[#176b4b]" />
            <p className="text-sm text-[#718078]">
              Retrieving air-quality information...
            </p>
          </div>
        )}

        {air && !loading && (
          <>
            <section className="mb-7 grid gap-5 lg:grid-cols-3">
              <div className="rounded-2xl bg-[#176b4b] p-7 text-white lg:col-span-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-white/75">
                      Current air quality
                    </p>
                    <h3 className="mt-1 text-2xl font-bold">{city}</h3>
                  </div>

                  <Wind className="h-9 w-9 text-white/80" />
                </div>

                <div className="mt-8 flex flex-wrap items-end justify-between gap-5">
                  <div>
                    <p className="text-7xl font-bold tracking-tight">
                      {Math.round(air.current.european_aqi)}
                    </p>
                    <p className="mt-2 text-sm text-white/75">
                      European Air Quality Index
                    </p>
                  </div>

                  <div>
                    <span
                      className="inline-block rounded-full px-4 py-2 text-sm font-bold"
                      style={{
                        backgroundColor: "white",
                        color: status?.color,
                      }}
                    >
                      {status?.label}
                    </span>
                  </div>
                </div>

                <div className="mt-8 border-t border-white/20 pt-4 text-xs text-white/70">
                  Modelled air-quality data. Not a direct ground-station measurement.
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-[#e4eae5] bg-white p-6">
                <div>
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Sun className="h-5 w-5 text-[#d68a25]" />
                    Air quality snapshot
                  </div>

                  <p className="mt-5 text-sm leading-6 text-[#718078]">
                    These readings help you understand the pollutants
                    currently modelled for your selected location.
                  </p>
                </div>

                <div className="mt-6 rounded-xl bg-[#f7f9f6] p-4">
                  <p className="text-xs text-[#718078]">
                    Model data valid from
                  </p>
                  <p className="mt-1 text-sm font-semibold">
                    {air.current.time.replace("T", " ")} (local time)
                  </p>

                  <p className="mt-3 text-xs text-[#718078]">
                    Last fetched by BreatheWise
                  </p>
                  <p className="mt-1 text-sm font-semibold">
                    {new Date(air.updatedAt).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </p>
                </div>

                <button
                  onClick={() =>
                    loadAir(
                      air.location.latitude,
                      air.location.longitude
                    )
                  }
                  className="mt-5 flex items-center justify-center gap-2 rounded-xl border border-[#e4eae5] py-3 text-sm font-semibold hover:bg-[#e8f2eb]"
                >
                  <RefreshCw className="h-4 w-4" />
                  Refresh readings
                </button>
              </div>
            </section>

            <section className="mb-8">
              <div className="mb-4">
                <h3 className="text-xl font-bold">
                  Pollutant breakdown
                </h3>
                <p className="mt-1 text-sm text-[#718078]">
                  Understand what is present in your local air.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {pollutants.map((item) => (
                  <div
                    key={item.name}
                    className="rounded-2xl border border-[#e4eae5] bg-white p-5"
                  >
                    <p className="text-sm font-semibold text-[#718078]">
                      {item.name}
                    </p>

                    <p className="mt-4 text-3xl font-bold">
                      {item.value.toFixed(1)}
                    </p>

                    <p className="mt-1 text-xs text-[#718078]">
                      {item.unit}
                    </p>

                    <p className="mt-4 text-xs leading-5 text-[#718078]">
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Next 24-hour forecast chart */}
            <section className="mb-8 rounded-2xl border border-[#e4eae5] bg-white p-6">
              <div className="mb-6">
                <h3 className="text-xl font-bold">Next 24 hours</h3>
                <p className="mt-1 text-sm text-[#718078]">
                  Forecast of fine particulate matter (PM2.5), in µg/m³.
                </p>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={forecast}>
                    <defs>
                      <linearGradient
                        id="pmGradient"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="0%"
                          stopColor="#176b4b"
                          stopOpacity={0.3}
                        />
                        <stop
                          offset="95%"
                          stopColor="#176b4b"
                          stopOpacity={0}
                        />
                      </linearGradient>
                    </defs>

                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#e4eae5"
                    />

                    <XAxis
                      dataKey="time"
                      tick={{ fontSize: 11 }}
                      interval={3}
                    />

                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />

                    <Area
                      type="monotone"
                      dataKey="pm25"
                      name="PM2.5"
                      stroke="#176b4b"
                      fill="url(#pmGradient)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* Forecast-based outdoor activity guidance */}
            <section className="mb-8 rounded-2xl border border-[#e4eae5] bg-white p-6">
              <div className="mb-5">
                <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-[#176b4b]">
                  Smart activity planner
                </p>

                <h3 className="text-xl font-bold text-[#172b22]">
                  Relatively lower-pollution forecast hours
                </h3>

                <p className="mt-2 text-sm leading-6 text-[#718078]">
                  Three relatively lower-pollution hours selected from
                  the next 24-hour forecast, ranked by European AQI
                  with PM2.5 as a tie-breaker.
                </p>
              </div>

              {bestOutdoorHours.length > 0 ? (
                <>
                  {outdoorForecastWarning && (
                    <div
                      role="alert"
                      className="mb-5 flex gap-3 rounded-xl border border-[#e7b7a9] bg-[#fff3ef] p-4"
                    >
                      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#b54736]" />

                      <div>
                        <h4 className="font-bold text-[#963b2e]">
                          No low-pollution outdoor window identified
                        </h4>

                        <p className="mt-2 text-sm leading-6 text-[#7f4037]">
                          Even the lowest selected forecast European AQI
                          is {Math.round(lowestForecastAQI!)} (
                          {lowestForecastStatus?.label}). These hours are
                          only comparatively lower than other forecast
                          hours. They should not be interpreted as safe
                          periods for outdoor play or strenuous exercise.
                          Consider indoor alternatives, particularly for
                          children and pollution-sensitive individuals.
                          Check updated readings before making plans.
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="grid gap-4 md:grid-cols-3">
                    {bestOutdoorHours.map((hour, index) => (
                      <article
                        key={hour.time}
                        className="rounded-xl border border-[#e4eae5] bg-[#f7f9f6] p-5"
                      >
                        <div className="mb-4 flex items-center justify-between">
                          <span className="text-xs font-semibold uppercase tracking-wide text-[#176b4b]">
                            Lower-pollution hour {index + 1}
                          </span>

                          <Sun className="h-5 w-5 text-[#d68a25]" />
                        </div>

                        <p className="text-lg font-bold text-[#172b22]">
                          {new Date(`${hour.time}:00Z`).toLocaleDateString(
                            "en-IN",
                            {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                              timeZone: "UTC",
                            }
                          )}
                        </p>

                        <p className="mt-1 text-sm font-semibold text-[#718078]">
                          {hour.time.split("T")[1]}
                        </p>

                        <div className="mt-5 grid grid-cols-2 gap-3">
                          <div>
                            <p className="text-xs text-[#718078]">
                              European AQI
                            </p>
                            <p className="mt-1 text-2xl font-bold text-[#176b4b]">
                              {Math.round(hour.european_aqi)}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-[#718078]">
                              PM2.5
                            </p>
                            <p className="mt-1 text-2xl font-bold text-[#172b22]">
                              {hour.pm2_5.toFixed(1)}
                            </p>
                            <p className="text-xs text-[#718078]">
                              µg/m³
                            </p>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>

                  <div className="mt-5 rounded-xl bg-[#e8f2eb] p-4">
                    <p className="text-sm font-semibold text-[#176b4b]">
                      How to use these forecast comparisons
                    </p>

                    <p className="mt-2 text-sm leading-6 text-[#52675b]">
                      {outdoorForecastWarning
                        ? "These are the relatively lower-pollution hours in the available forecast, not recommended safe activity periods. When pollution remains poor or worse, consider postponing strenuous outdoor activities and choosing indoor alternatives where practical."
                        : "These are relatively lower-pollution forecast hours, not guaranteed safe periods. Consider the conditions, choose lighter outdoor activities where appropriate, and check updated readings before heading outside. Children and pollution-sensitive individuals may need additional precautions."}
                    </p>
                  </div>
                </>
              ) : (
                <p className="rounded-xl bg-[#f7f9f6] p-4 text-sm text-[#718078]">
                  Reliable outdoor activity comparisons are currently
                  unavailable because forecast data is incomplete.
                </p>
              )}
            </section>

            {/* Rule-based clean-air recommendations */}
            <section className="mb-8">
              <div className="mb-5">
                <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-[#176b4b]">
                  Your next best actions
                </p>

                <h3 className="text-2xl font-bold">
                  Your clean-air action plan
                </h3>

                <p className="mt-2 text-sm text-[#718078]">
                  Practical suggestions based on the current
                  air-quality conditions in {city}.
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {recommendations.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-[#e4eae5] bg-white p-5"
                  >
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <span className="rounded-full bg-[#e8f2eb] px-3 py-1 text-xs font-semibold capitalize text-[#176b4b]">
                        {item.category}
                      </span>

                      <span
                        className={`text-xs font-bold uppercase ${
                          item.priority === "high"
                            ? "text-red-600"
                            : item.priority === "medium"
                              ? "text-amber-600"
                              : "text-green-700"
                        }`}
                      >
                        {item.priority} priority
                      </span>
                    </div>

                    <h4 className="font-bold text-[#172b22]">
                      {item.title}
                    </h4>

                    <p className="mt-2 text-sm leading-6 text-[#718078]">
                      {item.description}
                    </p>

                    <div className="mt-4 rounded-lg bg-[#f7f9f6] p-3">
                      <p className="text-xs font-semibold text-[#176b4b]">
                        WHY THIS SUGGESTION?
                      </p>

                      <p className="mt-1 text-xs leading-5 text-[#718078]">
                        {item.reason}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            {/* Indoor Air Guardian */}
            <IndoorAirGuardian
              outdoorAQI={air.current.european_aqi}
              aqiStatus={status?.label ?? "Unavailable"}
            />

            <CommuteImpactExplorer
              currentMode={
                lifestyle.hasDailyCommute
                  ? lifestyle.commuteMethod
                  : "Car"
              }
            />

            {/* Personalised household profile */}
            <section className="mb-8 rounded-2xl border border-[#e4eae5] bg-white p-6">
              <div className="mb-5">
                <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-[#176b4b]">
                  Personalisation
                </p>

                <h3 className="text-xl font-bold text-[#172b22]">
                  Your household profile
                </h3>

                <p className="mt-2 text-sm leading-6 text-[#718078]">
                  Tell BreatheWise about your household so it can provide
                  more relevant air-quality suggestions.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#e4eae5] p-4">
                  <input
                    type="checkbox"
                    checked={lifestyle.hasChildren}
                    onChange={(event) =>
                      setLifestyle((previous) => ({
                        ...previous,
                        hasChildren: event.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-[#176b4b]"
                  />
                  <span className="text-sm font-medium">
                    Children in the household
                  </span>
                </label>

                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#e4eae5] p-4">
                  <input
                    type="checkbox"
                    checked={lifestyle.hasOlderAdults}
                    onChange={(event) =>
                      setLifestyle((previous) => ({
                        ...previous,
                        hasOlderAdults: event.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-[#176b4b]"
                  />
                  <span className="text-sm font-medium">
                    Older adults in the household
                  </span>
                </label>

                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#e4eae5] p-4 sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={lifestyle.respiratoryOrHeartSensitivity}
                    onChange={(event) =>
                      setLifestyle((previous) => ({
                        ...previous,
                        respiratoryOrHeartSensitivity: event.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-[#176b4b]"
                  />
                  <span className="text-sm font-medium">
                    Someone with respiratory or heart-related sensitivity
                  </span>
                </label>
              </div>

              <div className="mt-6 border-t border-[#e4eae5] pt-5">
                <h4 className="mb-4 font-semibold text-[#172b22]">
                  Daily commute
                </h4>

                <label className="mb-4 flex cursor-pointer items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={lifestyle.hasDailyCommute}
                    onChange={(event) =>
                      setLifestyle((previous) => ({
                        ...previous,
                        hasDailyCommute: event.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-[#176b4b]"
                  />
                  I have a regular daily commute
                </label>

                {lifestyle.hasDailyCommute && (
                  <div>
                    <label
                      htmlFor="commuteMethod"
                      className="mb-2 block text-sm font-medium text-[#52675b]"
                    >
                      Main mode of transport
                    </label>

                    <select
                      id="commuteMethod"
                      value={lifestyle.commuteMethod}
                      onChange={(event) =>
                        setLifestyle((previous) => ({
                          ...previous,
                          commuteMethod: event.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-[#e4eae5] bg-[#f7f9f6] px-4 py-3 text-sm outline-none focus:border-[#176b4b] sm:max-w-sm"
                    >
                      <option value="Car">Car</option>
                      <option value="Motorcycle or scooter">
                        Motorcycle or scooter
                      </option>
                      <option value="Public transport">
                        Public transport
                      </option>
                      <option value="Walking">Walking</option>
                      <option value="Cycling">Cycling</option>
                      <option value="Work from home">Work from home</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                )}
              </div>

              <p className="mt-5 text-xs leading-5 text-[#718078]">
                Your selections help personalise suggestions. They are not
                used to diagnose or assess individual medical conditions.
              </p>
            </section>

            {/* Gemini AI assistant */}
            <AirAssistant
              location={city}
              airData={air.current}
              aqiStatus={status?.label ?? "Unavailable"}
              hourlyForecast={assistantForecast}
              bestOutdoorHours={bestOutdoorHours}
              lifestyle={lifestyle}
            />

            <section className="mb-8 grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-[#e4eae5] bg-[#e8f2eb] p-6">
                <Cloud className="mb-4 h-7 w-7 text-[#176b4b]" />

                <h3 className="font-bold">Understand your air</h3>

                <p className="mt-2 text-sm leading-6 text-[#52675b]">
                  Explore pollutant levels and forecast trends before
                  planning your daily activities.
                </p>
              </div>

              <div className="rounded-2xl border border-[#e4eae5] bg-white p-6">
                <Leaf className="mb-4 h-7 w-7 text-[#176b4b]" />

                <h3 className="font-bold">Choose cleaner routines</h3>

                <p className="mt-2 text-sm leading-6 text-[#718078]">
                  BreatheWise will help turn air-quality information
                  into practical everyday decisions.
                </p>
              </div>
            </section>
          </>
        )}

        <footer className="border-t border-[#e4eae5] py-6 text-center text-xs leading-6 text-[#718078]">
          BreatheWise · Built for healthier urban communities.
          <br />
          Air-quality forecasts are modelled estimates, not medical advice.
          European AQI is not the Indian CPCB AQI.
        </footer>
      </div>
    </main>
  );
}
