# Victorian Schools and Suburbs Data Comparison

This directory contains files related to comparing and updating the Schoolify application's database with official Victorian school and suburb data.

## Purpose

The purpose of this data comparison is to ensure that the Schoolify application has complete coverage of:

1. All Victorian high schools (not just the top-ranked ones)
2. All Victorian suburbs with their coordinates

This ensures that the application's geocoding service and school search functionality work correctly for all possible locations in Victoria.

## Data Sources

### Official Data Sources

1. **Victorian Schools Data**: Downloaded from the Victorian Government Data Directory
   - Source: [School Locations 2023](https://discover.data.vic.gov.au/dataset/school-locations-2023)
   - Contains all registered schools in Victoria including government, Catholic, and independent schools

2. **Australian Postcodes Data**: Downloaded from GitHub repository
   - Source: [Australian Postcode Data](https://github.com/Elkfox/Australian-Postcode-Data)
   - Contains all Australian postcodes with coordinates, filtered for Victoria

### Existing Application Data

1. **School Data**: Located in `data/school_data_final.json`
   - Contains information about schools including names, suburbs, rankings, and coordinates

2. **Suburb Data**: Located in `js/geocode-db.js`
   - Contains a comprehensive database of Victorian suburbs with their coordinates

## Files in this Directory

After running the data comparison script, the following files will be generated:

- `vic_schools_2023.csv`: The downloaded official Victorian schools data
- `aus_postcodes.csv`: The downloaded Australian postcodes data
- `missing_schools.json`: Schools found in the official data but missing from our database
- `missing_suburbs.json`: Suburbs found in the official data but missing from our database
- `update_database.py`: A script to update our database with the missing data

## How to Use

1. Run the data comparison script from the project root:
   ```
   python data_comparison.py
   ```

2. Review the generated files in the `data/downloads` directory to see what data is missing

3. If you want to update the database with the missing data, run:
   ```
   python data/downloads/update_database.py
   ```

4. After updating the database, run the geocoding script to add coordinates to the new schools:
   ```
   python add_geocodes.py
   ```

## Notes

- The data comparison script will download approximately 1-2MB of data from official sources
- The update script will modify `data/school_data_final.json` and `js/geocode-db.js`
- New schools will be assigned ranks after the highest existing rank
- Missing suburbs will be added to the geocode database with their official coordinates