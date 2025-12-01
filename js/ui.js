import * as DOM from './dom.js';
import * as Data from './data.js';
import { MAP_INITIAL_ZOOM, MAP_SCHOOL_ZOOM } from './config.js';

export const DEFAULT_METRIC_WEIGHTS = {
    'Median_VCE_Score': 40,
    'Pct_Scores_40_Plus': 40,
    'Completion_Rate': 10,
    'Tertiary_Application_Rate': 10
};

export function setInitialState() {
    if (typeof populateAdvancedMetricSliders === 'function') {
        populateAdvancedMetricSliders();
    } else {
        console.error('[UI] setInitialState: populateAdvancedMetricSliders function not found in ui.js.');
    }

    if (DOM.advancedMetricsSection) {
        DOM.advancedMetricsSection.style.display = 'none';
    }

    console.log('[UI] Initial state configured by setInitialState.');
}

export function populateAdvancedMetricSliders() {
    const slidersContainer = document.getElementById('advanced-metrics-sliders-container');
    if (!slidersContainer) {
        console.warn('[UI] Advanced metrics sliders container not found.');
        return;
    }

    slidersContainer.innerHTML = '';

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
        slider.setAttribute('value', DEFAULT_METRIC_WEIGHTS[metricName]);
        slider.dataset.metricName = metricName;
        sliderDiv.appendChild(slider);

        const valueSpan = document.createElement('span');
        valueSpan.setAttribute('id', valueId);
        valueSpan.textContent = DEFAULT_METRIC_WEIGHTS[metricName];
        sliderDiv.appendChild(valueSpan);

        slidersContainer.appendChild(sliderDiv);

        slider.addEventListener('input', (event) => {
            document.getElementById(valueId).textContent = event.target.value;
            adjustOtherMetricSliders(event.target.id, parseInt(event.target.value, 10));
        });
    }
    console.log('[UI] Advanced metric sliders populated.');
}

export function adjustOtherMetricSliders(changedSliderId, changedSliderValue) {
    const sliders = document.querySelectorAll('#advanced-metrics-sliders-container input[type="range"]');
    let totalValue = 0;
    sliders.forEach(s => totalValue += parseInt(s.value, 10));

    const otherSliders = Array.from(sliders).filter(s => s.id !== changedSliderId);
    const changedSlider = document.getElementById(changedSliderId);

    if (!changedSlider) return;

    let currentSum = 0;
    sliders.forEach(s => {
        currentSum += parseInt(s.value, 10);
    });

    let diff = 100 - currentSum;

    if (otherSliders.length > 0) {
        const adjustmentPerSlider = diff / otherSliders.length;

        otherSliders.forEach(slider => {
            let newValue = parseInt(slider.value, 10) + adjustmentPerSlider;
            if (newValue < 0) newValue = 0;
            if (newValue > 100) newValue = 100;
            slider.value = Math.round(newValue);
            document.getElementById(`value-${slider.dataset.metricName.replace(/\s+/g, '-')}`).textContent = slider.value;
        });

        let finalSum = 0;
        sliders.forEach(s => finalSum += parseInt(s.value, 10));
        let finalDiff = 100 - finalSum;

        if (finalDiff !== 0 && otherSliders.length > 0) {
            for (let slider of otherSliders) {
                let currentVal = parseInt(slider.value, 10);
                if (currentVal + finalDiff >= 0 && currentVal + finalDiff <= 100) {
                    slider.value = currentVal + finalDiff;
                    document.getElementById(`value-${slider.dataset.metricName.replace(/\s+/g, '-')}`).textContent = slider.value;
                    break;
                }
            }
        }
    }
    console.log('[UI] Sliders adjusted.');
}

