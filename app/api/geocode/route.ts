
import { NextRequest, NextResponse } from "next/server";

const GEOCODING_URL =
  "https://geocoding-api.open-meteo.com/v1/search";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const name = searchParams.get("name")?.trim();

    if (!name || name.length < 2 || name.length > 80) {
      return NextResponse.json(
        { error: "Enter a city name between 2 and 80 characters." },
        { status: 400 }
      );
    }

    const params = new URLSearchParams({
      name,
      count: "5",
      language: "en",
      format: "json",
    });

    const response = await fetch(
      `${GEOCODING_URL}?${params.toString()}`,
      { signal: AbortSignal.timeout(10000) }
    );

    if (!response.ok) {
      return NextResponse.json(
        { error: "Location search is temporarily unavailable." },
        { status: 502 }
      );
    }

    const data = await response.json();

    return NextResponse.json({
      results: (data.results ?? []).map(
        (place: {
          name: string;
          latitude: number;
          longitude: number;
          country?: string;
          admin1?: string;
        }) => ({
          name: place.name,
          latitude: place.latitude,
          longitude: place.longitude,
          country: place.country ?? "",
          region: place.admin1 ?? "",
        })
      ),
    });
  } catch (error) {
    console.error("Geocoding API error:", error);

    return NextResponse.json(
      { error: "Unable to search for this location." },
      { status: 500 }
    );
  }
}
