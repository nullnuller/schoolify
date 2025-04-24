# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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