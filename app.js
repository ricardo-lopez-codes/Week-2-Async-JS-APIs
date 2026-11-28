/**
 * AETHERCAST // Open-Meteo Weather Dashboard
 * Pure Vanilla JavaScript implementation
 * Features:
 *  - Geocoding API + Forecast API (Free Open-Meteo, zero keys)
 *  - Explicit Loading, Error, and Success states
 *  - Dynamic °C / °F Unit toggle without redundant API queries
 *  - Geolocation (GPS) support with graceful fallback
 *  - Safe DOM manipulation (textContent & createElementNS)
 */

'use strict';

// ============================================================================
// State Management & Constants
// ============================================================================

const GEOCODING_BASE_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_BASE_URL = 'https://api.open-meteo.com/v1/forecast';

const state = {
  activeUnit: 'C', // 'C' | 'F'
  lastQuery: 'Chennai',
  cachedLocation: null,
  cachedWeatherData: null,
  isSearching: false
};

// ============================================================================
// DOM Element Cache
// ============================================================================

const elements = {
  searchForm: document.getElementById('search-form'),
  cityInput: document.getElementById('city-input'),
  searchBtn: document.getElementById('search-btn'),
  geoBtn: document.getElementById('geo-btn'),
  presetChips: document.getElementById('preset-chips'),
  unitCBtn: document.getElementById('unit-c-btn'),
  unitFBtn: document.getElementById('unit-f-btn'),
  retryBtn: document.getElementById('retry-btn'),

  // UI States
  loadingState: document.getElementById('loading-state'),
  errorState: document.getElementById('error-state'),
  successState: document.getElementById('success-state'),
  loadingText: document.getElementById('loading-text'),

  // Error State Elements
  errorTitle: document.getElementById('error-title'),
  errorMessage: document.getElementById('error-message'),
  errorCode: document.getElementById('error-code'),

  // Current Weather Elements
  locationName: document.getElementById('location-name'),
  locationMeta: document.getElementById('location-meta'),
  locationCoords: document.getElementById('location-coords'),
  currentTime: document.getElementById('current-time'),
  currentTemp: document.getElementById('current-temp-val'),
  currentTempUnit: document.getElementById('current-temp-unit'),
  conditionWmo: document.getElementById('condition-wmo'),
  conditionText: document.getElementById('condition-text'),
  apparentTemp: document.getElementById('apparent-temp-val'),
  todayHigh: document.getElementById('today-high'),
  todayLow: document.getElementById('today-low'),
  telemetryHumidity: document.getElementById('telemetry-humidity'),
  barHumidity: document.getElementById('bar-humidity'),
  telemetryWind: document.getElementById('telemetry-wind'),
  barWind: document.getElementById('bar-wind'),
  weatherIconContainer: document.getElementById('weather-icon-container'),

  // Forecast
  forecastGrid: document.getElementById('forecast-grid'),
  systemStatus: document.getElementById('system-status')
};

// ============================================================================
// WMO Weather Code Mapping & Icon Synthesis
// ============================================================================

/**
 * Maps WMO weather interpretation code to text and icon type
 * @param {number} code - WMO weather code from Open-Meteo
 * @returns {{ label: string, iconType: string }}
 */
