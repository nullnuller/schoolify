// --- Constants and DOM Elements --- 
const API_ENDPOINT = '/api/schools'; // Placeholder for a potential backend API
const NEARBY_RADIUS_KM = 15;

document.addEventListener('DOMContentLoaded', () => {
    const searchButton = document.getElementById('search-button');
    const filterButton = document.getElementById('filter-button'); // Added filter button
    const locationInput = document.getElementById('location-input');
    const rankMinInput = document.getElementById('rank-min');
    const rankMaxInput = document.getElementById('rank-max');
    // const suburbFilterInput = document.getElementById('suburb-filter'); // Removed as per previous step
    const typeFilterSelect = document.getElementById('type-filter');
    // const filterButton = document.getElementById('filter-button'); // Removed duplicate declaration
    const schoolTableContainer = document.getElementById('school-table-container');
    const chartsContainer = document.getElementById('charts-container');
    const statsContainer = document.getElementById('stats-container');

// --- Global State ---
let currentDisplayedData = []; // To store the data currently shown in the table for sorting
let sortColumn = null;
let sortDirection = 'asc'; // 'asc' or 'desc'

    searchButton.addEventListener('click', handleSearch); // Initial search/load
    filterButton.addEventListener('click', handleFilter); // Apply filters
    locationInput.addEventListener('keypress', (event) => {
        if (event.key === 'Enter') {
            handleSearch();
        }
    });

    // Load initial data when the page loads
    fetchInitialData(); 

    // --- Event Handlers --- 
    // Removed duplicate handleSearch definition

    // --- Helper Functions (Placeholders) ---
    async function geocodeLocation(location) {
        // Placeholder: Replace with actual geocoding API call (e.g., Google Geocoding API)
        console.warn(`Geocoding placeholder used for: ${location}. Returning dummy coordinates.`);
        // IMPORTANT: Requires an API key and proper setup in a real application.
        // Example dummy coordinates (Melbourne CBD)
        return { lat: -37.8136, lon: 144.9631 }; 
    }

    function calculateDistance(lat1, lon1, lat2, lon2) {
        // Placeholder: Uses Haversine formula (simplified)
        // IMPORTANT: Assumes school data includes 'Latitude' and 'Longitude'
        if (lat2 == null || lon2 == null) return null; // Cannot calculate if school coords are missing

        const R = 6371; // Radius of the Earth in km
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLon = (lon2 - lon1) * Math.PI / 180;
        const a = 
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        const distance = R * c;
        return distance.toFixed(1); // Distance in km, 1 decimal place
    }

    // --- Data Fetching and Processing --- 
    async function fetchAndDisplayResults(location) {
        // Clear previous results and show loading indicators
        schoolTableContainer.innerHTML = '<p>Loading school data...</p>';
        chartsContainer.innerHTML = '<p>Loading ranking trends...</p>';
        statsContainer.innerHTML = '<p>Loading statistics...</p>';

        try {
            // --- Geocoding --- 
            const userCoordinates = await geocodeLocation(location);
            if (!userCoordinates) {
                throw new Error('Could not determine coordinates for the entered location.');
            }
            console.log(`User coordinates for ${location}:`, userCoordinates);

            // --- Placeholder 2: Fetching Data --- 
            // Replace this with actual fetch call to your data source/API
            // const response = await fetch(`${API_ENDPOINT}?lat=${coordinates.lat}&lon=${coordinates.lon}&radius=${NEARBY_RADIUS_KM}`);
            // if (!response.ok) throw new Error('Failed to fetch school data.');
            // const allSchoolData = await response.json();

            // --- Fetching Data from Final Local JSON --- 
            const response = await fetch('./data/school_data_final.json'); // Use the final processed data
            if (!response.ok) throw new Error('Failed to fetch local school data.');
            let allSchoolData = await response.json(); // Let, as it might be filtered

            // --- Calculate Distances (Requires Lat/Lon in school data) ---
            allSchoolData.forEach(school => {
                // IMPORTANT: Assumes keys 'Latitude' and 'Longitude' exist in your JSON data
                school.distance = calculateDistance(
                    userCoordinates.lat, 
                    userCoordinates.lon, 
                    school.Latitude, // Assumed key
                    school.Longitude // Assumed key
                );
            });

            // Store the full dataset (with distances) for filtering
            window.fullSchoolData = allSchoolData;

            // --- Initial Display (Show all initially or based on location search) ---
            // For simplicity, let's display all initially. Location search can be refined later.
            console.log(`Displaying initial data. Location search term: ${location}`);
            const schoolsToDisplay = allSchoolData; // Display all initially
            // Trend and stats data might need adjustment based on final data structure
            // const trendData = extractTrendData(schoolsToDisplay);
            // const statistics = calculateStatistics(schoolsToDisplay);
            const trendData = { rising: [], falling: [] }; // Placeholder until trend logic is updated for final data
            const statistics = null; // Placeholder until stats logic is updated for final data

            // --- Display Results ---
            displaySchoolTable(schoolsToDisplay, 'All Schools'); // Update title
            displayTrendCharts(trendData, 'All Schools');
            displayStatistics(statistics, 'All Schools');

        } catch (error) {
            console.error('Error fetching or displaying results:', error);
            schoolTableContainer.innerHTML = '<p>Error loading school data. Please try again.</p>';
            chartsContainer.innerHTML = '';
            statsContainer.innerHTML = '';
        }
    }

    // --- Filter Handler ---
    // Function to fetch all school data initially
    async function fetchInitialData() {
        try {
            const response = await fetch('data/school_data_final.json'); // Fetch the main data file
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            window.fullSchoolData = await response.json();
            console.log('Initial school data loaded:', window.fullSchoolData);
    
            // Set default filter values
            // rankMinInput.value = ''; // Replaced by slider
            // rankMaxInput.value = ''; // Replaced by slider
            rankSlider.value = rankSlider.min; // Default slider to min value
            rankValueSpan.textContent = rankSlider.value;
            typeFilterSelect.value = ''; // Default to 'All'
    
            // Display initial data
            displaySchoolTable(window.fullSchoolData, 'All Schools');
            // Optionally display initial charts and stats if needed
            // const initialTrendData = extractTrendData(window.fullSchoolData);
            // const initialStatistics = calculateStatistics(window.fullSchoolData);
            // displayTrendCharts(initialTrendData, 'All Schools');
            // displayStatistics(initialStatistics, 'All Schools');

            // Apply default filters (which might be none initially) to display data
            handleFilter(); // Display initial data using the filter function
    
        } catch (error) {
            console.error('Error fetching initial school data:', error);
            alert('Failed to load initial school data. Please check the console for details.');
        }
    }

    // Event Listeners
    searchButton.addEventListener('click', handleSearch);
    filterButton.addEventListener('click', handleFilter);
    rankSlider.addEventListener('input', () => {
        rankValueSpan.textContent = rankSlider.value;
    });

    // Removed redundant DOMContentLoaded listener

    // Function to handle the search button click
    async function handleSearch() {
        const location = locationInput.value.trim();
        if (location) {
            console.log(`Searching for schools near: ${location}`);
            fetchAndDisplayResults(location);
        } else {
            alert('Please enter a suburb or postcode.');
        }
    }

    // Function to handle filter application
    function handleFilter() {
        if (!window.fullSchoolData) {
            // Data should be loaded initially, but keep this check just in case
            alert('Data not loaded yet. Please wait or refresh.');
            return;
        }

        // const rankMin = parseInt(rankMinInput.value) || null; // Replaced by slider
        // const rankMax = parseInt(rankMaxInput.value) || null; // Replaced by slider
        const maxRankFilter = parseInt(rankSlider.value) || null; // Use slider value as max rank
        const suburbFilter = ''; // Suburb filter was removed from HTML
        const typeFilter = typeFilterSelect.value;

        console.log('Applying filters:', { maxRankFilter, suburbFilter, typeFilter });

        const filteredSchools = window.fullSchoolData.filter(school => {
            // Adjust key names based on school_data_final.json
            const rank = parseInt(school.Rank) || Infinity;
            const schoolSuburb = school.Suburb ? school.Suburb.toLowerCase() : '';
            const schoolType = school.Type || ''; // Assuming 'Type' key exists

            // Filter logic: Rank must be less than or equal to the slider value
            const rankMatch = (!maxRankFilter || rank <= maxRankFilter);
            // const suburbMatch = !suburbFilter || schoolSuburb.includes(suburbFilter); // Suburb filter removed
            const typeMatch = !typeFilter || typeFilter === '' || schoolType === typeFilter;

            return rankMatch && typeMatch; // Removed suburbMatch
        });

        console.log(`Filtered down to ${filteredSchools.length} schools.`);

        // Update table, charts, and stats with filtered data
        currentDisplayedData = filteredSchools; // Update the global state
        displaySchoolTable(currentDisplayedData, 'Filtered Results'); // Display the filtered data

        // Extract data for charts and stats from filtered results
        const filteredTrendData = extractTrendData(filteredSchools);
        const filteredStatistics = calculateStatistics(filteredSchools);

        displayTrendCharts(filteredTrendData, 'Filtered Results');
        displayStatistics(filteredStatistics, 'Filtered Results');
    }

    // --- Data Extraction for Charts/Stats ---
    function extractTrendData(schools) {
        // Placeholder: Actual trend analysis requires historical data not present
        // For now, let's categorize by rank ranges or return empty
        console.log("Trend data extraction based on current data structure is limited.");
        // Example: Count schools in rank bands
        const rankBands = {
            'Top 100': schools.filter(s => s.Rank <= 100).length,
            '101-200': schools.filter(s => s.Rank > 100 && s.Rank <= 200).length,
            '201+': schools.filter(s => s.Rank > 200).length,
            'Unranked': schools.filter(s => !s.Rank).length
        };
        // This structure might not fit the current chart function perfectly, adjust as needed
        // Returning empty for now to avoid breaking existing chart logic
        return { rising: [], falling: [], rankBands: rankBands }; // Modified structure
    }

    function calculateStatistics(schools) {
        if (!schools || schools.length === 0) {
            return { total: 0, types: {}, avgScore: 'N/A' };
        }

        const stats = {
            total: schools.length,
            types: {},
            totalScore: 0,
            schoolsWithScore: 0
        };

        schools.forEach(school => {
            const type = school.Type || 'Unknown';
            stats.types[type] = (stats.types[type] || 0) + 1;

            const score = parseFloat(school['VCE Median Study Score']);
            if (!isNaN(score)) {
                stats.totalScore += score;
                stats.schoolsWithScore++;
            }
        });

        stats.avgScore = stats.schoolsWithScore > 0
            ? (stats.totalScore / stats.schoolsWithScore).toFixed(2)
            : 'N/A';

        return stats;
    }

    // --- Sorting Function ---
    function sortTable(columnIndex, titleSuffix) {
        // Map index to data key - Adjusted based on table structure
        // const columnMap = ['Rank', 'School Name', 'Suburb', 'Type', 'VCE Median Study Score', 'Distance'];
        // Find the key based on the header text content might be more robust if columns change
        const headers = document.querySelectorAll('.school-table th');
        if (columnIndex >= headers.length) return; // Invalid index

        // A more robust way to map index to key, assuming headers match data keys somewhat
        let key;
        switch (columnIndex) {
            case 0: key = 'Rank'; break;
            case 1: key = 'School Name'; break;
            case 2: key = 'Suburb'; break;
            case 3: key = 'Type'; break;
            case 4: key = 'VCE Median Study Score'; break;
            case 5: key = 'distance'; break; // Added distance column
            default: return; // Unknown column
        }

        if (sortColumn === key) {
            sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
        } else {
            sortColumn = key;
            sortDirection = 'asc';
        }

        currentDisplayedData.sort((a, b) => {
            let valA = a[key];
            let valB = b[key];

            // Handle numeric sorting for Rank, Score, and Distance
            if (key === 'Rank' || key === 'VCE Median Study Score' || key === 'distance') {
                // Treat missing/invalid distances like lowest score (-Infinity) or highest rank (Infinity)
                const defaultValue = (key === 'Rank' ? Infinity : -Infinity);
                valA = parseFloat(valA) || defaultValue; 
                valB = parseFloat(valB) || defaultValue;
            }
            // Handle string sorting (case-insensitive)
            else if (typeof valA === 'string' && typeof valB === 'string') {
                valA = valA.toLowerCase();
                valB = valB.toLowerCase();
            } else {
                // Handle cases where one value might be missing or not a string/number
                if (valA == null || valA === 'N/A') valA = (sortDirection === 'asc' ? Infinity : -Infinity);
                if (valB == null || valB === 'N/A') valB = (sortDirection === 'asc' ? Infinity : -Infinity);
            }

            if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
            if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
            return 0;
        });

        // Re-display the sorted table
        displaySchoolTable(currentDisplayedData, titleSuffix + ` (Sorted by ${key} ${sortDirection === 'asc' ? 'Asc' : 'Desc'})`);
    }

    // --- Display Functions ---
    function displaySchoolTable(schools, titleSuffix) { // Changed 'location' to 'titleSuffix'
        // Clear only the table, keep charts/stats separate unless explicitly updated
        schoolTableContainer.innerHTML = ''; // Clear previous table

        // --- Placeholder: Fetch and process data ---
        // In a real application, you would:
        // 1. Find a reliable API or data source for Victorian school rankings, locations, and historical data.
        // 2. Fetch data based on the 'location' input (suburb/postcode).
        // 3. Filter schools within 15km.
        // 4. Get the top 100 schools from the filtered list.
        // 5. Extract historical data for trend charts.
        // 6. Calculate statistics based on school type (mixed, boys, girls).

        // --- Display Table ---
        // Removed setTimeout as data is now local
        if (!schools || schools.length === 0) {
            schoolTableContainer.innerHTML = `<p>No schools found matching the criteria (${titleSuffix}).</p>`;
            return;
        }

        // Determine the number of schools to display (e.g., all filtered or top N)
        const countToShow = schools.length;

        let tableHTML = `
            <h4>${countToShow} Schools Found (${titleSuffix})</h4>
            <table class="school-table sortable">
                <thead>
                    <tr>
                        <th data-column-index="0">Rank ${sortColumn === 'Rank' ? (sortDirection === 'asc' ? '▲' : '▼') : ''}</th>
                        <th data-column-index="1">School Name ${sortColumn === 'School Name' ? (sortDirection === 'asc' ? '▲' : '▼') : ''}</th>
                        <th data-column-index="2">Suburb ${sortColumn === 'Suburb' ? (sortDirection === 'asc' ? '▲' : '▼') : ''}</th>
                        <th data-column-index="3">Type ${sortColumn === 'Type' ? (sortDirection === 'asc' ? '▲' : '▼') : ''}</th>
                        <th data-column-index="4">VCE Median Score ${sortColumn === 'VCE Median Study Score' ? (sortDirection === 'asc' ? '▲' : '▼') : ''}</th>
                        <th data-column-index="5">Distance (km) ${sortColumn === 'distance' ? (sortDirection === 'asc' ? '▲' : '▼') : ''}</th>
                        <!-- Trend column removed -->
                    </tr>
                </thead>
                <tbody>`;

        schools.forEach(school => {
            tableHTML += `
                <tr>
                    <td>${school.Rank || 'N/A'}</td>
                    <td>${school['School Name'] || 'N/A'}</td>
                    <td>${school.Suburb || 'N/A'}</td>
                    <td>${school.Type || 'N/A'}</td>
                    <td>${school['VCE Median Study Score'] || 'N/A'}</td>
                    <td>${school.distance != null ? school.distance : 'N/A'}</td> 
                    <!-- Trend data removed -->
                </tr>`;
        });

        tableHTML += `
                </tbody>
            </table>
            <style>
                table { width: 100%; border-collapse: collapse; margin-top: 1rem; font-size: 0.9rem; }
                th, td { border: 1px solid #ddd; padding: 8px 10px; text-align: left; vertical-align: top; }
                th { background-color: #e9ecef; font-weight: 600; }
                tbody tr:nth-child(even) { background-color: #f8f9fa; }
            </style>
        `;
        schoolTableContainer.innerHTML = tableHTML;

        // Add click listeners to headers for sorting
        const currentTable = schoolTableContainer.querySelector('.school-table');
        if (currentTable) {
            currentTable.querySelectorAll('thead th').forEach(header => {
                header.style.cursor = 'pointer'; // Indicate clickable headers
                header.addEventListener('click', () => {
                    const columnIndex = parseInt(header.getAttribute('data-column-index'));
                    if (!isNaN(columnIndex)) {
                        // Pass the original titleSuffix (without sorting info) to avoid appending sort info repeatedly
                        const baseTitle = titleSuffix.split(' (Sorted by')[0]; 
                        sortTable(columnIndex, baseTitle);
                    }
                });
            });
        }
    }

    // They are now called by handleFilter with filtered data.

    let rankChart = null; // Store chart instance for rank distribution
    let typeChart = null; // Store chart instance for type distribution

    // --- Display Ranking Trend/Distribution Chart ---
    function displayTrendCharts(trendData, titleSuffix) {
        chartsContainer.innerHTML = ''; // Clear previous charts

        // Use rankBands data from extractTrendData
        if (!trendData || !trendData.rankBands || Object.keys(trendData.rankBands).reduce((acc, key) => acc + trendData.rankBands[key], 0) === 0) {
            chartsContainer.innerHTML = `<p>No schools match the criteria for rank distribution (${titleSuffix}).</p>`;
            return;
        }

        const canvas = document.createElement('canvas');
        canvas.id = 'rankDistributionChart';
        chartsContainer.appendChild(canvas);
        const ctx = canvas.getContext('2d');

        const labels = Object.keys(trendData.rankBands);
        const data = Object.values(trendData.rankBands);

        if (rankChart) {
            rankChart.destroy(); // Destroy previous chart instance if exists
        }

        rankChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Number of Schools',
                    data: data,
                    backgroundColor: [
                        'rgba(54, 162, 235, 0.6)', // Blue
                        'rgba(255, 206, 86, 0.6)', // Yellow
                        'rgba(75, 192, 192, 0.6)', // Teal
                        'rgba(153, 102, 255, 0.6)' // Purple
                    ],
                    borderColor: [
                        'rgba(54, 162, 235, 1)',
                        'rgba(255, 206, 86, 1)',
                        'rgba(75, 192, 192, 1)',
                        'rgba(153, 102, 255, 1)'
                    ],
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: true,
                        text: `School Rank Distribution (${titleSuffix})`,
                        font: { size: 16 }
                    },
                    legend: {
                        display: false // Hide legend as labels are clear
                    }
                },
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
                            text: 'Rank Band'
                        }
                    }
                }
            }
        });
    }

    // --- Display Statistics and Type Distribution Chart ---
    function displayStatistics(statistics, titleSuffix) {
        statsContainer.innerHTML = ''; // Clear previous stats

        if (!statistics || statistics.total === 0) {
            statsContainer.innerHTML = `<p>No statistics available for the current selection (${titleSuffix}).</p>`;
            return;
        }

        let statsHTML = `<h4>School Statistics (${titleSuffix})</h4>
                         <p><strong>Total Schools Found:</strong> ${statistics.total}</p>
                         <p><strong>Average VCE Median Study Score:</strong> ${statistics.avgScore}</p>
                         <h5>Distribution by Type:</h5>
                         <ul>`;

        const typeLabels = Object.keys(statistics.types);
        const typeData = Object.values(statistics.types);

        if (typeLabels.length > 0) {
            typeLabels.forEach((type, index) => {
                statsHTML += `<li><strong>${type}:</strong> ${typeData[index]}</li>`;
            });
            statsHTML += `</ul>
                          <div style="height: 300px; margin-top: 1rem;"><canvas id="typeDistributionChart"></canvas></div>`; // Container for chart
        } else {
            statsHTML += `<li>No type data available.</li></ul>`;
        }

        statsHTML += `<style>
                        ul { list-style: none; padding-left: 0; margin-top: 0.5rem; }
                        li { margin-bottom: 0.5rem; }
                      </style>`;

        statsContainer.innerHTML = statsHTML;

        // --- Display Type Distribution Chart ---
        if (typeLabels.length > 0) {
            const canvas = document.getElementById('typeDistributionChart');
            if (!canvas) return; // Ensure canvas exists
            const ctx = canvas.getContext('2d');

            if (typeChart) {
                typeChart.destroy(); // Destroy previous chart instance
            }

            typeChart = new Chart(ctx, {
                type: 'pie',
                data: {
                    labels: typeLabels,
                    datasets: [{
                        label: 'Number of Schools by Type',
                        data: typeData,
                        backgroundColor: typeLabels.map((_, i) => getRandomColor(i + 5)), // Use offset for different colors
                        borderColor: '#fff',
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        title: {
                            display: true,
                            text: `School Type Distribution (${titleSuffix})`,
                            font: { size: 16 }
                        },
                        legend: {
                            position: 'top',
                        }
                    }
                }
            });
        }
    }

    // --- Helper Functions ---
    // Removed duplicate/older helper functions

    function getTrendIndicator(rankHistory) {
        if (!rankHistory || rankHistory.length < 2) return '-';
        const startRank = rankHistory[0];
        const endRank = rankHistory[rankHistory.length - 1];
        const change = startRank - endRank;
        if (change > 5) return `<span style="color: green;">▲ Rising (${change})</span>`; // Improved rank significantly
        if (change < -5) return `<span style="color: red;">▼ Falling (${Math.abs(change)})</span>`; // Worsened rank significantly
        if (change > 0) return `<span style="color: lightgreen;">△ Rising (${change})</span>`; // Improved rank slightly
        if (change < 0) return `<span style="color: orange;">▽ Falling (${Math.abs(change)})</span>`; // Worsened rank slightly
        return 'Stable';
    }

    function getRandomColor(index) {
        const colors = [
            '#4a90e2', '#50e3c2', '#f5a623', '#f8e71c', '#bd10e0',
            '#9013fe', '#417505', '#d0021b', '#7ed321', '#b8e986'
        ];
        return colors[index % colors.length];
    }

    // --- Geocoding Placeholder ---
    // async function geocodeLocation(location) {
    //     // Implement call to a geocoding API (e.g., OpenStreetMap Nominatim, Google Geocoding API)
    //     // Remember to handle API keys and usage limits.
    //     console.warn("Geocoding not implemented. Returning dummy coordinates.");
    //     return { lat: -37.8136, lon: 144.9631 }; // Dummy coordinates for Melbourne CBD
    // }

    // --- Initial State ---
    function setInitialState() {
        schoolTableContainer.innerHTML = '<p>Enter a location (e.g., Craigieburn or 3064) and click Search.</p>';
        chartsContainer.innerHTML = '';
        statsContainer.innerHTML = '';
        locationInput.value = ''; // Clear input on load
    }

    setInitialState(); // Set initial view when the page loads

});