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
let schoolHistoricalData = {}; // Store historical data by school ID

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
        
        // Load VCE rankings data first
        await loadVceRankingsData();
        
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
            UI.displayError('Could not find coordinates for the entered location. Please try a different suburb or postcode.');
            return null;
        }
        UI.clearError(); // Clear any previous errors
        console.log(`[Data] Geocoded ${location} to:`, coords);

        const baseDataForDistanceCalc = fullSchoolData; // Use the globally ranked fullSchoolData
        
        // Debug: Check for specific schools before distance calculation
        const debugSchoolNames = ['Sirius College', 'Sirius College - Meadow Fair', 'Sirius College - Eastmeadows'];
        debugSchoolNames.forEach(name => {
            const found = baseDataForDistanceCalc.filter(s => s.name && s.name.includes(name));
            console.log(`[Data:fetchAndDisplayResults] Before distance calc: Found ${found.length} schools matching "${name}"`);
            if (found.length > 0) {
                console.log(`[Data:fetchAndDisplayResults] Sample school details:`, 
                    found.map(s => ({
                        name: s.name,
                        latitude: s.latitude,
                        longitude: s.longitude,
                        has_coords: (s.latitude != null && s.longitude != null)
                    }))
                );
            }
        });

        const schoolsWithDistances = baseDataForDistanceCalc.map(school => {
            if (school.latitude != null && school.longitude != null && coords && coords.lat != null && coords.lon != null) {
                const distance = calculateDistance(coords.lat, coords.lon, school.latitude, school.longitude);
                return { ...school, distance: distance };
            } else {
                // Debug missing coordinates
                if (debugSchoolNames.some(name => school.name && school.name.includes(name))) {
                    console.log(`[Data:fetchAndDisplayResults] Missing coordinates for ${school.name}:`, {
                        school_coords: [school.latitude, school.longitude],
                        location_coords: [coords?.lat, coords?.lon]
                    });
                }
                return { ...school, distance: Infinity };
            }
        });

        // Debug: Check for specific schools after distance calculation
        debugSchoolNames.forEach(name => {
            const found = schoolsWithDistances.filter(s => s.name && s.name.includes(name));
            console.log(`[Data:fetchAndDisplayResults] After distance calc: Found ${found.length} schools matching "${name}"`);
            if (found.length > 0) {
                console.log(`[Data:fetchAndDisplayResults] Sample school distances:`, 
                    found.map(s => ({
                        name: s.name,
                        distance: s.distance,
                        infinite_distance: (s.distance === Infinity)
                    }))
                );
            }
        });

        // NEW CODE: Deduplicate schools by keeping only the most recent entry for each unique school
        const uniqueSchools = {};
        
        // First pass: Group schools by a unique identifier
        schoolsWithDistances.forEach(school => {
            // Create a unique key for each school (using ID if available, otherwise name+suburb)
            const schoolKey = school.id || `${school.name}-${school.suburb}`;
            
            // If this is the first time we're seeing this school, or if this entry has a lower rank
            // (assuming lower rank = more recent/better data)
            if (!uniqueSchools[schoolKey] || 
                (typeof school.rank === 'number' && 
                 typeof uniqueSchools[schoolKey].rank === 'number' && 
                 school.rank < uniqueSchools[schoolKey].rank)) {
                
                uniqueSchools[schoolKey] = school;
            }
        });
        
        // Convert back to array
        const deduplicatedSchools = Object.values(uniqueSchools);
        
        console.log(`[Data] Deduplicated schools: ${schoolsWithDistances.length} → ${deduplicatedSchools.length}`);
        
        // Debug: Check for specific schools after deduplication
        debugSchoolNames.forEach(name => {
            const found = deduplicatedSchools.filter(s => s.name && s.name.includes(name));
            console.log(`[Data:fetchAndDisplayResults] After deduplication: Found ${found.length} schools matching "${name}"`);
            if (found.length > 0) {
                console.log(`[Data:fetchAndDisplayResults] Deduplicated school data:`, 
                    found.map(s => ({
                        name: s.name,
                        rank: s.rank,
                        distance: s.distance
                    }))
                );
            }
        });

        console.log(`[Data] Calculated distances for ${deduplicatedSchools.length} unique schools relative to ${location}.`);
        setLocationSearchResults(deduplicatedSchools);
        return deduplicatedSchools;

    } catch (error) {
        console.error('Error fetching or processing results for location:', error);
        UI.displayError('An error occurred while searching for schools near the location.');
        return null;
    }
}