function mapWeatherCode(code) {
  const codeNum = Number(code);
  switch (codeNum) {
    case 0:
      return { label: 'Clear Sky', iconType: 'sun' };
    case 1:
      return { label: 'Mainly Clear', iconType: 'cloud-sun' };
    case 2:
      return { label: 'Partly Cloudy', iconType: 'cloud-sun' };
    case 3:
      return { label: 'Overcast', iconType: 'cloud' };
    case 45:
    case 48:
      return { label: 'Fog / Mist', iconType: 'fog' };
    case 51:
    case 53:
    case 55:
      return { label: 'Drizzle', iconType: 'drizzle' };
    case 56:
    case 57:
      return { label: 'Freezing Drizzle', iconType: 'sleet' };
    case 61:
      return { label: 'Light Rain', iconType: 'rain' };
    case 63:
      return { label: 'Moderate Rain', iconType: 'rain' };
    case 65:
      return { label: 'Heavy Rain', iconType: 'rain-heavy' };
    case 66:
    case 67:
      return { label: 'Freezing Rain', iconType: 'sleet' };
    case 71:
    case 73:
    case 75:
      return { label: 'Snowfall', iconType: 'snow' };
    case 77:
      return { label: 'Snow Grains', iconType: 'snow' };
    case 80:
    case 81:
    case 82:
      return { label: 'Rain Showers', iconType: 'rain' };
    case 85:
    case 86:
      return { label: 'Snow Showers', iconType: 'snow' };
    case 95:
      return { label: 'Thunderstorm', iconType: 'thunderstorm' };
    case 96:
    case 99:
      return { label: 'Severe Thunderstorm', iconType: 'thunderstorm' };
    default:
      return { label: 'Atmospheric Variance', iconType: 'cloud' };
  }
}

/**
 * Creates clean SVG DOM elements safely without innerHTML
 * @param {string} type - Icon type identifier
 * @returns {SVGElement}
 */
function createWeatherSvg(type) {
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');

  const addPath = (d) => {
    const p = document.createElementNS(svgNS, 'path');
    p.setAttribute('d', d);
    svg.appendChild(p);
  };

  const addCircle = (cx, cy, r) => {
    const c = document.createElementNS(svgNS, 'circle');
    c.setAttribute('cx', cx);
    c.setAttribute('cy', cy);
    c.setAttribute('r', r);
    svg.appendChild(c);
  };

  const addLine = (x1, y1, x2, y2) => {
    const l = document.createElementNS(svgNS, 'line');
    l.setAttribute('x1', x1);
    l.setAttribute('y1', y1);
    l.setAttribute('x2', x2);
    l.setAttribute('y2', y2);
    svg.appendChild(l);
  };

  switch (type) {
    case 'sun':
      addCircle('12', '12', '4');
      addLine('12', '2', '12', '4');
      addLine('12', '20', '12', '22');
      addLine('4.93', '4.93', '6.34', '6.34');
      addLine('17.66', '17.66', '19.07', '19.07');
      addLine('2', '12', '4', '12');
      addLine('20', '12', '22', '12');
      addLine('4.93', '19.07', '6.34', '17.66');
      addLine('17.66', '6.34', '19.07', '4.93');
      break;

    case 'cloud-sun':
      addPath('M12 2v2');
      addPath('M4.93 4.93l1.41 1.41');
      addPath('M20 12h2');
      addPath('M19.07 4.93l-1.41 1.41');
      addPath('M15.5 8.5A4 4 0 0 0 10 11.5');
      addPath('M17.5 19H9a5 5 0 0 1-1-9.9 6 6 0 0 1 11.5 2.4A4 4 0 0 1 17.5 19z');
      break;

    case 'cloud':
      addPath('M17.5 19H9a5 5 0 0 1-1-9.9 6 6 0 0 1 11.5 2.4A4 4 0 0 1 17.5 19z');
      break;

    case 'fog':
      addLine('3', '8', '21', '8');
      addLine('3', '12', '21', '12');
      addLine('5', '16', '19', '16');
      addLine('7', '20', '17', '20');
      break;

    case 'drizzle':
    case 'rain':
      addPath('M16 13v6');
      addPath('M8 13v6');
      addPath('M12 15v6');
      addPath('M20 16.58A5 5 0 0 0 18 7h-1.26A8 8 0 1 0 4 15.25');
      break;

    case 'rain-heavy':
      addPath('M20 16.58A5 5 0 0 0 18 7h-1.26A8 8 0 1 0 4 15.25');
      addLine('8', '13', '6', '19');
      addLine('12', '13', '10', '19');
      addLine('16', '13', '14', '19');
      break;

    case 'snow':
    case 'sleet':
      addPath('M20 16.58A5 5 0 0 0 18 7h-1.26A8 8 0 1 0 4 15.25');
      addLine('8', '15', '8', '15.01');
      addLine('12', '17', '12', '17.01');
      addLine('16', '15', '16', '15.01');
      addLine('10', '19', '10', '19.01');
      addLine('14', '19', '14', '19.01');
      break;

    case 'thunderstorm':
      addPath('M19 16.9A5 5 0 0 0 18 7h-1.26a8 8 0 1 0-11.62 9');
      addPath('M13 11l-4 6h4l-2 5 6-7h-4l2-4z');
      break;

    default:
      addPath('M17.5 19H9a5 5 0 0 1-1-9.9 6 6 0 0 1 11.5 2.4A4 4 0 0 1 17.5 19z');
      break;
  }

  return svg;
}

