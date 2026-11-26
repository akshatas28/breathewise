
"use client";

import { useMemo, useState } from "react";
import {
  Bike,
  Bus,
  Car,
  Footprints,
  Leaf,
  Route,
  TrainFront,
} from "lucide-react";

interface CommuteImpactExplorerProps {
  currentMode: string;
}

interface TransportOption {
  name: string;
  label: string;
  factor: number | null;
  icon: typeof Car;
  note: string;
  zeroType?: "active" | "remote";
}

const transportOptions: TransportOption[] = [
  {
    name: "Private petrol car",
    label: "Private petrol car",
    factor: 162,
    icon: Car,
    note: "Private car, Indian study reference",
  },
  {
    name: "Private scooter",
    label: "Private petrol scooter",
    factor: 74,
    icon: Bike,
    note: "Private scooter, Indian study reference",
  },
  {
    name: "Private motorcycle",
    label: "Private petrol motorcycle",
    factor: 65,
    icon: Bike,
    note: "Private motorcycle, Indian study reference",
  },
  {
    name: "City bus",
    label: "City bus (12 m, non-AC diesel)",
    factor: 28,
    icon: Bus,
    note: "Specific urban bus scenario from the study",
  },
  {
    name: "Metro rail",
    label: "Metro rail",
    factor: 24,
    icon: TrainFront,
    note: "Indian metro rail study scenario",
  },
  {
    name: "Walking",
    label: "Walking",
    factor: null,
    icon: Footprints,
    note: "No direct vehicle emissions; lifecycle emissions not quantified",
    zeroType: "active",
  },
  {
    name: "Cycling",
    label: "Cycling",
    factor: null,
    icon: Bike,
    note: "No direct vehicle emissions; lifecycle emissions not quantified",
    zeroType: "active",
  },
  {
    name: "Work from home",
    label: "Work from home",
    factor: null,
    icon: Leaf,
    note: "No commute emissions; household energy use is not included",
    zeroType: "remote",
  },
  {
    name: "Other",
    label: "Other / not specified",
    factor: null,
    icon: Route,
    note: "No reference factor assigned",
  },
];

function getInitialMode(currentMode: string) {
  switch (currentMode) {
    case "Car":
      return "Private petrol car";
    case "Motorcycle or scooter":
      return "Private scooter";
    case "Public transport":
      return "City bus";
    case "Walking":
      return "Walking";
    case "Cycling":
      return "Cycling";
    case "Work from home":
      return "Work from home";
    default:
      return "Other";
  }
}

function formatEmissions(value: number) {
  if (value < 1000) {
    return `${Math.round(value)} g CO₂e`;
  }

  return `${(value / 1000).toFixed(2)} kg CO₂e`;
}

