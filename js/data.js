// Data fetching and processing functions
import { geocodeLocation } from './geocoding-service.js';
import { calculateDistance, getRandomColor } from './utils.js';
import { NEARBY_RADIUS_KM, MIN_SCHOOLS_FOR_VCE_RANKING } from './config.js';
import * as DOM from './dom.js';
import * as UI from './ui.js';

// Store the full dataset globally within this module
let fullSchoolData = [];
let currentDisplayedData = [];
let locationSearchResults = []; // Stores raw results from the last location search
let sortColumn = 'rank'; // Default sort column
let sortDirection = 'asc'; // Default sort direction

const RANKING_METRICS_KEYS = [
    'Median_VCE_Score',
    'Pct_Scores_40_Plus',
    'Completion_Rate',
    'Tertiary_Application_Rate'
];

let originalSchoolMetrics = [];
let isFallbackRankingActive = false; // Module-level flag

export function getFullSchoolData() {
    return fullSchoolData;
}

export function getCurrentDisplayedData() {
    return currentDisplayedData;
}

export function setCurrentDisplayedData(data) {
    currentDisplayedData = data;
}

export function getLocationSearchResults() {
    return locationSearchResults;
}

export function setLocationSearchResults(data) {
    locationSearchResults = data;
}

export function getSortColumn() {
    return sortColumn;
}

export function setSortColumn(column) {
    sortColumn = column;
}

export function getSortDirection() {
    return sortDirection;
}

export function setSortDirection(direction) {
    sortDirection = direction;
}

export function getIsFallbackRankingActive() {
    return isFallbackRankingActive;
}

// Function to fetch all school data initially
export async function fetchInitialData() {
    try {
        console.log('[Data] Starting initial data fetch...');
        const response = await fetch('./data/school_data_final.json');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const jsonData = await response.json();
        const rawSchools = jsonData.schools || [];
        console.log('[Data] Raw school data loaded:', rawSchools.length, 'schools');

        originalSchoolMetrics = rawSchools.map(school => {
            const schoolCopy = { ...school };
            RANKING_METRICS_KEYS.forEach(key => {
                if (!(key in schoolCopy)) {
                    schoolCopy[key] = null;
                }
            });
            return schoolCopy;
        });

        if (originalSchoolMetrics.length > 0) {
            const metricCounts = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0 };
            let schoolsWithBothPrimaryVCE = 0;
            originalSchoolMetrics.forEach(school => {
                let availableMetrics = 0;
                RANKING_METRICS_KEYS.forEach(key => {
                    const value = school[key];
                    if (value !== null && value !== undefined && String(value).trim() !== "") {
                        availableMetrics++;
                    }
                });
                metricCounts[availableMetrics]++;
                const hasMedianVCE = school.Median_VCE_Score !== null && school.Median_VCE_Score !== undefined && String(school.Median_VCE_Score).trim() !== "";
                const hasPct40Plus = school.Pct_Scores_40_Plus !== null && school.Pct_Scores_40_Plus !== undefined && String(school.Pct_Scores_40_Plus).trim() !== "";
                if (hasMedianVCE && hasPct40Plus) {
                    schoolsWithBothPrimaryVCE++;
                }
            });
            console.log('[Data] Metric Availability Statistics (out of ' + originalSchoolMetrics.length + ' schools):');
            console.log(`  Schools with 0 ranking metrics: ${metricCounts[0]}`);
            console.log(`  Schools with 1 ranking metric:  ${metricCounts[1]}`);
            console.log(`  Schools with 2 ranking metrics: ${metricCounts[2]}`);
            console.log(`  Schools with 3 ranking metrics: ${metricCounts[3]}`);
            console.log(`  Schools with 4 ranking metrics: ${metricCounts[4]}`);
            console.log(`  Schools with both Median_VCE_Score AND Pct_Scores_40_Plus: ${schoolsWithBothPrimaryVCE}`);
        }

        const initialDefaultWeights = UI.DEFAULT_METRIC_WEIGHTS || { // Use UI's default weights
            'Median_VCE_Score': 40,
            'Pct_Scores_40_Plus': 40,
            'Completion_Rate': 10,
            'Tertiary_Application_Rate': 10
        };
        
        await recalculateRankingsWithCustomWeights(initialDefaultWeights);

        console.log('[Data] Initial school data processed and ranked:', fullSchoolData.length, 'schools');
        if (fullSchoolData.length > 0) {
            console.log('[Data] Sample school data (first school after initial ranking):', JSON.stringify(fullSchoolData[0]));
        } else {
            console.warn('[Data] No school data after initial processing and ranking.');
        }
        return true;
    } catch (error) {
        console.error('Error fetching initial school data:', error);
        return false;
    }
}

