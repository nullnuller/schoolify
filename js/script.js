// Main application entry point
// IMPORTANT: Ensure this script is included in your HTML with type="module"
// e.g., <script type="module" src="script.js"></script>

import { fetchInitialData } from '../js/data.js';
import { setupEventListeners, handleFilter } from '../js/events.js';
import { setInitialState, displaySchoolTable, displayTrendCharts, displayStatistics, updateRankValueDisplay, initializeMap, populateAdvancedMetricSliders } from '../js/ui.js';
import * as DOM from '../js/dom.js';

document.addEventListener('DOMContentLoaded', async () => {
    console.log('[Main] DOM fully loaded and parsed.');

    try {
        // Set the initial state of the UI elements
        setInitialState();

        // Initialize Advanced Metrics sliders
        populateAdvancedMetricSliders();

        // Initialize the Leaflet map
        initializeMap();

        // Fetch the initial school data
        const dataLoaded = await fetchInitialData();

        if (dataLoaded) {
            console.log('[Main] Initial data loaded successfully.');
            // Set default filter values in the UI (using DOM elements)
            try {
                const fullData = (await import('./data.js')).getFullSchoolData(); // Get data after fetch
                const maxRankInData = fullData.length > 0 ? Math.max(...fullData.map(s => s.rank || 0)) : 500;
                if (DOM.rankSlider) {
                    DOM.rankSlider.max = maxRankInData > 0 ? maxRankInData : 500; // Set slider max based on data
                    DOM.rankSlider.value = DOM.rankSlider.max; // Default slider to max rank
                    updateRankValueDisplay(DOM.rankSlider.value); // Update display
                }
                if (DOM.typeFilterSelect) {
                    DOM.typeFilterSelect.value = ''; // Default to 'All'
                }
                if (DOM.levelFilterSelect) {
                    DOM.levelFilterSelect.value = ''; // Default to 'All' levels
                }
                console.log('[Main] Default filters UI set.');

                // Apply initial filter (show all schools initially)
                await handleFilter(); // Call handleFilter from events.js
                console.log('[Main] Initial filter applied to show all schools.');

            } catch (error) {
                console.error('[Main] Error setting default filters or applying initial filter:', error);
                if (DOM.schoolTableContainer) {
                    DOM.schoolTableContainer.innerHTML = '<p>Error initializing filters. Please try searching manually.</p>';
                }
            }
        } else {
            console.error('[Main] Failed to load initial school data.');
            // Display error message in the UI
            if (DOM.schoolTableContainer) {
                DOM.schoolTableContainer.innerHTML = '<p>Error loading school data. Please try refreshing the page.</p>';
            }
            if (DOM.chartsContainer) DOM.chartsContainer.innerHTML = '';
            if (DOM.statsContainer) DOM.statsContainer.innerHTML = '';
        }

        // Setup all event listeners for user interactions
        setupEventListeners();

        console.log('[Main] Application initialization complete.');
    } catch (error) {
        console.error('[Main] Critical error during application initialization:', error);
        alert('An error occurred while initializing the application. Please refresh the page and try again.');
    }
});