#!/usr/bin/env python3
"""
Update School Rankings Script

This script integrates ranking data from processed_rankings.csv into the school_data_final.json file.
It updates each school with its rank, weighted_score, and rank_change information.
Provides detailed logging for step-by-step verification.
"""

import json
import csv
import os
import sys
from datetime import datetime
import shutil
import argparse # New import
from thefuzz import fuzz # New import
import pandas as pd # New import for dry run CSV

# File paths
RANKINGS_FILE = os.path.join('data', 'processed_rankings.csv')
SCHOOL_DATA_FILE = os.path.join('data', 'school_data_final.json')
BACKUP_DIR = os.path.join('data', 'backups')
FUZZY_MATCH_REVIEW_FILE = os.path.join('data', 'fuzzy_match_review.csv') # New constant

def create_backup(file_path):
    """Create a backup of the specified file"""
    if not os.path.exists(file_path):
        print(f"Error: File {file_path} does not exist.")
        # Allow script to continue if file doesn't exist yet (e.g. first run)
        # but log that no backup was made.
        print(f"Info: Backup not created as source file {file_path} does not exist.")
        return True # Or False if backup is critical before proceeding
    
    # Create backup directory if it doesn't exist
    if not os.path.exists(BACKUP_DIR):
        try:
            os.makedirs(BACKUP_DIR)
            print(f"Created backup directory: {BACKUP_DIR}")
        except OSError as e:
            print(f"Error creating backup directory {BACKUP_DIR}: {e}")
            return False # Cannot proceed without backup dir
    
    # Generate backup filename with timestamp
    timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
    backup_filename = f"{os.path.basename(file_path)}.{timestamp}.bak"
    backup_path = os.path.join(BACKUP_DIR, backup_filename)
    
    # Copy file to backup
    try:
        # Ensure source file is read correctly before writing backup
        # This was causing issues if src_file was opened in 'r' and then backup_file in 'w' to same content
        shutil.copy2(file_path, backup_path)
        print(f"Backup created: {backup_path}")
        return True
    except Exception as e:
        print(f"Error creating backup of {file_path}: {e}")
        return False

def normalize_school_name(name):
    """
    Standardize school names for consistent matching.
    This should be consistent with the function used in rank_schools.py.
    """
    if name is None or not isinstance(name, str): # pd.isna equivalent for strings
        return ""
    name = str(name).strip().lower()
    # Add more specific cleaning rules if needed (e.g., removing 'the', 'college', etc. for matching)
    name = name.replace('.', '') \
               .replace(',', '') \
               .replace(' secondary college', ' sc') \
               .replace(' senior secondary college', ' ssc') \
               .replace(' p-12 college', ' p-12') \
               .replace(' grammar school', ' grammar') \
               .replace(' girls college', ' girls c') \
               .replace(' boys college', ' boys c') \
               .replace(' college', ' c') # General college replacement
    return name

def safe_float(value_str):
    """Safely convert a string to a float, returning None on failure or for empty/None input."""
    if value_str is None:
        return None
    value_str = str(value_str).strip()
    if not value_str:
        return None
    try:
        return float(value_str)
    except ValueError:
        return None # Or log a warning if specific error handling for bad data is needed

