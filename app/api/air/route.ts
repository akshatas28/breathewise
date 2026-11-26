
import { NextRequest, NextResponse } from "next/server";

const API_URL = "https://air-quality-api.open-meteo.com/v1/air-quality";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const latitude = Number(searchParams.get("lat"));
    const longitude = Number(searchParams.get("lon"));

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return NextResponse.json(
        { error: "Please provide valid latitude and longitude." },
        { status: 400 }
      );
    }

    const params = new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
      current: "pm2_5,pm10,nitrogen_dioxide,ozone,european_aqi",
      hourly: "pm2_5,pm10,nitrogen_dioxide,ozone,european_aqi",
      forecast_days: "2",
      timezone: "auto",
    });

    const response = await fetch(`${API_URL}?${params.toString()}`, {
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: "Air-quality service is temporarily unavailable." },
        { status: 502 }
      );
    }

    const data = await response.json();

    return NextResponse.json({
        location: {
            latitude,
            longitude,
        },
        timezone: data.timezone,
        timezoneAbbreviation: data.timezone_abbreviation,
        utcOffsetSeconds: data.utc_offset_seconds,
        current: {
        time: data.current.time,
        pm2_5: data.current.pm2_5,
        pm10: data.current.pm10,
        nitrogen_dioxide: data.current.nitrogen_dioxide,
        ozone: data.current.ozone,
        european_aqi: data.current.european_aqi,
      },
      hourly: {
        time: data.hourly.time,
        pm2_5: data.hourly.pm2_5,
        pm10: data.hourly.pm10,
        nitrogen_dioxide: data.hourly.nitrogen_dioxide,
        ozone: data.hourly.ozone,
        european_aqi: data.hourly.european_aqi,
      },
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Air quality API error:", error);

    return NextResponse.json(
      { error: "Unable to retrieve air-quality data." },
      { status: 500 }
    );
  }
}