// Function to fetch results based on location (including geocoding)
export async function fetchAndDisplayResults(location) {
    console.log('[Data] Fetching results for location:', location);
    try {
        const coords = await geocodeLocation(location);
        if (!coords) {
            // alert('Could not find coordinates for the entered location. Please try a different suburb or postcode.');
            UI.displayError('Could not find coordinates for the entered location. Please try a different suburb or postcode.');
            return null;
        }
        UI.clearError(); // Clear any previous errors
        console.log(`[Data] Geocoded ${location} to:`, coords);

        const baseDataForDistanceCalc = fullSchoolData; // Use the globally ranked fullSchoolData

        const schoolsWithDistances = baseDataForDistanceCalc.map(school => {
            if (school.latitude != null && school.longitude != null && coords && coords.lat != null && coords.lon != null) {
                const distance = calculateDistance(coords.lat, coords.lon, school.latitude, school.longitude);
                return { ...school, distance: distance };
            } else {
                return { ...school, distance: Infinity };
            }
        });

        console.log(`[Data] Calculated distances for ${schoolsWithDistances.length} schools relative to ${location}.`);
        setLocationSearchResults(schoolsWithDistances);
        return schoolsWithDistances;

    } catch (error) {
        console.error('Error fetching or processing results for location:', error);
        UI.displayError('An error occurred while searching for schools near the location.');
        // alert('An error occurred while searching for schools near the location.');
        return null;
    }
}

// Function to filter data
export function filterData(schoolsToFilter, rankLimit, typeFilter, distanceLimit, levelFilter) {
    console.log(`[Data:filterData] Starting filter. Input schools: ${schoolsToFilter.length}. Rank <= ${rankLimit}, Type: ${typeFilter || 'All'}, Distance <= ${distanceLimit} km, Level: ${levelFilter || 'All'}`);
    let filtered = [...schoolsToFilter]; // Work on a copy

    // Apply rank filter
    if (rankLimit !== null) {
        const numericRankLimit = parseInt(rankLimit, 10);
        const maxSliderRank = DOM.rankSlider ? parseInt(DOM.rankSlider.max, 10) : numericRankLimit;

        filtered = filtered.filter(school => {
            if (getIsFallbackRankingActive()) {
                return true; // In fallback, rank slider doesn't apply numerically
            }
            if (school.rank && typeof school.rank === 'number') {
                return school.rank <= numericRankLimit;
            } else { // Non-numeric rank (e.g., "N/A (No VCE Data)")
                return numericRankLimit === maxSliderRank; // Include if slider is at max
            }
        });
        console.log(`[Data:filterData] After rank filter (Limit: ${rankLimit}, Fallback: ${getIsFallbackRankingActive()}): ${filtered.length} schools.`);
    }

    // Apply type filter
    if (typeFilter) {
        const lcTypeFilter = typeFilter.toLowerCase();
        filtered = filtered.filter(school => {
            if (school.type) {
                const lcSchoolType = school.type.toLowerCase();
                if (lcTypeFilter === "private") {
                    return lcSchoolType === "private" || lcSchoolType === "independent/private";
                }
                return lcSchoolType === lcTypeFilter;
            }
            return false;
        });
        console.log(`[Data:filterData] After type filter ('${typeFilter}'): ${filtered.length} schools.`);
    }

    // Apply level filter
    if (levelFilter) {
        const lcLevelFilter = levelFilter.toLowerCase();
        filtered = filtered.filter(school => {
            const originalSchoolLevel = school.level;
            if (originalSchoolLevel && typeof originalSchoolLevel === 'string') {
                const lcSchoolLevel = originalSchoolLevel.toLowerCase();
                if (lcLevelFilter === "combined") {
                    return lcSchoolLevel === "combined" || lcSchoolLevel === "other";
                }
                return lcSchoolLevel === lcLevelFilter;
            }
            return false;
        });
        console.log(`[Data:filterData] After level filter ('${levelFilter}'): ${filtered.length} schools.`);
    }

    // Apply distance filter
    if (distanceLimit !== null) {
        const numericDistanceLimit = parseFloat(distanceLimit);
        filtered = filtered.filter(school => {
            const schoolDistance = school.distance !== null && school.distance !== Infinity ? parseFloat(school.distance) : null;
            if (schoolDistance !== null) {
                return schoolDistance <= numericDistanceLimit;
            }
            // If distanceLimit is active, schools without a valid distance are typically excluded.
            // However, if distanceLimit is at max (e.g. 50km) and no location search was done,
            // this filter shouldn't remove schools that simply haven't had distance calculated.
            // This logic assumes distance is only relevant IF a location search was performed.
            // If no location search, distance is Infinity, so they'd be filtered out if distanceLimit is active.
            // This is generally correct: if user sets a distance limit, they expect results within that distance from *somewhere*.
            // If that "somewhere" isn't defined, then no school meets the criteria.
            return false;
        });
        console.log(`[Data:filterData] After distance filter (<= ${distanceLimit}km): ${filtered.length} schools.`);
    }

    console.log(`[Data:filterData] Filtering complete. ${filtered.length} schools remaining.`);
    return filtered;
}