// ============================================================================
// Temperature Conversion & Formatting Utilities
// ============================================================================

/**
 * Converts Celsius to Fahrenheit
 * @param {number} c - Celsius value
 * @returns {number}
 */
function celsiusToFahrenheit(c) {
  return (c * 9) / 5 + 32;
}

/**
 * Formats a Celsius degree into the currently active unit
 * @param {number} c - Value in Celsius
 * @param {boolean} withSymbol - Whether to include the degree symbol
 * @returns {string}
 */
function formatTemp(c, withSymbol = true) {
  if (c === null || c === undefined || isNaN(c)) return '--';
  const val = state.activeUnit === 'F' ? celsiusToFahrenheit(c) : c;
  const rounded = Math.round(val);
  return withSymbol ? `${rounded}°` : `${rounded}`;
}

/**
 * Formats wind speed according to current unit
 * @param {number} kmh - Wind speed in km/h
 * @returns {string}
 */
function formatWind(kmh) {
  if (kmh === null || kmh === undefined || isNaN(kmh)) return '--';
  if (state.activeUnit === 'F') {
    const mph = Math.round(kmh * 0.621371);
    return `${mph} mph`;
  }
  return `${Math.round(kmh)} km/h`;
}

// ============================================================================
// UI State Management (Strictly Enforced: Loading, Error, Success)
// ============================================================================

/**
 * Enforces one of three mutually exclusive UI states
 * @param {'loading'|'error'|'success'} targetState
 * @param {object} [errorDetails] - Title, message, code for error state
 */
function setUIState(targetState, errorDetails = {}) {
  console.log(`[UI State Transition] -> ${targetState.toUpperCase()}`, errorDetails);

  // Toggle Visibility
  elements.loadingState.hidden = targetState !== 'loading';
  elements.errorState.hidden = targetState !== 'error';
  elements.successState.hidden = targetState !== 'success';

  // Toggle Form Interactive States
  const isLoading = targetState === 'loading';
  state.isSearching = isLoading;
  elements.searchBtn.disabled = isLoading;
  elements.searchBtn.classList.toggle('loading', isLoading);
  elements.cityInput.disabled = isLoading;
  elements.geoBtn.disabled = isLoading;

  if (isLoading) {
    elements.loadingState.setAttribute('aria-busy', 'true');
    elements.loadingText.textContent = errorDetails.message || 'Connecting to Open-Meteo telemetry streams...';
  } else {
    elements.loadingState.removeAttribute('aria-busy');
  }

  if (targetState === 'error') {
    elements.errorTitle.textContent = errorDetails.title || 'Telemetry Stream Error';
    elements.errorMessage.textContent = errorDetails.message || 'An unexpected error occurred while contacting the weather server.';
    elements.errorCode.textContent = errorDetails.code || 'ERR_GENERAL';
    elements.systemStatus.textContent = 'SYS_STATUS: ERROR_ALERT';
    elements.systemStatus.style.color = 'var(--accent-crimson)';
  } else if (targetState === 'success') {
    elements.systemStatus.textContent = 'SYS_STATUS: STREAM_ONLINE';
    elements.systemStatus.style.color = 'var(--accent-emerald)';
  }
}

