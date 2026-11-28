# AETHERCAST // Atmospheric Telemetry Weather Dashboard

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Render-06B6D4?style=for-the-badge&logo=render&logoColor=white)](https://aethercast.onrender.com)

A sleek, responsive, vanilla JavaScript Weather Dashboard web application powered by `fetch()`, `async/await`, and the free, keyless [Open-Meteo Public APIs](https://open-meteo.com/) (Geocoding API + Weather Forecast API).

🔗 **Live URL:** [https://aethercast.onrender.com](https://aethercast.onrender.com)

Designed for zero-dependency deployment with strictly enforced **Loading**, **Error**, and **Success** UI states.

---

## ⚡ Live Features

- **Zero-Dependency Vanilla Web Standards:** Pure `index.html`, `styles.css`, and `app.js`—no npm dependencies, build steps, or API keys required.
- **Cyber-Telemetry Dark Aesthetic:**
  - Obsidian Base (`#0B0D10`)
  - Elevated Slate Cards (`#161A20`, `#1C222B`)
  - Crisp White Typography (`#F8FAFC`) with JetBrains Mono telemetry readouts
  - Crimson Red (`#E11D48`) and Cyan (`#06B6D4`) indicator accents
- **Strictly Enforced UI States:**
  1. **Loading State:** Dual-ring orbital spinner, scanner line, and skeleton shimmer placeholder with disabled search controls (`role="status"`).
  2. **Error State:** High-visibility alert banner (`role="alert"`) with error codes, clear messaging, and a **"Retry Search"** recovery button.
  3. **Success State:** Current conditions (temperature, feels-like, WMO weather interpretation, custom inline SVGs, humidity gauge, and wind speed) paired with a 5-day outlook projection.
- **Dynamic Unit Toggle (`°C` / `°F`):** Instantly converts all temperatures and wind speeds (`km/h` ↔ `mph`) across current and forecast cards in-memory without duplicate network queries.
- **Geolocation & Presets:** One-click GPS location detection (`navigator.geolocation`) with graceful permission-denied fallback, alongside quick-target preset chips (Chennai, Tokyo, Berlin, New York).
- **Fully Responsive:** Mobile-first layout verified from `360px` up to desktop `1280px` with 0 horizontal overflow.

---

## 🛠️ APIs Used

1. **Open-Meteo Geocoding API:**
   ```
   https://geocoding-api.open-meteo.com/v1/search?name={CITY}&count=5&language=en&format=json
   ```
2. **Open-Meteo Weather Forecast API:**
   ```
   https://api.open-meteo.com/v1/forecast?latitude={LAT}&longitude={LON}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto
   ```

---

## 📁 Project Structure

```text
├── index.html        # Semantic HTML5 layout with ARIA accessibility roles
├── styles.css        # Responsive CSS3 variables, animations, and typography
├── app.js            # Modular async JS engine with safe DOM operations (textContent, createElementNS)
├── README.md         # Documentation & setup guide
└── server.js         # Optional lightweight local static Node.js testing server
```

---

## 🚀 Running Locally

You can open `index.html` directly in any modern browser, or run a local static server:

```bash
# Using Node.js
node server.js

# Or using Python
python -m http.server 3000
```

Navigate to `http://localhost:3000` in your web browser.