// Function to extract trend data for charts
export function extractTrendData(schools) {
    console.log('[Data] Extracting trend data from', schools.length, 'schools');
    const trendData = {
        rankDistribution: {
            labels: ['1-100', '101-200', '201-300', '301-400', '401-500', '500+', 'N/A'],
            datasets: [{ label: 'Schools by Rank Range', data: [0, 0, 0, 0, 0, 0, 0], backgroundColor: ['#4a90e2', '#50e3c2', '#f5a623', '#f8e71c', '#bd10e0', '#9013fe', '#d3d3d3'] }]
        },
        typeDistribution: {
            labels: [],
            datasets: [{ label: 'Schools by Type', data: [], backgroundColor: [] }]
        }
    };

    schools.forEach(school => {
        const rank = school.rank;
        if (typeof rank === 'number') {
            if (rank <= 100) trendData.rankDistribution.datasets[0].data[0]++;
            else if (rank <= 200) trendData.rankDistribution.datasets[0].data[1]++;
            else if (rank <= 300) trendData.rankDistribution.datasets[0].data[2]++;
            else if (rank <= 400) trendData.rankDistribution.datasets[0].data[3]++;
            else if (rank <= 500) trendData.rankDistribution.datasets[0].data[4]++;
            else trendData.rankDistribution.datasets[0].data[5]++;
        } else { // Non-numeric rank (e.g., "N/A (Fallback)", "N/A (No VCE Data)")
            trendData.rankDistribution.datasets[0].data[6]++;
        }
    });

    const typeCount = {};
    schools.forEach(school => {
        const type = school.type || 'Unknown';
        typeCount[type] = (typeCount[type] || 0) + 1;
    });

    let colorIndex = 0;
    for (const type in typeCount) {
        trendData.typeDistribution.labels.push(type);
        trendData.typeDistribution.datasets[0].data.push(typeCount[type]);
        trendData.typeDistribution.datasets[0].backgroundColor.push(getRandomColor(colorIndex++));
    }

    console.log('[Data] Trend data extracted:', trendData);
    return trendData;
}

// Function to calculate statistics from school data
export function calculateStatistics(schools) {
    console.log('[Data] Calculating statistics for', schools.length, 'schools');
    const stats = {
        totalSchools: schools.length,
        averageRank: null,
        topSchool: null,
        typeBreakdown: {},
        averageDistance: null
    };

    let rankSum = 0;
    let rankCount = 0;
    let distanceSum = 0;
    let distanceCount = 0;
    let currentTopSchool = null;

    schools.forEach(school => {
        const type = school.type || 'Unknown';
        stats.typeBreakdown[type] = (stats.typeBreakdown[type] || 0) + 1;

        if (school.rank && typeof school.rank === 'number') {
            const rankNum = parseInt(school.rank, 10);
            rankSum += rankNum;
            rankCount++;
            if (!currentTopSchool || rankNum < parseInt(currentTopSchool.rank, 10)) {
                currentTopSchool = school;
            }
        }

        if (school.distance != null && school.distance !== Infinity) {
            distanceSum += parseFloat(school.distance);
            distanceCount++;
        }
    });

    stats.averageRank = rankCount > 0 ? Math.round(rankSum / rankCount) : null;
    stats.averageDistance = distanceCount > 0 ? (distanceSum / distanceCount).toFixed(1) : null;
    stats.topSchool = currentTopSchool;

    console.log('[Data] Statistics calculated:', stats);
    return stats;
}

