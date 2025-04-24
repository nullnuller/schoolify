// --- Constants and DOM Elements --- 
const API_ENDPOINT = '/api/schools'; // Placeholder for a potential backend API
const NEARBY_RADIUS_KM = 15;

document.addEventListener('DOMContentLoaded', () => {
    const searchButton = document.getElementById('search-button');
    const filterButton = document.getElementById('filter-button'); // Added filter button
    const locationInput = document.getElementById('location-input');
    const rankMinInput = document.getElementById('rank-min');
    const rankMaxInput = document.getElementById('rank-max');
    const suburbFilterInput = document.getElementById('suburb-filter');
    const typeFilterSelect = document.getElementById('type-filter');
    const schoolTableContainer = document.getElementById('school-table-container');
    const chartsContainer = document.getElementById('charts-container');
    const statsContainer = document.getElementById('stats-container');

    searchButton.addEventListener('click', handleSearch); // Initial search/load
    filterButton.addEventListener('click', handleFilter); // Apply filters
    locationInput.addEventListener('keypress', (event) => {
        if (event.key === 'Enter') {
            handleSearch();
        }
    });
        const location = locationInput.value.trim();
        if (location) {
            console.log(`Searching for schools near: ${location}`);
            // Placeholder for fetching and displaying school data
            displayResults(location);
        } else {
            alert('Please enter a suburb or postcode.');
        }
    });

    // --- Event Handlers --- 
    function handleSearch() {
        const location = locationInput.value.trim();
        if (location) {
            console.log(`Searching for schools near: ${location}`);
            fetchAndDisplayResults(location);
        } else {
            alert('Please enter a suburb or postcode.');
        }
    }

    // --- Data Fetching and Processing --- 
    async function fetchAndDisplayResults(location) {
        // Clear previous results and show loading indicators
        schoolTableContainer.innerHTML = '<p>Loading school data...</p>';
        chartsContainer.innerHTML = '<p>Loading ranking trends...</p>';
        statsContainer.innerHTML = '<p>Loading statistics...</p>';

        try {
            // --- Placeholder 1: Geocoding (Convert location to coordinates) --- 
            // In a real app, you'd use a geocoding service here.
            // const coordinates = await geocodeLocation(location);
            console.log(`Need to geocode: ${location}`);

            // --- Placeholder 2: Fetching Data --- 
            // Replace this with actual fetch call to your data source/API
            // const response = await fetch(`${API_ENDPOINT}?lat=${coordinates.lat}&lon=${coordinates.lon}&radius=${NEARBY_RADIUS_KM}`);
            // if (!response.ok) throw new Error('Failed to fetch school data.');
            // const allSchoolData = await response.json();

            // --- Fetching Data from Final Local JSON --- 
            const response = await fetch('./data/school_data_final.json'); // Use the final processed data
            if (!response.ok) throw new Error('Failed to fetch local school data.');
            let allSchoolData = await response.json(); // Let, as it might be filtered

            // Store the full dataset for filtering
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
    function handleFilter() {
        if (!window.fullSchoolData) {
            alert('Data not loaded yet. Please perform an initial search first.');
            return;
        }

        const rankMin = parseInt(rankMinInput.value) || null;
        const rankMax = parseInt(rankMaxInput.value) || null;
        const suburbFilter = suburbFilterInput.value.trim().toLowerCase();
        const typeFilter = typeFilterSelect.value;

        console.log('Applying filters:', { rankMin, rankMax, suburbFilter, typeFilter });

        const filteredSchools = window.fullSchoolData.filter(school => {
            // Adjust key names based on school_data_final.json
            const rank = parseInt(school.Rank) || Infinity;
            const schoolSuburb = school.Suburb ? school.Suburb.toLowerCase() : '';
            const schoolType = school.Type || ''; // Assuming 'Type' key exists

            const rankMatch = (!rankMin || rank >= rankMin) && (!rankMax || rank <= rankMax);
            const suburbMatch = !suburbFilter || schoolSuburb.includes(suburbFilter);
            const typeMatch = !typeFilter || schoolType === typeFilter;

            return rankMatch && suburbMatch && typeMatch;
        });

        console.log(`Filtered down to ${filteredSchools.length} schools.`);

        // Update table, charts, and stats with filtered data
        displaySchoolTable(filteredSchools, 'Filtered Results');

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
            <table>
                <thead>
                    <tr>
                        <th>Rank</th>
                        <th>School Name</th>
                        <th>Suburb</th>
                        <th>Type</th>
                        <th>VCE Median Score</th>
                        <!--<th>Trend</th>--> <!-- Trend data might not be available/relevant for filtered results -->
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
                    <!--<td>${getTrendIndicator(school.rank_history)}</td>-->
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
            statsContainer.innerHTML = '<p>Statistics calculation needs update for the final dataset.</p>';
            return;
        }

        // Placeholder until stats calculation is updated
        statsContainer.innerHTML = `<h4>School Statistics (${titleSuffix}) - Placeholder</h4>`;

        /* // Original stats display logic - needs update for final data structure
        statsContainer.innerHTML = `
            <h4>School Type Statistics (${titleSuffix})</h4>
            <ul>
                <li><strong>Mixed Schools:</strong> ${stats.mixed.count} schools, Avg. Score: ${stats.mixed.avg_score.toFixed(1)}</li>
                <li><strong>Girls Schools:</strong> ${stats.girls.count} schools, Avg. Score: ${stats.girls.avg_score.toFixed(1)}</li>
                <li><strong>Boys Schools:</strong> ${stats.boys.count} schools, Avg. Score: ${stats.boys.avg_score.toFixed(1)}</li>
            </ul>
             <style>
                ul { list-style: none; padding-left: 0; margin-top: 0.5rem; }
                li { margin-bottom: 0.5rem; }
            </style>
        `;
        */
    }

    // --- Helper Functions ---

    function extractTrendData(schools) {
        if (!schools || schools.length === 0) return { rising: [], falling: [] };

        const trends = schools.map(school => {
            if (!school.rank_history || school.rank_history.length < 2) return null;
            const change = school.rank_history[0] - school.rank_history[school.rank_history.length - 1]; // Rank change over 5 years (lower is better, so positive change means falling)
            return { ...school, change };
        }).filter(s => s !== null);

        trends.sort((a, b) => a.change - b.change); // Sort by change (most improved first)
        const rising = trends.filter(s => s.change > 0).slice(0, 5); // Top 5 rising (biggest negative change)
        const falling = trends.filter(s => s.change < 0).reverse().slice(0, 5); // Top 5 falling (biggest positive change)
        
        return { rising, falling };
    }

    function calculateStatistics(schools) {
        if (!schools || schools.length === 0) return null;

        const stats = {
            mixed: { count: 0, total_score: 0, avg_score: 0 },
            girls: { count: 0, total_score: 0, avg_score: 0 },
            boys: { count: 0, total_score: 0, avg_score: 0 },
        };

        schools.forEach(school => {
            const type = school.type.toLowerCase();
            if (stats[type]) {
                stats[type].count++;
                stats[type].total_score += school.score_2023;
            }
        });

        for (const type in stats) {
            if (stats[type].count > 0) {
                stats[type].avg_score = stats[type].total_score / stats[type].count;
            }
        }
        return stats;
    }
    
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