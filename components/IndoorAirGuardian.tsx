
"use client";

import { useMemo, useState } from "react";
import {
  Wind,
  CookingPot,
  Flame,
  Cigarette,
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Info,
} from "lucide-react";

interface IndoorAirGuardianProps {
  outdoorAQI: number;
  aqiStatus: string;
}

const pollutionSources = [
  {
    id: "cooking",
    label: "Cooking smoke or frying",
    description: "Smoke, fumes and particles from cooking.",
    icon: CookingPot,
    recommendation:
      "Use an exhaust hood that vents outdoors while cooking. Prefer lower-smoke cooking methods, avoid overheating oils or burning food, and use lids where practical.",
  },
  {
    id: "incense",
    label: "Incense or dhoop",
    description: "Burning incense, dhoop or agarbatti indoors.",
    icon: Flame,
    recommendation:
      "Reduce or avoid burning incense, dhoop and agarbatti indoors. Consider non-burning alternatives, especially when household members are sensitive to smoke.",
  },
  {
    id: "candles",
    label: "Candles or open flames",
    description: "Burning candles or other decorative flames.",
    icon: Sparkles,
    recommendation:
      "Avoid unnecessary indoor candle and open-flame use. Consider battery-operated candles or other non-burning alternatives.",
  },
  {
    id: "smoking",
    label: "Indoor tobacco smoke",
    description: "Smoking or second-hand smoke inside the home.",
    icon: Cigarette,
    recommendation:
      "Keep your home and vehicle completely smoke-free. Avoid smoking indoors. If someone smokes outside, they should do so away from doors, windows and other air intakes.",
  },
];