// THE SOLE, ASYNC VERSION of recalculateRankingsWithCustomWeights
export async function recalculateRankingsWithCustomWeights(customWeights) {
    console.log('[Data] Recalculating rankings with custom weights:', customWeights);

    if (!originalSchoolMetrics || originalSchoolMetrics.length === 0) {
        console.warn('[Data] No original school metrics available to rank.');
        fullSchoolData = [];
        isFallbackRankingActive = true;
        console.warn('[Data] No data to rank. Fallback active (empty results).');
        return true; // Indicate fallback due to no data
    }

    const schoolsForVceRanking = [];
    const schoolsForAlphabeticalRank = []; // Schools that don't qualify for VCE ranking
    
    // Add debugging for specific schools
    const debugSchools = ['Sirius College'];
    
    originalSchoolMetrics.forEach(school => {
        const schoolCopy = JSON.parse(JSON.stringify(school)); // Deep copy
        // Check for presence of primary VCE metrics needed for CWAS
        const hasMedianVCE = schoolCopy.Median_VCE_Score !== null && schoolCopy.Median_VCE_Score !== undefined && String(schoolCopy.Median_VCE_Score).trim() !== "";
        const hasPct40Plus = schoolCopy.Pct_Scores_40_Plus !== null && schoolCopy.Pct_Scores_40_Plus !== undefined && String(schoolCopy.Pct_Scores_40_Plus).trim() !== "";

        // Debug specific schools
        if (debugSchools.includes(schoolCopy.name)) {
            console.log(`[Data] Debug for ${schoolCopy.name}:`, {
                hasMedianVCE,
                hasPct40Plus,
                Median_VCE_Score: schoolCopy.Median_VCE_Score,
                Pct_Scores_40_Plus: schoolCopy.Pct_Scores_40_Plus,
                Completion_Rate: schoolCopy.Completion_Rate,
                Tertiary_Application_Rate: schoolCopy.Tertiary_Application_Rate
            });
        }

        if (hasMedianVCE && hasPct40Plus) {
            schoolsForVceRanking.push(schoolCopy);
        } else {
            schoolsForAlphabeticalRank.push(schoolCopy);
        }
    });
    
    console.log(`[Data] VCE Data Check: ${schoolsForVceRanking.length} schools have both primary VCE metrics. ${schoolsForAlphabeticalRank.length} schools are missing one or both.`);

    // Determine if fallback ranking should be active globally
    // Fallback if too few schools for meaningful VCE ranking (e.g., less than 2)
    isFallbackRankingActive = schoolsForVceRanking.length < MIN_SCHOOLS_FOR_VCE_RANKING;

    if (isFallbackRankingActive) {
        console.warn(`[Data] Fallback ranking activated: Only ${schoolsForVceRanking.length} schools eligible for VCE ranking (minimum is ${MIN_SCHOOLS_FOR_VCE_RANKING}). All schools will be sorted alphabetically.`);
        // Combine all schools and sort alphabetically by name
        fullSchoolData = [...schoolsForVceRanking, ...schoolsForAlphabeticalRank];
        fullSchoolData.sort((a, b) => {
            // Check if school_name exists, fall back to name if not
            const nameA = a.school_name || a.name || '';
            const nameB = b.school_name || b.name || '';
            return nameA.localeCompare(nameB);
        });
        // Assign a non-numeric rank to indicate fallback
        fullSchoolData.forEach((school, index) => {
            school.rank = `N/A (Fallback)`; // Or just index + 1 if you want sequential numbers in fallback
            school.cwas = null;
            school.normalized_cwas = null;
        });
        console.log('[Data] Fallback ranking applied. Schools sorted alphabetically.');
        return true; // Indicate fallback was activated
    }

    // --- Proceed with VCE-based ranking for eligible schools ---
    console.log('[Data] Proceeding with VCE-based ranking for eligible schools.');
    const rankedVceSchools = schoolsForVceRanking.map(school => {
        let cwas = 0;
        let totalWeightUsed = 0; // To normalize if some metrics are missing but school is still ranked

        RANKING_METRICS_KEYS.forEach(key => {
            const value = parseFloat(school[key]);
            const weight = parseFloat(customWeights[key]);
            if (!isNaN(value) && !isNaN(weight) && weight > 0) {
                // Assuming metrics are on a 0-100 scale or similar for direct weighting.
                // If metrics are on different scales (e.g., VCE score 0-50, percentages 0-100),
                // they should be normalized to a common scale (e.g., 0-1) BEFORE applying weights.
                // For now, direct weighting is applied.
                cwas += (value * (weight / 100)); // Weight is a percentage
                totalWeightUsed += (weight / 100);
            }
        });
        // Normalize CWAS if only partial weights were used (e.g. a metric was null but others were present)
        // This ensures the score is scaled as if it was out of 100.
        if (totalWeightUsed > 0 && totalWeightUsed < 1) {
             // school.cwas = cwas / totalWeightUsed; // Scales score as if total weight was 1 (or 100%)
        }
        school.cwas = cwas; // Store raw CWAS
        return school;
    });

    // Normalize CWAS scores (0-1, higher is better) across VCE-ranked schools
    const cwasScores = rankedVceSchools.map(s => s.cwas).filter(s => s !== null && !isNaN(s));
    if (cwasScores.length > 0) {
        const minCwas = Math.min(...cwasScores);
        const maxCwas = Math.max(...cwasScores);

        rankedVceSchools.forEach(school => {
            if (school.cwas !== null && !isNaN(school.cwas)) {
                if (maxCwas === minCwas) {
                    school.normalized_cwas = (maxCwas > 0) ? 1 : 0;
                } else {
                    school.normalized_cwas = (school.cwas - minCwas) / (maxCwas - minCwas);
                }
                school.normalized_cwas = parseFloat(school.normalized_cwas.toFixed(4));
            } else {
                school.normalized_cwas = null; // Should not happen if they are in rankedVceSchools and cwas was calculated
            }
        });

        // Sort VCE-ranked schools by normalized_cwas (descending)
        rankedVceSchools.sort((a, b) => {
            if (a.normalized_cwas === null && b.normalized_cwas === null) return 0;
            if (a.normalized_cwas === null) return 1; // Nulls last
            if (b.normalized_cwas === null) return -1; // Nulls last
            return b.normalized_cwas - a.normalized_cwas;
        });

        // Assign ranks to VCE-ranked schools
        rankedVceSchools.forEach((school, index) => {
            school.rank = index + 1;
        });
    } else { // No valid CWAS scores to normalize, treat all as unrankable by VCE
         rankedVceSchools.forEach(school => {
            school.normalized_cwas = null;
            school.rank = "N/A (No VCE Data)";
        });
    }


    // Handle schools that were not eligible for VCE ranking
    schoolsForAlphabeticalRank.forEach(school => {
        school.rank = "N/A (No VCE Data)"; // Or some other indicator
        school.cwas = null;
        school.normalized_cwas = null;
    });

    // Sort alphabetically within the non-VCE group
    schoolsForAlphabeticalRank.sort((a, b) => {
        // Check if school_name exists, fall back to name if not
        const nameA = a.school_name || a.name || '';
        const nameB = b.school_name || b.name || '';
        return nameA.localeCompare(nameB);
    });


    // Combine VCE-ranked schools and alphabetically sorted non-VCE-ranked schools
    fullSchoolData = [...rankedVceSchools, ...schoolsForAlphabeticalRank];

    console.log(`[Data] VCE-based ranking complete. ${rankedVceSchools.length} schools ranked by VCE, ${schoolsForAlphabeticalRank.length} schools marked as N/A.`);
    if (fullSchoolData.length > 0) {
        console.log('[Data] Sample school after custom ranking (first school):', JSON.stringify(fullSchoolData[0]));
    }
    return false; // Indicate VCE ranking was performed (fallback not active)
}


