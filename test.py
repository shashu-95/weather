import requests

API_KEY = '9ff13278589b433092061916251611'
url = f'http://api.weatherapi.com/v1/current.json?key={API_KEY}&q=India'

response = requests.get(url)
print(f"Status Code: {response.status_code}")
print(f"Response: {response.json()}")