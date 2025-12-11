const API_BASE_URL = 'http://localhost:5000/api';

let currentWeatherData = null;
let currentTemperatureUnit = 'C';
let isDarkMode = false;

const cityInput = document.getElementById('cityInput');
const searchBtn = document.getElementById('searchBtn');
const locationBtn = document.getElementById('locationBtn');
const loading = document.getElementById('loading');
const errorDiv = document.getElementById('error');
const errorText = document.getElementById('errorText');
const weatherDisplay = document.getElementById('weatherDisplay');
const recentCitiesContainer = document.getElementById('recentCitiesContainer');
const recentCitiesList = document.getElementById('recentCitiesList');
const clearHistoryBtn = document.getElementById('clearHistoryBtn');
const tempToggleBtn = document.getElementById('tempToggleBtn');
const darkModeBtn = document.getElementById('darkModeBtn');
const compareBtn = document.getElementById('compareBtn');
const compareModal = document.getElementById('compareModal');
const closeCompareBtn = document.getElementById('closeCompareBtn');
const compareSearchBtn = document.getElementById('compareSearchBtn');
const compareInput = document.getElementById('compareInput');
const alertsContainer = document.getElementById('alertsContainer');
const alertsList = document.getElementById('alertsList');
const hourlySection = document.getElementById('hourlySection');
const hourlyForecast = document.getElementById('hourlyForecast');
const historySection = document.getElementById('historySection');
const historyContainer = document.getElementById('historyContainer');

let recentCities = [];

// Load recent cities from localStorage
function loadRecentCities() {
    const stored = localStorage.getItem('recentCities');
    if (stored) {
        recentCities = JSON.parse(stored);
        displayRecentCities();
    }
}

// Save recent cities to localStorage
function saveRecentCities() {
    localStorage.setItem('recentCities', JSON.stringify(recentCities));
}

// Add city to recent searches
function addToRecentCities(cityName, country) {
    const cityData = {
        name: cityName,
        country: country,
        fullName: `${cityName}, ${country}`,
        timestamp: new Date().toISOString()
    };
    
    // Remove if already exists
    recentCities = recentCities.filter(city => city.name !== cityName);
    
    // Add to beginning of array
    recentCities.unshift(cityData);
    
    // Keep only last 8 cities
    if (recentCities.length > 8) {
        recentCities = recentCities.slice(0, 8);
    }
    
    saveRecentCities();
    displayRecentCities();
}

// Display recent cities
function displayRecentCities() {
    if (recentCities.length === 0) {
        recentCitiesContainer.classList.add('hidden');
        return;
    }
    
    recentCitiesContainer.classList.remove('hidden');
    recentCitiesList.innerHTML = '';
    
    recentCities.forEach(city => {
        const cityItem = document.createElement('div');
        cityItem.className = 'recent-city-item';
        cityItem.innerHTML = `
            <i class="fas fa-location-dot"></i>
            ${city.fullName}
        `;
        cityItem.onclick = () => fetchWeatherByCity(city.name);
        recentCitiesList.appendChild(cityItem);
    });
}

// Clear history
clearHistoryBtn.addEventListener('click', () => {
    if (confirm('Clear all recent searches?')) {
        recentCities = [];
        localStorage.removeItem('recentCities');
        recentCitiesContainer.classList.add('hidden');
    }
});

// Weather data elements
const cityName = document.getElementById('cityName');
const currentDate = document.getElementById('currentDate');
const weatherIcon = document.getElementById('weatherIcon');
const temperature = document.getElementById('temperature');
const description = document.getElementById('description');
const feelsLike = document.getElementById('feelsLike');
const humidity = document.getElementById('humidity');
const windSpeed = document.getElementById('windSpeed');
const pressure = document.getElementById('pressure');
const sunrise = document.getElementById('sunrise');
const sunset = document.getElementById('sunset');
const forecastContainer = document.getElementById('forecast');

// Event Listeners
searchBtn.addEventListener('click', () => {
    const city = cityInput.value.trim();
    if (city) {
        fetchWeatherByCity(city);
    }
});

cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        const city = cityInput.value.trim();
        if (city) {
            fetchWeatherByCity(city);
        }
    }
});

locationBtn.addEventListener('click', getLocationWeather);
tempToggleBtn.addEventListener('click', toggleTemperatureUnit);
darkModeBtn.addEventListener('click', toggleDarkMode);
compareBtn.addEventListener('click', () => compareModal.classList.remove('hidden'));
closeCompareBtn.addEventListener('click', () => compareModal.classList.add('hidden'));
compareSearchBtn.addEventListener('click', performCityComparison);

window.addEventListener('load', () => {
    loadRecentCities();
    loadSettings();
    fetchWeatherByCity('London');
});

// Fetch weather by city name
async function fetchWeatherByCity(city) {
    showLoading();
    hideError();
    hideWeatherDisplay();

    try {
        console.log('Fetching weather for:', city);
        console.log('API URL:', `${API_BASE_URL}/weather?city=${encodeURIComponent(city)}`);
        
        const response = await fetch(`${API_BASE_URL}/weather?city=${encodeURIComponent(city)}`);
        
        console.log('Response status:', response.status);
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'City not found');
        }

        const data = await response.json();
        console.log('Weather data received:', data);
        displayWeather(data);
    } catch (error) {
        console.error('Error fetching weather:', error);
        showError(error.message || 'Failed to fetch weather data. Please check if the backend is running on port 5000.');
    } finally {
        hideLoading();
    }
}

// Get weather by geolocation
function getLocationWeather() {
    if (!navigator.geolocation) {
        showError('Geolocation is not supported by your browser');
        return;
    }

    showLoading();
    hideError();
    hideWeatherDisplay();

    console.log('🌍 Requesting location access...');

    navigator.geolocation.getCurrentPosition(
        async (position) => {
            const { latitude, longitude } = position.coords;
            
            console.log(`📍 Location found: ${latitude}, ${longitude}`);
            
            try {
                const url = `${API_BASE_URL}/weather/coordinates?lat=${latitude}&lon=${longitude}`;
                console.log('🔗 Fetching weather from:', url);
                
                const response = await fetch(url);
                
                console.log('📡 Response status:', response.status);
                
                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(errorData.error || 'Failed to fetch weather data');
                }

                const data = await response.json();
                console.log('✅ Weather data received:', data);
                displayWeather(data);
            } catch (error) {
                console.error('❌ Error:', error);
                showError(error.message || 'Failed to fetch weather data. Please try again.');
            } finally {
                hideLoading();
            }
        },
        (error) => {
            hideLoading();
            console.error('❌ Geolocation error:', error);
            
            let errorMessage = 'Unable to retrieve your location. ';
            
            switch(error.code) {
                case error.PERMISSION_DENIED:
                    errorMessage += 'Please allow location access in your browser settings.';
                    break;
                case error.POSITION_UNAVAILABLE:
                    errorMessage += 'Location information is unavailable.';
                    break;
                case error.TIMEOUT:
                    errorMessage += 'Location request timed out.';
                    break;
                default:
                    errorMessage += 'Please enter a city manually.';
            }
            
            showError(errorMessage);
        },
        {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0
        }
    );
}

