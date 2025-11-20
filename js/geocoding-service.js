/**
 * Geocoding Service for Schoolify
 * 
 * This service provides robust geocoding functionality with multiple fallback mechanisms:
 * 1. Local database lookup (fast, works offline)
 * 2. School data coordinates lookup (uses existing data)
 * 3. Nominatim API with proper rate limiting and caching
 * 4. Default fallback to Melbourne CBD
 */

import { getSuburbCoordinates } from './geocode-db.js';
import { saveToCache, getFromCache, clearCache, getCacheSize } from './geocode-cache.js';
import { getApproximateCoordsForLocation, getFlexibleCoordsForLocation } from './data.js';

// In-memory cache for geocoded locations to minimize API calls during the current session
const geocodeCache = new Map();

// Rate limiting for Nominatim API - 1 request per second
let lastNominatimRequest = 0;
const NOMINATIM_RATE_LIMIT_MS = 1000;

/**
 * Main geocoding function that tries multiple sources
 * @param {string} location - Location to geocode (suburb name or postcode)
 * @returns {Promise<Object|null>} - Object with lat and lon properties, or null if geocoding failed
 */
async function geocodeLocation(location) {
    console.log(`[geocodeService] Attempting to geocode: ${location}`);
    if (!location) {
        console.warn('[geocodeService] No location provided.');
        return null;
    }
    
    const locationKey = location.toLowerCase().trim();
    
    // Check in-memory cache first (fastest)
    if (geocodeCache.has(locationKey)) {
        const cachedResult = geocodeCache.get(locationKey);
        console.log(`[geocodeService] Using in-memory cached coordinates for ${location}: ${JSON.stringify(cachedResult)}`);
        return cachedResult;
    }
    
    // Then check persistent cache (localStorage)
    const persistentCachedResult = getFromCache(locationKey);
    if (persistentCachedResult) {
        console.log(`[geocodeService] Using persistent cached coordinates for ${location}: ${JSON.stringify(persistentCachedResult)}`);
        // Also store in memory cache for faster access
        geocodeCache.set(locationKey, persistentCachedResult);
        return persistentCachedResult;
    }
    
    // Try local database first (fastest method)
    const dbCoords = getSuburbCoordinates(location);
    if (dbCoords) {
        console.log(`[geocodeService] Found coordinates in local database for ${location}: ${JSON.stringify(dbCoords)}`);
        // Cache the result in both memory and persistent storage
        const result = { lat: dbCoords.lat, lon: dbCoords.lon };
        geocodeCache.set(locationKey, result);
        saveToCache(locationKey, result);
        return result;
    }
    
    // Try school data coordinates lookup
    const schoolDataCoords = getApproximateCoordsForLocation(location);
    if (schoolDataCoords) {
        console.log(`[geocodeService] Found coordinates in school data for ${location}: ${JSON.stringify(schoolDataCoords)}`);
        // Cache the result in both memory and persistent storage
        geocodeCache.set(locationKey, schoolDataCoords);
        saveToCache(locationKey, schoolDataCoords);
        return schoolDataCoords;
    }
    
    // Try flexible matching in school data
    const flexibleCoords = getFlexibleCoordsForLocation(location);
    if (flexibleCoords) {
        console.log(`[geocodeService] Found coordinates via flexible search: ${JSON.stringify(flexibleCoords)}`);
        // Cache the result in both memory and persistent storage
        geocodeCache.set(locationKey, flexibleCoords);
        saveToCache(locationKey, flexibleCoords);
        return flexibleCoords;
    }
    
    // If local methods fail, try Nominatim API with proper rate limiting
    try {
        console.log('[geocodeService] Local geocoding failed, attempting to use Nominatim API...');
        
        // Respect rate limiting for Nominatim API
        const now = Date.now();
        const timeElapsed = now - lastNominatimRequest;
        if (timeElapsed < NOMINATIM_RATE_LIMIT_MS) {
            const waitTime = NOMINATIM_RATE_LIMIT_MS - timeElapsed;
            console.log(`[geocodeService] Rate limiting: waiting ${waitTime}ms before Nominatim request`);
            await new Promise(resolve => setTimeout(resolve, waitTime));
        }
        
        // Update last request timestamp
        lastNominatimRequest = Date.now();
        
        // Add Victoria, Australia to improve search accuracy
        const searchQuery = `${location}, Victoria, Australia`;
        const encodedQuery = encodeURIComponent(searchQuery);
        
        // Make the API request with proper headers
        const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodedQuery}&limit=1`, {
            headers: {
                'User-Agent': 'Schoolify-App/1.0'
            }
        });
        
        if (!response.ok) {
            throw new Error(`Nominatim API error: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('[geocodeService] Nominatim API response:', data);
        
        if (data && data.length > 0) {
            const result = {
                lat: parseFloat(data[0].lat),
                lon: parseFloat(data[0].lon)
            };
            console.log(`[geocodeService] Found coordinates via Nominatim: ${JSON.stringify(result)}`);
            
            // Cache the result in both memory and persistent storage
            geocodeCache.set(locationKey, result);
            saveToCache(locationKey, result);
            return result;
        } else {
            console.warn('[geocodeService] No results from Nominatim API.');
            // Fall back to Melbourne CBD coordinates
            console.warn("[geocodeService] Geocoding failed. Returning default Melbourne coordinates.");
            return { lat: -37.8136, lon: 144.9631 }; // Default coordinates for Melbourne CBD
        }
    } catch (error) {
        console.error('[geocodeService] Error using Nominatim API:', error);
        // Fallback to Melbourne CBD coordinates if all else fails
        console.warn("[geocodeService] Geocoding failed. Returning default Melbourne coordinates.");
        return { lat: -37.8136, lon: 144.9631 }; // Default coordinates for Melbourne CBD
    }
}

/**
 * Save a geocoded location to the cache
 * @param {string} location - The location string
 * @param {Object} coordinates - The coordinates object with lat and lon properties
 */
function cacheGeocodedLocation(location, coordinates) {
    if (!location || !coordinates || !coordinates.lat || !coordinates.lon) return;
    
    const locationKey = location.toLowerCase().trim();
    // Save to in-memory cache
    geocodeCache.set(locationKey, coordinates);
    // Save to persistent cache
    saveToCache(locationKey, coordinates);
    console.log(`[geocodeService] Cached coordinates for ${location}: ${JSON.stringify(coordinates)}`);
}

/**
 * Clear the geocode cache (both in-memory and persistent)
 */
function clearGeocodeCache() {
    // Clear in-memory cache
    geocodeCache.clear();
    // Clear persistent cache
    clearCache();
    console.log('[geocodeService] Geocode cache cleared (both in-memory and persistent)');
}

/**
 * Get the current size of the geocode cache
 * @returns {Object} - Object containing in-memory and persistent cache sizes
 */
function getGeocodeCacheSize() {
    return {
        inMemory: geocodeCache.size,
        persistent: getCacheSize(),
        total: geocodeCache.size + getCacheSize()
    };
}

// Export the functions for use in other modules
export { 
    geocodeLocation, 
    cacheGeocodedLocation, 
    clearGeocodeCache, 
    getGeocodeCacheSize 
};
