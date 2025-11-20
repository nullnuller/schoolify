// js/dom.js
// Centralized DOM element references

export const locationInput = document.getElementById('location-input');
export const searchButton = document.getElementById('search-button');
export const filterButton = document.getElementById('filter-button'); // Assuming ID='filter-button'
export const rankSlider = document.getElementById('rank-slider');
export const rankValueSpan = document.getElementById('rank-value');
export const typeFilterSelect = document.getElementById('type-filter');
export const schoolTableContainer = document.getElementById('school-table-container');
export const chartsContainer = document.getElementById('charts-container');
export const statsContainer = document.getElementById('stats-container');
export const resultsTitle = document.querySelector('#results-section h2'); // Renamed for clarity, used in ui.js
export const distanceSlider = document.getElementById('distance-slider');
export const distanceValueSpan = document.getElementById('distance-value');
export const levelFilterSelect = document.getElementById('level-filter'); // Added for school level filtering
export const compareContainer = document.getElementById('comparison-container'); // Added for compare feature
export const clearCompareButton = document.getElementById('clear-compare-button'); // Assuming an ID for a clear button
export const mapContainer = document.getElementById('map-container'); // Added for Leaflet map

// Add other elements if needed during further refactoring
export const toggleAdvancedMetricsButton = document.getElementById('toggle-advanced-metrics-button');
export const advancedMetricsSection = document.getElementById('advanced-metrics-section');
export const advancedMetricsSlidersContainer = document.getElementById('advanced-metrics-sliders-container');
export const applyWeightsButton = document.getElementById('apply-weights-button');
export const resetWeightsButton = document.getElementById('reset-weights-button');