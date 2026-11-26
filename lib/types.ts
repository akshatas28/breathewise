
export interface LocationData {
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
}

export interface AirQualityData {
  time: string[];
  pm2_5: number[];
  pm10: number[];
  nitrogen_dioxide: number[];
  ozone: number[];
  european_aqi: number[];
}

export interface CurrentAirQuality {
  time: string;
  pm2_5: number;
  pm10: number;
  nitrogen_dioxide: number;
  ozone: number;
  european_aqi: number;
}

export interface AirResponse {
  location: LocationData;
  current: CurrentAirQuality;
  hourly: AirQualityData;
  updatedAt: string;
}
