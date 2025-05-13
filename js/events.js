// Event listeners and handlers
import * as Data from './data.js';
import * as UI from './ui.js';
import * as DOM from './dom.js';
import { fetchAndDisplayResults, filterData, getFullSchoolData, getCurrentDisplayedData, setCurrentDisplayedData, getSortColumn, setSortColumn, getSortDirection, setSortDirection } from './data.js';
import { displaySchoolTable, displayTrendCharts, displayStatistics, updateRankValueDisplay, toggleAdvancedMetricsVisibility, getAdvancedMetricWeights, resetAdvancedMetricSliders, populateAdvancedMetricSliders } from './ui.js';
// Remove this line since we're already importing Data with * as Data
// import { calculateStatistics, extractTrendData, recalculateRankingsWithCustomWeights } from './data.js';

// --- Event Handlers ---

// Handles toggling the advanced metrics section
function handleToggleAdvancedMetrics() {
    console.log('[Events] Toggle Advanced Metrics button clicked.');
    UI.toggleAdvancedMetricsVisibility();
}

// Handles applying custom metric weights
async function handleApplyCustomWeights() {
    console.log('[Events] Apply Custom Weights button clicked.');
    const customWeights = UI.getAdvancedMetricWeights();
    console.log('[Events] Custom weights from UI:', customWeights);

    // UI.showLoading(); // Optional: show loading indicator

    try {
        const fallbackActive = await Data.recalculateRankingsWithCustomWeights(customWeights);
        
        // The function returns true if fallback was activated, not if it failed
        console.log('[Events] Rankings recalculated with custom weights. Fallback active:', fallbackActive);
        console.log('[Events] Now re-filtering and updating UI.');
        
        // After recalculating rankings, we need to re-apply existing filters and update the display
        await handleFilter();
    } catch (error) {
        console.error('[Events] Error recalculating rankings with custom weights:', error);
        alert('Could not apply custom weights. Please check console for errors.');
    }
    // UI.hideLoading(); // Optional: hide loading indicator
}

// Handles resetting metric weights to default
async function handleResetWeights() {
    console.log('[Events] Reset Weights button clicked.');
    UI.resetAdvancedMetricSliders();
    // After resetting sliders, we should re-apply the default weights to the data
    // and then re-filter and update the UI.
    // Get the default weights (which resetAdvancedMetricSliders sets the UI to, and getAdvancedMetricWeights will now read)
    const defaultWeights = UI.getAdvancedMetricWeights(); 
    console.log('[Events] Applying default weights after reset:', defaultWeights);
    
    // UI.showLoading();
    const success = await Data.recalculateRankingsWithCustomWeights(defaultWeights); // Recalculate with defaults
    if (success) {
        console.log('[Events] Rankings recalculated with default weights. Re-filtering and updating UI.');
        await handleFilter();
    } else {
        console.error('[Events] Failed to recalculate rankings with default weights after reset.');
        alert('Could not reset to default weights. Please check console for errors.');
    }
    // UI.hideLoading();
}

// Handles the main search functionality when the search button is clicked or Enter is pressed
async function handleSearch() {
    const location = DOM.locationInput.value.trim();
    console.log('[Events] Search initiated for:', location);
    if (!location) {
        alert('Please enter a location (suburb or postcode).');
        return;
    }

    // Show loading indicator (implementation needed in UI module)
    // UI.showLoading();

    // Fetch results based on the new location
    const nearbySchools = await fetchAndDisplayResults(location);

    // Hide loading indicator (implementation needed in UI module)
    // UI.hideLoading();

    if (nearbySchools) {
        // If location search is successful, apply current filters to the new results
        await handleFilter();
    } else {
        // Handle case where geocoding or fetching failed (error displayed in fetchAndDisplayResults)
        // Optionally clear the table or show a specific message
        UI.displaySchoolTable([], 'Search Error');
        UI.displayTrendCharts({ rankDistribution: { datasets: [{ data: [] }] }, typeDistribution: { datasets: [{ data: [] }] } }, 'No Data');
        UI.displayStatistics({ totalSchools: 0 });
    }
}

