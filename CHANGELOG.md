# Changelog

## [0.5.0] - 2024-07-30
### Added
- Implemented geocoding functionality in `add_geocodes.py`.
  - Uses a primary lookup based on Australian postcode data (`au_postcodes.csv`).
  - Falls back to using the Nominatim geocoding service for addresses not found in the primary lookup.
  - Includes rate limiting for Nominatim to respect usage policies.
  - Saves schools that failed geocoding to `data/failed_geocoding.json`.
- Updated `README.md` to describe the new geocoding step in the data processing pipeline.

## [0.2.1] - 2024-07-28
### Fixed
- Corrected JavaScript errors in `script.js` preventing search and filter functionality from working.
- Removed duplicate helper functions (`extractTrendData`, `calculateStatistics`) in `script.js`.
- Updated `displayStatistics` function to correctly process data and display a pie chart for school type distribution.
- Removed non-functional trend display elements.

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.6.0] - 2024-07-30
### Added
- Ran comprehensive data scraper (`comprehensive_scraper.py`) to merge Better Education rankings with Victorian government school data.
- Executed geocoding script (`add_geocodes.py`) to add coordinates to school entries, saving results to `data/school_data_final.json` and failures to `data/failed_geocoding.json`.
- Ran database update script (`update_database.py`) to refresh frontend data sources (`school_data_final.json`, `geocode-db.js`).

### Fixed
- Noted an error during `update_database.py` execution: `Error updating geocode database: 'js\\geocode-db.js' and 'js\\geocode-db.js' are the same file`. This needs investigation in `update_database.py`.

## [0.4.0] - 2024-07-29
### Added
- Replaced the non-functional distance slider with a functional rank slider in `index.html` and `script.js`.
- Implemented filtering logic based on the selected maximum rank in `script.js`.
- Updated the initial state of the rank slider to default to the maximum rank found in the data.
- Researched free geocoding options (APIs/databases like Geoapify, geocode.maps.co, Nominatim) for future address-to-coordinate conversion.

## [0.3.0] - 2024-07-28
### Added
- Implemented table sorting functionality in `script.js` for Rank, School Name, Suburb, Type, VCE Score, and Distance.
- Added placeholder geocoding and distance calculation functions in `script.js`.
- Added 'Distance (km)' column to the school results table.
- Researched free geocoding APIs/databases (e.g., Geoapify, Google Geocoding API, geocode.maps.co) for converting addresses/suburbs to coordinates.

### Fixed
- Resolved various JavaScript errors and structural issues in `script.js` related to event listeners and initial data loading.

## [0.2.0] - 2024-07-27

### Changed
- Enhanced UI styling in `style.css` for a more modern look and feel.
- Updated `script.js` to ensure filtering applies to the school table, rank distribution chart, and statistics/type distribution chart.
- Refactored chart display logic in `script.js` to handle updates correctly and display rank/type distributions.

### Fixed
- Filtering now correctly updates all relevant sections of the dashboard, not just the table.

## [0.1.0] - 2024-07-26

### Added

### Changed

### Deprecated

### Removed

### Fixed

### Security

## [0.1.0] - 2024-07-26
### Added
- Implemented frontend filtering logic in `script.js` to filter schools by rank range, suburb, and type using data from `school_data_final.json`.
- Added filter input controls (rank range, suburb, type) to `index.html`.
- Added filtering options (rank range, suburb, type) to `search_schools.py`.
- Initial project setup.
- Created `TASKLIST.md` to track project tasks.
- Created `CHANGELOG.md`.
- Created `clean_data.py` script to normalize school names, determine types, and add suburb names.
- Generated intermediate files (`data/school_data_cleaned.json`, `data/school_data_typed.json`).
- Generated final processed data file `data/school_data_final.json`.