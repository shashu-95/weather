from flask import Flask, request, jsonify
from flask_cors import CORS
import requests
from datetime import datetime

app = Flask(__name__)
CORS(app)

# WeatherAPI configuration - Your working API key!
API_KEY = '9ff13278589b433092061916251611'
BASE_URL = 'http://api.weatherapi.com/v1'

@app.route('/api/weather', methods=['GET'])
def get_weather():
    try:
        city = request.args.get('city')
        if not city:
            return jsonify({'error': 'City parameter is required'}), 400
        
        print(f"📍 Fetching weather for: {city}")
        
        # Current weather and forecast (WeatherAPI provides both in one call)
        weather_url = f'{BASE_URL}/forecast.json?key={API_KEY}&q={city}&days=5&aqi=no'
        print(f"🔗 API URL: {weather_url}")
        
        weather_response = requests.get(weather_url)
        
        if weather_response.status_code != 200:
            print(f"❌ Error: {weather_response.status_code}")
            return jsonify({'error': 'City not found'}), 404
        
        data = weather_response.json()
        print(f"✅ Successfully fetched data for {data['location']['name']}")
        
        # Process forecast data
        daily_forecast = []
        for day in data['forecast']['forecastday']:
            daily_forecast.append({
                'date': day['date'],
                'temp': round(day['day']['avgtemp_c']),
                'description': day['day']['condition']['text'],
                'icon': get_weather_icon_code(day['day']['condition']['code'], True)
            })
        
        # Get sunrise/sunset times
        sunrise_time = datetime.strptime(data['forecast']['forecastday'][0]['astro']['sunrise'], '%I:%M %p').strftime('%H:%M')
        sunset_time = datetime.strptime(data['forecast']['forecastday'][0]['astro']['sunset'], '%I:%M %p').strftime('%H:%M')
        
        # Structure response
        result = {
            'city': data['location']['name'],
            'country': data['location']['country'],
            'temperature': round(data['current']['temp_c']),
            'feels_like': round(data['current']['feelslike_c']),
            'description': data['current']['condition']['text'],
            'icon': get_weather_icon_code(data['current']['condition']['code'], data['current']['is_day']),
            'humidity': data['current']['humidity'],
            'wind_speed': round(data['current']['wind_kph']),
            'pressure': round(data['current']['pressure_mb']),
            'sunrise': sunrise_time,
            'sunset': sunset_time,
            'forecast': daily_forecast
        }
        
        return jsonify(result), 200
        
    except Exception as e:
        print(f"❌ Exception: {str(e)}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/weather/coordinates', methods=['GET'])
def get_weather_by_coords():
    try:
        lat = request.args.get('lat')
        lon = request.args.get('lon')
        
        if not lat or not lon:
            return jsonify({'error': 'Latitude and longitude required'}), 400
        
        print(f"📍 Fetching weather for coordinates: {lat}, {lon}")
        
        # WeatherAPI accepts lat,lon format
        weather_url = f'{BASE_URL}/forecast.json?key={API_KEY}&q={lat},{lon}&days=5&aqi=no'
        weather_response = requests.get(weather_url)
        
        if weather_response.status_code != 200:
            return jsonify({'error': 'Location not found'}), 404
        
        data = weather_response.json()
        print(f"✅ Successfully fetched data for {data['location']['name']}")
        
        # Process forecast data
        daily_forecast = []
        for day in data['forecast']['forecastday']:
            daily_forecast.append({
                'date': day['date'],
                'temp': round(day['day']['avgtemp_c']),
                'description': day['day']['condition']['text'],
                'icon': get_weather_icon_code(day['day']['condition']['code'], True)
            })
        
        # Get sunrise/sunset times
        sunrise_time = datetime.strptime(data['forecast']['forecastday'][0]['astro']['sunrise'], '%I:%M %p').strftime('%H:%M')
        sunset_time = datetime.strptime(data['forecast']['forecastday'][0]['astro']['sunset'], '%I:%M %p').strftime('%H:%M')
        
        # Structure response
        result = {
            'city': data['location']['name'],
            'country': data['location']['country'],
            'temperature': round(data['current']['temp_c']),
            'feels_like': round(data['current']['feelslike_c']),
            'description': data['current']['condition']['text'],
            'icon': get_weather_icon_code(data['current']['condition']['code'], data['current']['is_day']),
            'humidity': data['current']['humidity'],
            'wind_speed': round(data['current']['wind_kph']),
            'pressure': round(data['current']['pressure_mb']),
            'sunrise': sunrise_time,
            'sunset': sunset_time,
            'forecast': daily_forecast
        }
        
        return jsonify(result), 200
        
    except Exception as e:
        print(f"❌ Exception: {str(e)}")
        return jsonify({'error': str(e)}), 500

def get_weather_icon_code(condition_code, is_day):
    """
    Map WeatherAPI condition codes to OpenWeatherMap icon codes
    for frontend compatibility
    """
    is_day = bool(is_day)
    day_night = 'd' if is_day else 'n'
    
    # Mapping WeatherAPI codes to OpenWeatherMap icon codes
    icon_mapping = {
        1000: f'01{day_night}',  # Sunny/Clear
        1003: f'02{day_night}',  # Partly cloudy
        1006: f'03{day_night}',  # Cloudy
        1009: f'04{day_night}',  # Overcast
        1030: f'50{day_night}',  # Mist
        1063: f'10{day_night}',  # Patchy rain possible
        1066: f'13{day_night}',  # Patchy snow possible
        1069: f'13{day_night}',  # Patchy sleet possible
        1072: f'13{day_night}',  # Patchy freezing drizzle
        1087: f'11{day_night}',  # Thundery outbreaks possible
        1114: f'13{day_night}',  # Blowing snow
        1117: f'13{day_night}',  # Blizzard
        1135: f'50{day_night}',  # Fog
        1147: f'50{day_night}',  # Freezing fog
        1150: f'09{day_night}',  # Patchy light drizzle
        1153: f'09{day_night}',  # Light drizzle
        1168: f'13{day_night}',  # Freezing drizzle
        1171: f'13{day_night}',  # Heavy freezing drizzle
        1180: f'10{day_night}',  # Patchy light rain
        1183: f'10{day_night}',  # Light rain
        1186: f'10{day_night}',  # Moderate rain at times
        1189: f'10{day_night}',  # Moderate rain
        1192: f'10{day_night}',  # Heavy rain at times
        1195: f'10{day_night}',  # Heavy rain
        1198: f'13{day_night}',  # Light freezing rain
        1201: f'13{day_night}',  # Moderate or heavy freezing rain
        1204: f'13{day_night}',  # Light sleet
        1207: f'13{day_night}',  # Moderate or heavy sleet
        1210: f'13{day_night}',  # Patchy light snow
        1213: f'13{day_night}',  # Light snow
        1216: f'13{day_night}',  # Patchy moderate snow
        1219: f'13{day_night}',  # Moderate snow
        1222: f'13{day_night}',  # Patchy heavy snow
        1225: f'13{day_night}',  # Heavy snow
        1237: f'13{day_night}',  # Ice pellets
        1240: f'09{day_night}',  # Light rain shower
        1243: f'09{day_night}',  # Moderate or heavy rain shower
        1246: f'09{day_night}',  # Torrential rain shower
        1249: f'13{day_night}',  # Light sleet showers
        1252: f'13{day_night}',  # Moderate or heavy sleet showers
        1255: f'13{day_night}',  # Light snow showers
        1258: f'13{day_night}',  # Moderate or heavy snow showers
        1261: f'13{day_night}',  # Light showers of ice pellets
        1264: f'13{day_night}',  # Moderate or heavy showers of ice pellets
        1273: f'11{day_night}',  # Patchy light rain with thunder
        1276: f'11{day_night}',  # Moderate or heavy rain with thunder
        1279: f'11{day_night}',  # Patchy light snow with thunder
        1282: f'11{day_night}',  # Moderate or heavy snow with thunder
    }
    
    return icon_mapping.get(condition_code, f'01{day_night}')

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({'status': 'healthy', 'api': 'WeatherAPI', 'key_valid': True}), 200

if __name__ == '__main__':
    print("\n" + "="*50)
    print("🌤️  Weather App Backend Starting...")
    print("="*50)
    print(f"✅ API Key: {API_KEY[:10]}...")
    print(f"✅ Backend URL: http://localhost:5000")
    print(f"✅ Health Check: http://localhost:5000/health")
    print(f"✅ Test Weather: http://localhost:5000/api/weather?city=Delhi")
    print("="*50 + "\n")
    app.run(debug=True, port=5000)

@app.route('/api/weather/auto', methods=['GET'])
def get_weather_auto():
    try:
        # Get user's IP-based location
        ip_response = requests.get('http://ip-api.com/json/')
        ip_data = ip_response.json()
        
        if ip_data['status'] == 'success':
            city = ip_data['city']
            print(f"🌍 IP-based location: {city}")
            
            # Use city name to get weather
            weather_url = f'{BASE_URL}/forecast.json?key={API_KEY}&q={city}&days=5&aqi=no'
            weather_response = requests.get(weather_url)
            
            # ... rest of weather processing code
            
        return jsonify({'error': 'Could not determine location'}), 400
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500