import requests
import os
import csv
import json

# Output directories and files
DATA_DIR = "data"
DOWNLOADS_DIR = os.path.join(DATA_DIR, "downloads")
POSTCODES_FILE = os.path.join(DOWNLOADS_DIR, "aus_postcodes.csv")
GEOCODE_CACHE_FILE = os.path.join(DOWNLOADS_DIR, "geocode_cache.json")

# Ensure directories exist
os.makedirs(DATA_DIR, exist_ok=True)
os.makedirs(DOWNLOADS_DIR, exist_ok=True)

# URL for Australian postcodes data
POSTCODES_URL = "https://www.matthewproctor.com/Content/postcodes/australian_postcodes.csv"

# Headers for requests
HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
}

def download_postcodes():
    """Download Australian postcodes CSV file."""
    print(f"Downloading Australian postcodes data from {POSTCODES_URL}...")
    
    if os.path.exists(POSTCODES_FILE):
        print(f"Postcodes file already exists at {POSTCODES_FILE}")
        return True
    
    try:
        response = requests.get(POSTCODES_URL, headers=HEADERS)
        response.raise_for_status()
        
        with open(POSTCODES_FILE, 'wb') as f:
            f.write(response.content)
        
        print(f"Successfully downloaded postcodes data to {POSTCODES_FILE}")
        return True
    except Exception as e:
        print(f"Error downloading postcodes data: {e}")
        return False

def extract_vic_postcodes():
    """Extract Victorian postcodes from the downloaded CSV file."""
    if not os.path.exists(POSTCODES_FILE):
        print(f"Postcodes file not found at {POSTCODES_FILE}")
        return []
    
    print("Extracting Victorian postcodes...")
    vic_suburbs = []
    
    try:
        with open(POSTCODES_FILE, 'r', encoding='utf-8') as f:
            reader = csv.DictReader(f)
            for row in reader:
                # Filter for Victorian suburbs (postcodes 3000-3999)
                postcode = row.get('postcode', '')
                if postcode.isdigit() and postcode.startswith('3'):
                    suburb = {
                        'name': row.get('place_name', '').lower(),
                        'postcode': postcode,
                        'state': 'VIC',
                        'latitude': float(row.get('latitude', 0)) if row.get('latitude') else None,
                        'longitude': float(row.get('longitude', 0)) if row.get('longitude') else None
                    }
                    vic_suburbs.append(suburb)
    except Exception as e:
        print(f"Error parsing postcodes data: {e}")
        return []
    
    print(f"Found {len(vic_suburbs)} Victorian suburbs")
    return vic_suburbs

def create_geocode_cache(vic_suburbs):
    """Create a geocode cache file from Victorian suburbs data."""
    print(f"Creating geocode cache at {GEOCODE_CACHE_FILE}...")
    
    geocode_cache = {}
    for suburb in vic_suburbs:
        if suburb['latitude'] and suburb['longitude']:
            # Create a key with suburb name and postcode
            key = f"{suburb['name']}_{suburb['postcode']}"
            geocode_cache[key] = {
                'lat': suburb['latitude'],
                'lon': suburb['longitude']
            }
    
    try:
        with open(GEOCODE_CACHE_FILE, 'w', encoding='utf-8') as f:
            json.dump(geocode_cache, f, indent=4)
        print(f"Successfully created geocode cache with {len(geocode_cache)} entries")
        return True
    except Exception as e:
        print(f"Error creating geocode cache: {e}")
        return False

def main():
    print("=== Australian Postcodes Downloader ===")
    
    # Download postcodes data
    if download_postcodes():
        # Extract Victorian postcodes
        vic_suburbs = extract_vic_postcodes()
        
        if vic_suburbs:
            # Create geocode cache
            create_geocode_cache(vic_suburbs)
    
    print("\nDownload complete. You can now run the comprehensive scraper:")
    print("python comprehensive_scraper.py")

if __name__ == "__main__":
    main()