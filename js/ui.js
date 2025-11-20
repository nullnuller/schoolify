import * as DOM from './dom.js'; // Ensure DOM elements are imported if not already
import * as Data from './data.js'; // Add this import to fix the Data reference error
import { MAP_INITIAL_ZOOM, MAP_SCHOOL_ZOOM } from './config.js'; // Assuming config.js for map constants
// Add the DEFAULT_METRIC_WEIGHTS constant definition and export it
export const DEFAULT_METRIC_WEIGHTS = {
    'Median_VCE_Score': 40,
    'Pct_Scores_40_Plus': 40,
    'Completion_Rate': 10,
    'Tertiary_Application_Rate': 10
};
// import * as DOM from './dom.js'; // Ensure DOM is imported 
// import { populateAdvancedMetricSliders } from './ui.js'; // Not needed if in same file
export function setInitialState() {
    // Call populateAdvancedMetricSliders to set up the sliders.
    // This function should already be defined in this file (ui.js).
    if (typeof populateAdvancedMetricSliders === 'function') {
        populateAdvancedMetricSliders();
    } else {
        // This else block is a safeguard; populateAdvancedMetricSliders should exist in ui.js
        console.error('[UI] setInitialState: populateAdvancedMetricSliders function not found in ui.js.');
    }

    // Ensure the advanced metrics section is hidden by default,
    // matching its initial state in index.html.
    if (DOM.advancedMetricsSection) {
        DOM.advancedMetricsSection.style.display = 'none';
    }

    // You can add any other data-independent UI initializations here.
    // For example, setting default text or states for elements not handled elsewhere.

    console.log('[UI] Initial state configured by setInitialState.');
}

/**
 * Populates the advanced metric sliders in the UI.
 * It creates sliders for each metric defined in DEFAULT_METRIC_WEIGHTS.
 */
export function populateAdvancedMetricSliders() {
    const slidersContainer = document.getElementById('advanced-metrics-sliders-container'); // Changed here
    if (!slidersContainer) {
        console.warn('[UI] Advanced metrics sliders container not found.');
        return;
    }

    slidersContainer.innerHTML = ''; // Clear existing sliders

    for (const metricName in DEFAULT_METRIC_WEIGHTS) {
        const sliderId = `slider-${metricName.replace(/\s+/g, '-')}`;
        const valueId = `value-${metricName.replace(/\s+/g, '-')}`;

        const sliderDiv = document.createElement('div');
        sliderDiv.classList.add('slider-group');

        const label = document.createElement('label');
        label.setAttribute('for', sliderId);
        label.textContent = `${metricName}: `;
        sliderDiv.appendChild(label);

        const slider = document.createElement('input');
        slider.setAttribute('type', 'range');
        slider.setAttribute('id', sliderId);
        slider.setAttribute('min', '0');
        slider.setAttribute('max', '100');
        slider.setAttribute('value', DEFAULT_METRIC_WEIGHTS[metricName]); // Set default value
        slider.dataset.metricName = metricName; // Store metric name for easier access
        sliderDiv.appendChild(slider);

        const valueSpan = document.createElement('span');
        valueSpan.setAttribute('id', valueId);
        valueSpan.textContent = DEFAULT_METRIC_WEIGHTS[metricName]; // Display default value
        sliderDiv.appendChild(valueSpan);

        slidersContainer.appendChild(sliderDiv);

        // Add event listener to update display and adjust other sliders
        // This event listener should be added in events.js to keep UI and event logic separate
        // For now, keeping it here if it's tightly coupled with slider creation.
        // Consider moving to events.js if adjustOtherMetricSliders is complex or involves more state.
        slider.addEventListener('input', (event) => {
            document.getElementById(valueId).textContent = event.target.value;
            adjustOtherMetricSliders(event.target.id, parseInt(event.target.value, 10));
        });
    }
    console.log('[UI] Advanced metric sliders populated.');
}

/**
 * Adjusts other metric sliders to ensure their sum remains 100.
 * @param {string} changedSliderId - The ID of the slider that was changed.
 * @param {number} changedSliderValue - The new value of the changed slider.
 */