// ============================================================================
// Network & API Layer
// ============================================================================

/**
 * Resolves city name to coordinates using Open-Meteo Geocoding API
 * @param {string} city - City name to query
 * @returns {Promise<object>} Coordinate and metadata object
 */
async function fetchCoordinates(city) {
  const trimmed = city.trim();
  if (!trimmed) {
    throw {
      code: 'ERR_EMPTY_INPUT',
      title: 'Empty Search Query',
      message: 'Please enter a valid city or location name to locate.'
    };
  }

  const endpoint = `${GEOCODING_BASE_URL}?name=${encodeURIComponent(trimmed)}&count=5&language=en&format=json`;
  console.log(`[API Query: Geocoding] GET -> ${endpoint}`);

  let response;
  try {
    response = await fetch(endpoint);
  } catch (netErr) {
    console.error('[Network Error: Geocoding]', netErr);
    throw {
      code: 'ERR_NETWORK_DISCONNECTED',
      title: 'Network Connection Offline',
      message: 'Unable to reach the Open-Meteo Geocoding server. Please verify your internet connection.'
    };
  }

  if (!response.ok) {
    console.error(`[HTTP Error: Geocoding] Status: ${response.status} ${response.statusText}`);
    throw {
      code: `ERR_HTTP_${response.status}`,
      title: 'Geocoding Service Unavailable',
      message: `Open-Meteo returned HTTP error code ${response.status}. Please try again later.`
    };
  }

  const data = await response.json();
  console.log('[Geocoding Response Data]', data);

  if (!data.results || data.results.length === 0) {
    throw {
      code: 'ERR_CITY_NOT_FOUND',
      title: `City "${trimmed}" Not Found`,
      message: 'No matching geographic targets found. Verify spelling or try another major city.'
    };
  }

  // Pick best match
  const best = data.results[0];
  return {
    name: best.name,
    country: best.country || '',
    countryCode: best.country_code || '',
    admin1: best.admin1 || '',
    latitude: best.latitude,
    longitude: best.longitude,
    timezone: best.timezone || 'auto'
  };
}

/**
 * Fetches Current Weather and 5-Day Forecast from Open-Meteo Forecast API
 * @param {number} lat - Latitude
 * @param {number} lon - Longitude
 * @returns {Promise<object>} Combined weather dataset
 */
async function fetchWeatherData(lat, lon) {
  const endpoint = `${FORECAST_BASE_URL}?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`;
  console.log(`[API Query: Forecast] GET -> ${endpoint}`);

  let response;
  try {
    response = await fetch(endpoint);
  } catch (netErr) {
    console.error('[Network Error: Forecast]', netErr);
    throw {
      code: 'ERR_NETWORK_DISCONNECTED',
      title: 'Forecast Network Error',
      message: 'Could not complete the weather telemetry download. Check connection and retry.'
    };
  }

  if (!response.ok) {
    console.error(`[HTTP Error: Forecast] Status: ${response.status} ${response.statusText}`);
    throw {
      code: `ERR_HTTP_${response.status}`,
      title: 'Forecast Service Error',
      message: `Weather forecast API rejected query with status ${response.status}.`
    };
  }

  const data = await response.json();
  console.log('[Forecast Response Data]', data);
  return data;
}

// ============================================================================
// Presentation & Rendering Layer (Safe DOM Updates)
// ============================================================================

/**
 * Renders the full weather dashboard (Hero card + 5-day forecast)
 * @param {object} location - Resolved location metadata
 * @param {object} weatherData - Forecast API response
 */