export default function IndoorAirGuardian({
  outdoorAQI,
  aqiStatus,
}: IndoorAirGuardianProps) {
  const [selectedSources, setSelectedSources] = useState<string[]>([]);
  const [hasPurifier, setHasPurifier] = useState("no");
  const [hasExhaust, setHasExhaust] = useState("yes");

  function toggleSource(id: string) {
    setSelectedSources((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  }

  const recommendations = useMemo(() => {
    const selected = pollutionSources.filter((source) =>
      selectedSources.includes(source.id)
    );

    return selected.map((source) => ({
      label: source.label,
      recommendation: source.recommendation,
    }));
  }, [selectedSources]);

  const outdoorGuidance = useMemo(() => {
    if (!Number.isFinite(outdoorAQI)) {
      return "Outdoor air-quality information is unavailable. Check local conditions before deciding when to ventilate.";
    }

    if (outdoorAQI > 60) {
      return "Outdoor pollution is currently classified as poor or worse by the dashboard. Where practical, limit unnecessary window opening during these conditions. Avoid keeping the home sealed indefinitely, particularly when indoor pollution sources are present.";
    }

    if (outdoorAQI > 40) {
      return "Outdoor air quality is currently in the dashboard's fair-to-moderate range. Consider outdoor conditions and indoor pollution sources when deciding when to ventilate.";
    }

    return "Outdoor air quality is relatively better according to the dashboard. Ventilating when practical can help remove indoor-generated pollutants.";
  }, [outdoorAQI]);

  const hasSelections = selectedSources.length > 0;

  return (
    <section className="mb-8 rounded-2xl border border-[var(--border)] bg-white p-5 shadow-sm">
      <div className="mb-5 flex items-center gap-3">
        <div className="rounded-xl bg-[var(--green-light)] p-3">
          <Wind className="h-6 w-6 text-[var(--green)]" />
        </div>

        <div>
          <h2 className="text-lg font-bold">
            Indoor Air Guardian
          </h2>
          <p className="text-sm text-[var(--muted)]">
            Identify indoor pollution sources and build a practical action plan.
          </p>
        </div>
      </div>

      <div className="mb-5 rounded-xl bg-[#f1f5f1] p-4">
        <div className="mb-2 flex items-center gap-2">
          <Info className="h-4 w-4 text-[var(--green)]" />
          <h3 className="text-sm font-semibold">
            Outdoor air context
          </h3>
        </div>

        <p className="text-sm leading-6 text-[var(--foreground)]">
          Current dashboard classification:{" "}
          <strong>{aqiStatus}</strong>
          {" "} (European AQI:{" "}
          {Number.isFinite(outdoorAQI)
            ? outdoorAQI.toFixed(0)
            : "Unavailable"}
          ).
        </p>

        <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
          {outdoorGuidance}
        </p>
      </div>

      <div className="mb-5">
        <h3 className="mb-2 font-semibold">
          1. Which indoor pollution sources are present?
        </h3>

        <p className="mb-3 text-sm text-[var(--muted)]">
          Select the sources you currently use or encounter indoors.
          Recommendations are based on your selections, not indoor sensor readings.
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          {pollutionSources.map((source) => {
            const Icon = source.icon;
            const checked = selectedSources.includes(source.id);

            return (
              <button
                key={source.id}
                type="button"
                onClick={() => toggleSource(source.id)}
                aria-pressed={checked}
                className={`flex items-start gap-3 rounded-xl border p-3 text-left transition ${
                  checked
                    ? "border-[var(--green)] bg-[var(--green-light)]"
                    : "border-[var(--border)] hover:bg-[#f8faf8]"
                }`}
              >
                <Icon className="mt-1 h-5 w-5 shrink-0 text-[var(--green)]" />

                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">
                    {source.label}
                  </span>

                  <span className="mt-1 block text-xs leading-5 text-[var(--muted)]">
                    {source.description}
                  </span>
                </span>

                {checked && (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--green)]" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mb-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm font-semibold">
            2. Do you have an air purifier?
          </label>

          <select
            value={hasPurifier}
            onChange={(event) => setHasPurifier(event.target.value)}
            className="w-full rounded-xl border border-[var(--border)] bg-white px-3 py-3 text-sm outline-none focus:border-[var(--green)]"
          >
            <option value="no">No</option>
            <option value="yes">Yes, with a HEPA filter</option>
            <option value="other">Yes, other type or unknown filter</option>
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold">
            3. Do you have a kitchen exhaust?
          </label>

          <select
            value={hasExhaust}
            onChange={(event) => setHasExhaust(event.target.value)}
            className="w-full rounded-xl border border-[var(--border)] bg-white px-3 py-3 text-sm outline-none focus:border-[var(--green)]"
          >
            <option value="yes">Yes, vents outdoors</option>
            <option value="recirculating">Yes, recirculates air</option>
            <option value="no">No</option>
            <option value="unknown">Not sure</option>
          </select>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--border)] p-4">
        <div className="mb-3 flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[var(--green)]" />
          <h3 className="font-semibold">
            Your indoor action plan
          </h3>
        </div>

        {!hasSelections && (
          <div className="rounded-xl bg-[#f7f9f6] p-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-[var(--green)]" />
              <p className="text-sm font-semibold text-[var(--foreground)]">
                No indoor pollution sources selected
              </p>
            </div>

            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
              You haven&apos;t reported any of the listed indoor sources.
              Select a source if it is present in your household to
              receive specific recommendations. You can still use the
              equipment guidance below to review your existing setup.
            </p>
          </div>
        )}

        {hasSelections && (
          <div className="space-y-3">
            {recommendations.map((item) => (
              <div key={item.label} className="flex gap-2">
                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[var(--green)]" />

                <div>
                  <p className="text-sm font-semibold">
                    {item.label}
                  </p>

                  <p className="text-sm leading-6 text-[var(--muted)]">
                    {item.recommendation}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-4 border-t border-[var(--border)] pt-4">
          <h4 className="mb-2 text-sm font-semibold">
            Equipment guidance
          </h4>

          {hasPurifier === "no" && (
            <p className="text-sm leading-6 text-[var(--muted)]">
              You indicated that you do not have an air purifier.
              Prioritise reducing pollution at its source first.
              If purchasing one, look for a true HEPA filter and
              a clean-air delivery rate (CADR) suitable for your room size.
            </p>
          )}

          {hasPurifier === "yes" && (
            <p className="text-sm leading-6 text-[var(--muted)]">
              Use your HEPA purifier according to its manufacturer
              instructions. Check the filter condition and ensure
              its rated capacity suits the room.
            </p>
          )}

          {hasPurifier === "other" && (
            <p className="text-sm leading-6 text-[var(--muted)]">
              Check your purifier&apos;s filter specifications. A HEPA
              filter is designed to capture airborne particles, but
              it does not remove every gaseous pollutant.
            </p>
          )}

          {hasExhaust === "yes" && (
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
              Use the kitchen exhaust while cooking and follow its
              maintenance instructions. Confirm that it vents outdoors.
            </p>
          )}

          {hasExhaust === "recirculating" && (
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
              A recirculating hood may filter some particles depending
              on its filter, but it does not remove all cooking pollutants.
              Consider other source-control and ventilation options.
            </p>
          )}

          {hasExhaust === "no" && (
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
              Without an outdoor-vented exhaust, prioritise reducing
              cooking smoke and avoid overheating oils. Consider
              suitable ventilation when outdoor conditions permit.
            </p>
          )}

          {hasExhaust === "unknown" && (
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
              Check whether your kitchen exhaust releases air outdoors
              or simply recirculates it. This affects how effectively
              it removes cooking pollutants.
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-start gap-2 rounded-xl bg-[#fff8eb] p-3">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--amber)]" />

        <p className="text-xs leading-5 text-[var(--muted)]">
          This tool provides general indoor air-quality guidance.
          It uses household-reported information and outdoor modelled
          air-quality data. It does not measure indoor pollution or
          replace a dedicated indoor air-quality monitor.
        </p>
      </div>
    </section>
  );
}
