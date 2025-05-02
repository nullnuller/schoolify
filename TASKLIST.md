# Project Task List

This file tracks the tasks for the Schoolify project.

## Initial Setup

- [x] Initialize project structure
- [x] Create `TASKLIST.md`
- [x] Create `CHANGELOG.md`
- [x] Create `README.md`

## Data Processing

- [x] Analyze `school_data.json`
- [x] Clean and normalize school names
- [x] Identify and populate school types (e.g., Public, Private, Catholic)
- [x] Add suburb names based on postcodes

## Feature Development

- [x] Develop search functionality (by name, rank, suburb, type)
- [x] Develop filtering options (UI and basic logic)
- [x] Implement rank slider filter (UI and logic)
- [x] Implement filtering updates for table, charts, and stats
- [x] Develop sorting options (by Rank, Name, Suburb, Type, Score, Distance)
- [x] Implement data visualization (basic charts for rank/type distribution)
- [x] Research geocoding options (API/database) for obtaining Lat/Lon (e.g., Geoapify, geocode.maps.co, Nominatim)
- [ ] **Decision:** Choose a geocoding service (e.g., Geoapify, geocode.maps.co)
- [ ] **Implementation:** Integrate the chosen geocoding service into data processing (likely `clean_data.py` or a new script) to add Lat/Lon to `school_data_final.json`
- [ ] Implement distance calculation (e.g., Haversine formula) in `script.js` using geocoded data
- [ ] Integrate VCAA achievement data into main dataset and analysis (Initial integration in `data_comparison.py` done)
- [ ] Add distance display and filtering options to the UI
- [ ] Integrate map view (requires Lat/Lon and potentially API key)

## Bug Fixes

- [ ] Fix `update_database.py` self-copy error (Noted in CHANGELOG 0.6.0)

## UI/UX Improvements

- [x] Enhance visual appearance with updated CSS
- [x] Improve layout and responsiveness

## Documentation & Maintenance

- [ ] Update `README.md` with project details and usage instructions
- [x] Maintain `CHANGELOG.md` with significant changes
- [ ] Add comments to code
- [ ] Write unit tests