// Handles sorting when table headers are clicked
function handleSort(column) {
    console.log(`[Events] Sorting by column: ${column}`);
    let currentData = getCurrentDisplayedData();

    if (!currentData || currentData.length === 0) {
        console.warn('[Events:handleSort] No data to sort.');
        return;
    }

    let currentSortColumn = getSortColumn();
    let currentSortDirection = getSortDirection();

    // Toggle sort direction if clicking the same column again
    if (currentSortColumn === column) {
        currentSortDirection = currentSortDirection === 'asc' ? 'desc' : 'asc';
        console.log(`[Events:handleSort] Toggled sort direction to: ${currentSortDirection}`);
    } else {
        currentSortColumn = column;
        currentSortDirection = 'asc'; // Default to ascending for a new column
        console.log(`[Events:handleSort] New sort column: ${currentSortColumn}, direction: ${currentSortDirection}`);
    }

    // Update sort state
    setSortColumn(currentSortColumn);
    setSortDirection(currentSortDirection);

    // Sort the data using the more robust sorter from Data module
    const sortedData = Data.sortData(currentData, currentSortColumn, currentSortDirection);
    Data.setCurrentDisplayedData(sortedData); // Update the global state of displayed data

    // Re-display the table with sorted data
    // Get the current title to preserve it
    let titleElement = DOM.resultsTitle; // Assuming resultsTitle is exported from dom.js
    let currentTitle = titleElement ? titleElement.textContent : 'School Results';
    UI.displaySchoolTable(sortedData, currentTitle); // Use the new sortedData array
    console.log('[Events:handleSort] Table re-displayed with sorted data.');
}

// Handles applying all active filters to the current dataset
export async function handleFilter() {
    console.log('[Events] Filter button clicked or filter event triggered.');
    // UI.showLoading(); // Consider adding loading state

    const rankLimit = DOM.rankSlider ? parseInt(DOM.rankSlider.value, 10) : null;
    const typeFilter = DOM.typeFilterSelect ? DOM.typeFilterSelect.value : '';
    const distanceLimit = DOM.distanceSlider ? parseFloat(DOM.distanceSlider.value) : null;
    const levelFilter = DOM.levelFilterSelect ? DOM.levelFilterSelect.value : '';

    console.log(`[Events:handleFilter] Current filter values - Rank: ${rankLimit}, Type: ${typeFilter}, Distance: ${distanceLimit}km, Level: ${levelFilter}`);

    // Determine which dataset to filter:
    // If a search has been performed, filter the results of that search (getCurrentDisplayedData).
    // Otherwise (e.g., on initial load or if filters are changed without a new search),
    // filter the full dataset.
    // For simplicity and consistency, let's assume filtering always starts from a base set determined by the last search,
    // or the full set if no search has been made yet or if we want to re-filter everything.
    // The current logic in handleSearch calls handleFilter on nearbySchools, so getCurrentDisplayedData() is appropriate there.
    // For initial load, or direct filter button press, we might want to use getFullSchoolData() if no location search has happened.
    // However, fetchAndDisplayResults populates currentDisplayedData, so it should be the source.

    let dataToFilter;
    const locationValue = DOM.locationInput.value.trim();

    if (locationValue) {
        // A location search is active, use the results of that search
        dataToFilter = Data.getLocationSearchResults();
        if (!dataToFilter || dataToFilter.length === 0) {
            console.warn('[Events:handleFilter] Location search is active, but no locationSearchResults found. This might indicate an issue or a search that yielded no results. Falling back to full data for safety, though ideally search should populate this.');
            // Potentially, if locationSearchResults is empty after a search, it means the search itself found nothing.
            // So, filtering an empty set is correct. However, if it's unexpectedly empty, this log helps.
            // For now, let's assume if locationValue is present, getLocationSearchResults is the source, even if empty.
        }
        console.log(`[Events:handleFilter] Using locationSearchResults (${dataToFilter.length} schools) as base for filtering because location '${locationValue}' is active.`);
    } else {
        // No location search active, use the full dataset
        dataToFilter = Data.getFullSchoolData();
        console.log(`[Events:handleFilter] Using fullSchoolData (${dataToFilter ? dataToFilter.length : 'null'}) as base for filtering. Sample:`, dataToFilter && dataToFilter.length > 0 ? JSON.stringify(dataToFilter.slice(0,1)) : "Empty or null");
    }

    // If dataToFilter is still undefined or unexpectedly empty (e.g. initial load before fullSchoolData is ready, though unlikely here)
    if (!dataToFilter) {
        console.warn('[Events:handleFilter] dataToFilter is undefined. Defaulting to an empty array to prevent errors.');
        dataToFilter = [];
    }
    // Ensure dataToFilter is always an array, as getLocationSearchResults or getFullSchoolData might not always return an array
    dataToFilter = Array.isArray(dataToFilter) ? dataToFilter : [];

    let effectiveDistanceLimit = distanceLimit; // Original distanceLimit from slider
    if (!locationValue) {
        // No location search active, distance filter should not apply based on the slider value
        effectiveDistanceLimit = null;
        console.log(`[Events:handleFilter] No location search active. Distance filter based on slider is deactivated. Rank, Type, Level filters will still apply to full dataset.`);
    } else {
        // Location search is active, use the distanceLimit from the slider (which could be null if slider is not present or has no value)
        console.log(`[Events:handleFilter] Location '${locationValue}' is active. Distance limit from slider (${effectiveDistanceLimit !== null ? effectiveDistanceLimit + 'km' : 'Not set/applicable'}) will be considered by filterData for location search results.`);
    }

    const filteredSchools = Data.filterData(dataToFilter, rankLimit, typeFilter, effectiveDistanceLimit, levelFilter);
    console.log(`[Events:handleFilter] filterData returned ${filteredSchools ? filteredSchools.length : 'null'} schools. Sample:`, filteredSchools && filteredSchools.length > 0 ? JSON.stringify(filteredSchools.slice(0,1)) : "Empty or null");
    Data.setCurrentDisplayedData(filteredSchools); // Update the global state of displayed data

    // Update UI elements with the filtered data
    const resultsTitleText = DOM.locationInput.value.trim() ? `Schools Near ${DOM.locationInput.value.trim()} Matching Filters` : 'All Schools Matching Filters';
    UI.displaySchoolTable(filteredSchools, resultsTitleText);

    const trendData = Data.extractTrendData(filteredSchools);
    UI.displayTrendCharts(trendData);

    const statistics = Data.calculateStatistics(filteredSchools);
    UI.displayStatistics(statistics);

    UI.displayMapMarkers(filteredSchools); // Update map with filtered schools

    // UI.hideLoading();
    console.log('[Events:handleFilter] Filtering complete. UI updated.');
}