function renderWeather(location, weatherData) {
  state.cachedLocation = location;
  state.cachedWeatherData = weatherData;

  const current = weatherData.current;
  const daily = weatherData.daily;

  console.log('[Rendering Dashboard]', { location, current, daily });

  // 1. Location & Meta info
  elements.locationName.textContent = location.name;

  const metaParts = [];
  if (location.admin1 && location.admin1 !== location.name) metaParts.push(location.admin1);
  if (location.country) metaParts.push(location.country);
  if (location.countryCode) metaParts.push(`[${location.countryCode.toUpperCase()}]`);
  elements.locationMeta.textContent = metaParts.join(' • ') || 'Atmospheric Station';

  const latStr = location.latitude.toFixed(2);
  const lonStr = location.longitude.toFixed(2);
  elements.locationCoords.textContent = `LAT: ${latStr}° | LON: ${lonStr}°`;

  // Time / Timezone
  const now = new Date();
  elements.currentTime.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  // 2. Weather Condition & Icon
  const wmoInfo = mapWeatherCode(current.weather_code);
  elements.conditionWmo.textContent = `WMO #${current.weather_code}`;
  elements.conditionText.textContent = wmoInfo.label;

  // Clear icon container safely and inject SVG
  while (elements.weatherIconContainer.firstChild) {
    elements.weatherIconContainer.removeChild(elements.weatherIconContainer.firstChild);
  }
  const heroSvg = createWeatherSvg(wmoInfo.iconType);
  elements.weatherIconContainer.appendChild(heroSvg);

  // 3. Primary Temperature & Apparent Temp
  updateTemperatureDisplays();

  // 4. Secondary Telemetry
  const humidity = Math.round(current.relative_humidity_2m);
  elements.telemetryHumidity.textContent = `${humidity}%`;
  elements.barHumidity.style.width = `${Math.min(100, Math.max(0, humidity))}%`;

  const windStr = formatWind(current.wind_speed_10m);
  elements.telemetryWind.textContent = windStr;
  const windPercent = Math.min(100, (current.wind_speed_10m / 80) * 100);
  elements.barWind.style.width = `${windPercent}%`;

  // 5. 5-Day Forecast Grid
  renderForecastGrid(daily);
}

/**
 * Updates all displayed temperatures dynamically according to state.activeUnit
 */
function updateTemperatureDisplays() {
  if (!state.cachedWeatherData) return;

  const current = state.cachedWeatherData.current;
  const daily = state.cachedWeatherData.daily;

  // Current Temp
  elements.currentTemp.textContent = formatTemp(current.temperature_2m, false);
  elements.currentTempUnit.textContent = `°${state.activeUnit}`;

  // Feels Like
  elements.apparentTemp.textContent = formatTemp(current.apparent_temperature, true);

  // Today High / Low
  if (daily && daily.temperature_2m_max && daily.temperature_2m_max.length > 0) {
    elements.todayHigh.textContent = formatTemp(daily.temperature_2m_max[0], true);
    elements.todayLow.textContent = formatTemp(daily.temperature_2m_min[0], true);
  }

  // Update wind speed text format if active
  elements.telemetryWind.textContent = formatWind(current.wind_speed_10m);

  // Refresh Forecast Cards temperature text
  const forecastCards = elements.forecastGrid.querySelectorAll('.forecast-card');
  forecastCards.forEach((card, index) => {
    if (daily && daily.temperature_2m_max && daily.temperature_2m_max[index] !== undefined) {
      const maxEl = card.querySelector('.f-temp-max');
      const minEl = card.querySelector('.f-temp-min');
      if (maxEl) maxEl.textContent = formatTemp(daily.temperature_2m_max[index], true);
      if (minEl) minEl.textContent = formatTemp(daily.temperature_2m_min[index], true);
    }
  });
}

/**
 * Safely renders the 5-day forecast cards using createElement and textContent
 * @param {object} daily - Forecast daily dataset
 */
