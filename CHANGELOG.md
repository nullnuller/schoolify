# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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