const API_BASE_URL = 'http://localhost:5000/api';

// DOM Elements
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

// Recent cities array (stored in browser's localStorage)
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

// Initialize with default city
window.addEventListener('load', () => {
    loadRecentCities();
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

// Display weather data
function displayWeather(data) {
    // Update current weather
    cityName.textContent = `${data.city}, ${data.country}`;
    currentDate.textContent = formatDate(new Date());
    
    weatherIcon.src = `http://openweathermap.org/img/wn/${data.icon}@4x.png`;
    weatherIcon.alt = data.description;
    
    temperature.textContent = `${data.temperature}°C`;
    description.textContent = data.description;
    
    feelsLike.textContent = `${data.feels_like}°C`;
    humidity.textContent = `${data.humidity}%`;
    windSpeed.textContent = `${data.wind_speed} km/h`;
    pressure.textContent = `${data.pressure} hPa`;
    
    sunrise.textContent = data.sunrise;
    sunset.textContent = data.sunset;
    
    // Update forecast
    displayForecast(data.forecast);
    
    // Update background based on weather
    updateBackground(data.icon, parseFloat(data.wind_speed));
    
    // Add to recent cities
    addToRecentCities(data.city, data.country);
    
    showWeatherDisplay();
}

// Display 5-day forecast
function displayForecast(forecast) {
    forecastContainer.innerHTML = '';
    
    forecast.forEach((day, index) => {
        const forecastCard = document.createElement('div');
        forecastCard.className = 'forecast-card';
        forecastCard.style.animationDelay = `${index * 0.1}s`;
        
        const date = new Date(day.date);
        const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
        const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        
        forecastCard.innerHTML = `
            <div class="forecast-date">${dayName}</div>
            <div class="forecast-date" style="font-size: 0.85rem;">${dateStr}</div>
            <img src="http://openweathermap.org/img/wn/${day.icon}@2x.png" 
                 alt="${day.description}" 
                 class="forecast-icon">
            <div class="forecast-temp">${day.temp}°C</div>
            <div class="forecast-desc">${day.description}</div>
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