function renderForecastGrid(daily) {
  while (elements.forecastGrid.firstChild) {
    elements.forecastGrid.removeChild(elements.forecastGrid.firstChild);
  }

  const daysCount = Math.min(5, daily.time.length);
  const dayNames = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

  for (let i = 0; i < daysCount; i++) {
    const dateStr = daily.time[i];
    const dateObj = new Date(dateStr + 'T00:00:00');
    const dayOfWeek = i === 0 ? 'TODAY' : dayNames[dateObj.getDay()];
    const dateFormatted = dateObj.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

    const code = daily.weather_code[i];
    const condition = mapWeatherCode(code);
    const maxTemp = daily.temperature_2m_max[i];
    const minTemp = daily.temperature_2m_min[i];

    // Build Card
    const card = document.createElement('article');
    card.className = `forecast-card ${i === 0 ? 'today' : ''}`;
    card.setAttribute('aria-label', `Weather for ${dayOfWeek}, ${condition.label}`);

    // Day Header
    const dayEl = document.createElement('div');
    dayEl.className = 'forecast-day';
    dayEl.textContent = dayOfWeek;
    card.appendChild(dayEl);

    // Date Subtitle
    const dateEl = document.createElement('div');
    dateEl.className = 'forecast-date';
    dateEl.textContent = dateFormatted;
    card.appendChild(dateEl);

    // Weather SVG Icon Box
    const iconBox = document.createElement('div');
    iconBox.className = 'forecast-icon-box';
    iconBox.setAttribute('aria-hidden', 'true');
    iconBox.appendChild(createWeatherSvg(condition.iconType));
    card.appendChild(iconBox);

    // Condition text
    const descEl = document.createElement('div');
    descEl.className = 'forecast-desc';
    descEl.textContent = condition.label;
    card.appendChild(descEl);

    // Temperature Row
    const tempsRow = document.createElement('div');
    tempsRow.className = 'forecast-temps';

    const maxSpan = document.createElement('span');
    maxSpan.className = 'f-temp-max';
    maxSpan.textContent = formatTemp(maxTemp, true);

    const dividerSpan = document.createElement('span');
    dividerSpan.className = 'range-divider';
    dividerSpan.textContent = '/';

    const minSpan = document.createElement('span');
    minSpan.className = 'f-temp-min';
    minSpan.textContent = formatTemp(minTemp, true);

    tempsRow.appendChild(maxSpan);
    tempsRow.appendChild(dividerSpan);
    tempsRow.appendChild(minSpan);

    card.appendChild(tempsRow);
    elements.forecastGrid.appendChild(card);
  }
}

// ============================================================================
// Workflow Orchestration
// ============================================================================

/**
 * Orchestrates full search workflow: Loading -> Fetch Coordinates -> Fetch Weather -> Success/Error
 * @param {string} city - City name or coordinates
 */
async function handleSearch(city) {
  state.lastQuery = city;
  updateActivePresetChips(city);
  setUIState('loading', { message: `Locating coordinates for "${city}"...` });

  try {
    const coords = await fetchCoordinates(city);
    elements.loadingText.textContent = `Retrieving forecast telemetry for ${coords.name}...`;

    const weatherData = await fetchWeatherData(coords.latitude, coords.longitude);
    renderWeather(coords, weatherData);
    setUIState('success');
  } catch (error) {
    console.error('[Search Flow Aborted With Error]', error);
    setUIState('error', {
      title: error.title || 'Target Resolution Failed',
      message: error.message || 'Unable to retrieve meteorological telemetry.',
      code: error.code || 'ERR_UNKNOWN'
    });
  }
}

/**
 * Reverse-geocodes or resolves directly from browser GPS coordinates
 * @param {number} latitude
 * @param {number} longitude
 */
async function handleGeolocationCoords(latitude, longitude) {
  setUIState('loading', { message: `Querying GPS coordinates (${latitude.toFixed(2)}, ${longitude.toFixed(2)})...` });

  try {
    const weatherData = await fetchWeatherData(latitude, longitude);
    const location = {
      name: 'Current Coordinates',
      admin1: 'GPS Telemetry Point',
      country: 'Detected Location',
      countryCode: 'GPS',
      latitude,
      longitude,
      timezone: 'auto'
    };
    renderWeather(location, weatherData);
    setUIState('success');
  } catch (error) {
    console.error('[Geolocation Weather Flow Failed]', error);
    setUIState('error', {
      title: 'GPS Weather Query Failed',
      message: error.message || 'Could not fetch weather for current GPS coordinates.',
      code: error.code || 'ERR_GPS_FORECAST'
    });
  }
}