function displayWeather(data) {
    currentWeatherData = data;
    
    cityName.textContent = `${data.city}, ${data.country}`;
    currentDate.textContent = formatDate(new Date());
    
    weatherIcon.src = `http://openweathermap.org/img/wn/${data.icon}@4x.png`;
    weatherIcon.alt = data.description;
    
    updateTemperatureDisplay(data);
    description.textContent = data.description;
    
    humidity.textContent = `${data.humidity}%`;
    windSpeed.textContent = getCurrentUnitString(data.wind_speed_kph, data.wind_speed_mph, 'speed');
    pressure.textContent = `${data.pressure_mb} hPa`;
    visibility.textContent = getCurrentUnitString(data.visibility_km, data.visibility_miles, 'distance');
    dewPoint.textContent = getCurrentUnitString(data.dew_point_c, data.dew_point_f, 'temp');
    uvIndex.textContent = getUVIndexLabel(data.uv_index);
    rainChance.textContent = `${data.forecast[0]['chance_of_rain']}%`;
    
    document.getElementById('aqiUS').textContent = getAQILabel(data.aqi.us_epa_index);
    document.getElementById('pm25').textContent = `${data.aqi.pm2_5} µg/m³`;
    document.getElementById('pm10').textContent = `${data.aqi.pm10} µg/m³`;
    document.getElementById('o3').textContent = `${data.aqi.o3} ppb`;
    
    sunrise.textContent = data.sunrise;
    sunset.textContent = data.sunset;
    
    displayAlerts(data.alerts);
    displayForecast(data.forecast);
    fetchAndDisplayHourly(data.city);
    displayWeatherHistory(data.city);
    
    updateBackground(data.icon, parseFloat(data.wind_speed_kph));
    
    addToRecentCities(data.city, data.country);
    
    showWeatherDisplay();
}

function updateTemperatureDisplay(data) {
    if (currentTemperatureUnit === 'C') {
        temperature.textContent = `${data.temperature_c}°C`;
        feelsLike.textContent = `${data.feels_like_c}°C`;
    } else {
        temperature.textContent = `${data.temperature_f}°F`;
        feelsLike.textContent = `${data.feels_like_f}°F`;
    }
}

function getCurrentUnitString(metricValue, imperialValue, type) {
    if (currentTemperatureUnit === 'C') {
        if (type === 'temp') return `${Math.round(metricValue)}°C`;
        if (type === 'speed') return `${Math.round(metricValue)} km/h`;
        if (type === 'distance') return `${metricValue.toFixed(1)} km`;
    } else {
        if (type === 'temp') return `${Math.round(imperialValue)}°F`;
        if (type === 'speed') return `${Math.round(imperialValue)} mph`;
        if (type === 'distance') return `${imperialValue.toFixed(1)} mi`;
    }
}

function toggleTemperatureUnit() {
    currentTemperatureUnit = currentTemperatureUnit === 'C' ? 'F' : 'C';
    document.getElementById('tempUnit').textContent = `°${currentTemperatureUnit}`;
    localStorage.setItem('tempUnit', currentTemperatureUnit);
    if (currentWeatherData) {
        updateTemperatureDisplay(currentWeatherData);
    }
}

function toggleDarkMode() {
    isDarkMode = !isDarkMode;
    document.body.classList.toggle('dark-mode');
    darkModeBtn.classList.toggle('active');
    localStorage.setItem('darkMode', isDarkMode);
}

function loadSettings() {
    const savedTemp = localStorage.getItem('tempUnit');
    if (savedTemp) {
        currentTemperatureUnit = savedTemp;
        document.getElementById('tempUnit').textContent = `°${currentTemperatureUnit}`;
    }
    
    const savedDarkMode = localStorage.getItem('darkMode') === 'true';
    if (savedDarkMode) {
        isDarkMode = true;
        document.body.classList.add('dark-mode');
        darkModeBtn.classList.add('active');
    }
}

function fetchAndDisplayHourly(city) {
    fetch(`${API_BASE_URL}/weather/hourly?city=${encodeURIComponent(city)}`)
        .then(res => res.json())
        .then(data => displayHourlyForecast(data.hourly_forecast))
        .catch(err => console.error('Error fetching hourly data:', err));
}

function displayHourlyForecast(hourly) {
    hourlyForecast.innerHTML = '';
    hourly.slice(0, 12).forEach((hour, index) => {
        const hourCard = document.createElement('div');
        hourCard.className = 'hourly-card';
        hourCard.style.animationDelay = `${index * 0.05}s`;
        hourCard.innerHTML = `
            <div class="hourly-time">${hour.time}</div>
            <img src="http://openweathermap.org/img/wn/${hour.icon}@2x.png" alt="${hour.description}" class="hourly-icon">
            <div class="hourly-temp">${getCurrentUnitString(hour.temp_c, hour.temp_f, 'temp')}</div>
            <div class="hourly-chance">${hour.chance_of_rain}% 🌧️</div>
        `;
        hourlyForecast.appendChild(hourCard);
    });
    hourlySection.classList.remove('hidden');
}

