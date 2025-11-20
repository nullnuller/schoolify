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
- [x] Add school level filter (UI and logic)
- [x] Develop sorting options (by Rank, Name, Suburb, Type, Score, Distance)
- [x] Implement data visualization (basic charts for rank/type distribution)
- [x] Research geocoding options (API/database) for obtaining Lat/Lon (e.g., Geoapify, geocode.maps.co, Nominatim)
- [x] **Decision:** Choose a geocoding service (e.g., Geoapify, geocode.maps.co) - *Chose Nominatim via `add_geocodes.py`*
- [x] **Implementation:** Integrate the chosen geocoding service into data processing (likely `clean_data.py` or a new script) to add Lat/Lon to `school_data_final.json` - *Implemented in `add_geocodes.py`*
- [x] Implement distance calculation (e.g., Haversine formula) in `script.js` using geocoded data
- [x] Fully integrate VCAA achievement data (median scores) into main dataset and frontend display
- [x] Implement distance filtering based on UI slider (`js/data.js` & `js/events.js`)
- [x] Add distance display to results table (and ensure it's calculated and shown correctly)
- [ ] Implement interactive map view (e.g., using Leaflet) to display school locations
- [x] Implement side-by-side school comparison feature
- [x] Develop a unified ranking system (`rank_schools.py`) based on combined academic metrics.

- [ ] Integrate `processed_rankings.csv` into the main application/visualization.
- [ ] Refine weighting, normalization, and school name standardization in `rank_schools.py` based on feedback or further analysis.

## Bug Fixes

- [x] Ensure distance column shows calculated values, not 'undefined km'.
- [x] Ensure rank and distance sliders display their current values.
- [x] Ensure Max Distance filter uses 50km and is reflected in UI.
- [x] Use comprehensive dataset (`school_data_final.json`) for all Victorian high schools and ranking info.
- [x] Refine rank filter to include unranked schools when slider is at max.
- [ ] Investigate and fix `update_database.py` self-copy error (Noted in CHANGELOG 0.6.0)

## UI/UX Improvements

- [x] Enhance visual appearance with updated CSS
- [x] Improve layout and responsiveness
- [ ] Refine UI elements for clarity and ease of use

## Documentation & Maintenance

- [x] Update `README.md` with comprehensive project details, setup, and usage instructions
- [x] Maintain `CHANGELOG.md` with significant changes
- [ ] Add further comments to code for clarity
- [ ] Consider adding unit/integration tests