// Function to filter data
export function filterData(schoolsToFilter, rankLimit, typeFilter, distanceLimit, levelFilter) {
    console.log(`[Data:filterData] Starting filter. Input schools: ${schoolsToFilter.length}. Rank <= ${rankLimit}, Type: ${typeFilter || 'All'}, Distance <= ${distanceLimit} km, Level: ${levelFilter || 'All'}`);
    
    // Debug: Check for specific schools before filtering
    const debugSchoolNames = ['Sirius College', 'Sirius College - Meadow Fair', 'Sirius College - Eastmeadows'];
    debugSchoolNames.forEach(name => {
        const found = schoolsToFilter.filter(s => s.name && s.name.includes(name));
        console.log(`[Data:filterData] Before filtering: Found ${found.length} schools matching "${name}"`);
        if (found.length > 0) {
            console.log(`[Data:filterData] Sample match details:`, 
                found.map(s => ({
                    name: s.name,
                    rank: s.rank,
                    type: s.type,
                    level: s.level,
                    distance: s.distance,
                    vce_data: s.Median_VCE_Score ? 'Yes' : 'No'
                }))
            );
        }
    });
    
    let filtered = [...schoolsToFilter]; // Work on a copy

    // Apply rank filter
    if (rankLimit !== null) {
        const numericRankLimit = parseInt(rankLimit, 10);
        const maxSliderRank = DOM.rankSlider ? parseInt(DOM.rankSlider.max, 10) : numericRankLimit;

        const beforeCount = filtered.length;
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
        console.log(`[Data:filterData] After rank filter (Limit: ${rankLimit}, Fallback: ${getIsFallbackRankingActive()}): ${filtered.length} schools. Removed: ${beforeCount - filtered.length}`);
        
        // Debug: Check which schools with VCE data were filtered out by rank
        if (beforeCount > filtered.length) {
            const removedSchools = schoolsToFilter.filter(s => !filtered.includes(s) && s.Median_VCE_Score);
            if (removedSchools.length > 0) {
                console.log(`[Data:filterData] ${removedSchools.length} schools with VCE data were filtered out by rank limit:`, 
                    removedSchools.slice(0, 5).map(s => ({
                        name: s.name, 
                        rank: s.rank, 
                        median_vce: s.Median_VCE_Score
                    }))
                );
            }
        }
    }

    // Apply type filter
    if (typeFilter) {
        const beforeCount = filtered.length;
        filtered = filtered.filter(school => !school.type || school.type.includes(typeFilter));
        console.log(`[Data:filterData] After type filter (${typeFilter}): ${filtered.length} schools. Removed: ${beforeCount - filtered.length}`);
    }

    // Apply level filter
    if (levelFilter) {
        const beforeCount = filtered.length;
        filtered = filtered.filter(school => !school.level || school.level.includes(levelFilter));
        console.log(`[Data:filterData] After level filter (${levelFilter}): ${filtered.length} schools. Removed: ${beforeCount - filtered.length}`);
    }

    // Apply distance filter (if a location search is active)
    if (distanceLimit !== null) {
        const beforeCount = filtered.length;
        filtered = filtered.filter(school => {
            // If the school has a distance property (from location search)
            if (school.distance !== undefined) {
                return school.distance <= distanceLimit;
            }
            // If no distance property, include it (this shouldn't happen in normal operation)
            console.warn(`[Data:filterData] School without distance property found:`, school.name);
            return true;
        });
        console.log(`[Data:filterData] After distance filter (${distanceLimit} km): ${filtered.length} schools. Removed: ${beforeCount - filtered.length}`);
    }

    // Debug: Check for specific schools after all filtering
    debugSchoolNames.forEach(name => {
        const found = filtered.filter(s => s.name && s.name.includes(name));
        console.log(`[Data:filterData] After all filtering: Found ${found.length} schools matching "${name}"`);
        if (found.length > 0) {
            console.log(`[Data:filterData] Sample match details after filtering:`, 
                found.map(s => ({
                    name: s.name,
                    rank: s.rank,
                    type: s.type,
                    level: s.level,
                    distance: s.distance,
                    vce_data: s.Median_VCE_Score ? 'Yes' : 'No'
                }))
            );
        }
    });

    console.log(`[Data:filterData] Filtering complete. Returning ${filtered.length} schools.`);
    return filtered;
}

