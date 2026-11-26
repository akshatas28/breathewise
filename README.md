# BreatheWise

**A personal urban air-quality assistant for healthier everyday decisions.**

**Live Application:** https://breathewise-alpha.vercel.app  
**Source Code:** https://github.com/akshatas28/breathewise

BreatheWise helps individuals and families understand changing outdoor air conditions, plan activities around forecast trends, improve indoor air practices, and explore lower-emission commuting alternatives.

Instead of presenting air-quality numbers alone, BreatheWise combines environmental data, explainable decision logic, and Google Gemini to turn air-quality information into practical, household-aware guidance.

## Features

- **City-based air-quality dashboard:** Search for locations and view the current European Air Quality Index (European AQI), pollutant concentrations, and data timestamps.
- **24-hour forecast:** Explore upcoming PM2.5 trends and compare relatively lower-pollution periods. The application distinguishes comparative forecast hours from genuinely suitable outdoor activity conditions.
- **Personalised recommendations:** Receive rule-based suggestions informed by current air conditions and household needs.
- **Indoor Air Guardian:** Identify common indoor pollution sources, review ventilation considerations, and understand air-purifier limitations.
- **Commute Impact Explorer:** Compare estimated commute-related CO₂e emissions across transport modes and travel distances.
- **Gemini AI assistant:** Ask natural-language questions about air quality, household precautions, forecasts, and sustainable choices.

## What Makes BreatheWise Different

BreatheWise combines three complementary layers:

1. **Environmental data:** Location-specific air-quality and forecast information from Open-Meteo.
2. **Deterministic decision logic:** Transparent application rules generate recommendations from supplied environmental readings.
3. **Generative AI:** Google Gemini explains the information in natural language and adapts its guidance to the household profile.

This separation keeps numerical readings and application-generated recommendations grounded in environmental data while using generative AI to make the information easier to understand and act on.

## Technology Stack

- Next.js and React
- TypeScript
- Tailwind CSS
- Recharts
- Lucide React
- Google Gemini API (`@google/genai`)
- Open-Meteo Air Quality API
- Open-Meteo Geocoding API

## Architecture

```text
User
 |
 v
BreatheWise Dashboard
 |
 +---- Location Search
 |       |
 |       v
 |    Geocoding API
 |
 +---- Air Quality API
 |       |
 |       v
 |    Current Conditions
 |    24-Hour Forecast
 |
 +---- Recommendation Engine
 |       |
 |       v
 |    Rule-Based Guidance
 |
 +---- Indoor Air Guardian
 |
 +---- Commute Impact Explorer
 |
 +---- Gemini Assistant
         |
         v
      Household-Aware
      Natural-Language Guidance
```

## Data and Transparency

- Air-quality information is sourced through the Open-Meteo Air Quality API.
- Location search uses the Open-Meteo Geocoding API.
- The dashboard displays the European AQI. It is not the Indian CPCB AQI.
- Modelled environmental data must not be interpreted as a direct reading from a nearby monitoring station.
- Lower-pollution forecast periods are relative comparisons, not guarantees of safe air or recommendations to exercise outdoors.
- Commute emissions are estimates based on the application's stated emission factors, distance, and assumptions.
- BreatheWise does not claim to measure indoor air quality without an indoor sensor.
- Gemini responses are generated using the environmental information and household context supplied by the application.

## Getting Started

### Prerequisites

- Node.js
- npm
- A Google Gemini API key

### Installation

Clone the repository:

```bash
git clone https://github.com/akshatas28/breathewise.git
cd breathewise
```

Install dependencies:

```bash
npm install
```

Create a `.env.local` file in the project root:

```env
GEMINI_API_KEY=your_gemini_api_key
```

Never commit `.env.local` or expose your API key publicly.

### Run Locally

```bash
npm run dev
```

Open http://localhost:3000.

### Production Build

```bash
npm run lint
npm run build
npm run start
```

## Project Structure

```text
breathewise/
├── app/
│   ├── api/
│   │   ├── air/
│   │   ├── assistant/
│   │   └── geocode/
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── AirAssistant.tsx
│   ├── CommuteImpactExplorer.tsx
│   └── IndoorAirGuardian.tsx
├── lib/
│   └── recommendations.ts
├── public/
├── .gitignore
├── package.json
└── README.md
```

## Responsible Use

BreatheWise provides general environmental information and practical wellness guidance. It is not a medical diagnostic tool, an emergency alert service, or a substitute for official air-quality advisories.

Always consult local authorities and relevant public-health guidance when making decisions during severe pollution events.

## Acknowledgements

- [Open-Meteo](https://open-meteo.com/) for environmental and geocoding data.
- [Google AI Studio](https://aistudio.google.com/) for Gemini API access.
- [Next.js](https://nextjs.org/) for the application framework.
