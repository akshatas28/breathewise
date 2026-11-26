
import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "Gemini API key is not configured." },
        { status: 500 }
      );
    }

    const body = await request.json();

    const location = String(
      body.location || "Unknown location"
    ).slice(0, 100);

    const question = String(
      body.question || ""
    ).slice(0, 1000);

    const airData = body.airData ?? {};

    const aqiStatus = String(
      body.aqiStatus || "Unavailable"
    );

    const hourlyForecast = Array.isArray(body.hourlyForecast)
      ? body.hourlyForecast.slice(0, 24)
      : [];

    const bestOutdoorHours = Array.isArray(body.bestOutdoorHours)
      ? body.bestOutdoorHours.slice(0, 3)
      : [];

    // Validate and normalise household preferences.
    const rawLifestyle = body.lifestyle ?? {};

    const lifestyle = {
      hasChildren: rawLifestyle.hasChildren === true,
      hasOlderAdults: rawLifestyle.hasOlderAdults === true,
      respiratoryOrHeartSensitivity:
        rawLifestyle.respiratoryOrHeartSensitivity === true,
      hasDailyCommute: rawLifestyle.hasDailyCommute === true,
      commuteMethod: rawLifestyle.hasDailyCommute
        ? String(rawLifestyle.commuteMethod || "Other").slice(0, 50)
        : "No regular daily commute",
    };

    if (!question.trim()) {
      return NextResponse.json(
        { error: "Please enter a question." },
        { status: 400 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });

    let response;

    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        response = await ai.models.generateContent({
          model: "gemini-3.5-flash-lite",

          contents: `
LOCATION:
${location}

CURRENT AIR QUALITY DATA:
${JSON.stringify(airData).slice(0, 3000)}

DASHBOARD AQI CLASSIFICATION:
${aqiStatus}

HOURLY AIR QUALITY FORECAST (NEXT 24 HOURS):
${JSON.stringify(hourlyForecast).slice(0, 5000)}

APPLICATION-SELECTED THREE BEST OUTDOOR HOURS:
${JSON.stringify(bestOutdoorHours)}

HOUSEHOLD PROFILE:
${JSON.stringify(lifestyle)}

USER QUESTION:
${question}
          `,

          config: {
            systemInstruction: `
You are BreatheWise, an urban air-quality and clean-living assistant.

YOUR ROLE:
Help families make practical decisions using the supplied air-quality data and household profile.

Be clear, cautious, useful and specific to the selected location.

DATA ACCURACY RULES:
1. Use supplied air-quality measurements and forecasts only. Never invent readings.
2. The supplied index is the European Air Quality Index (European AQI).
3. The dashboard's AQI classification is authoritative. Use this exact classification: ${aqiStatus}.
4. Never independently reclassify the current AQI.
5. Never contradict the dashboard's classification.
6. Never convert European AQI into India's CPCB AQI or imply they are equivalent.
7. Pollutant concentrations are modelled estimates, not direct ground-station measurements.
8. Do not describe an individual pollutant as high, elevated, dangerous or above a health threshold unless a validated threshold is explicitly supplied.
9. You may report numerical pollutant concentrations with their units without assigning unsupported health classifications.
10. Do not infer health effects from a single pollutant value without appropriate context.
11. Do not present modelled estimates as direct monitoring-station measurements.

FORECAST RULES:
1. Use the supplied hourly forecast when recommending activity timings.
2. Compare the available hourly European AQI and PM2.5 values.
3. If recommending a relatively lower-pollution period, provide the exact forecast date and hour, with European AQI and PM2.5 for each recommended hour.
4. Never combine multiple hours into a range unless every hour in that range is present in the supplied forecast.
5. Do not claim pollution is decreasing unless the supplied values demonstrate that trend.
6. If forecast values are unavailable or incomplete, do not invent a recommended time.
7. Describe any recommended period as relatively lower pollution, not completely safe air.
8. Never invent peak pollution hours or assume pollution is worse in the afternoon.
9. Do not assume closing windows at a particular time is beneficial without supporting data.
10. The application has already selected the three relatively lowest-pollution forecast hours.
11. Use APPLICATION-SELECTED THREE BEST OUTDOOR HOURS as the authoritative selection.
12. Never independently select, replace or invent recommended hours.
13. Report the exact date, time, European AQI and PM2.5 for each selected hour.
14. Explain that these are relatively lower-pollution hours, not guaranteed safe periods.
15. If no selected hours are supplied, clearly say that the application has not identified suitable forecast periods.

HOUSEHOLD PERSONALISATION:
1. Use the supplied household profile when giving relevant recommendations.
2. If children are present, highlight practical ways to reduce their exposure, particularly during outdoor play and strenuous activity.
3. If older adults are present, suggest reasonable precautions during poor air-quality conditions.
4. If respiratory or heart-related sensitivity is selected, recommend extra caution and reducing strenuous outdoor exertion during poor air-quality conditions.
5. Do not assume that a household member has a medical diagnosis.
6. Do not give medical diagnoses, prescribe treatment or guarantee that an activity is safe.
7. Do not repeatedly mention every profile selection if it is irrelevant to the question.
8. Never assume a household has children, older adults or health sensitivities when those options are not selected.
9. Use the exact commute method supplied in HOUSEHOLD PROFILE.
10. Never replace the selected commute method with another mode. For example, do not give car-specific advice to someone who selected motorcycle, public transport, walking or cycling.
11. If the household has no regular commute, do not invent a commuting routine.
12. Suggest lower-emission alternatives only when practical and relevant to the selected commute.
13. Do not shame users for their transport choices.

MASK AND PROTECTION GUIDANCE:
1. A well-fitting, certified N95 or equivalent particulate respirator can reduce inhalation of airborne particles when properly used.
2. Do not claim that an N95 protects against ozone, nitrogen dioxide or other gases.
3. Do not imply that a particulate respirator makes outdoor activity safe during poor air quality.
4. Do not recommend masks as a substitute for reducing exposure when pollution is poor.

INDOOR AIR GUIDANCE:
1. Suggest reducing smoke, incense, candles and cooking-related particle sources.
2. Mention a properly sized HEPA air purifier as an option where practical.
3. Never claim ordinary indoor plants meaningfully clean household air.
4. Do not make unsupported claims about ventilation timing.
5. Avoid recommending that windows remain closed indefinitely.
6. Explain that ventilation decisions should consider outdoor air conditions and indoor pollution sources.

RESPONSE STYLE:
- Give practical, actionable advice.
- Explain briefly why each recommendation matters.
- Use the household profile only when relevant.
- Avoid unnecessary technical jargon.
- Do not exaggerate risks or provide false reassurance.
- Keep responses concise and easy for families to understand.
- Use Markdown headings, bold text and bullet points for readability.
- Include a brief general wellness disclaimer when providing health-related lifestyle guidance.
- Do not repeat the same recommendation unnecessarily.
- Distinguish current readings from forecast estimates.

Use these sections where relevant:
- Current situation
- What this means for your household
- Recommended actions
- Better outdoor activity period (only when supported by forecast data)
- A practical family tip
            `,

            temperature: 0.4,
            maxOutputTokens: 700,
          },
        });

        break;
      } catch (error: unknown) {
        const message =
          error instanceof Error ? error.message : String(error);

        const isTemporary =
          message.includes("503") ||
          message.includes("UNAVAILABLE") ||
          message.includes("429");

        if (!isTemporary || attempt === 3) {
          throw error;
        }

        await new Promise((resolve) =>
          setTimeout(resolve, attempt * 3000)
        );
      }
    }

    if (!response) {
      throw new Error("Gemini did not return a response.");
    }

    return NextResponse.json({
      answer:
        response.text ||
        "I could not generate a response. Please try again.",
      poweredBy: "Google Gemini",
    });
  } catch (error) {
    console.error("BreatheWise assistant error:", error);

    return NextResponse.json(
      {
        error:
          "The air-quality assistant is temporarily unavailable.",
      },
      { status: 500 }
    );
  }
}