export function adjustOtherMetricSliders(changedSliderId, changedSliderValue) {
    const sliders = document.querySelectorAll('#advanced-metrics-sliders-container input[type="range"]');
    let totalValue = 0;
    sliders.forEach(s => totalValue += parseInt(s.value, 10));

    const otherSliders = Array.from(sliders).filter(s => s.id !== changedSliderId);
    const changedSlider = document.getElementById(changedSliderId); // Changed here

    if (!changedSlider) return;

    let currentSum = 0;
    sliders.forEach(s => {
        currentSum += parseInt(s.value, 10);
    });

    let diff = 100 - currentSum; // How much we need to adjust to get back to 100

    // Distribute the difference among other sliders proportionally or simply
    // This is a simple distribution logic. More complex logic might be needed.
    if (otherSliders.length > 0) {
        const adjustmentPerSlider = diff / otherSliders.length;

        otherSliders.forEach(slider => {
            let newValue = parseInt(slider.value, 10) + adjustmentPerSlider;
            if (newValue < 0) newValue = 0;
            if (newValue > 100) newValue = 100;
            slider.value = Math.round(newValue); // Use Math.round to avoid fractional values
            document.getElementById(`value-${slider.dataset.metricName.replace(/\s+/g, '-')}`).textContent = slider.value;
        });

        // Final check to ensure sum is 100 due to rounding
        let finalSum = 0;
        sliders.forEach(s => finalSum += parseInt(s.value, 10));
        let finalDiff = 100 - finalSum;

        if (finalDiff !== 0 && otherSliders.length > 0) {
            // Apply remaining difference to the first "other" slider that can take it
            for (let slider of otherSliders) {
                let currentVal = parseInt(slider.value, 10);
                if (currentVal + finalDiff >= 0 && currentVal + finalDiff <= 100) {
                    slider.value = currentVal + finalDiff;
                    document.getElementById(`value-${slider.dataset.metricName.replace(/\s+/g, '-')}`).textContent = slider.value;
                    break;
                }
            }
        }
    } // This closes: if (otherSliders.length > 0)
    console.log('[UI] Sliders adjusted.'); // You can keep or remove this console.log
} // <<< Add this closing brace for adjustOtherMetricSliders

// Ensure getAdvancedMetricWeights is defined and exported
export function getAdvancedMetricWeights() {
    const weights = {};
    // Use the DOM element from dom.js, fallback to getElementById if necessary
    const slidersContainer = DOM.advancedMetricsSlidersContainer || document.getElementById('advanced-metrics-sliders-container');

    if (slidersContainer) {
        const sliders = slidersContainer.querySelectorAll('input[type="range"]');
        sliders.forEach(slider => {
            const metricName = slider.dataset.metricName; // metricName was stored in dataset during slider creation
            if (metricName) {
                weights[metricName] = parseInt(slider.value, 10);
            }
        });
        console.log('[UI] Retrieved advanced metric weights:', weights);
    } else {
        console.error('[UI] Advanced metrics sliders container not found for getAdvancedMetricWeights.');
    }
    return weights;
}

/**
 * Resets all advanced metric sliders to their default values.
 */
export function resetAdvancedMetricSliders() {
    for (const metricName in DEFAULT_METRIC_WEIGHTS) {
        const sliderId = `slider-${metricName.replace(/\s+/g, '-')}`;
        const valueId = `value-${metricName.replace(/\s+/g, '-')}`;
        const slider = document.getElementById(sliderId); // Changed here
        const valueSpan = document.getElementById(valueId); // Changed here

        if (slider && valueSpan) {
            slider.value = DEFAULT_METRIC_WEIGHTS[metricName];
            valueSpan.textContent = DEFAULT_METRIC_WEIGHTS[metricName];
        }
    }
    console.log("[UI] Advanced metric sliders reset to default values.");
}

/**
 * Creates table headers.
 * @param {Array<string>} columns - Array of column names.
 * @returns {HTMLTableSectionElement} The THEAD element.
 */
function createTableHeaders(columns) {
    const thead = document.createElement('thead');
    const headerRow = document.createElement('tr');
    columns.forEach(column => {
        const th = document.createElement('th');
        // Capitalize each word in the header
        th.textContent = column.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
        th.dataset.column = column; // Store original column name for sorting
        th.dataset.sortable = 'true'; // Make all columns sortable
        th.style.cursor = 'pointer'; // Add pointer cursor to indicate sortable
        headerRow.appendChild(th);
    });
    thead.appendChild(headerRow);
    return thead;
}