function displayAlerts(alerts) {
    if (!alerts || alerts.length === 0) {
        alertsContainer.classList.add('hidden');
        return;
    }
    
    alertsList.innerHTML = '';
    alerts.forEach(alert => {
        const alertItem = document.createElement('div');
        alertItem.className = `alert-item alert-${alert.severity.toLowerCase()}`;
        alertItem.innerHTML = `
            <div class="alert-headline">${alert.headline}</div>
            <div class="alert-description">${alert.description}</div>
        `;
        alertsList.appendChild(alertItem);
    });
    alertsContainer.classList.remove('hidden');
}

function performCityComparison() {
    const cities = compareInput.value.trim().split(',').map(c => c.trim()).filter(c => c);
    
    if (cities.length === 0) {
        alert('Please enter at least one city');
        return;
    }
    
    if (cities.length > 5) {
        alert('Maximum 5 cities allowed');
        return;
    }
    
    const citiesParam = cities.join(',');
    fetch(`${API_BASE_URL}/weather/compare?cities=${encodeURIComponent(citiesParam)}`)
        .then(res => res.json())
        .then(data => displayComparison(data.comparison))
        .catch(err => showError('Error comparing cities: ' + err.message));
}

function displayComparison(comparison) {
    const resultDiv = document.getElementById('comparisonResult');
    resultDiv.innerHTML = '';
    
    if (comparison.length === 0) {
        resultDiv.innerHTML = '<p>No results found</p>';
        return;
    }
    
    const table = document.createElement('div');
    table.className = 'comparison-table';
    
    comparison.forEach(city => {
        const card = document.createElement('div');
        card.className = 'comparison-card';
        card.innerHTML = `
            <h4>${city.city}, ${city.country}</h4>
            <div class="comp-detail">
                <strong>Temp:</strong> ${getCurrentUnitString(Math.round(city.temperature_c), Math.round(city.temperature_f), 'temp')}
            </div>
            <div class="comp-detail">
                <strong>Condition:</strong> ${city.description}
            </div>
            <div class="comp-detail">
                <strong>Humidity:</strong> ${city.humidity}%
            </div>
            <div class="comp-detail">
                <strong>Wind:</strong> ${getCurrentUnitString(city.wind_speed_kph, Math.round(city.wind_speed_kph * 0.621371), 'speed')}
            </div>
            <div class="comp-detail">
                <strong>UV Index:</strong> ${getUVIndexLabel(city.uv_index)}
            </div>
            <div class="comp-detail">
                <strong>AQI:</strong> ${getAQILabel(city.aqi_index)}
            </div>
        `;
        table.appendChild(card);
    });
    
    resultDiv.appendChild(table);
}

function displayWeatherHistory(city) {
    fetch(`${API_BASE_URL}/weather/history?city=${encodeURIComponent(city)}`)
        .then(res => res.json())
        .then(data => {
            if (data.history && data.history.length > 0) {
                const historyHTML = data.history.map(h => {
                    const date = new Date(h.timestamp);
                    const timeStr = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
                    return `
                        <div class="history-item">
                            <span class="history-time">${timeStr}</span>
                            <span class="history-temp">${Math.round(h.temperature)}°</span>
                            <span class="history-desc">${h.description}</span>
                        </div>
                    `;
                }).reverse().join('');
                
                historyContainer.innerHTML = historyHTML;
                historySection.classList.remove('hidden');
            }
        })
        .catch(err => console.error('Error fetching history:', err));
}

function getUVIndexLabel(uv) {
    if (uv < 3) return `${uv} 🟢 Low`;
    if (uv < 6) return `${uv} 🟡 Moderate`;
    if (uv < 8) return `${uv} 🟠 High`;
    if (uv < 11) return `${uv} 🔴 Very High`;
    return `${uv} 🟣 Extreme`;
}

function getAQILabel(index) {
    const labels = ['', 'Good', 'Fair', 'Moderate', 'Poor', 'Very Poor'];
    return labels[index] || 'Unknown';
}