/**
 * Updates UI active highlight on preset chips
 * @param {string} cityName
 */
function updateActivePresetChips(cityName) {
  const chips = elements.presetChips.querySelectorAll('.preset-chip');
  chips.forEach(chip => {
    const match = chip.dataset.city.toLowerCase() === cityName.toLowerCase();
    chip.classList.toggle('active', match);
  });
}

// ============================================================================
// Event Listeners & Initialization
// ============================================================================

function setupEventListeners() {
  // Form Submission (Enter key or Submit button)
  elements.searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const query = elements.cityInput.value.trim();
    if (query) {
      handleSearch(query);
    } else {
      elements.cityInput.focus();
    }
  });

  // Preset Chips
  elements.presetChips.addEventListener('click', (e) => {
    const chip = e.target.closest('.preset-chip');
    if (!chip) return;
    const city = chip.dataset.city;
    elements.cityInput.value = city;
    handleSearch(city);
  });

  // Geolocation Button
  elements.geoBtn.addEventListener('click', () => {
    if (!navigator.geolocation) {
      setUIState('error', {
        title: 'Geolocation Unsupported',
        message: 'Your browser environment does not support HTML5 Geolocation telemetry.',
        code: 'ERR_NO_GEOLOCATION'
      });
      return;
    }

    setUIState('loading', { message: 'Acquiring GPS fix via browser sensor...' });

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        console.log(`[GPS Fix Acquired] Lat: ${latitude}, Lon: ${longitude}`);
        handleGeolocationCoords(latitude, longitude);
      },
      (geoErr) => {
        console.warn('[Geolocation Request Denied or Failed]', geoErr);
        let msg = 'Location access was denied or timed out. Defaulting back to standard city lookup.';
        if (geoErr.code === 1) {
          msg = 'Geolocation permission was denied by user/browser security settings.';
        }
        setUIState('error', {
          title: 'Location Signal Blocked',
          message: msg,
          code: 'ERR_GEO_DENIED'
        });
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  });

  // Unit Toggle Buttons (°C vs °F)
  elements.unitCBtn.addEventListener('click', () => {
    if (state.activeUnit === 'C') return;
    state.activeUnit = 'C';
    elements.unitCBtn.classList.add('active');
    elements.unitCBtn.setAttribute('aria-pressed', 'true');
    elements.unitFBtn.classList.remove('active');
    elements.unitFBtn.setAttribute('aria-pressed', 'false');
    updateTemperatureDisplays();
  });

  elements.unitFBtn.addEventListener('click', () => {
    if (state.activeUnit === 'F') return;
    state.activeUnit = 'F';
    elements.unitFBtn.classList.add('active');
    elements.unitFBtn.setAttribute('aria-pressed', 'true');
    elements.unitCBtn.classList.remove('active');
    elements.unitCBtn.setAttribute('aria-pressed', 'false');
    updateTemperatureDisplays();
  });

  // Retry Button in Error Banner
  elements.retryBtn.addEventListener('click', () => {
    console.log('[Retry Clicked] Re-running query:', state.lastQuery);
    if (state.lastQuery) {
      handleSearch(state.lastQuery);
    } else {
      handleSearch('Chennai');
    }
  });
}

// Automatically fetch and display weather for Chennai on DOMContentLoaded
document.addEventListener('DOMContentLoaded', () => {
  console.log('[AETHERCAST Engine Initialized] DOMContentLoaded detected.');
  setupEventListeners();
  elements.cityInput.value = 'Chennai';
  handleSearch('Chennai');
});
