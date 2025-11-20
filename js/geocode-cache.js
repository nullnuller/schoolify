/**
 * Geocode Cache Module
 * 
 * This module provides persistent caching for geocoded locations using localStorage.
 * It helps reduce API calls and improves performance by storing previously geocoded locations.
 */

// Cache key prefix for localStorage
const CACHE_KEY_PREFIX = 'schoolify_geocode_';

// Maximum age for cached entries in milliseconds (7 days)
const MAX_CACHE_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Save a geocoded location to the cache
 * @param {string} location - The location string (suburb or postcode)
 * @param {Object} coordinates - The coordinates object with lat and lon properties
 */
function saveToCache(location, coordinates) {
    if (!location || !coordinates || !coordinates.lat || !coordinates.lon) return;
    
    try {
        const locationKey = location.toLowerCase().trim();
        const cacheKey = CACHE_KEY_PREFIX + locationKey;
        
        const cacheEntry = {
            coordinates: coordinates,
            timestamp: Date.now()
        };
        
        localStorage.setItem(cacheKey, JSON.stringify(cacheEntry));
        console.log(`[geocodeCache] Saved coordinates for ${location} to persistent cache`);
    } catch (error) {
        console.warn('[geocodeCache] Error saving to cache:', error);
    }
}

/**
 * Get coordinates for a location from the cache
 * @param {string} location - The location to look up
 * @returns {Object|null} - The coordinates object or null if not found or expired
 */
function getFromCache(location) {
    if (!location) return null;
    
    try {
        const locationKey = location.toLowerCase().trim();
        const cacheKey = CACHE_KEY_PREFIX + locationKey;
        
        const cachedData = localStorage.getItem(cacheKey);
        if (!cachedData) return null;
        
        const cacheEntry = JSON.parse(cachedData);
        const now = Date.now();
        
        // Check if cache entry is expired
        if (now - cacheEntry.timestamp > MAX_CACHE_AGE_MS) {
            // Remove expired entry
            localStorage.removeItem(cacheKey);
            console.log(`[geocodeCache] Removed expired cache entry for ${location}`);
            return null;
        }
        
        console.log(`[geocodeCache] Found coordinates for ${location} in persistent cache`);
        return cacheEntry.coordinates;
    } catch (error) {
        console.warn('[geocodeCache] Error retrieving from cache:', error);
        return null;
    }
}

/**
 * Clear all geocode cache entries
 */
function clearCache() {
    try {
        // Get all keys in localStorage
        const keys = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith(CACHE_KEY_PREFIX)) {
                keys.push(key);
            }
        }
        
        // Remove all geocode cache entries
        keys.forEach(key => localStorage.removeItem(key));
        console.log(`[geocodeCache] Cleared ${keys.length} entries from persistent cache`);
    } catch (error) {
        console.warn('[geocodeCache] Error clearing cache:', error);
    }
}

/**
 * Get the number of cached locations
 * @returns {number} - Number of cached locations
 */
function getCacheSize() {
    try {
        let count = 0;
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith(CACHE_KEY_PREFIX)) {
                count++;
            }
        }
        return count;
    } catch (error) {
        console.warn('[geocodeCache] Error getting cache size:', error);
        return 0;
    }
}

/**
 * Remove expired entries from the cache
 * @returns {number} - Number of expired entries removed
 */
function cleanupExpiredEntries() {
    try {
        const now = Date.now();
        let removedCount = 0;
        
        // Get all geocode cache keys
        const keys = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith(CACHE_KEY_PREFIX)) {
                keys.push(key);
            }
        }
        
        // Check each entry for expiration
        keys.forEach(key => {
            try {
                const cachedData = localStorage.getItem(key);
                if (cachedData) {
                    const cacheEntry = JSON.parse(cachedData);
                    if (now - cacheEntry.timestamp > MAX_CACHE_AGE_MS) {
                        localStorage.removeItem(key);
                        removedCount++;
                    }
                }
            } catch (e) {
                // If entry is corrupted, remove it
                localStorage.removeItem(key);
                removedCount++;
            }
        });
        
        if (removedCount > 0) {
            console.log(`[geocodeCache] Removed ${removedCount} expired entries during cleanup`);
        }
        
        return removedCount;
    } catch (error) {
        console.warn('[geocodeCache] Error during cache cleanup:', error);
        return 0;
    }
}

// Run cleanup on module load
cleanupExpiredEntries();

// Export functions for use in other modules
export { 
    saveToCache, 
    getFromCache, 
    clearCache, 
    getCacheSize,
    cleanupExpiredEntries 
};