def load_rankings():
    """Load ranking data from CSV file using Standardized_School_Name as the key."""
    rankings = {}  # Key: Standardized_School_Name from CSV, Value: {year: data}
    latest_year_rankings = {}  # Key: Standardized_School_Name from CSV, Value: latest_year
    
    if not os.path.exists(RANKINGS_FILE):
        print(f"Error: Rankings file not found at {RANKINGS_FILE}")
        print("Please ensure 'rank_schools.py' has been run to generate this file.")
        return {}, {}
        
    try:
        with open(RANKINGS_FILE, 'r', encoding='utf-8') as csvfile:
            reader = csv.DictReader(csvfile)
            if 'Standardized_School_Name' not in reader.fieldnames:
                print(f"Error: 'Standardized_School_Name' column not found in {RANKINGS_FILE}.")
                print("Please ensure 'rank_schools.py' has been run and the CSV is correctly formatted with this column.")
                return {}, {}

            for row_num, row in enumerate(reader):
                standardized_key_from_csv = row.get('Standardized_School_Name', '').strip()
                original_csv_school_name = row.get('School', 'N/A') # For reference

                if not standardized_key_from_csv:
                    print(f"Warning: Row {row_num + 2} in {RANKINGS_FILE} has empty 'Standardized_School_Name'. Original CSV name: '{original_csv_school_name}'. Skipping this row.")
                    continue
                
                try:
                    year_str = row.get('Year')
                    rank_str = row.get('Rank')
                    weighted_score_str = row.get('Weighted_Score')
                    rank_change_str = row.get('Rank_Change')

                    if not year_str:
                        print(f"Warning: Row {row_num + 2} (School: '{standardized_key_from_csv}') in {RANKINGS_FILE} is missing 'Year'. Skipping this entry.")
                        continue
                    year = int(year_str)
                    
                    current_rank_data = {
                        'rank': int(rank_str) if rank_str and rank_str.isdigit() else None,
                        'weighted_score': safe_float(weighted_score_str),
                        'rank_change': safe_float(rank_change_str),
                        'original_csv_school_name': original_csv_school_name,
                        # Add VCE metrics
                        'Median_VCE_Score': safe_float(row.get('Median_VCE_Score')),
                        'Pct_Scores_40_Plus': safe_float(row.get('Pct_Scores_40_Plus')),
                        'Completion_Rate': safe_float(row.get('Completion_Rate')),
                        'Tertiary_Application_Rate': safe_float(row.get('Tertiary_Application_Rate'))
                    }
                    
                    if standardized_key_from_csv not in rankings:
                        rankings[standardized_key_from_csv] = {}
                    
                    rankings[standardized_key_from_csv][year] = current_rank_data
                    
                    if standardized_key_from_csv not in latest_year_rankings or year > latest_year_rankings[standardized_key_from_csv]:
                        latest_year_rankings[standardized_key_from_csv] = year
                except ValueError as ve:
                    print(f"Warning: Row {row_num + 2} in {RANKINGS_FILE} for school '{standardized_key_from_csv}' (Original: '{original_csv_school_name}') has a data conversion issue: {ve}. Data: {row}. Skipping this year's entry for the school.")
                except Exception as e_row:
                    print(f"Warning: Unexpected error processing row {row_num + 2} in {RANKINGS_FILE} for school '{standardized_key_from_csv}': {e_row}. Skipping this year's entry.")

        print(f"Loaded ranking data for {len(rankings)} unique standardized school names from {RANKINGS_FILE}")
        if not rankings:
            print(f"Warning: No ranking data was successfully loaded from {RANKINGS_FILE}. Please check the file content and format.")
        return rankings, latest_year_rankings
    except FileNotFoundError:
        print(f"Critical Error: Rankings file disappeared during read operation at {RANKINGS_FILE}") # Should be caught by os.path.exists
        return {}, {}
    except Exception as e:
        print(f"Critical Error loading rankings from {RANKINGS_FILE}: {e}")
        return {}, {}

