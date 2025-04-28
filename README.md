# Schoolify

This project aims to process and analyze school data from `data/school_data.json`.

## Data Processing

1.  **Data Cleaning (`clean_data.py`):** Normalizes school names, attempts to determine school type (Public, Catholic, Independent/Private), and maps postcodes to suburb names using an external CSV.
2.  **Geocoding (`add_geocodes.py`):** Adds latitude and longitude coordinates to schools. It primarily uses a lookup table generated from Australian postcode data. If a school's location isn't found in the lookup, it falls back to using the Nominatim geocoding service.
3.  **Manual Data Merging (`merge_manual_data.py`):** Merges manually collected or corrected school data with the automatically processed data.
4.  **Comprehensive Scraping (`comprehensive_scraper.py`):** (Details to be added)
5.  **Data Comparison (`data_comparison.py`):** Compares the processed data against official sources and identifies discrepancies or missing schools.

## Features (Planned)

- Data cleaning and normalization
- Search, filter, and sort capabilities
- Data visualization

## Getting Started

(Instructions will be added later)

## Contributing

(Contribution guidelines will be added later)

## License

(License information will be added later)