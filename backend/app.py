from flask import Flask, request, jsonify
from flask_cors import CORS
import requests
from datetime import datetime
import os
from dotenv import load_dotenv
import json

load_dotenv()

app = Flask(__name__)
CORS(app)

API_KEY = os.getenv('WEATHERAPI_KEY')
BASE_URL = 'https://api.weatherapi.com/v1'

if not API_KEY:
    raise ValueError("WEATHERAPI_KEY not found in .env file")

WEATHER_HISTORY = {}

@app.route('/api/weather', methods=['GET'])
def get_weather():
    try:
        city = request.args.get('city')
        if not city:
            return jsonify({'error': 'City parameter is required'}), 400
        
        print(f"📍 Fetching weather for: {city}")
        
        weather_url = f'{BASE_URL}/forecast.json?key={API_KEY}&q={city}&days=10&aqi=yes&alerts=yes'
        print(f"🔗 API URL: {weather_url}")
        
        weather_response = requests.get(weather_url)
        
        if weather_response.status_code != 200:
            print(f"❌ Error: {weather_response.status_code}")
            return jsonify({'error': 'City not found'}), 404
        
        data = weather_response.json()
        print(f"✅ Successfully fetched data for {data['location']['name']}")
        
        daily_forecast = []
        for day in data['forecast']['forecastday']:
            daily_forecast.append({
                'date': day['date'],
                'temp_c': round(day['day']['avgtemp_c']),
                'temp_f': round(day['day']['avgtemp_f']),
                'min_temp_c': round(day['day']['mintemp_c']),
                'max_temp_c': round(day['day']['maxtemp_c']),
                'min_temp_f': round(day['day']['mintemp_f']),
                'max_temp_f': round(day['day']['maxtemp_f']),
                'description': day['day']['condition']['text'],
                'icon': get_weather_icon_code(day['day']['condition']['code'], True),
                'chance_of_rain': day['day']['daily_chance_of_rain'],
                'chance_of_snow': day['day']['daily_chance_of_snow'],
                'uv_index': day['day']['uv']
            })
        
        sunrise_time = datetime.strptime(data['forecast']['forecastday'][0]['astro']['sunrise'], '%I:%M %p').strftime('%H:%M')
        sunset_time = datetime.strptime(data['forecast']['forecastday'][0]['astro']['sunset'], '%I:%M %p').strftime('%H:%M')
        
        alerts = []
        if 'alerts' in data and 'alert' in data['alerts']:
            for alert in data['alerts']['alert']:
                alerts.append({
                    'headline': alert['headline'],
                    'description': alert['desc'],
                    'severity': alert.get('severity', 'unknown')
                })
        
        current = data['current']
        aqi_data = current.get('air_quality', {})
        
        result = {
            'city': data['location']['name'],
            'country': data['location']['country'],
            'temperature_c': round(current['temp_c']),
            'temperature_f': round(current['temp_f']),
            'feels_like_c': round(current['feelslike_c']),
            'feels_like_f': round(current['feelslike_f']),
            'description': current['condition']['text'],
            'icon': get_weather_icon_code(current['condition']['code'], current['is_day']),
            'humidity': current['humidity'],
            'wind_speed_kph': round(current['wind_kph']),
            'wind_speed_mph': round(current['wind_mph']),
            'pressure_mb': round(current['pressure_mb']),
            'visibility_km': current['vis_km'],
            'visibility_miles': current['vis_miles'],
            'dew_point_c': round(current.get('dewpoint_c', 0)),
            'dew_point_f': round(current.get('dewpoint_f', 0)),
            'uv_index': current.get('uv', 0),
            'aqi': {
                'us_epa_index': aqi_data.get('us_epa_index', 0),
                'gb_defra_index': aqi_data.get('gb_defra_index', 0),
                'pm2_5': round(aqi_data.get('pm2_5', 0), 1),
                'pm10': round(aqi_data.get('pm10', 0), 1),
                'o3': round(aqi_data.get('o3', 0), 1)
            },
            'sunrise': sunrise_time,
            'sunset': sunset_time,
            'forecast': daily_forecast,
            'alerts': alerts
        }
        
        if city not in WEATHER_HISTORY:
            WEATHER_HISTORY[city] = []
        WEATHER_HISTORY[city].append({
            'timestamp': datetime.now().isoformat(),
            'temperature': result['temperature_c'],
            'description': result['description']
        })
        if len(WEATHER_HISTORY[city]) > 20:
            WEATHER_HISTORY[city] = WEATHER_HISTORY[city][-20:]
        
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
        
        weather_url = f'{BASE_URL}/forecast.json?key={API_KEY}&q={lat},{lon}&days=10&aqi=yes&alerts=yes'
        weather_response = requests.get(weather_url)
        
        if weather_response.status_code != 200:
            return jsonify({'error': 'Location not found'}), 404
        
        data = weather_response.json()
        print(f"✅ Successfully fetched data for {data['location']['name']}")
        
        daily_forecast = []
        for day in data['forecast']['forecastday']:
            daily_forecast.append({
                'date': day['date'],
                'temp_c': round(day['day']['avgtemp_c']),
                'temp_f': round(day['day']['avgtemp_f']),
                'min_temp_c': round(day['day']['mintemp_c']),
                'max_temp_c': round(day['day']['maxtemp_c']),
                'min_temp_f': round(day['day']['mintemp_f']),
                'max_temp_f': round(day['day']['maxtemp_f']),
                'description': day['day']['condition']['text'],
                'icon': get_weather_icon_code(day['day']['condition']['code'], True),
                'chance_of_rain': day['day']['daily_chance_of_rain'],
                'chance_of_snow': day['day']['daily_chance_of_snow'],
                'uv_index': day['day']['uv']
            })
        
        sunrise_time = datetime.strptime(data['forecast']['forecastday'][0]['astro']['sunrise'], '%I:%M %p').strftime('%H:%M')
        sunset_time = datetime.strptime(data['forecast']['forecastday'][0]['astro']['sunset'], '%I:%M %p').strftime('%H:%M')
        
        alerts = []
        if 'alerts' in data and 'alert' in data['alerts']:
            for alert in data['alerts']['alert']:
                alerts.append({
                    'headline': alert['headline'],
                    'description': alert['desc'],
                    'severity': alert.get('severity', 'unknown')
                })
        
        current = data['current']
        aqi_data = current.get('air_quality', {})
        
        result = {
            'city': data['location']['name'],
            'country': data['location']['country'],
            'temperature_c': round(current['temp_c']),
            'temperature_f': round(current['temp_f']),
            'feels_like_c': round(current['feelslike_c']),
            'feels_like_f': round(current['feelslike_f']),
            'description': current['condition']['text'],
            'icon': get_weather_icon_code(current['condition']['code'], current['is_day']),
            'humidity': current['humidity'],
            'wind_speed_kph': round(current['wind_kph']),
            'wind_speed_mph': round(current['wind_mph']),
            'pressure_mb': round(current['pressure_mb']),
            'visibility_km': current['vis_km'],
            'visibility_miles': current['vis_miles'],
            'dew_point_c': round(current.get('dewpoint_c', 0)),
            'dew_point_f': round(current.get('dewpoint_f', 0)),
            'uv_index': current.get('uv', 0),
            'aqi': {
                'us_epa_index': aqi_data.get('us_epa_index', 0),
                'gb_defra_index': aqi_data.get('gb_defra_index', 0),
                'pm2_5': round(aqi_data.get('pm2_5', 0), 1),
                'pm10': round(aqi_data.get('pm10', 0), 1),
                'o3': round(aqi_data.get('o3', 0), 1)
            },
            'sunrise': sunrise_time,
            'sunset': sunset_time,
            'forecast': daily_forecast,
            'alerts': alerts
        }
        
        city_name = data['location']['name']
        if city_name not in WEATHER_HISTORY:
            WEATHER_HISTORY[city_name] = []
        WEATHER_HISTORY[city_name].append({
            'timestamp': datetime.now().isoformat(),
            'temperature': result['temperature_c'],
            'description': result['description']
        })
        if len(WEATHER_HISTORY[city_name]) > 20:
            WEATHER_HISTORY[city_name] = WEATHER_HISTORY[city_name][-20:]
        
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