// Function to sort data
export function sortData(schools, column, direction) {
    console.log(`[Data] Sorting ${schools.length} schools by ${column} (${direction})`);
    const sortedSchools = [...schools]; // Create a copy to sort

    sortedSchools.sort((a, b) => {
        let valA = a[column];
        let valB = b[column];

        // Handle numeric ranks, including "N/A" or non-numeric ranks
        if (column === 'rank') {
            const rankAIsNum = typeof valA === 'number';
            const rankBIsNum = typeof valB === 'number';

            if (rankAIsNum && rankBIsNum) {
                return direction === 'asc' ? valA - valB : valB - valA;
            } else if (rankAIsNum) {
                return -1; // Numeric ranks first
            } else if (rankBIsNum) {
                return 1;  // Numeric ranks first
            } else { // Both are non-numeric, sort alphabetically by the rank string itself
                return String(valA).localeCompare(String(valB)) * (direction === 'asc' ? 1 : -1);
            }
        }

        // Handle numeric distance
        if (column === 'distance') {
            valA = (valA === null || valA === Infinity) ? Infinity : parseFloat(valA);
            valB = (valB === null || valB === Infinity) ? Infinity : parseFloat(valB);
             if (valA === Infinity && valB === Infinity) return 0;
             if (valA === Infinity) return 1; // Infinity (no distance) sorts last
             if (valB === Infinity) return -1;
            return direction === 'asc' ? valA - valB : valB - valA;
        }
        
        // Handle other VCE metrics which might be null
        if (RANKING_METRICS_KEYS.includes(column) || column === 'cwas' || column === 'normalized_cwas') {
            valA = (valA === null || valA === undefined || String(valA).trim() === "") ? (direction === 'asc' ? Infinity : -Infinity) : parseFloat(valA);
            valB = (valB === null || valB === undefined || String(valB).trim() === "") ? (direction === 'asc' ? Infinity : -Infinity) : parseFloat(valB);
            if (isNaN(valA) && isNaN(valB)) return 0;
            if (isNaN(valA)) return 1; // NaN/Nulls last if asc, first if desc (handled by Infinity logic)
            if (isNaN(valB)) return -1;
            return direction === 'asc' ? valA - valB : valB - valA;
        }


        // Default to string comparison for other columns
        valA = String(valA === null || valA === undefined ? '' : valA).toLowerCase();
        valB = String(valB === null || valB === undefined ? '' : valB).toLowerCase();

        if (valA < valB) return direction === 'asc' ? -1 : 1;
        if (valA > valB) return direction === 'asc' ? 1 : -1;
        return 0;
    });
    console.log(`[Data] Sorting complete. First school after sort:`, sortedSchools[0]?.school_name);
    return sortedSchools;
}

