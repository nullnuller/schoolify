#!/usr/bin/env python3

import json
import csv
import os
import datetime
import shutil

# File paths
SCHOOL_DATA_PATH = 'data/school_data_final.json'
RANKINGS_PATH = 'data/processed_rankings.csv'
BACKUP_DIR = 'data/backups'

# Create backup of the original file
def create_backup(file_path):
    # Ensure backup directory exists
    if not os.path.exists(BACKUP_DIR):
        os.makedirs(BACKUP_DIR)
    
    # Create backup filename with timestamp
    timestamp = datetime.datetime.now().strftime('%Y%m%d_%H%M%S')
    backup_filename = f"{os.path.basename(file_path)}.{timestamp}.bak"
    backup_path = os.path.join(BACKUP_DIR, backup_filename)
    
    # Copy the file
    shutil.copy2(file_path, backup_path)
    print(f"Created backup at {backup_path}")

# Load the school data JSON file
def load_school_data():
    with open(SCHOOL_DATA_PATH, 'r', encoding='utf-8') as f:
        return json.load(f)

# Load the rankings CSV file
def load_rankings():
    rankings = {}
    with open(RANKINGS_PATH, 'r', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        for row in reader:
            # Use the standardized school name as the key
            # Get the most recent year's data for each school
            school_name = row['Standardized_School_Name']
            year = int(row['Year'])
            
            if school_name not in rankings or year > rankings[school_name]['year']:
                rankings[school_name] = {
                    'rank': int(row['Rank']),
                    'year': year,
                    'weighted_score': float(row['Weighted_Score']),
                    'rank_change': float(row['Rank_Change']) if row['Rank_Change'] else 0.0,
                    'original_name': row['School']
                }
    return rankings

# Update school data with new rankings
def update_rankings(school_data, rankings):
    updated_count = 0
    not_found_count = 0
    not_found_schools = []
    
    for school in school_data['schools']:
        # Skip schools that don't have a name
        if 'name' not in school:
            continue
        
        # Store the original full name
        full_name = school['name']
        
        # Create a standardized version for matching
        # This removes campus info for matching purposes only
        matching_name = full_name.lower()
        # Remove campus info for matching only (not for storage)
        simplified_name = re.sub(r'\s*[-–—]\s*.*$|\s*\(.*\)|\s*,.*$', '', matching_name)
        
        # Try to find a match in the rankings
        if matching_name in rankings:
            # Update using full match
            school['rank'] = rankings[matching_name]['rank']
            school['weighted_score'] = rankings[matching_name]['weighted_score']
            school['rank_change'] = rankings[matching_name]['rank_change']
            school['rank_year'] = rankings[matching_name]['year']
            updated_count += 1
        elif simplified_name in rankings:
            # Update using simplified match
            school['rank'] = rankings[simplified_name]['rank']
            school['weighted_score'] = rankings[simplified_name]['weighted_score']
            school['rank_change'] = rankings[simplified_name]['rank_change']
            school['rank_year'] = rankings[simplified_name]['year']
            updated_count += 1
        else:
            # Try partial matching
            matched = False
            for ranking_name in rankings:
                if matching_name in ranking_name or ranking_name in matching_name or simplified_name in ranking_name or ranking_name in simplified_name:
                    school['rank'] = rankings[ranking_name]['rank']
                    school['weighted_score'] = rankings[ranking_name]['weighted_score']
                    school['rank_change'] = rankings[ranking_name]['rank_change']
                    school['rank_year'] = rankings[ranking_name]['year']
                    updated_count += 1
                    matched = True
                    break
            
            if not matched and school.get('level') == 'Secondary':
                not_found_count += 1
                not_found_schools.append(full_name)
    
    print(f"Updated {updated_count} schools with new rankings")
    print(f"Could not find rankings for {not_found_count} secondary schools")
    
    if not_found_schools:
        print("\nSecondary schools without rankings:")
        for name in not_found_schools[:10]:  # Show first 10 only
            print(f"- {name}")
        if len(not_found_schools) > 10:
            print(f"...and {len(not_found_schools) - 10} more")
    
    return school_data

# Save the updated school data
def save_school_data(school_data):
    with open(SCHOOL_DATA_PATH, 'w', encoding='utf-8') as f:
        json.dump(school_data, f, indent=4)
    print(f"Saved updated data to {SCHOOL_DATA_PATH}")

# Main function
def main():
    print("Starting ranking update process...")
    
    # Create backup
    create_backup(SCHOOL_DATA_PATH)
    
    # Load data
    school_data = load_school_data()
    rankings = load_rankings()
    
    print(f"Loaded {len(school_data['schools'])} schools and {len(rankings)} rankings")
    
    # Update rankings
    updated_data = update_rankings(school_data, rankings)
    
    # Save updated data
    save_school_data(updated_data)
    
    print("Ranking update completed successfully!")

if __name__ == "__main__":
    main()