export function getAdvancedMetricWeights() {
    const weights = {};
    const slidersContainer = DOM.advancedMetricsSlidersContainer || document.getElementById('advanced-metrics-sliders-container');

    if (slidersContainer) {
        const sliders = slidersContainer.querySelectorAll('input[type="range"]');
        sliders.forEach(slider => {
            const metricName = slider.dataset.metricName;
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

export function resetAdvancedMetricSliders() {
    for (const metricName in DEFAULT_METRIC_WEIGHTS) {
        const sliderId = `slider-${metricName.replace(/\s+/g, '-')}`;
        const valueId = `value-${metricName.replace(/\s+/g, '-')}`;
        const slider = document.getElementById(sliderId);
        const valueSpan = document.getElementById(valueId);

        if (slider && valueSpan) {
            slider.value = DEFAULT_METRIC_WEIGHTS[metricName];
            valueSpan.textContent = DEFAULT_METRIC_WEIGHTS[metricName];
        }
    }
    console.log("[UI] Advanced metric sliders reset to default values.");
}

function createTableHeaders(columns) {
    const thead = document.createElement('thead');
    const headerRow = document.createElement('tr');

    // Add Compare Header
    const compareTh = document.createElement('th');
    compareTh.textContent = 'Compare';
    headerRow.appendChild(compareTh);

    columns.forEach(column => {
        const th = document.createElement('th');
        th.textContent = column.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
        th.dataset.column = column;
        th.dataset.sortable = 'true';
        th.style.cursor = 'pointer';
        headerRow.appendChild(th);
    });
    thead.appendChild(headerRow);
    return thead;
}

export function displaySchoolTable(schools, title = 'School Results') {
    console.log(`[UI] Displaying school table with ${schools.length} schools.`);

    if (!DOM.schoolTableContainer) {
        console.error('[UI] School table container not found.');
        return;
    }

    if (DOM.resultsTitle) {
        DOM.resultsTitle.textContent = title;
    }

    DOM.schoolTableContainer.innerHTML = '';

    if (schools.length === 0) {
        DOM.schoolTableContainer.innerHTML = '<p>No schools found matching your criteria.</p>';
        return;
    }

    const table = document.createElement('table');
    table.classList.add('school-table');

    const columnsToDisplay = ['name', 'type', 'suburb_name', 'rank'];

    if (schools.some(school => school.distance !== undefined)) {
        columnsToDisplay.push('distance');
    }

    const thead = createTableHeaders(columnsToDisplay);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    schools.forEach(school => {
        const row = document.createElement('tr');

        // Add Compare Checkbox Cell
        const compareTd = document.createElement('td');
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.classList.add('compare-checkbox');
        checkbox.dataset.schoolId = school.id;
        checkbox.dataset.schoolName = school.name;

        if (selectedSchoolsForComparison.some(s => s.id == school.id)) {
            checkbox.checked = true;
        }

        checkbox.addEventListener('change', () => handleCompareCheckboxChange(checkbox));
        compareTd.appendChild(checkbox);
        row.appendChild(compareTd);

        columnsToDisplay.forEach(column => {
            const cell = document.createElement('td');
            if (column === 'distance' && school.distance !== undefined) {
                cell.textContent = `${school.distance.toFixed(1)} km`;
            } else {
                cell.textContent = school[column] !== undefined ? school[column] : 'N/A';
            }
            row.appendChild(cell);
        });
        tbody.appendChild(row);
    });

    table.appendChild(tbody);
    DOM.schoolTableContainer.appendChild(table);

    displayMapMarkers(schools);
}

export function displayTrendCharts(trendData) {
    console.log('[UI] Displaying trend charts with data:', trendData);
    const chartsContainer = DOM.chartsContainer;

    if (!chartsContainer) {
        console.error('[UI] Charts container not found in DOM');
        return;
    }

    chartsContainer.innerHTML = '';

    const rankTrendContainer = document.createElement('div');
    rankTrendContainer.className = 'chart-container';
    rankTrendContainer.style.height = '300px';
    rankTrendContainer.style.width = '100%';
    rankTrendContainer.style.marginBottom = '20px';

    const rankTrendCanvas = document.createElement('canvas');
    rankTrendCanvas.id = 'rankTrendChart';
    rankTrendContainer.appendChild(rankTrendCanvas);

    const rankTrendTitle = document.createElement('h3');
    rankTrendTitle.textContent = 'School Rank Trends (Last 5 Years)';
    rankTrendTitle.style.textAlign = 'center';
    rankTrendContainer.insertBefore(rankTrendTitle, rankTrendCanvas);

    chartsContainer.appendChild(rankTrendContainer);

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
                        reverse: true,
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
        const noDataMessage = document.createElement('p');
        noDataMessage.textContent = 'No trend data available for the selected schools.';
        noDataMessage.style.textAlign = 'center';
        rankTrendContainer.appendChild(noDataMessage);
        console.log('[UI] No rank trend data available to display');
    }

    const distributionChartsRow = document.createElement('div');
    distributionChartsRow.className = 'charts-row';
    distributionChartsRow.style.display = 'flex';
    distributionChartsRow.style.justifyContent = 'space-between';
    distributionChartsRow.style.marginTop = '20px';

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

export function displayStatistics(schools, userLocation) {
    if (!schools || schools.length === 0) {
        DOM.statsContainer.innerHTML = '<p>No schools to analyze.</p>';
        return;
    }

    const statistics = calculateStatistics(schools, userLocation);

    let statsHTML = '<div class="statistics-grid">';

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

    statsHTML += '<div class="stat-card">';
    statsHTML += '<h3>School Scores</h3>';
    statsHTML += `<p><strong>Average Score:</strong> ${statistics.averageScore.toFixed(1)}</p>`;
    statsHTML += `<p><strong>Highest Score:</strong> ${statistics.highestScore.toFixed(1)}</p>`;
    statsHTML += `<p><strong>Lowest Score:</strong> ${statistics.lowestScore.toFixed(1)}</p>`;
    statsHTML += `<p><strong>Score Range:</strong> ${(statistics.highestScore - statistics.lowestScore).toFixed(1)}</p>`;
    statsHTML += '</div>';

    if (userLocation && userLocation.lat && userLocation.lng) {
        statsHTML += '<div class="stat-card">';
        statsHTML += '<h3>Distance Analysis</h3>';

        const avgDistance = typeof statistics.averageDistance === 'number' ?
            statistics.averageDistance.toFixed(2) : 'N/A';

        statsHTML += `<p><strong>Average Distance:</strong> ${avgDistance} km</p>`;
        statsHTML += `<p><strong>Nearest School:</strong> ${statistics.minDistance.toFixed(2)} km</p>`;
        statsHTML += `<p><strong>Farthest School:</strong> ${statistics.maxDistance.toFixed(2)} km</p>`;

        const schoolsWithin5km = schools.filter(s => s.distance && s.distance < 5).length;
        const schoolsWithin10km = schools.filter(s => s.distance && s.distance < 10).length;
        statsHTML += `<p><strong>Schools within 5km:</strong> ${schoolsWithin5km}</p>`;
        statsHTML += `<p><strong>Schools within 10km:</strong> ${schoolsWithin10km}</p>`;
        statsHTML += '</div>';
    }

    statsHTML += '<div class="stat-card">';
    statsHTML += '<h3>Ranking Analysis</h3>';
    statsHTML += `<p><strong>Average Rank:</strong> ${statistics.averageRank.toFixed(0)}</p>`;
    statsHTML += `<p><strong>Top 10% Count:</strong> ${statistics.topTenPercentCount}</p>`;
    statsHTML += `<p><strong>Top 25% Count:</strong> ${statistics.topQuarterCount}</p>`;
    statsHTML += '</div>';

    statsHTML += '</div>';

    DOM.statsContainer.innerHTML = statsHTML;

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

    schools.forEach(school => {
        const type = school.type || 'Unknown';
        statistics.typeDistribution[type] = (statistics.typeDistribution[type] || 0) + 1;

        if (school.score_2023) {
            statistics.averageScore += school.score_2023;
            statistics.highestScore = Math.max(statistics.highestScore, school.score_2023);
            statistics.lowestScore = Math.min(statistics.lowestScore, school.score_2023);
        }

        if (school.rank) {
            statistics.averageRank += school.rank;
            if (school.rank <= 50) statistics.topTenPercentCount++;
            if (school.rank <= 125) statistics.topQuarterCount++;
        }

        if (userLocation && school.distance !== undefined) {
            statistics.averageDistance += school.distance;
            statistics.minDistance = Math.min(statistics.minDistance, school.distance);
            statistics.maxDistance = Math.max(statistics.maxDistance, school.distance);
        }
    });

    if (schools.length > 0) {
        statistics.averageScore /= schools.length;
        statistics.averageRank /= schools.length;

        if (userLocation) {
            statistics.averageDistance /= schools.length;
        }
    }

    return statistics;
}

let map = null;
let markersLayer = null;

export function initializeMap() {
    console.log('[UI] Initializing map...');
    if (!DOM.mapContainer) {
        console.error('[UI] Map container not found in DOM.');
        return;
    }

    try {
        map = L.map(DOM.mapContainer).setView([-37.8136, 144.9631], MAP_INITIAL_ZOOM);

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }).addTo(map);

        markersLayer = L.layerGroup().addTo(map);

        console.log('[UI] Map initialized successfully.');
    } catch (error) {
        console.error('[UI] Error initializing map:', error);
    }
}

export function displayMapMarkers(schools) {
    console.log('[UI] Displaying map markers for', schools.length, 'schools');

    if (!map) {
        console.error('[UI] Map not initialized. Call initializeMap first.');
        return;
    }

    try {
        if (markersLayer) {
            markersLayer.clearLayers();
        } else {
            markersLayer = L.layerGroup().addTo(map);
        }

        const validSchools = schools.filter(school =>
            school.latitude && school.longitude &&
            !isNaN(school.latitude) && !isNaN(school.longitude));

        if (validSchools.length === 0) {
            console.warn('[UI] No schools with valid coordinates to display on map.');
            return;
        }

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

        if (validSchools.length > 0) {
            map.fitBounds(bounds, { padding: [50, 50] });
        }

        console.log('[UI] Map markers displayed successfully.');
    } catch (error) {
        console.error('[UI] Error displaying map markers:', error);
    }
}

export function updateStatsUI(stats) {
    if (DOM.statsTotalSchools) DOM.statsTotalSchools.textContent = stats.totalSchools;
    if (DOM.statsAverageRank) DOM.statsAverageRank.textContent = stats.averageRank || 'N/A';
    console.log('[UI] Stats UI updated.');
}

export function updateFilterControlsUI(maxRank) {
    if (DOM.rankSlider) {
        DOM.rankSlider.max = maxRank;
    }
    console.log('[UI] Filter controls UI updated.');
}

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
}

export function displayError(message) {
    console.error(`[UI] Error: ${message}`);

    let errorElement = document.getElementById('error-message');

    if (!errorElement) {
        errorElement = document.createElement('div');
        errorElement.id = 'error-message';
        errorElement.className = 'error-message';

        if (DOM.schoolTableContainer && DOM.schoolTableContainer.parentNode) {
            DOM.schoolTableContainer.parentNode.insertBefore(errorElement, DOM.schoolTableContainer);
        } else {
            document.body.appendChild(errorElement);
        }
    }

    errorElement.textContent = message;
    errorElement.style.display = 'block';
}

export function clearError() {
    const errorElement = document.getElementById('error-message');
    if (errorElement) {
        errorElement.style.display = 'none';
    }
}

export function toggleAdvancedMetricsVisibility() {
    if (DOM.advancedMetricsSection) {
        const section = DOM.advancedMetricsSection;
        const isHidden = section.style.display === 'none' || section.style.display === '';
        section.style.display = isHidden ? 'block' : 'none';
        console.log(`[UI] Advanced metrics visibility toggled to ${isHidden ? 'visible' : 'hidden'}.`);
        if (DOM.toggleAdvancedMetricsButton) {
            DOM.toggleAdvancedMetricsButton.textContent = isHidden ? 'Hide Advanced Metrics' : 'Advanced Metrics';
        }
    } else {
        console.error('[UI] Advanced metrics section not found for toggling visibility.');
    }
}

export function updateRankValueDisplay(value) {
    if (DOM.rankValueSpan) {
        DOM.rankValueSpan.textContent = value;
    } else {
        console.warn('[UI] Rank value span (e.g., #rank-value) not found in DOM for updateRankValueDisplay.');
    }
}

let selectedSchoolsForComparison = [];

export function handleCompareCheckboxChange(checkbox) {
    const schoolId = checkbox.dataset.schoolId;
    const schoolName = checkbox.dataset.schoolName;

    if (checkbox.checked) {
        if (selectedSchoolsForComparison.length >= 3) {
            alert('You can compare up to 3 schools at a time.');
            checkbox.checked = false;
            return;
        }
        selectedSchoolsForComparison.push({ id: schoolId, name: schoolName });
    } else {
        selectedSchoolsForComparison = selectedSchoolsForComparison.filter(s => s.id !== schoolId);
    }

    updateComparisonUI();
}

function updateComparisonUI() {
    const compareButton = document.getElementById('compare-button');
    const clearButton = document.getElementById('clear-compare-button');
    const container = DOM.compareContainer;

    if (selectedSchoolsForComparison.length > 0) {
        if (compareButton) compareButton.style.display = 'inline-block';
        if (clearButton) clearButton.style.display = 'inline-block';
    } else {
        if (compareButton) compareButton.style.display = 'none';
        if (clearButton) clearButton.style.display = 'none';
        if (container) container.innerHTML = '';
    }

    if (compareButton) {
        compareButton.onclick = renderComparisonTable;
    }
}

function renderComparisonTable() {
    if (!DOM.compareContainer) return;

    DOM.compareContainer.innerHTML = '<h3>School Comparison</h3>';

    if (selectedSchoolsForComparison.length === 0) return;

    import('./data.js').then(Data => {
        const schoolsToCompare = selectedSchoolsForComparison.map(s => Data.getSchoolById(s.id)).filter(s => s);

        if (schoolsToCompare.length === 0) return;

        const table = document.createElement('table');
        table.classList.add('comparison-table');
        table.style.width = '100%';
        table.style.borderCollapse = 'collapse';
        table.style.marginTop = '10px';

        const thead = document.createElement('thead');
        const headerRow = document.createElement('tr');
        headerRow.innerHTML = '<th>Feature</th>';
        schoolsToCompare.forEach(school => {
            headerRow.innerHTML += `<th>${school.name}</th>`;
        });
        thead.appendChild(headerRow);
        table.appendChild(thead);

        const tbody = document.createElement('tbody');
        const features = [
            { key: 'rank', label: 'Rank' },
            { key: 'score_2023', label: 'Score' },
            { key: 'type', label: 'Type' },
            { key: 'suburb_name', label: 'Suburb' },
            { key: 'Median_VCE_Score', label: 'Median VCE' },
            { key: 'Pct_Scores_40_Plus', label: '% 40+' },
            { key: 'Completion_Rate', label: 'Completion Rate' },
            { key: 'Tertiary_Application_Rate', label: 'Tertiary App Rate' }
        ];

        features.forEach(feature => {
            const row = document.createElement('tr');
            row.innerHTML = `<td><strong>${feature.label}</strong></td>`;
            schoolsToCompare.forEach(school => {
                let val = school[feature.key];
                if (val === undefined || val === null) val = 'N/A';
                if (typeof val === 'number' && feature.key !== 'rank') val = val.toFixed(1);
                row.innerHTML += `<td>${val}</td>`;
            });
            tbody.appendChild(row);
        });

        table.appendChild(tbody);
        DOM.compareContainer.appendChild(table);

        table.querySelectorAll('th, td').forEach(cell => {
            cell.style.border = '1px solid #ddd';
            cell.style.padding = '8px';
            cell.style.textAlign = 'left';
        });
        table.querySelectorAll('th').forEach(th => {
            th.style.backgroundColor = '#f2f2f2';
        });
    });
}

export function clearCompareTable() {
    selectedSchoolsForComparison = [];
    if (DOM.compareContainer) DOM.compareContainer.innerHTML = '';

    const checkboxes = document.querySelectorAll('.compare-checkbox');
    checkboxes.forEach(cb => cb.checked = false);

    updateComparisonUI();
}