// --- Event Listener Setup ---
export function setupEventListeners() {
    console.log('[Events] Setting up event listeners...');

    // Search functionality
    // Advanced Metrics functionality
    if (DOM.toggleAdvancedMetricsButton) {
        DOM.toggleAdvancedMetricsButton.addEventListener('click', handleToggleAdvancedMetrics);
    } else {
        console.error('[Events] Toggle Advanced Metrics button not found in DOM.');
    }

    if (DOM.applyWeightsButton) {
        DOM.applyWeightsButton.addEventListener('click', handleApplyCustomWeights);
    } else {
        console.error('[Events] Apply Weights button not found in DOM.');
    }

    if (DOM.resetWeightsButton) {
        DOM.resetWeightsButton.addEventListener('click', handleResetWeights);
    } else {
        console.error('[Events] Reset Weights button not found in DOM.');
    }

    // Search functionality
    if (DOM.searchButton) {
        DOM.searchButton.addEventListener('click', handleSearch);
    } else {
        console.error('[Events] Search button not found in DOM.');
    }
    if (DOM.locationInput) {
        DOM.locationInput.addEventListener('keypress', (event) => {
            if (event.key === 'Enter') {
                handleSearch();
            }
        });
    } else {
        console.error('[Events] Location input not found in DOM.');
    }

    // Filter functionality
    if (DOM.filterButton) {
        DOM.filterButton.addEventListener('click', handleFilter);
    } else {
        console.error('[Events] Filter button not found in DOM.');
    }

    // Rank slider value display update (only updates display, not filtering)
    if (DOM.rankSlider && DOM.rankValueSpan) {
        DOM.rankSlider.addEventListener('input', () => {
            console.log('[Events] Rank slider input event. Value:', DOM.rankSlider.value);
            UI.updateRankValueDisplay(DOM.rankSlider.value);
        });
        // Initial display update
        UI.updateRankValueDisplay(DOM.rankSlider.value);
    } else {
        console.error('[Events] Rank slider or value span not found in DOM.');
    }

    // Distance slider value display update
    if (DOM.distanceSlider && DOM.distanceValueSpan) {
        DOM.distanceSlider.addEventListener('input', () => {
            console.log('[Events] Distance slider input event. Value:', DOM.distanceSlider.value);
            DOM.distanceValueSpan.textContent = `${DOM.distanceSlider.value} km`;
        });
        // Initial display update
        DOM.distanceValueSpan.textContent = `${DOM.distanceSlider.value} km`;
    } else {
        console.error('[Events] Distance slider or value span not found in DOM.');
    }

    // Table sorting (event delegation on the container)
    if (DOM.schoolTableContainer) {
        DOM.schoolTableContainer.addEventListener('click', (event) => {
            if (event.target.tagName === 'TH' && event.target.dataset.sortable) {
                const column = event.target.dataset.column;
                if (column) {
                    handleSort(column);
                }
            }
        });
    } else {
        console.error('[Events] School table container not found in DOM.');
    }

    // Compare functionality (Add listeners for checkboxes and clear button)
    if (DOM.schoolTableContainer) {
        DOM.schoolTableContainer.addEventListener('change', (event) => {
            if (event.target.type === 'checkbox' && event.target.classList.contains('compare-checkbox')) {
                // Handle checkbox change (implementation needed in ui.js or here)
                UI.handleCompareCheckboxChange(event.target);
            }
        });
    }
    if (DOM.clearCompareButton) {
        DOM.clearCompareButton.addEventListener('click', UI.clearCompareTable);
    } else {
        console.error('[Events] Clear compare button not found in DOM.');
    }

    console.log('[Events] Event listeners setup complete.');
}