/**
 * Helper function to get approximate coordinates for a location from school data
 * @param {string} location - Location to search for
 * @returns {Object|null} - Coordinates object or null if not found
 */
export function getApproximateCoordsForLocation(location) {
    console.log(`[Data] Looking for approximate coordinates for: ${location}`);
    if (!location || !fullSchoolData || fullSchoolData.length === 0) return null;
    
    const locationLower = location.toLowerCase().trim();
    
    // Try to find schools in the given location
    const schoolsInLocation = fullSchoolData.filter(school => {
        const suburb = (school.suburb_name || '').toLowerCase();
        const postcode = String(school.suburb || '').toLowerCase();
        return suburb === locationLower || postcode === locationLower;
    });
    
    if (schoolsInLocation.length > 0) {
        // Find the first school with valid coordinates
        const schoolWithCoords = schoolsInLocation.find(s => 
            s.latitude != null && s.longitude != null && 
            !isNaN(s.latitude) && !isNaN(s.longitude));
        
        if (schoolWithCoords) {
            return {
                lat: schoolWithCoords.latitude,
                lon: schoolWithCoords.longitude
            };
        }
    }
    
    return null;
}

/**
 * Helper function to get coordinates using flexible matching
 * @param {string} location - Location to search for
 * @returns {Object|null} - Coordinates object or null if not found
 */
export function getFlexibleCoordsForLocation(location) {
    console.log(`[Data] Looking for flexible match coordinates for: ${location}`);
    if (!location || !fullSchoolData || fullSchoolData.length === 0) return null;
    
    const locationLower = location.toLowerCase().trim();
    
    // Try partial matching
    const schoolsWithPartialMatch = fullSchoolData.filter(school => {
        const suburb = (school.suburb_name || '').toLowerCase();
        const postcode = String(school.suburb || '').toLowerCase();
        const name = (school.name || '').toLowerCase();
        
        return suburb.includes(locationLower) || 
               locationLower.includes(suburb) ||
               postcode.includes(locationLower) ||
               name.includes(locationLower);
    });
    
    if (schoolsWithPartialMatch.length > 0) {
        // Find the first school with valid coordinates
        const schoolWithCoords = schoolsWithPartialMatch.find(s => 
            s.latitude != null && s.longitude != null && 
            !isNaN(s.latitude) && !isNaN(s.longitude));
        
        if (schoolWithCoords) {
            return {
                lat: schoolWithCoords.latitude,
                lon: schoolWithCoords.longitude
            };
        }
    }
    
    return null;
}


/**
 * Extract trend data for charts
 * @param {Array} schools - Array of school objects
 * @returns {Object} - Trend data for charts
 */

