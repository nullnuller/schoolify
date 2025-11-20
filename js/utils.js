/**
 * Utility functions for Schoolify
 */

/**
 * Calculate distance between two points using the Haversine formula
 * @param {number} lat1 - Latitude of first point
 * @param {number} lon1 - Longitude of first point
 * @param {number} lat2 - Latitude of second point
 * @param {number} lon2 - Longitude of second point
 * @returns {number} - Distance in kilometers
 */
export function calculateDistance(lat1, lon1, lat2, lon2) {
    // Validate inputs
    if (lat1 == null || lon1 == null || lat2 == null || lon2 == null ||
        isNaN(lat1) || isNaN(lon1) || isNaN(lat2) || isNaN(lon2)) {
        return Infinity;
    }
    
    // Convert to numbers if they're strings
    lat1 = Number(lat1);
    lon1 = Number(lon1);
    lat2 = Number(lat2);
    lon2 = Number(lon2);
    
    // Earth's radius in kilometers
    const R = 6371;
    
    // Convert latitude and longitude from degrees to radians
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    
    // Haversine formula
    const a = 
        Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
        Math.sin(dLon/2) * Math.sin(dLon/2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distance = R * c;
    
    return distance;
}

/**
 * Generate a random color for charts
 * @returns {string} - Random color in hex format
 */
export function getRandomColor() {
    const letters = '0123456789ABCDEF';
    let color = '#';
    for (let i = 0; i < 6; i++) {
        color += letters[Math.floor(Math.random() * 16)];
    }
    return color;
}

/**
 * Format a number with commas as thousands separators
 * @param {number} num - Number to format
 * @returns {string} - Formatted number
 */
export function formatNumber(num) {
    if (num === null || num === undefined || isNaN(num)) return 'N/A';
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/**
 * Format a distance in kilometers
 * @param {number} distance - Distance in kilometers
 * @returns {string} - Formatted distance
 */
export function formatDistance(distance) {
    if (distance === null || distance === undefined || isNaN(distance) || distance === Infinity) {
        return 'Unknown';
    }
    
    if (distance < 1) {
        // Convert to meters for distances less than 1 km
        return `${Math.round(distance * 1000)}m`;
    } else if (distance < 10) {
        // One decimal place for distances between 1 and 10 km
        return `${distance.toFixed(1)}km`;
    } else {
        // No decimal places for distances over 10 km
        return `${Math.round(distance)}km`;
    }
}

/**
 * Generates a trend indicator string based on rank history.
 * @param {number[]} rankHistory - Array of historical ranks (oldest first).
 * @returns {string} - HTML string indicating the trend.
 */
export function getTrendIndicator(rankHistory) {
    if (!rankHistory || !Array.isArray(rankHistory) || rankHistory.length < 2) return 'N/A';
    // Ensure ranks are numbers, filter out non-numeric values
    const numericRanks = rankHistory.map(r => parseInt(r)).filter(r => !isNaN(r));
    if (numericRanks.length < 2) return 'N/A';

    const startRank = numericRanks[0];
    const endRank = numericRanks[numericRanks.length - 1];
    const change = startRank - endRank; // Positive change means rank improved (lower number)

    if (change > 5) return `<span style="color: green;" title="Rank improved by ${change}">▲ Rising</span>`;
    if (change < -5) return `<span style="color: red;" title="Rank worsened by ${Math.abs(change)}">▼ Falling</span>`;
    if (change > 0) return `<span style="color: lightgreen;" title="Rank improved by ${change}">△ Rising</span>`;
    if (change < 0) return `<span style="color: orange;" title="Rank worsened by ${Math.abs(change)}">▽ Falling</span>`;
    return '<span title="Rank is stable">Stable</span>';
}


console.log('[Utils] Utility functions loaded.');