/**
 * Displays school data in a table.
 * @param {Array<Object>} schools - Array of school objects to display.
 * @param {string} [title='Filtered Schools'] - Title for the results table.
 */
/**
 * Displays the school data in a table format.
 * @param {Array} schools - Array of school objects to display.
 * @param {string} [titleText] - Optional title text for the results section.
 */
export function displaySchoolTable(schools, title = 'School Results') {
    console.log(`[UI] Displaying school table with ${schools.length} schools.`);

    if (!DOM.schoolTableContainer) {
        console.error('[UI] School table container not found.');
        return;
    }

    // Update the results title if it exists
    if (DOM.resultsTitle) {
        DOM.resultsTitle.textContent = title;
    }

    // Clear the container
    DOM.schoolTableContainer.innerHTML = '';

    if (schools.length === 0) {
        DOM.schoolTableContainer.innerHTML = '<p>No schools found matching your criteria.</p>';
        return;
    }

    // Create the table
    const table = document.createElement('table');
    table.classList.add('school-table');

    // Determine columns to display
    const columnsToDisplay = [
        'name', 'type', 'suburb_name', 'rank'
    ];

    // Add distance column if available in the data
    if (schools.some(school => school.distance !== undefined)) {
        columnsToDisplay.push('distance');
    }

    // Create table headers
    const thead = createTableHeaders(columnsToDisplay);
    table.appendChild(thead);

    // Create table body
    const tbody = document.createElement('tbody');
    schools.forEach(school => {
        const row = document.createElement('tr');

        columnsToDisplay.forEach(column => {
            const cell = document.createElement('td');

            if (column === 'distance' && school.distance !== undefined) {
                // Format distance to 1 decimal place and add 'km'
                cell.textContent = `${school.distance.toFixed(1)} km`;
            } else {
                cell.textContent = school[column] !== undefined ? school[column] : 'N/A';
                export function displayTrendCharts(trendData) {
                    console.log('[UI] Displaying trend charts with data:', trendData);
                    const chartsContainer = DOM.chartsContainer;

                    if (!chartsContainer) {
                        console.error('[UI] Charts container not found in DOM');
                        return;
                    }

                    // Clear previous charts
                    chartsContainer.innerHTML = '';

                    // Create container for rank trend chart
                    const rankTrendContainer = document.createElement('div');
                    rankTrendContainer.className = 'chart-container';
                    rankTrendContainer.style.height = '300px';
                    rankTrendContainer.style.width = '100%';
                    rankTrendContainer.style.marginBottom = '20px';

                    // Create canvas for rank trend chart
                    const rankTrendCanvas = document.createElement('canvas');
                    rankTrendCanvas.id = 'rankTrendChart';
                    rankTrendContainer.appendChild(rankTrendCanvas);

                    // Add title for rank trend chart
                    const rankTrendTitle = document.createElement('h3');
                    rankTrendTitle.textContent = 'School Rank Trends (Last 5 Years)';
                    rankTrendTitle.style.textAlign = 'center';
                    rankTrendContainer.insertBefore(rankTrendTitle, rankTrendCanvas);

                    chartsContainer.appendChild(rankTrendContainer);

                    // Create and render the rank trend chart if we have data
                    if (trendData && trendData.rankTrends && trendData.rankTrends.labels && trendData.rankTrends.datasets) {
                        new Chart(rankTrendCanvas, {
                            type: 'line',
                            data: {
                                labels: trendData.rankTrends.labels,
                                datasets: trendData.rankTrends.datasets
                            },
                            options: {
                                responsive: true,
                                maintainAspectRatio: false,
                                scales: {
                                    y: {
                                        reverse: true, // Higher rank = lower number is better
                                        title: {
                                            display: true,
                                            text: 'Rank'
                                        }
                                    },
                                    x: {
                                        title: {
                                            display: true,
                                            text: 'Year'
                                        }
                                    }
                                },
                                plugins: {
                                    legend: {
                                        position: 'top',
                                    },
                                    tooltip: {
                                        callbacks: {
                                            label: function (context) {
                                                return `${context.dataset.label}: Rank ${context.raw}`;
                                            }
                                        }
                                    }
                                }
                            }
                        });
                        console.log('[UI] Rank trend chart created successfully');
                    } else {
                        // Display a message if no trend data is available
                        const noDataMessage = document.createElement('p');
                        noDataMessage.textContent = 'No trend data available for the selected schools.';
                        noDataMessage.style.textAlign = 'center';
                        rankTrendContainer.appendChild(noDataMessage);
                        console.log('[UI] No rank trend data available to display');
                    }

                    // Create containers for distribution charts (rank and type)
                    const distributionChartsRow = document.createElement('div');
                    distributionChartsRow.className = 'charts-row';
                    distributionChartsRow.style.display = 'flex';
                    distributionChartsRow.style.justifyContent = 'space-between';
                    distributionChartsRow.style.marginTop = '20px';

                    // Rank distribution chart
                    const rankDistContainer = document.createElement('div');
                    rankDistContainer.className = 'chart-container';
                    rankDistContainer.style.width = '48%';
                    rankDistContainer.style.height = '250px';

                    const rankDistTitle = document.createElement('h3');
                    rankDistTitle.textContent = 'Rank Distribution';
                    rankDistTitle.style.textAlign = 'center';
                    rankDistContainer.appendChild(rankDistTitle);

                    const rankDistCanvas = document.createElement('canvas');
                    rankDistCanvas.id = 'rankDistributionChart';
                    rankDistContainer.appendChild(rankDistCanvas);

                    // Type distribution chart
                    const typeDistContainer = document.createElement('div');
                    typeDistContainer.className = 'chart-container';
                    typeDistContainer.style.width = '48%';
                    typeDistContainer.style.height = '250px';

                    const typeDistTitle = document.createElement('h3');
                    typeDistTitle.textContent = 'School Type Distribution';
                    typeDistTitle.style.textAlign = 'center';
                    typeDistContainer.appendChild(typeDistTitle);

                    const typeDistCanvas = document.createElement('canvas');
                    typeDistCanvas.id = 'typeDistributionChart';
                    typeDistContainer.appendChild(typeDistCanvas);

                    distributionChartsRow.appendChild(rankDistContainer);
                    distributionChartsRow.appendChild(typeDistContainer);
                    chartsContainer.appendChild(distributionChartsRow);

                    // Create and render the rank distribution chart
                    if (trendData && trendData.rankDistribution && trendData.rankDistribution.datasets) {
                        new Chart(rankDistCanvas, {
                            type: 'bar',
                            data: trendData.rankDistribution,
                            options: {
                                responsive: true,
                                maintainAspectRatio: false,
                                scales: {
                                    y: {
                                        beginAtZero: true,
                                        title: {
                                            display: true,
                                            text: 'Number of Schools'
                                        }
                                    },
                                    x: {
                                        title: {
                                            display: true,
                                            text: 'Rank Range'
                                        }
                                    }
                                },
                                plugins: {
                                    legend: {
                                        display: false
                                    }
                                }
                            }
                        });
                        console.log('[UI] Rank distribution chart created successfully');
                    }

                    // Create and render the type distribution chart
                    if (trendData && trendData.typeDistribution && trendData.typeDistribution.datasets) {
                        new Chart(typeDistCanvas, {
                            type: 'pie',
                            data: trendData.typeDistribution,
                            options: {
                                responsive: true,
                                maintainAspectRatio: false,
                                plugins: {
                                    legend: {
                                        position: 'right'
                                    },
                                    tooltip: {
                                        callbacks: {
                                            label: function (context) {
                                                const label = context.label || '';
                                                const value = context.raw || 0;
                                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                                const percentage = Math.round((value / total) * 100);
                                                return `${label}: ${value} (${percentage}%)`;
                                            }
                                        }
                                    }
                                }
                            }
                        });
                        console.log('[UI] Type distribution chart created successfully');
                    }
                }

                /**
                 * Displays statistics (e.g., total schools, average rank).
                 * @param {Object} stats - Statistics object.
                 */
                export function displayStatistics(schools, userLocation) {
                    if (!schools || schools.length === 0) {
                        DOM.statsContainer.innerHTML = '<p>No schools to analyze.</p>';
                        return;
                    }

                    // Calculate basic statistics
                    const statistics = calculateStatistics(schools, userLocation);

                    // Create a more informative statistics display
                    let statsHTML = '<div class="statistics-grid">';

                    // School count statistics
                    statsHTML += '<div class="stat-card">';
                    statsHTML += '<h3>School Count</h3>';
                    statsHTML += `<p><strong>Total Schools:</strong> ${statistics.totalSchools}</p>`;
                    statsHTML += `<p><strong>By Type:</strong></p>`;
                    statsHTML += '<ul>';
                    for (const [type, count] of Object.entries(statistics.typeDistribution)) {
                        const percentage = ((count / statistics.totalSchools) * 100).toFixed(1);
                        statsHTML += `<li>${type || 'Unknown'}: ${count} (${percentage}%)</li>`;
                    }
                    statsHTML += '</ul>';
                    statsHTML += '</div>';

                    // Score statistics
                    statsHTML += '<div class="stat-card">';
                    statsHTML += '<h3>School Scores</h3>';
                    statsHTML += `<p><strong>Average Score:</strong> ${statistics.averageScore.toFixed(1)}</p>`;
                    statsHTML += `<p><strong>Highest Score:</strong> ${statistics.highestScore.toFixed(1)}</p>`;
                    statsHTML += `<p><strong>Lowest Score:</strong> ${statistics.lowestScore.toFixed(1)}</p>`;
                    statsHTML += `<p><strong>Score Range:</strong> ${(statistics.highestScore - statistics.lowestScore).toFixed(1)}</p>`;
                    statsHTML += '</div>';

                    // Distance statistics (only if userLocation is provided)
                    if (userLocation && userLocation.lat && userLocation.lng) {
                        statsHTML += '<div class="stat-card">';
                        statsHTML += '<h3>Distance Analysis</h3>';

                        // Fix for the averageDistance.toFixed error
                        const avgDistance = typeof statistics.averageDistance === 'number' ?
                            statistics.averageDistance.toFixed(2) : 'N/A';

                        statsHTML += `<p><strong>Average Distance:</strong> ${avgDistance} km</p>`;
                        statsHTML += `<p><strong>Nearest School:</strong> ${statistics.minDistance.toFixed(2)} km</p>`;
                        statsHTML += `<p><strong>Farthest School:</strong> ${statistics.maxDistance.toFixed(2)} km</p>`;

                        // Add school density information
                        const schoolsWithin5km = schools.filter(s => s.distance && s.distance < 5).length;
                        const schoolsWithin10km = schools.filter(s => s.distance && s.distance < 10).length;
                        statsHTML += `<p><strong>Schools within 5km:</strong> ${schoolsWithin5km}</p>`;
                        statsHTML += `<p><strong>Schools within 10km:</strong> ${schoolsWithin10km}</p>`;
                        statsHTML += '</div>';
                    }

                    // Rank statistics
                    statsHTML += '<div class="stat-card">';
                    statsHTML += '<h3>Ranking Analysis</h3>';
                    statsHTML += `<p><strong>Average Rank:</strong> ${statistics.averageRank.toFixed(0)}</p>`;
                    statsHTML += `<p><strong>Top 10% Count:</strong> ${statistics.topTenPercentCount}</p>`;
                    statsHTML += `<p><strong>Top 25% Count:</strong> ${statistics.topQuarterCount}</p>`;
                    statsHTML += '</div>';

                    statsHTML += '</div>'; // Close statistics-grid

                    DOM.statsContainer.innerHTML = statsHTML;

                    // Add CSS for the statistics grid if not already in style.css
                    const styleElement = document.createElement('style');
                    styleElement.textContent = `
        .statistics-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 1rem;
        }
        .stat-card {
            background-color: #f8f9fa;
            border-radius: 8px;
            padding: 1rem;
            box-shadow: 0 2px 4px rgba(0,0,0,0.05);
        }
        .stat-card h3 {
            color: #357ABD;
            margin-bottom: 0.5rem;
            font-size: 1.1rem;
            border-bottom: 1px solid #e9ecef;
            padding-bottom: 0.5rem;
        }
    `;
                    document.head.appendChild(styleElement);
                }

                // Helper function to calculate statistics
                export function calculateStatistics(schools, userLocation) {
                    const statistics = {
                        totalSchools: schools.length,
                        typeDistribution: {},
                        averageScore: 0,
                        highestScore: 0,
                        lowestScore: 100,
                        averageRank: 0,
                        topTenPercentCount: 0,
                        topQuarterCount: 0,
                        averageDistance: 0,
                        minDistance: Infinity,
                        maxDistance: 0
                    };

                    // Calculate type distribution
                    schools.forEach(school => {
                        const type = school.type || 'Unknown';
                        statistics.typeDistribution[type] = (statistics.typeDistribution[type] || 0) + 1;

                        // Score statistics
                        if (school.score_2023) {
                            statistics.averageScore += school.score_2023;
                            statistics.highestScore = Math.max(statistics.highestScore, school.score_2023);
                            statistics.lowestScore = Math.min(statistics.lowestScore, school.score_2023);
                        }

                        // Rank statistics
                        if (school.rank) {
                            statistics.averageRank += school.rank;
                            if (school.rank <= 50) statistics.topTenPercentCount++;
                            if (school.rank <= 125) statistics.topQuarterCount++;
                        }

                        // Distance statistics
                        if (userLocation && school.distance !== undefined) {
                            statistics.averageDistance += school.distance;
                            statistics.minDistance = Math.min(statistics.minDistance, school.distance);
                            statistics.maxDistance = Math.max(statistics.maxDistance, school.distance);
                        }
                    });

                    // Calculate averages
                    if (schools.length > 0) {
                        statistics.averageScore /= schools.length;
                        statistics.averageRank /= schools.length;

                        if (userLocation) {
                            statistics.averageDistance /= schools.length;
                        }
                    }

                    return statistics;
                }
                // Module-scoped variables for the map and markers layer were declared earlier
                // Add this at the top of the file with other module-level variables
                let map = null;
                let markersLayer = null;

                // Then update the initializeMap function
                export function initializeMap() {
                    console.log('[UI] Initializing map...');
                    if (!DOM.mapContainer) {
                        console.error('[UI] Map container not found in DOM.');
                        return;
                    }

                    try {
                        // Initialize the map with a default view of Victoria, Australia
                        map = L.map(DOM.mapContainer).setView([-37.8136, 144.9631], MAP_INITIAL_ZOOM);

                        // Add the OpenStreetMap tile layer
                        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        }).addTo(map);

                        // Initialize the markers layer group
                        markersLayer = L.layerGroup().addTo(map);

                        console.log('[UI] Map initialized successfully.');
                    } catch (error) {
                        console.error('[UI] Error initializing map:', error);
                    }
                }

                // And update the displayMapMarkers function
                export function displayMapMarkers(schools) {
                    console.log('[UI] Displaying map markers for', schools.length, 'schools');

                    if (!map) {
                        console.error('[UI] Map not initialized. Call initializeMap first.');
                        return;
                    }

                    try {
                        // Clear existing markers
                        if (markersLayer) {
                            markersLayer.clearLayers();
                        } else {
                            markersLayer = L.layerGroup().addTo(map);
                        }

                        // Add markers for each school with valid coordinates
                        const validSchools = schools.filter(school =>
                            school.latitude && school.longitude &&
                            !isNaN(school.latitude) && !isNaN(school.longitude));

                        if (validSchools.length === 0) {
                            console.warn('[UI] No schools with valid coordinates to display on map.');
                            return;
                        }

                        // Create bounds to fit all markers
                        const bounds = L.latLngBounds();

                        validSchools.forEach(school => {
                            const marker = L.marker([school.latitude, school.longitude])
                                .bindPopup(`
                    <strong>${school.name}</strong><br>
                    Rank: ${school.rank || 'N/A'}<br>
                    Type: ${school.type || 'Unknown'}<br>
                    ${school.distance ? `Distance: ${school.distance.toFixed(1)} km` : ''}
                `);

                            markersLayer.addLayer(marker);
                            bounds.extend([school.latitude, school.longitude]);
                        });

                        // Remove the problematic code that references undefined statistics
                        // The following lines were causing the error:
                        // const avgDistance = typeof statistics.averageDistance === 'number' ? 
                        // statistics.averageDistance.toFixed(2) : 'N/A';
                        // statsHTML += `<p>Average Distance: ${avgDistance} km</p>`;

                        // Fit the map to the bounds if we have valid schools
                        if (validSchools.length > 0) {
                            map.fitBounds(bounds, { padding: [50, 50] });
                        }

                        console.log('[UI] Map markers displayed successfully.');
                    } catch (error) {
                        console.error('[UI] Error displaying map markers:', error);
                    }
                }

                /**
                 * Updates various UI statistics elements.
                 * @param {Object} stats - An object containing statistics to display.
                 */
                export function updateStatsUI(stats) {
                    if (DOM.statsTotalSchools) DOM.statsTotalSchools.textContent = stats.totalSchools;
                    if (DOM.statsAverageRank) DOM.statsAverageRank.textContent = stats.averageRank || 'N/A';
                    // Add more stats updates as needed
                    console.log('[UI] Stats UI updated.');
                }

                /**
                 * Updates filter control UI elements, e.g., slider max values.
                 * @param {number} maxRank - The maximum rank to set for the rank slider.
                 */
                export function updateFilterControlsUI(maxRank) {
                    if (DOM.rankSlider) {
                        DOM.rankSlider.max = maxRank;
                        // If you want to set the initial value to max:
                        // DOM.rankSlider.value = maxRank;
                        // if (DOM.rankValueDisplay) DOM.rankValueDisplay.textContent = maxRank;
                    }
                    console.log('[UI] Filter controls UI updated.');
                }

                /**
                 * Shows or hides a loading indicator.
                 * @param {boolean} isLoading - True to show, false to hide.
                 */
                export function setLoadingState(isLoading) {
                    if (DOM.loadingIndicator) {
                        DOM.loadingIndicator.style.display = isLoading ? 'block' : 'none';
                    }
                    if (DOM.applyCustomWeightsBtn) {
                        DOM.applyCustomWeightsBtn.disabled = isLoading;
                    }
                    if (DOM.resetWeightsBtn) {
                        DOM.resetWeightsBtn.disabled = isLoading;
                    }
                    // Disable other controls as needed
                }

                /**
                 * Display an error message to the user
                 * @param {string} message - Error message to display
                 */
                export function displayError(message) {
                    console.error(`[UI] Error: ${message}`);

                    // Create or update error message element
                    let errorElement = document.getElementById('error-message');

                    if (!errorElement) {
                        errorElement = document.createElement('div');
                        errorElement.id = 'error-message';
                        errorElement.className = 'error-message';

                        // Insert before the school table container
                        if (DOM.schoolTableContainer && DOM.schoolTableContainer.parentNode) {
                            DOM.schoolTableContainer.parentNode.insertBefore(errorElement, DOM.schoolTableContainer);
                        } else {
                            // Fallback: append to body
                            document.body.appendChild(errorElement);
                        }
                    }

                    errorElement.textContent = message;
                    errorElement.style.display = 'block';
                }

                /**
                 * Clear any displayed error messages
                 */
                export function clearError() {
                    const errorElement = document.getElementById('error-message');
                    if (errorElement) {
                        errorElement.style.display = 'none';
                    }
                }

                export function toggleAdvancedMetricsVisibility() {
                    // Ensure this is the actual body of your function
                    if (DOM.advancedMetricsSection) {
                        const section = DOM.advancedMetricsSection;
                        const isHidden = section.style.display === 'none' || section.style.display === '';
                        section.style.display = isHidden ? 'block' : 'none';
                        console.log(`[UI] Advanced metrics visibility toggled to ${isHidden ? 'visible' : 'hidden'}.`);
                        // You might also want to update the button text, for example:
                        if (DOM.toggleAdvancedMetricsButton) {
                            DOM.toggleAdvancedMetricsButton.textContent = isHidden ? 'Hide Advanced Metrics' : 'Advanced Metrics';
                        }
                    } else {
                        console.error('[UI] Advanced metrics section not found for toggling visibility.');
                    }
                }

                /**
                 * Updates the display for the rank slider's current value.
                 * @param {string|number} value - The current value of the rank slider.
                 */
                export function updateRankValueDisplay(value) {
                    // Ensure DOM.rankValueSpan is correctly defined in your dom.js and imported as DOM
                    if (DOM.rankValueSpan) {
                        DOM.rankValueSpan.textContent = value;
                    } else {
                        console.warn('[UI] Rank value span (e.g., #rank-value) not found in DOM for updateRankValueDisplay.');
                    }
                } // <<< Ensure this closing brace is present and correctly placed.

                // Add to your UI.js file
                export function updateDistanceValueDisplay(value) {
                    const distanceValueDisplay = document.getElementById('distanceValue');
                    if (distanceValueDisplay) {
                        distanceValueDisplay.textContent = value === '50' ? '50+ km' : `${value} km`;
                    }
                }