// Function to extract trend data for charts
export function extractTrendData(schools) {
    console.log('[Data] Extracting trend data from', schools.length, 'schools');
    const trendData = {
        // Keep existing rank distribution data
        rankDistribution: {
            labels: ['1-100', '101-200', '201-300', '301-400', '401-500', '500+', 'N/A'],
            datasets: [{ label: 'Schools by Rank Range', data: [0, 0, 0, 0, 0, 0, 0], backgroundColor: ['#4a90e2', '#50e3c2', '#f5a623', '#f8e71c', '#bd10e0', '#9013fe', '#d3d3d3'] }]
        },
        // Keep existing type distribution data
        typeDistribution: {
            labels: [],
            datasets: [{ label: 'Schools by Type', data: [], backgroundColor: [] }]
        },
        // Add new historical trend data
        rankTrends: {
            labels: [],
            datasets: []
        }
    };

    // Process rank distribution (existing code)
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

    // Process type distribution (existing code)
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

    // NEW CODE: Process historical rank trends for top schools
    // Get top 5 schools with historical data
    const schoolsWithHistory = schools
        .filter(school => {
            const normalizedName = normalizeSchoolName(school.name);
            return schoolHistoricalData[normalizedName] && 
                   schoolHistoricalData[normalizedName].length > 1;
        })
        .sort((a, b) => {
            const rankA = a.rank ? parseInt(a.rank) : Infinity;
            const rankB = b.rank ? parseInt(b.rank) : Infinity;
            return rankA - rankB;
        })
        .slice(0, 5);
    
    if (schoolsWithHistory.length > 0) {
        // Determine the years to display (from the first school's history)
        const firstSchoolName = normalizeSchoolName(schoolsWithHistory[0].name);
        const firstSchoolHistory = schoolHistoricalData[firstSchoolName] || [];
        
        // Get up to 5 most recent years
        const years = firstSchoolHistory
            .map(entry => entry.year)
            .sort((a, b) => parseInt(b) - parseInt(a))
            .slice(0, 5)
            .reverse();
        
        trendData.rankTrends.labels = years;
        
        // Add datasets for each school
        schoolsWithHistory.forEach((school, index) => {
            const normalizedName = normalizeSchoolName(school.name);
            const history = schoolHistoricalData[normalizedName] || [];
            
            // Sort history by year
            history.sort((a, b) => parseInt(a.year) - parseInt(b.year));
            
            // Create a dataset for this school
            const hue = (index * 137.5) % 360;
            const dataset = {
                label: school.name,
                data: [],
                borderColor: `hsla(${hue}, 70%, 60%, 1)`,
                backgroundColor: `hsla(${hue}, 70%, 60%, 0.1)`,
                borderWidth: 2,
                tension: 0.1,
                fill: false
            };
            
            // Fill in data for each year
            years.forEach(year => {
                const yearData = history.find(entry => entry.year === year);
                dataset.data.push(yearData ? yearData.rank : null);
            });
            
            trendData.rankTrends.datasets.push(dataset);
        });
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

// Add this helper function to normalize school names for matching
function normalizeSchoolName(name) {
    if (!name) return '';
    
    // Convert to lowercase
    let normalized = name.toLowerCase();
    
    // Remove common suffixes
    normalized = normalized.replace(/ campus$/, '');
    
    // Replace variations in campus indicators
    normalized = normalized.replace(/ - /, ' ');
    
    // Remove extra spaces
    normalized = normalized.replace(/\s+/g, ' ').trim();
    
    return normalized;
}

// Store VCE data from processed_rankings.csv
let vceRankingsData = {};
let vceDataByNormalizedName = {}; // This is the variable referenced in recalculateRankingsWithCustomWeights

// Function to load VCE rankings data from CSV
export async function loadVceRankingsData() {
    try {
        const response = await fetch('./data/processed_rankings.csv');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const csvText = await response.text();
        const rows = csvText.split('\n');
        const headers = rows[0].split(',');
        
        // Create a map of normalized school names to their VCE data
        for (let i = 1; i < rows.length; i++) {
            const values = rows[i].split(',');
            if (values.length < headers.length) continue;
            
            const schoolData = {};
            for (let j = 0; j < headers.length; j++) {
                schoolData[headers[j]] = values[j];
            }
            
            const schoolName = schoolData.School;
            const normalizedName = normalizeSchoolName(schoolName);
            const year = schoolData.Year;
            
            // Store data for the most recent year in vceDataByNormalizedName
            if (year === '2024') {
                vceRankingsData[normalizedName] = {
                    Median_VCE_Score: parseFloat(schoolData.Median_VCE_Score),
                    Pct_Scores_40_Plus: parseFloat(schoolData.Pct_Scores_40_Plus),
                    Completion_Rate: parseFloat(schoolData.Completion_Rate),
                    Tertiary_Application_Rate: parseFloat(schoolData.Tertiary_Application_Rate),
                    rank: parseInt(schoolData.Rank),
                    year: year
                };
                
                // Also store in vceDataByNormalizedName for consistency
                vceDataByNormalizedName[normalizedName] = vceRankingsData[normalizedName];
            }
            
            // Store historical data for all years
            if (!schoolHistoricalData[normalizedName]) {
                schoolHistoricalData[normalizedName] = [];
            }
            
            schoolHistoricalData[normalizedName].push({
                year: year,
                rank: parseInt(schoolData.Rank),
                Median_VCE_Score: parseFloat(schoolData.Median_VCE_Score),
                Pct_Scores_40_Plus: parseFloat(schoolData.Pct_Scores_40_Plus)
            });
        }
        
        // Sort historical data by year (newest first)
        for (const school in schoolHistoricalData) {
            schoolHistoricalData[school].sort((a, b) => parseInt(b.year) - parseInt(a.year));
        }
        
        console.log(`[Data] Loaded VCE rankings data for ${Object.keys(vceRankingsData).length} schools`);
        console.log(`[Data] Loaded historical data for ${Object.keys(schoolHistoricalData).length} schools`);
        
        // Debug: Check if specific schools are in the rankings data
        ['sirius college eastmeadows', 'sirius college meadow fair'].forEach(name => {
            console.log(`[Data] VCE data for "${name}": ${vceDataByNormalizedName[name] ? 'Found' : 'Not found'}`);
            if (schoolHistoricalData[name]) {
                console.log(`[Data] Historical data for "${name}": ${schoolHistoricalData[name].length} years`);
            }
        });
        
        return true;
    } catch (error) {
        console.error('Error loading VCE rankings data:', error);
        return false;
    }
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
    
    // First pass: collect VCE data from schools that have it
    originalSchoolMetrics.forEach(school => {
        // Try to find VCE data using normalized name
        const normalizedName = normalizeSchoolName(school.name);
        const matchedVceData = vceRankingsData[normalizedName];
        
        // If we found matching VCE data but the original school doesn't have it, use the matched data
        if (matchedVceData && 
            (!school.Median_VCE_Score || !school.Pct_Scores_40_Plus)) {
            
            console.log(`[Data] Found VCE data match for "${school.name}" using normalized name "${normalizedName}"`);
            
            // Create a copy with the VCE data
            const schoolCopy = { ...school };
            
            // Copy the VCE data to the school
            schoolCopy.Median_VCE_Score = matchedVceData.Median_VCE_Score;
            schoolCopy.Pct_Scores_40_Plus = matchedVceData.Pct_Scores_40_Plus;
            schoolCopy.Completion_Rate = matchedVceData.Completion_Rate || schoolCopy.Completion_Rate;
            schoolCopy.Tertiary_Application_Rate = matchedVceData.Tertiary_Application_Rate || schoolCopy.Tertiary_Application_Rate;
            schoolCopy.rank = matchedVceData.rank;
            
            // Debug specific schools
            if (debugSchools.some(name => schoolCopy.name && schoolCopy.name.includes(name))) {
                console.log(`[Data] Debug for ${schoolCopy.name}:`, {
                    normalizedName,
                    matchFound: true,
                    Median_VCE_Score: schoolCopy.Median_VCE_Score,
                    Pct_Scores_40_Plus: schoolCopy.Pct_Scores_40_Plus,
                    Completion_Rate: schoolCopy.Completion_Rate,
                    Tertiary_Application_Rate: schoolCopy.Tertiary_Application_Rate,
                    rank: schoolCopy.rank
                });
            }
            
            // Check for presence of primary VCE metrics needed for CWAS
            const hasMedianVCE = schoolCopy.Median_VCE_Score !== null && schoolCopy.Median_VCE_Score !== undefined && String(schoolCopy.Median_VCE_Score).trim() !== "";
            const hasPct40Plus = schoolCopy.Pct_Scores_40_Plus !== null && schoolCopy.Pct_Scores_40_Plus !== undefined && String(schoolCopy.Pct_Scores_40_Plus).trim() !== "";
            
            if (hasMedianVCE && hasPct40Plus) {
                schoolsForVceRanking.push(schoolCopy);
            } else {
                schoolsForAlphabeticalRank.push(schoolCopy);
            }
        } else {
            // Use original school data
            const schoolCopy = { ...school };
            
            // Check for presence of primary VCE metrics needed for CWAS
            const hasMedianVCE = schoolCopy.Median_VCE_Score !== null && schoolCopy.Median_VCE_Score !== undefined && String(schoolCopy.Median_VCE_Score).trim() !== "";
            const hasPct40Plus = schoolCopy.Pct_Scores_40_Plus !== null && schoolCopy.Pct_Scores_40_Plus !== undefined && String(schoolCopy.Pct_Scores_40_Plus).trim() !== "";
            
            // Debug specific schools
            if (debugSchools.some(name => schoolCopy.name && schoolCopy.name.includes(name))) {
                console.log(`[Data] Debug for ${schoolCopy.name}:`, {
                    normalizedName,
                    matchFound: !!matchedVceData,
                    hasMedianVCE,
                    hasPct40Plus,
                    Median_VCE_Score: schoolCopy.Median_VCE_Score,
                    Pct_Scores_40_Plus: schoolCopy.Pct_Scores_40_Plus,
                    Completion_Rate: schoolCopy.Completion_Rate,
                    Tertiary_Application_Rate: schoolCopy.Tertiary_Application_Rate,
                    rank: schoolCopy.rank
                });
            }
            
            if (hasMedianVCE && hasPct40Plus) {
                schoolsForVceRanking.push(schoolCopy);
            } else {
                schoolsForAlphabeticalRank.push(schoolCopy);
            }
        }
    });
    
    // Second pass: process all schools, using VCE data from normalized names if available
    originalSchoolMetrics.forEach(school => {
        const schoolCopy = JSON.parse(JSON.stringify(school)); // Deep copy
        
        // Try to find VCE data using normalized name
        const normalizedName = normalizeSchoolName(schoolCopy.name);
        const matchedVceData = vceDataByNormalizedName[normalizedName];
        
        // If we found matching VCE data but the original school doesn't have it, use the matched data
        if (matchedVceData && 
            (!schoolCopy.Median_VCE_Score || !schoolCopy.Pct_Scores_40_Plus)) {
            
            console.log(`[Data] Found VCE data match for "${schoolCopy.name}" using normalized name "${normalizedName}"`);
            
            // Copy the VCE data to the school
            schoolCopy.Median_VCE_Score = matchedVceData.Median_VCE_Score;
            schoolCopy.Pct_Scores_40_Plus = matchedVceData.Pct_Scores_40_Plus;
            schoolCopy.Completion_Rate = matchedVceData.Completion_Rate || schoolCopy.Completion_Rate;
            schoolCopy.Tertiary_Application_Rate = matchedVceData.Tertiary_Application_Rate || schoolCopy.Tertiary_Application_Rate;
            schoolCopy.rank = matchedVceData.rank;
        }
        
        // Check for presence of primary VCE metrics needed for CWAS
        const hasMedianVCE = schoolCopy.Median_VCE_Score !== null && schoolCopy.Median_VCE_Score !== undefined && String(schoolCopy.Median_VCE_Score).trim() !== "";
        const hasPct40Plus = schoolCopy.Pct_Scores_40_Plus !== null && schoolCopy.Pct_Scores_40_Plus !== undefined && String(schoolCopy.Pct_Scores_40_Plus).trim() !== "";

        // Debug specific schools
        if (debugSchools.some(name => schoolCopy.name && schoolCopy.name.includes(name))) {
            console.log(`[Data] Debug for ${schoolCopy.name}:`, {
                normalizedName,
                matchFound: !!matchedVceData,
                hasMedianVCE,
                hasPct40Plus,
                Median_VCE_Score: schoolCopy.Median_VCE_Score,
                Pct_Scores_40_Plus: schoolCopy.Pct_Scores_40_Plus,
                Completion_Rate: schoolCopy.Completion_Rate,
                Tertiary_Application_Rate: schoolCopy.Tertiary_Application_Rate,
                rank: schoolCopy.rank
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

/**
 * School name matching algorithm with multiple strategies and detailed logging
 * @param {string} query - The search query (school name to find)
 * @param {Array} schools - Array of school objects to search within
 * @param {Object} options - Optional configuration parameters
 * @returns {Array} - Matched schools sorted by relevance
 */
export function findSchoolsByName(query, schools = fullSchoolData, options = {}) {
    if (!query || !schools || !Array.isArray(schools)) {
        console.warn('[Data:findSchoolsByName] Invalid input parameters. Query:', query, 'Schools array valid:', Array.isArray(schools));
        return [];
    }

    const {
        maxResults = 20,
        threshold = 0.6,  // Minimum similarity score (0-1)
        includeExactMatchesOnly = false,
        debugMode = true  // Enable detailed logging
    } = options;

    // Normalize the query
    const normalizedQuery = query.toLowerCase().trim();
    if (normalizedQuery.length < 2) {
        console.log('[Data:findSchoolsByName] Query too short (min 2 chars):', normalizedQuery);
        return [];
    }

    console.log(`[Data:findSchoolsByName] Searching for "${normalizedQuery}" in ${schools.length} schools`);
    
    // Debug: Log first 5 schools to verify data structure
    if (debugMode && schools.length > 0) {
        console.log('[Data:findSchoolsByName] Sample school data structure:', 
            schools.slice(0, 5).map(s => ({name: s.name, suburb: s.suburb, type: s.type})));
    }

    // Results container with scoring
    const results = [];
    
    // Stage 1: Exact matching (case-insensitive)
    const exactMatches = schools.filter(school => 
        school.name && school.name.toLowerCase() === normalizedQuery
    );
    
    if (debugMode) {
        console.log(`[Data:findSchoolsByName] Exact matches (${exactMatches.length}):`, 
            exactMatches.map(s => s.name));
    }
    
    exactMatches.forEach(school => {
        results.push({
            school,
            score: 1.0,
            matchType: 'exact'
        });
    });

    // If we have exact matches and only want those, return them
    if (includeExactMatchesOnly && results.length > 0) {
        console.log(`[Data:findSchoolsByName] Found ${results.length} exact matches, returning only these`);
        return results.map(r => r.school);
    }

    // Stage 2: Partial matching (contains)
    const partialMatches = schools.filter(school => 
        school.name && 
        school.name.toLowerCase().includes(normalizedQuery) &&
        !exactMatches.includes(school) // Exclude exact matches
    );
    
    if (debugMode) {
        console.log(`[Data:findSchoolsByName] Partial matches (${partialMatches.length}):`, 
            partialMatches.map(s => s.name));
    }
    
    partialMatches.forEach(school => {
        const nameLength = school.name.length;
        const queryLength = normalizedQuery.length;
        // Score based on how much of the school name is matched
        const score = 0.9 * (queryLength / nameLength);
        
        results.push({
            school,
            score,
            matchType: 'partial'
        });
    });

    // Stage 3: Campus/Branch matching - specifically for multi-campus schools
    const campusMatches = schools.filter(school => 
        school.name && 
        !exactMatches.includes(school) &&
        !partialMatches.includes(school) &&
        (
            // Check if query is part of a campus name (e.g. "Sirius" matches "Sirius College - Meadow Fair")
            (school.name.toLowerCase().includes(' - ') && 
             school.name.toLowerCase().split(' - ')[0].includes(normalizedQuery)) ||
            // Or if query includes campus (e.g. "Meadow Fair" matches "Sirius College - Meadow Fair")
            (school.name.toLowerCase().includes(' - ') && 
             school.name.toLowerCase().split(' - ')[1].includes(normalizedQuery))
        )
    );
    
    if (debugMode) {
        console.log(`[Data:findSchoolsByName] Campus matches (${campusMatches.length}):`, 
            campusMatches.map(s => s.name));
    }
    
    campusMatches.forEach(school => {
        results.push({
            school,
            score: 0.85, // Slightly lower than partial but higher than fuzzy
            matchType: 'campus'
        });
    });

    // Stage 4: Levenshtein distance for fuzzy matching
    if (results.length < maxResults) {
        const remainingSchools = schools.filter(school => 
            !exactMatches.includes(school) && 
            !partialMatches.includes(school) &&
            !campusMatches.includes(school)
        );
        
        // Debug: Log how many schools we're checking with Levenshtein
        if (debugMode) {
            console.log(`[Data:findSchoolsByName] Checking ${remainingSchools.length} remaining schools with Levenshtein distance`);
        }
        
        let fuzzyMatchCount = 0;
        for (const school of remainingSchools) {
            if (!school.name) continue;
            
            const schoolName = school.name.toLowerCase();
            const distance = levenshteinDistance(normalizedQuery, schoolName);
            const maxLength = Math.max(normalizedQuery.length, schoolName.length);
            const score = 1 - (distance / maxLength); // Normalize to 0-1 range
            
            if (score >= threshold) {
                results.push({
                    school,
                    score,
                    matchType: 'levenshtein'
                });
                fuzzyMatchCount++;
                
                // Debug: Log each fuzzy match that passes the threshold
                if (debugMode) {
                    console.log(`[Data:findSchoolsByName] Fuzzy match: "${schoolName}" with score ${score.toFixed(2)}`);
                }
            }
            
            // Early exit if we have enough results
            if (results.length >= maxResults * 2) break; // Get more than needed for sorting
        }
        
        if (debugMode) {
            console.log(`[Data:findSchoolsByName] Found ${fuzzyMatchCount} fuzzy matches above threshold ${threshold}`);
        }
    }

    // Sort results by score (descending)
    results.sort((a, b) => b.score - a.score);
    
    // Debug: Log all matches with their scores before returning
    if (debugMode) {
        console.log('[Data:findSchoolsByName] All matches with scores:', 
            results.map(r => ({name: r.school.name, score: r.score.toFixed(2), type: r.matchType})));
    }
    
    // Return the top results (schools only, not the scoring details)
    const topResults = results.slice(0, maxResults).map(r => r.school);
    console.log(`[Data:findSchoolsByName] Returning top ${topResults.length} schools matching "${normalizedQuery}"`);
    
    return topResults;
}

/**
 * Calculate Levenshtein distance between two strings
 * @param {string} a - First string
 * @param {string} b - Second string
 * @returns {number} - The edit distance
 */
function levenshteinDistance(a, b) {
    if (a.length === 0) return b.length;
    if (b.length === 0) return a.length;

    const matrix = [];

    // Initialize matrix
    for (let i = 0; i <= b.length; i++) {
        matrix[i] = [i];
    }
    for (let j = 0; j <= a.length; j++) {
        matrix[0][j] = j;
    }

    // Fill matrix
    for (let i = 1; i <= b.length; i++) {
        for (let j = 1; j <= a.length; j++) {
            const cost = a[j - 1] === b[i - 1] ? 0 : 1;
            matrix[i][j] = Math.min(
                matrix[i - 1][j] + 1,      // deletion
                matrix[i][j - 1] + 1,      // insertion
                matrix[i - 1][j - 1] + cost // substitution
            );
        }
    }

    return matrix[b.length][a.length];
}

// Function to get historical trend data for a specific school
export function getSchoolHistoricalData(schoolName) {
    const normalizedName = normalizeSchoolName(schoolName);
    return schoolHistoricalData[normalizedName] || [];
}