function displayForecast(forecast) {
    forecastContainer.innerHTML = '';
    
    forecast.forEach((day, index) => {
        const forecastCard = document.createElement('div');
        forecastCard.className = 'forecast-card';
        forecastCard.style.animationDelay = `${index * 0.1}s`;
        
        const date = new Date(day.date);
        const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
        const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        
        const tempDisplay = currentTemperatureUnit === 'C' 
            ? `${day.temp_c}°C` 
            : `${day.temp_f}°F`;
        
        forecastCard.innerHTML = `
            <div class="forecast-date">${dayName}</div>
            <div class="forecast-date" style="font-size: 0.85rem;">${dateStr}</div>
            <img src="http://openweathermap.org/img/wn/${day.icon}@2x.png" 
                 alt="${day.description}" 
                 class="forecast-icon">
            <div class="forecast-temp">${tempDisplay}</div>
            <div class="forecast-range">
                ${currentTemperatureUnit === 'C' 
                    ? `${day.min_temp_c}° - ${day.max_temp_c}°` 
                    : `${day.min_temp_f}° - ${day.max_temp_f}°`}
            </div>
            <div class="forecast-desc">${day.description}</div>
            <div class="forecast-rain">🌧️ ${day.chance_of_rain}%</div>
            <div class="forecast-uv">☀️ UV: ${day.uv_index.toFixed(1)}</div>
        `;
        
        forecastContainer.appendChild(forecastCard);
    });
}

// Update background gradient based on weather condition
function updateBackground(iconCode) {
    const body = document.body;
    
    // Different gradients for different weather conditions
    const weatherGradients = {
        '01d': 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', // Clear day
        '01n': 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', // Clear night - changed to attractive purple-blue
        '02d': 'linear-gradient(135deg, #56ccf2 0%, #2f80ed 100%)', // Few clouds day
        '02n': 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', // Few clouds night - changed to purple-blue
        '03d': 'linear-gradient(135deg, #bdc3c7 0%, #95a5a6 100%)', // Scattered clouds
        '03n': 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', // Changed to purple-blue
        '04d': 'linear-gradient(135deg, #7f8c8d 0%, #95a5a6 100%)', // Broken clouds
        '04n': 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', // Changed to purple-blue
        '09d': 'linear-gradient(135deg, #606c88 0%, #3f4c6b 100%)', // Shower rain
        '09n': 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', // Changed to purple-blue
        '10d': 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', // Rain day
        '10n': 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', // Rain night - changed to purple-blue
        '11d': 'linear-gradient(135deg, #373b44 0%, #4286f4 100%)', // Thunderstorm
        '11n': 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', // Changed to purple-blue
        '13d': 'linear-gradient(135deg, #e6dada 0%, #274046 100%)', // Snow
        '13n': 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', // Changed to purple-blue
        '50d': 'linear-gradient(135deg, #ada996 0%, #f2f2f2 100%)', // Mist
        '50n': 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' // Changed to purple-blue
    };
    
    const gradient = weatherGradients[iconCode] || 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
    body.style.background = gradient;
}

// Format date
function formatDate(date) {
    const options = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    };
    return date.toLocaleDateString('en-US', options);
}

// UI Helper Functions
function showLoading() {
    loading.classList.remove('hidden');
}

function hideLoading() {
    loading.classList.add('hidden');
}

function showError(message) {
    errorText.textContent = message;
    errorDiv.classList.remove('hidden');
    setTimeout(() => {
        hideError();
    }, 5000);
}

function hideError() {
    errorDiv.classList.add('hidden');
}

function showWeatherDisplay() {
    weatherDisplay.classList.remove('hidden');
}

function hideWeatherDisplay() {
    weatherDisplay.classList.add('hidden');
}
async function getLocationWeatherAuto() {
    showLoading();
    try {
        const response = await fetch(`${API_BASE_URL}/weather/auto`);
        const data = await response.json();
        displayWeather(data);
    } catch (error) {
        showError('Could not detect location automatically');
    } finally {
        hideLoading();
    }
}