def update_school_data(dry_run=False, fuzzy_threshold=88): # Modified signature
    """Update school data with ranking information, with detailed logging and fuzzy matching."""
    print("\n--- Step 1: Loading Data ---")
    rankings, latest_year_rankings = load_rankings()
    if not rankings:
        print("Halting update due to issues loading ranking data.")
        return False

    try:
        if not os.path.exists(SCHOOL_DATA_FILE):
            print(f"Error: School data file not found at {SCHOOL_DATA_FILE}. Cannot proceed.")
            return False
        with open(SCHOOL_DATA_FILE, 'r', encoding='utf-8') as jsonfile:
            school_data = json.load(jsonfile)
    except json.JSONDecodeError as e:
        print(f"Error decoding JSON from {SCHOOL_DATA_FILE}: {e}")
        return False
    except Exception as e:
        print(f"Error loading school data from {SCHOOL_DATA_FILE}: {e}")
        return False

    if 'schools' not in school_data or not isinstance(school_data.get('schools'), list):
        print(f"Invalid school data format in {SCHOOL_DATA_FILE}. 'schools' key not found or is not a list.")
        return False

    db_schools_list = school_data['schools']
    print(f"Loaded {len(db_schools_list)} schools from {SCHOOL_DATA_FILE}")

    if not dry_run:
        print("\n--- Step 2: Creating Backup ---")
        if not create_backup(SCHOOL_DATA_FILE):
            print("Failed to create backup. Halting update to prevent data loss.")
            return False
    else:
        print("\n--- Step 2: Skipping Backup (Dry Run Mode) ---")

    print(f"\n--- Step 3: Updating School Data with Rankings (Fuzzy Threshold: {fuzzy_threshold}) ---")
    updated_exact_count = 0
    updated_fuzzy_count = 0
    not_found_list = []
    fuzzy_matches_for_review = [] # For dry run

    # Prepare a list of all standardized names from the rankings CSV for fuzzy matching
    all_ranking_csv_names = list(rankings.keys())

    print(f"Processing {len(db_schools_list)} schools from the database ({SCHOOL_DATA_FILE})...")
    for i, school_entry in enumerate(db_schools_list):
        school_name_original = school_entry.get('name', 'N/A')
        school_id = school_entry.get('id', 'N/A')

        normalized_db_name_for_match = normalize_school_name(school_name_original)

        print(f"\nProcessing school {i+1}/{len(db_schools_list)}: '{school_name_original}' (ID: {school_id})")
        print(f"  Normalized name from database for matching: '{normalized_db_name_for_match}'")

        if not normalized_db_name_for_match:
            print(f"  Skipping school '{school_name_original}' due to empty normalized name after processing.")
            not_found_list.append(f"{school_name_original} (ID: {school_id}) - Skipped (empty normalized name)")
            continue

        match_found_type = None # None, 'exact', 'fuzzy'
        
        # Attempt Exact Match
        if normalized_db_name_for_match in rankings and normalized_db_name_for_match in latest_year_rankings:
            latest_year = latest_year_rankings[normalized_db_name_for_match]
            latest_ranking_data = rankings[normalized_db_name_for_match][latest_year]
            original_csv_name = latest_ranking_data.get('original_csv_school_name', 'N/A')
            
            print(f"  SUCCESS: Exact match found for '{normalized_db_name_for_match}' (Original CSV name: '{original_csv_name}').")
            if not dry_run:
                print(f"    Applying Ranking Data (Year {latest_year}): Rank={latest_ranking_data.get('rank')}, Score={latest_ranking_data.get('weighted_score')}, Change={latest_ranking_data.get('rank_change')}")
                school_entry['rank'] = latest_ranking_data.get('rank')
                school_entry['weighted_score'] = latest_ranking_data.get('weighted_score')
                school_entry['rank_change'] = latest_ranking_data.get('rank_change')
                school_entry['rank_year'] = latest_year
                school_entry['Median_VCE_Score'] = latest_ranking_data.get('Median_VCE_Score')
                school_entry['Pct_Scores_40_Plus'] = latest_ranking_data.get('Pct_Scores_40_Plus')
                school_entry['Completion_Rate'] = latest_ranking_data.get('Completion_Rate')
                school_entry['Tertiary_Application_Rate'] = latest_ranking_data.get('Tertiary_Application_Rate')
            updated_exact_count += 1
            match_found_type = 'exact'
        else:
            # Attempt Fuzzy Match
            print(f"  INFO: No exact match for '{normalized_db_name_for_match}'. Attempting fuzzy matching...")
            
            potential_matches = []
            for csv_name_key in all_ranking_csv_names:
                # Using token_sort_ratio as it's generally good for names that might have words reordered
                score = fuzz.token_sort_ratio(normalized_db_name_for_match, csv_name_key)
                if score >= fuzzy_threshold:
                    potential_matches.append({'csv_name': csv_name_key, 'score': score})
            
            potential_matches.sort(key=lambda x: x['score'], reverse=True)

            if dry_run:
                review_entry = {
                    'Original_DB_Name': school_name_original,
                    'Normalized_DB_Name': normalized_db_name_for_match,
                    'Exact_Match_Found': 'Yes' if (normalized_db_name_for_match in rankings) else 'No'
                }
                if potential_matches:
                    print(f"    Dry Run: Found {len(potential_matches)} potential fuzzy match(es) >= {fuzzy_threshold}:")
                    for k, pm in enumerate(potential_matches[:3]): # Log top 3
                        print(f"      {k+1}. '{pm['csv_name']}' (Score: {pm['score']})")
                        review_entry[f'Match_{k+1}_CSV_Name'] = pm['csv_name']
                        review_entry[f'Match_{k+1}_Score'] = pm['score']
                else:
                    print(f"    Dry Run: No fuzzy matches found >= {fuzzy_threshold}.")
                fuzzy_matches_for_review.append(review_entry)

            if potential_matches:
                best_match = potential_matches[0]
                # Basic check: if top score is good and there isn't another one with the exact same top score (simple ambiguity check)
                # More sophisticated ambiguity check might be needed (e.g. significant gap to next score)
                is_best_match_clear = True
                if len(potential_matches) > 1 and potential_matches[1]['score'] == best_match['score']:
                    is_best_match_clear = False # Ambiguous if multiple have the same top score
                    print(f"    WARNING: Ambiguous fuzzy match for '{normalized_db_name_for_match}'. Top score {best_match['score']} shared by multiple CSV names. Example: '{best_match['csv_name']}', '{potential_matches[1]['csv_name']}'.")

                if is_best_match_clear:
                    print(f"    POTENTIAL FUZZY MATCH: '{best_match['csv_name']}' (Score: {best_match['score']}) for DB name '{normalized_db_name_for_match}'.")
                    if not dry_run:
                        matched_csv_name_key = best_match['csv_name']
                        if matched_csv_name_key in latest_year_rankings:
                            latest_year = latest_year_rankings[matched_csv_name_key]
                            latest_ranking_data = rankings[matched_csv_name_key][latest_year]
                            original_csv_name_fuzzy = latest_ranking_data.get('original_csv_school_name', 'N/A')

                            print(f"      Applying FUZZY MATCH Ranking Data (Original CSV: '{original_csv_name_fuzzy}', Year {latest_year}): Rank={latest_ranking_data.get('rank')}, Score={latest_ranking_data.get('weighted_score')})")
                            school_entry['rank'] = latest_ranking_data.get('rank')
                            school_entry['weighted_score'] = latest_ranking_data.get('weighted_score')
                            school_entry['rank_change'] = latest_ranking_data.get('rank_change')
                            school_entry['rank_year'] = latest_year
                            school_entry['Median_VCE_Score'] = latest_ranking_data.get('Median_VCE_Score')
                            school_entry['Pct_Scores_40_Plus'] = latest_ranking_data.get('Pct_Scores_40_Plus')
                            school_entry['Completion_Rate'] = latest_ranking_data.get('Completion_Rate')
                            school_entry['Tertiary_Application_Rate'] = latest_ranking_data.get('Tertiary_Application_Rate')
                            school_entry['fuzzy_match_info'] = f"Matched on '{matched_csv_name_key}' (Score: {best_match['score']})" # Add info about fuzzy match
                            updated_fuzzy_count += 1
                            match_found_type = 'fuzzy'
                        else:
                            print(f"    ERROR: Fuzzy matched name '{matched_csv_name_key}' not in latest_year_rankings. This is unexpected.")
                            not_found_list.append(f"{school_name_original} (ID: {school_id}, Normalized: {normalized_db_name_for_match}) - Fuzzy match error")
                    elif dry_run: # Already handled above for dry_run, this is just for clarity
                        pass # fuzzy_matches_for_review already populated
                elif not dry_run : # Ambiguous match, not applying in finalize mode
                    print(f"    SKIPPING ambiguous fuzzy match for '{normalized_db_name_for_match}' in finalize mode.")
                    not_found_list.append(f"{school_name_original} (ID: {school_id}, Normalized: {normalized_db_name_for_match}) - Ambiguous fuzzy match")
            
            else: # No potential fuzzy matches above threshold
                if not dry_run: # Only add to not_found_list if not dry_run (dry_run handles its own logging)
                    print(f"    No fuzzy matches found >= {fuzzy_threshold} for '{normalized_db_name_for_match}'.")
                    not_found_list.append(f"{school_name_original} (ID: {school_id}, Normalized: {normalized_db_name_for_match})")

        if match_found_type is None and not dry_run: # If no exact or applicable fuzzy match in finalize mode
             if normalized_db_name_for_match in rankings and normalized_db_name_for_match not in latest_year_rankings:
                 print(f"    WARNING: School name '{normalized_db_name_for_match}' exists in rankings dict but has no 'latest_year_rankings' entry. This indicates an internal logic issue or data problem in the CSV for this school.")
                 # This case should ideally not happen if load_rankings is robust.
                 # Add to not_found_list if it wasn't already added by fuzzy logic.
                 if not any(normalized_db_name_for_match in item for item in not_found_list):
                    not_found_list.append(f"{school_name_original} (ID: {school_id}, Normalized: {normalized_db_name_for_match}) - Ranking data integrity issue")


    if dry_run:
        print("\n--- Step 4: Generating Fuzzy Match Review CSV (Dry Run) ---")
        if fuzzy_matches_for_review:
            review_df = pd.DataFrame(fuzzy_matches_for_review)
            # Define column order for better readability
            cols_order = ['Original_DB_Name', 'Normalized_DB_Name', 'Exact_Match_Found']
            for i in range(1, 4): # Match_1, Match_2, Match_3
                if f'Match_{i}_CSV_Name' in review_df.columns:
                    cols_order.append(f'Match_{i}_CSV_Name')
                    cols_order.append(f'Match_{i}_Score')
            
            # Filter review_df.columns to only include existing columns from cols_order
            final_cols = [col for col in cols_order if col in review_df.columns]
            review_df = review_df[final_cols]

            try:
                review_df.to_csv(FUZZY_MATCH_REVIEW_FILE, index=False, encoding='utf-8')
                print(f"Fuzzy match review data saved to {FUZZY_MATCH_REVIEW_FILE}")
                print("\nReview this CSV file. It contains original names, normalized names, and top 3 potential fuzzy matches from the rankings data for schools that weren't exact matches.")
            except Exception as e:
                print(f"Error saving fuzzy match review CSV: {e}")
        else:
            print("No data for fuzzy match review (either all exact matches or no fuzzy matches above threshold).")
    else: # Finalize mode
        print("\n--- Step 4: Saving Updated Data ---")
        try:
            with open(SCHOOL_DATA_FILE, 'w', encoding='utf-8') as jsonfile:
                json.dump(school_data, jsonfile, indent=4)
            print(f"Successfully saved updated data to {SCHOOL_DATA_FILE}")
        except Exception as e:
            print(f"Error saving updated school data to {SCHOOL_DATA_FILE}: {e}")
            return False

    print("\n--- Summary of Update ---")
    print(f"Total schools processed from {SCHOOL_DATA_FILE}: {len(db_schools_list)}")
    print(f"Schools updated with EXACT ranking match: {updated_exact_count}")
    if not dry_run:
        print(f"Schools updated with FUZZY ranking match (threshold {fuzzy_threshold}): {updated_fuzzy_count}")
        print(f"Schools for which NO match (exact or fuzzy) was applied: {len(not_found_list)}")
        if not_found_list:
            print("\nSchools without an applied match (up to 20 shown):")
            for idx, name_info in enumerate(not_found_list[:20]):
                print(f"  - {name_info}")
            if len(not_found_list) > 20:
                print(f"  ...and {len(not_found_list) - 20} more.")
            print("\nFor unmatched schools, verify:")
            print("  1. The school name in 'data/school_data_final.json'.")
            print("  2. The 'School' and 'Standardized_School_Name' columns in 'data/processed_rankings.csv'.")
            print("  3. The normalization logic and consider adjusting the --threshold for fuzzy matching.")
    else: # Dry run summary
        print(f"Dry run complete. {len(fuzzy_matches_for_review)} entries written to {FUZZY_MATCH_REVIEW_FILE} for review.")
        print(f"Run without --dry-run to apply changes (default threshold {fuzzy_threshold}, or use --threshold XXX).")

    return True

def main():
    parser = argparse.ArgumentParser(description="Update school_data_final.json with rankings from processed_rankings.csv, including fuzzy matching.")
    parser.add_argument('--dry-run', action='store_true',
                        help="Run in dry-run mode. Generates a CSV for reviewing potential fuzzy matches without modifying school_data_final.json.")
    parser.add_argument('--threshold', type=int, default=88,
                        help="Similarity threshold (0-100) for fuzzy matching. Default is 88.")

    args = parser.parse_args() # Ensure this variable is 'args'

    if args.threshold < 0 or args.threshold > 100: # Ensure this uses 'args'
        print("Error: Threshold must be between 0 and 100.")
        sys.exit(1)

    print("Starting school data update process...")
    if args.dry_run: # Ensure this uses 'args' - This was the error line
        print("Mode: DRY RUN (No changes will be saved to school_data_final.json)")
    else:
        print("Mode: FINALIZE (Changes WILL be saved to school_data_final.json)")
    
    success = update_school_data(dry_run=args.dry_run, fuzzy_threshold=args.threshold) # Ensure this uses 'args'

    if success:
        print("\nUpdate process completed.")
    else:
        print("\nUpdate process encountered errors.")

if __name__ == "__main__":
    main()