export default function CommuteImpactExplorer({
  currentMode,
}: CommuteImpactExplorerProps) {
  const [distance, setDistance] = useState("8");

  const [selectedMode, setSelectedMode] = useState(
    getInitialMode(currentMode)
  );

  const results = useMemo(() => {
    const oneWayDistance = Number(distance);

    if (
      !Number.isFinite(oneWayDistance) ||
      oneWayDistance <= 0 ||
      oneWayDistance > 200
    ) {
      return null;
    }

    const roundTripDistance = oneWayDistance * 2;

    const baseline = transportOptions.find(
      (option) => option.name === selectedMode
    );

    if (!baseline) return null;

    const baselineEmissions =
      baseline.factor === null
        ? null
        : roundTripDistance * baseline.factor;

    const alternatives = transportOptions
      .filter(
        (option) => option.factor !== null || option.zeroType
      )
      .map((option) => {
        const emissions =
          option.factor === null
            ? null
            : roundTripDistance * option.factor;

        const reduction =
          baselineEmissions !== null &&
          baselineEmissions > 0 &&
          emissions !== null
            ? ((baselineEmissions - emissions) /
                baselineEmissions) *
              100
            : null;

        return {
          ...option,
          emissions,
          reduction,
        };
      });

    return {
      roundTripDistance,
      baseline,
      baselineEmissions,
      alternatives,
    };
  }, [distance, selectedMode]);

  return (
    <section className="mb-8 rounded-3xl border border-[#e4eae5] bg-white p-6 shadow-sm">
      <div className="mb-5 flex items-start gap-3">
        <div className="rounded-xl bg-[#e8f2eb] p-3 text-[#176b4b]">
          <Route size={23} />
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#176b4b]">
            Sustainable mobility
          </p>

          <h2 className="mt-1 text-xl font-bold text-[#172b22]">
            Commute Impact Explorer
          </h2>

          <p className="mt-1 text-sm text-[#718078]">
            Compare India-specific transport emissions scenarios
            for your everyday commute.
          </p>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <label
            htmlFor="commute-distance"
            className="mb-2 block text-sm font-semibold text-[#172b22]"
          >
            One-way commute distance
          </label>

          <div className="flex items-center gap-3">
            <input
              id="commute-distance"
              type="number"
              min="0.1"
              max="200"
              step="0.5"
              value={distance}
              onChange={(event) =>
                setDistance(event.target.value)
              }
              className="w-full rounded-xl border border-[#dce5de] bg-[#f8faf8] px-4 py-3 text-sm outline-none focus:border-[#176b4b]"
            />

            <span className="text-sm font-medium text-[#718078]">
              km
            </span>
          </div>

          <p className="mt-2 text-xs text-[#718078]">
            Round-trip distance is calculated automatically.
          </p>
        </div>

        <div>
          <label
            htmlFor="commute-mode"
            className="mb-2 block text-sm font-semibold text-[#172b22]"
          >
            Baseline transport mode for comparison
          </label>

          <select
            id="commute-mode"
            value={selectedMode}
            onChange={(event) =>
              setSelectedMode(event.target.value)
            }
            className="w-full rounded-xl border border-[#dce5de] bg-[#f8faf8] px-4 py-3 text-sm outline-none focus:border-[#176b4b]"
          >
            {transportOptions.map((option) => (
              <option key={option.name} value={option.name}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {!results ? (
        <p className="mt-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
          Enter a commute distance greater than 0 and no more
          than 200 km.
        </p>
      ) : (
        <>
          <div className="mt-6 rounded-2xl bg-[#f1f6f2] p-5">
            <p className="text-sm font-medium text-[#52665a]">
              Estimated emissions for your round trip
            </p>

            <p className="mt-2 text-3xl font-bold text-[#104c37]">
              {results.baselineEmissions !== null
                ? formatEmissions(results.baselineEmissions)
                : results.baseline.zeroType === "active"
                  ? "No direct vehicle emissions"
                  : results.baseline.zeroType === "remote"
                    ? "No commute emissions"
                    : "Not quantified"}
            </p>

            <p className="mt-2 text-xs text-[#718078]">
              {results.roundTripDistance.toFixed(1)} km round trip
              {" · "}
              {results.baseline.label}
            </p>

            {results.baseline.factor !== null && (
              <p className="mt-2 text-xs text-[#718078]">
                Reference factor: {results.baseline.factor} g
                CO₂e per passenger-km.
              </p>
            )}
          </div>

          <div className="mt-7">
            <h3 className="text-base font-bold text-[#172b22]">
              Compare transport alternatives
            </h3>

            <p className="mt-1 text-sm text-[#718078]">
              All quantified alternatives use the same
              round-trip distance.
            </p>

            <div className="mt-4 space-y-3">
              {results.alternatives.map((option) => {
                const Icon = option.icon;
                const isCurrent =
                  option.name === selectedMode;

                return (
                  <div
                    key={option.name}
                    className={`rounded-2xl border p-4 ${
                      isCurrent
                        ? "border-[#176b4b] bg-[#f4f8f4]"
                        : "border-[#e4eae5] bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="rounded-lg bg-[#e8f2eb] p-2 text-[#176b4b]">
                          <Icon size={19} />
                        </div>

                        <div>
                          <p className="text-sm font-semibold text-[#172b22]">
                            {option.label}
                          </p>

                          {isCurrent && (
                            <p className="text-xs text-[#176b4b]">
                              Baseline scenario
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="text-right">
                        <p className="text-sm font-bold text-[#172b22]">
                          {option.emissions !== null
                            ? formatEmissions(option.emissions)
                            : option.zeroType === "active"
                              ? "No direct vehicle emissions*"
                              : option.zeroType === "remote"
                                ? "No commute emissions"
                                : "Not quantified"}
                        </p>

                        {!isCurrent &&
                          option.reduction !== null && (
                            <p className="mt-1 text-xs text-[#176b4b]">
                              {option.reduction > 0
                                ? `${option.reduction.toFixed(1)}% lower`
                                : option.reduction < 0
                                  ? `${Math.abs(
                                      option.reduction
                                    ).toFixed(1)}% higher`
                                  : "No change"}
                            </p>
                          )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {results.baselineEmissions !== null &&
            results.baselineEmissions > 0 && (
              <div className="mt-6 flex gap-3 rounded-2xl border border-[#dce9df] bg-[#f7faf7] p-4">
                <Leaf
                  className="mt-1 shrink-0 text-[#176b4b]"
                  size={20}
                />

                <div>
                  <p className="text-sm font-semibold text-[#172b22]">
                    A practical opportunity
                  </p>

                  <p className="mt-1 text-sm text-[#52665a]">
                    Public transport and shared mobility can
                    reduce emissions per passenger when
                    compared with travelling alone by private
                    vehicle. Choose options that are practical,
                    accessible and suitable for your journey.
                  </p>
                </div>
              </div>
            )}

          <div className="mt-6 border-t border-[#e4eae5] pt-4">
            <p className="text-xs font-semibold text-[#52665a]">
              Methodology and data source
            </p>

            <p className="mt-2 text-xs leading-5 text-[#718078]">
              Calculations use round-trip passenger distance
              multiplied by a reference life-cycle emission
              factor. Values are from the International
              Transport Forum&apos;s 2023 Indian passenger transport
              case study, published by OECD.
            </p>

            <p className="mt-2 text-xs leading-5 text-[#718078]">
              Private petrol car: 162 g CO₂e/passenger-km.
              Private petrol scooter: 74 g. Private petrol
              motorcycle: 65 g. 12 m non-AC diesel urban bus:
              28 g. Metro rail: 24 g.
            </p>

            <p className="mt-2 text-xs leading-5 text-[#718078]">
              These are study reference scenarios, not live
              Pune fleet measurements. Actual emissions depend
              on occupancy, vehicle technology, fuel or
              electricity mix, and operating conditions.
              Walking and cycling are shown as having no direct
              vehicle emissions; their full lifecycle impacts
              are not calculated here.
            </p>

            <p className="mt-2 text-xs leading-5 text-[#718078]">
              This estimates greenhouse gas emissions, not
              personal exposure to PM2.5, NO₂ or other air
              pollutants. Lower carbon emissions do not
              automatically mean lower exposure along a route.
            </p>

            <a
              href="https://www.oecd.org/en/publications/life-cycle-assessment-of-passenger-transport_2d11e416-en.html"
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-block text-xs font-semibold text-[#176b4b] underline"
            >
              Read the OECD / ITF India study
            </a>
          </div>
        </>
      )}
    </section>
  );
}