@app.route('/api/weather/hourly', methods=['GET'])
def get_hourly_forecast():
    try:
        city = request.args.get('city')
        if not city:
            return jsonify({'error': 'City parameter is required'}), 400
        
        weather_url = f'{BASE_URL}/forecast.json?key={API_KEY}&q={city}&days=1&aqi=yes&alerts=yes'
        weather_response = requests.get(weather_url)
        
        if weather_response.status_code != 200:
            return jsonify({'error': 'City not found'}), 404
        
        data = weather_response.json()
        
        hourly_forecast = []
        for hour in data['forecast']['forecastday'][0]['hour']:
            hour_time = datetime.strptime(hour['time'], '%Y-%m-%d %H:%M').strftime('%H:%M')
            hourly_forecast.append({
                'time': hour_time,
                'temp_c': round(hour['temp_c']),
                'temp_f': round(hour['temp_f']),
                'feels_like_c': round(hour['feelslike_c']),
                'feels_like_f': round(hour['feelslike_f']),
                'description': hour['condition']['text'],
                'icon': get_weather_icon_code(hour['condition']['code'], hour['is_day']),
                'humidity': hour['humidity'],
                'wind_speed_kph': round(hour['wind_kph']),
                'precipitation_mm': hour['precip_mm'],
                'chance_of_rain': hour['chance_of_rain'],
                'visibility_km': hour['vis_km'],
                'uv_index': hour['uv']
            })
        
        return jsonify({
            'city': data['location']['name'],
            'country': data['location']['country'],
            'hourly_forecast': hourly_forecast
        }), 200
        
    except Exception as e:
        print(f"❌ Exception: {str(e)}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/weather/compare', methods=['GET'])
def compare_cities():
    try:
        cities_param = request.args.get('cities')
        if not cities_param:
            return jsonify({'error': 'Cities parameter is required (comma-separated)'}), 400
        
        cities = [c.strip() for c in cities_param.split(',')]
        if len(cities) > 5:
            return jsonify({'error': 'Maximum 5 cities allowed for comparison'}), 400
        
        comparison = []
        for city in cities:
            weather_url = f'{BASE_URL}/current.json?key={API_KEY}&q={city}&aqi=yes'
            weather_response = requests.get(weather_url)
            
            if weather_response.status_code == 200:
                data = weather_response.json()
                current = data['current']
                aqi_data = current.get('air_quality', {})
                
                comparison.append({
                    'city': data['location']['name'],
                    'country': data['location']['country'],
                    'temperature_c': round(current['temp_c']),
                    'temperature_f': round(current['temp_f']),
                    'description': current['condition']['text'],
                    'icon': get_weather_icon_code(current['condition']['code'], current['is_day']),
                    'humidity': current['humidity'],
                    'wind_speed_kph': round(current['wind_kph']),
                    'uv_index': current.get('uv', 0),
                    'aqi_index': aqi_data.get('us_epa_index', 0)
                })
        
        return jsonify({'comparison': comparison}), 200
        
    except Exception as e:
        print(f"❌ Exception: {str(e)}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/weather/history', methods=['GET'])
def get_weather_history():
    try:
        city = request.args.get('city')
        if not city:
            return jsonify({'error': 'City parameter is required'}), 400
        
        if city not in WEATHER_HISTORY or not WEATHER_HISTORY[city]:
            return jsonify({'city': city, 'history': []}), 200
        
        return jsonify({
            'city': city,
            'history': WEATHER_HISTORY[city]
        }), 200
        
    except Exception as e:
        print(f"❌ Exception: {str(e)}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/weather/history/all', methods=['GET'])
def get_all_history():
    try:
        return jsonify({
            'all_history': WEATHER_HISTORY
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({'status': 'healthy', 'api': 'WeatherAPI', 'key_valid': True}), 200

if __name__ == '__main__':
    print("\n" + "="*60)
    print("🌤️  Weather App Backend Starting with All Features...")
    print("="*60)
    print(f"✅ API Key: {API_KEY[:10]}...")
    print(f"✅ Backend URL: http://localhost:5000")
    print(f"\n📍 Available Endpoints:")
    print(f"   - /api/weather?city=<city>")
    print(f"   - /api/weather/coordinates?lat=<lat>&lon=<lon>")
    print(f"   - /api/weather/hourly?city=<city>")
    print(f"   - /api/weather/compare?cities=<city1>,<city2>")
    print(f"   - /api/weather/history?city=<city>")
    print(f"   - /api/weather/history/all")
    print(f"   - /health")
    print("="*60 + "\n")
    app.run(debug=True, port=5000)