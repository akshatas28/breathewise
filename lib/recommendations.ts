
export interface Recommendation {
  id: string;
  category: "outdoor" | "indoor" | "family" | "sustainable";
  priority: "high" | "medium" | "low";
  title: string;
  description: string;
  reason: string;
}

interface AirConditions {
  european_aqi: number;
  pm2_5: number;
  pm10: number;
  ozone: number;
}

export function generateRecommendations(
  air: AirConditions
): Recommendation[] {
  const recommendations: Recommendation[] = [];

  const aqi = air.european_aqi;
  const pm25 = air.pm2_5;
  const ozone = air.ozone;

  // Outdoor activity guidance
  if (aqi > 60) {
    recommendations.push({
      id: "outdoor-1",
      category: "outdoor",
      priority: "high",
      title: "Consider postponing strenuous outdoor exercise",
      description:
        "Choose indoor workouts or lighter activities until air quality improves.",
      reason:
        `The current European AQI is ${Math.round(aqi)}, classified as poor or worse.`,
    });
  } else if (aqi > 40) {
    recommendations.push({
      id: "outdoor-2",
      category: "outdoor",
      priority: "medium",
      title: "Plan outdoor activities thoughtfully",
      description:
        "Consider shorter or less strenuous outdoor activities, especially if you are sensitive to air pollution.",
      reason:
        `The current European AQI is ${Math.round(aqi)}, classified as moderate.`,
    });
  } else {
    recommendations.push({
      id: "outdoor-3",
      category: "outdoor",
      priority: "low",
      title: "Keep checking changing conditions",
      description:
        "Outdoor activities may be more suitable under current conditions. Check the forecast before longer activities.",
      reason:
        `The current European AQI is ${Math.round(aqi)}.`,
    });
  }

  // Fine particulate matter guidance
  if (pm25 > 25) {
    recommendations.push({
      id: "indoor-1",
      category: "indoor",
      priority: "high",
      title: "Reduce indoor particle sources",
      description:
        "Avoid smoking, incense, candles and unnecessary frying. If available, use a correctly sized HEPA air purifier.",
      reason:
        `Modelled PM2.5 concentration is ${pm25.toFixed(1)} µg/m³. These activities can add particles to indoor air.`,
    });
  }

  // Ventilation guidance
  if (aqi > 60 || pm25 > 25) {
    recommendations.push({
      id: "indoor-2",
      category: "indoor",
      priority: "medium",
      title: "Choose ventilation times carefully",
      description:
        "Keep windows closed during higher-pollution periods where practical. Ventilate when outdoor conditions improve.",
      reason:
        "Outdoor pollution can enter indoor spaces through open windows and other air pathways.",
    });
  }

  // Ozone guidance
  if (ozone > 100) {
    recommendations.push({
      id: "family-1",
      category: "family",
      priority: "medium",
      title: "Be mindful of outdoor exertion",
      description:
        "Consider moving intense outdoor activities indoors, particularly during periods of elevated ozone.",
      reason:
        `Modelled ozone concentration is ${ozone.toFixed(1)} µg/m³.`,
    });
  }

  return recommendations;
}
