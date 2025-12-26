// Razorpay Configuration
const RAZORPAY_KEY_ID = 'rzp_live_SU1WH99Cd7PMny';
const RAZORPAY_KEY_SECRET = 'aZKKjeUvoxKQHCXg12w1AP0G';

// Store signup form data for payment processing
let signupFormData = null;

// Global variables
let investorsData = [];
let filteredInvestors = [];
let currentFilters = {
    search: '',
    industry: '',
    stage: '',
    type: ''
};

// Setup flags
let userDropdownSetup = false;

// Pagination variables
let currentPage = 1;
let investorsPerPage = 6; // Show 6 investors per page
let totalPages = 1;

// DOM elements
const searchInput = document.getElementById('searchInput');
const industryFilter = document.getElementById('industryFilter');
const stageFilter = document.getElementById('stageFilter');
const typeFilter = document.getElementById('typeFilter');
const searchSuggestions = document.getElementById('searchSuggestions');

const clearFiltersBtn = document.getElementById('clearFilters');
const applyFiltersBtn = document.getElementById('applyFilters');
const randomInvestorBtn = document.getElementById('randomInvestor');
// Removed exportResults and viewModeToggle buttons
const resetSearchBtn = document.getElementById('resetSearch');
const loadMoreBtn = document.getElementById('loadMoreBtn');

const resultsGrid = document.getElementById('resultsGrid');
// Removed resultsCount element
const loading = document.getElementById('loading');
const noResults = document.getElementById('noResults');
const investorModal = document.getElementById('investorModal');
const modalTitle = document.getElementById('modalTitle');
const modalBody = document.getElementById('modalBody');
const modalClose = document.getElementById('modalClose');

// Quick stats elements
const totalInvestorsEl = document.getElementById('totalInvestors');
const totalIndustriesEl = document.getElementById('totalIndustries');
const totalStagesEl = document.getElementById('totalStages');
const totalTypesEl = document.getElementById('totalTypes');

// Check if stats elements exist before using them
function updateQuickStats() {
    if (!totalInvestorsEl || !totalIndustriesEl || !totalStagesEl || !totalTypesEl) {
        return; // Stats elements don't exist, skip update
    }
    
    const industries = new Set();
    const stages = new Set();
    const types = new Set();
    
    investorsData.forEach(investor => {
        const fieldData = investor.fieldData;
        
        if (fieldData['investor-sectors']) {
            fieldData['investor-sectors'].forEach(sector => {
                industries.add(sector);
            });
        }
        
        if (fieldData['best-suited-for-2']) {
            stages.add(fieldData['best-suited-for-2']);
        }
        
        if (fieldData['angel-investor']) {
            types.add(fieldData['angel-investor']);
        }
    });
    
    totalInvestorsEl.textContent = investorsData.length;
    totalIndustriesEl.textContent = industries.size;
    totalStagesEl.textContent = stages.size;
    totalTypesEl.textContent = types.size;
}

// API Base URL - use relative path since frontend and backend are on same server
const API_BASE_URL = '/api';

// Check if Font Awesome is loaded
function checkFontAwesome() {
    // Create a test element with Font Awesome class
    const testElement = document.createElement('i');
    testElement.className = 'fas fa-search';
    testElement.style.position = 'absolute';
    testElement.style.left = '-9999px';
    document.body.appendChild(testElement);
    
    // Check if the font family is applied
    const computedStyle = window.getComputedStyle(testElement);
    const fontFamily = computedStyle.getPropertyValue('font-family');
    
    document.body.removeChild(testElement);
    
    // If Font Awesome is not loaded, show a warning
    if (!fontFamily.includes('Font Awesome')) {
        console.warn('Font Awesome icons may not be loading properly. Using fallback styles.');
        // Add fallback class to body
        document.body.classList.add('fa-fallback');
    } else {
        console.log('✅ Font Awesome icons loaded successfully');
    }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    // Check Font Awesome loading
    setTimeout(checkFontAwesome, 1000);
    
    // Check authentication status on page load
    checkAuthStatus();
    
    // Check if overlay should be restored
    restoreOverlayIfNeeded();
    
    // Initialize mobile menu
    setupMobileMenu();
    
    // Initialize user dropdown
    setupUserDropdown();
    
    // Add form event listeners
    const signupForm = document.getElementById('signupForm');
    const signinForm = document.getElementById('signinForm');
    
    if (signupForm) {
        signupForm.addEventListener('submit', handleSignup);
    }
    
    if (signinForm) {
        signinForm.addEventListener('submit', handleSignin);
    }
    
    // Add password strength indicator for signup
    const signupPassword = document.getElementById('signupPassword');
    if (signupPassword) {
        signupPassword.addEventListener('input', function() {
            updatePasswordStrength(this.value);
        });
    }
    
    // Check if required elements exist before proceeding
    if (!searchInput || !resultsGrid || !loading) {
        console.error('Required DOM elements not found. Please check the HTML structure.');
        return;
    }
    
    setupEventListeners();
    setupSearchSuggestions();
    
    // Load initial data
    loadInvestorsData();
    
    // Handle window resize for demo product
    window.addEventListener('resize', handleDemoProductResize);
});

// Check authentication status
async function checkAuthStatus() {
    const token = localStorage.getItem('token');
    
    if (token) {
        try {
            const response = await fetch('/api/auth/me', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                }
            });
            
            const data = await response.json();
            
            if (data.success) {
                // User is authenticated
                localStorage.setItem('currentUser', JSON.stringify(data.user));
                localStorage.setItem('isLoggedIn', 'true');
            } else {
                // Token is invalid, clear storage
                localStorage.removeItem('token');
                localStorage.removeItem('currentUser');
                localStorage.removeItem('isLoggedIn');
            }
        } catch (error) {
            console.error('Auth check error:', error);
            // Clear storage on error
            localStorage.removeItem('token');
            localStorage.removeItem('currentUser');
            localStorage.removeItem('isLoggedIn');
        }
    }
    
    // Update UI
    updateAuthUI();
}

// Load investors data from API
async function loadInvestorsData() {
    try {
        console.log('Starting to load investors data...');
        
        // Show loading state
        if (loading) {
            loading.style.display = 'block';
        }
        
        // Try to fetch the JSON file directly first (since server might not be running)
        console.log('Attempting to fetch investors.json directly...');
        const response = await fetch('/investors.json');
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const jsonData = await response.json();
        
        investorsData = jsonData.data || [];
        console.log('Investors data extracted:', investorsData.length, 'investors');
        
        if (investorsData.length > 0) {
            // Always show all investors, but mark some as locked for non-logged-in users
            filteredInvestors = [...investorsData];
            currentPage = 1; // Reset to first page
            
            // Populate filter options
            populateClientSideFilters();
            
            // Display initial results
            displayResults();
            
            // Update quick stats
            updateQuickStats();
            
            // Hide loading
            if (loading) {
                loading.style.display = 'none';
            }
            
            console.log('Data loading completed successfully');
        } else {
            throw new Error('No data found in JSON file');
        }
    } catch (error) {
        console.error('Error loading investors data:', error);
        
        if (loading) {
            loading.style.display = 'none';
        }
        
        showError('Failed to load investors data. Please check if investors.json exists and refresh the page.');
        showToast('Error loading data', 'error');
        
        // Try to load some sample data for testing
        console.log('Attempting to load sample data...');
        loadSampleData();
    }
}

// Load sample data for testing
function loadSampleData() {
    console.log('Loading sample data...');
    
    // Create some sample investor data (6 investors for demo)
    const sampleData = [
        {
            fieldData: {
                'investor-name': 'Sample Investor 1',
                'investor-sectors': ['Technology', 'SaaS'],
                'best-suited-for-2': 'Seed',
                'angel-investor': 'Angel',
                'portfolio-cos': 'Sample Company 1, Sample Company 2',
                'poc-name': 'John Doe',
                'designation': 'Managing Partner',
                'web-link': 'https://example.com',
                'linkedin-id': 'https://linkedin.com/in/johndoe',
                'twitter': 'https://twitter.com/johndoe'
            }
        },
        {
            fieldData: {
                'investor-name': 'Sample Investor 2',
                'investor-sectors': ['Fintech', 'AI'],
                'best-suited-for-2': 'Series A',
                'angel-investor': 'VC',
                'portfolio-cos': 'Fintech Co, AI Startup',
                'poc-name': 'Jane Smith',
                'designation': 'Investment Director',
                'web-link': 'https://example2.com',
                'linkedin-id': 'https://linkedin.com/in/janesmith',
                'twitter': 'https://twitter.com/janesmith'
            }
        },
        {
            fieldData: {
                'investor-name': 'Sample Investor 3',
                'investor-sectors': ['HealthTech', 'Biotech'],
                'best-suited-for-2': 'Series B',
                'angel-investor': 'PE',
                'portfolio-cos': 'Health Startup, Biotech Co',
                'poc-name': 'Mike Johnson',
                'designation': 'Partner',
                'web-link': 'https://example3.com',
                'linkedin-id': 'https://linkedin.com/in/mikejohnson',
                'twitter': 'https://twitter.com/mikejohnson'
            }
        },
        {
            fieldData: {
                'investor-name': 'Sample Investor 4',
                'investor-sectors': ['Clean Energy', 'IoT'],
                'best-suited-for-2': 'Pre-seed',
                'angel-investor': 'Angel',
                'portfolio-cos': 'Energy Co, IoT Startup',
                'poc-name': 'Sarah Wilson',
                'designation': 'Founding Partner',
                'web-link': 'https://example4.com',
                'linkedin-id': 'https://linkedin.com/in/sarahwilson',
                'twitter': 'https://twitter.com/sarahwilson'
            }
        },
        {
            fieldData: {
                'investor-name': 'Sample Investor 5',
                'investor-sectors': ['EdTech', 'Mobile'],
                'best-suited-for-2': 'Series A',
                'angel-investor': 'VC',
                'portfolio-cos': 'EdTech Co, Mobile App',
                'poc-name': 'David Brown',
                'designation': 'Investment Manager',
                'web-link': 'https://example5.com',
                'linkedin-id': 'https://linkedin.com/in/davidbrown',
                'twitter': 'https://twitter.com/davidbrown'
            }
        },
        {
            fieldData: {
                'investor-name': 'Sample Investor 6',
                'investor-sectors': ['E-commerce', 'Retail'],
                'best-suited-for-2': 'Seed',
                'angel-investor': 'Angel',
                'portfolio-cos': 'E-commerce Co, Retail Startup',
                'poc-name': 'Lisa Davis',
                'designation': 'Principal',
                'web-link': 'https://example6.com',
                'linkedin-id': 'https://linkedin.com/in/lisadavis',
                'twitter': 'https://twitter.com/lisadavis'
            }
        }
    ];
    
    investorsData = sampleData;
    filteredInvestors = [...sampleData];
    
    // Populate filters and display results
    populateClientSideFilters();
    displayResults();
    updateQuickStats();
    
    showToast('Loaded sample data for testing', 'info');
    console.log('Sample data loaded successfully');
}

// Show login prompt for additional investors (non-logged-in users)
function showLoginPromptForMore() {
    // This function is no longer needed - using locked investor cards instead
}

// Hide investor content for non-logged-in users
function hideInvestorContent() {
    // This function is no longer needed - using locked investor cards instead
}

// Show login prompt for non-logged-in users
function showLoginPrompt() {
    // This function is no longer needed - using locked investor cards instead
}

// Show investor content for logged-in users
function showInvestorContent() {
    // This function is no longer needed - using locked investor cards instead
}

// Setup mobile menu
function setupMobileMenu() {
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const navMenu = document.getElementById('navMenu');
    
    if (mobileMenuBtn && navMenu) {
        mobileMenuBtn.addEventListener('click', function() {
            console.log('Hamburger clicked!');
            mobileMenuBtn.classList.toggle('active');
            navMenu.classList.toggle('active');
            document.body.classList.toggle('menu-open');
            console.log('Menu active:', navMenu.classList.contains('active'));
        });
        
        // Close menu when clicking on a link
        const navLinks = navMenu.querySelectorAll('a');
        navLinks.forEach(link => {
            link.addEventListener('click', function(e) {
                // Don't prevent default for external links or modal triggers
                if (link.getAttribute('href').startsWith('http') || 
                    link.getAttribute('onclick') || 
                    link.classList.contains('signup-btn') ||
                    link.classList.contains('auth-link')) {
                    return;
                }
                
                e.preventDefault();
                
                const targetId = link.getAttribute('href').substring(1);
                const targetElement = document.getElementById(targetId);
                
                if (targetElement) {
                    targetElement.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start'
                    });
                }
                
                mobileMenuBtn.classList.remove('active');
                navMenu.classList.remove('active');
                document.body.classList.remove('menu-open');
            });
        });
        
        // Handle user dropdown in mobile menu
        const userProfileBtn = navMenu.querySelector('#userProfileBtn');
        const userDropdownMenu = navMenu.querySelector('#userDropdownMenu');
        
        if (userProfileBtn && userDropdownMenu) {
            userProfileBtn.addEventListener('click', function(e) {
                e.stopPropagation();
                e.preventDefault();
                userProfileBtn.classList.toggle('active');
                userDropdownMenu.classList.toggle('active');
            });
            
            // Add click handlers for dropdown items in mobile menu
            const dropdownItems = userDropdownMenu.querySelectorAll('.dropdown-item');
            dropdownItems.forEach(item => {
                item.addEventListener('click', function(e) {
                    e.stopPropagation();
                    const action = this.getAttribute('data-action');
                    
                    switch(action) {
                        case 'profile':
                            showUserProfile();
                            break;
                        case 'settings':
                            showUserSettings();
                            break;
                        case 'dashboard':
                            showUserDashboard();
                            break;
                        case 'logout':
                            handleLogout();
                            break;
                    }
                    
                    // Close mobile menu and dropdown after action
                    mobileMenuBtn.classList.remove('active');
                    navMenu.classList.remove('active');
                    document.body.classList.remove('menu-open');
                    userProfileBtn.classList.remove('active');
                    userDropdownMenu.classList.remove('active');
                });
            });
        }
        
        // Close menu when clicking outside
        document.addEventListener('click', function(e) {
            if (!mobileMenuBtn.contains(e.target) && !navMenu.contains(e.target)) {
                mobileMenuBtn.classList.remove('active');
                navMenu.classList.remove('active');
                document.body.classList.remove('menu-open');
            }
        });
    }
}

// Setup event listeners
function setupEventListeners() {
    // Search input
    searchInput.addEventListener('input', debounce(handleSearch, 300));
    searchInput.addEventListener('focus', showSearchSuggestions);
    searchInput.addEventListener('blur', hideSearchSuggestions);
    
    // Filter changes
    industryFilter.addEventListener('change', handleFilterChange);
    stageFilter.addEventListener('change', handleFilterChange);
    typeFilter.addEventListener('change', handleFilterChange);
    
    // Filter buttons
    clearFiltersBtn.addEventListener('click', clearAllFilters);
    applyFiltersBtn.addEventListener('click', applyFilters);
    randomInvestorBtn.addEventListener('click', showRandomInvestor);
    // Removed export and view mode toggle event listeners
    resetSearchBtn.addEventListener('click', resetSearch);
    loadMoreBtn.addEventListener('click', loadMoreInvestors);
    
    // Modal
    modalClose.addEventListener('click', closeInvestorModal);
    investorModal.addEventListener('click', function(e) {
        if (e.target === investorModal) {
            closeInvestorModal();
        }
    });
    
    // Pagination event listeners
    const prevPageBtn = document.getElementById('prevPage');
    const nextPageBtn = document.getElementById('nextPage');
    
    if (prevPageBtn) {
        prevPageBtn.addEventListener('click', goToPrevPage);
    }
    
    if (nextPageBtn) {
        nextPageBtn.addEventListener('click', goToNextPage);
    }
    
    // Keyboard shortcuts
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            // Close investor modal if it's open
            if (investorModal.style.display === 'block') {
                closeInvestorModal();
            }
        }
        if (e.ctrlKey && e.key === 'f') {
            e.preventDefault();
            searchInput.focus();
        }
    });
}

// Setup search suggestions
function setupSearchSuggestions() {
    const suggestions = [
        'AI', 'Machine Learning', 'Fintech', 'HealthTech', 'SaaS', 'E-commerce',
        'Blockchain', 'Clean Energy', 'EdTech', 'Real Estate', 'Biotech', 'IoT',
        'Pre-seed', 'Seed', 'Series A', 'Series B', 'VC', 'Angel', 'PE'
    ];
    
    searchSuggestions.innerHTML = suggestions.map(suggestion => 
        `<div class="search-suggestion-item" onclick="selectSuggestion('${suggestion}')">${suggestion}</div>`
    ).join('');
}

// Show search suggestions
function showSearchSuggestions() {
    if (searchInput.value.trim()) {
        searchSuggestions.style.display = 'block';
    }
}

// Hide search suggestions
function hideSearchSuggestions() {
    setTimeout(() => {
        searchSuggestions.style.display = 'none';
    }, 200);
}

// Select search suggestion
function selectSuggestion(suggestion) {
    searchInput.value = suggestion;
    searchInput.focus();
    hideSearchSuggestions();
    handleSearch();
}

// Populate filter dropdowns with unique values
async function populateFilterOptions() {
    try {
        const response = await fetch(`${API_BASE_URL}/filters`);
        const data = await response.json();
        
        if (data.success && data.data) {
            const { industries, stages, types } = data.data;
            
            // Populate industry filter
            industries.forEach(industry => {
                const option = document.createElement('option');
                option.value = industry;
                option.textContent = industry;
                industryFilter.appendChild(option);
            });
            
            // Populate stage filter
            stages.forEach(stage => {
                const option = document.createElement('option');
                option.value = stage;
                option.textContent = stage;
                stageFilter.appendChild(option);
            });
            
            // Populate type filter
            types.forEach(type => {
                const option = document.createElement('option');
                option.value = type;
                option.textContent = type;
                typeFilter.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Error loading filters:', error);
        // Fallback to client-side filter population
        populateClientSideFilters();
    }
}

// Fallback client-side filter population
function populateClientSideFilters() {
    // Clear existing options first
    industryFilter.innerHTML = '<option value="">All Industries</option>';
    stageFilter.innerHTML = '<option value="">All Stages</option>';
    typeFilter.innerHTML = '<option value="">All Types</option>';
    
    const industries = new Set();
    const stages = new Set();
    const types = new Set();
    
    investorsData.forEach(investor => {
        const fieldData = investor.fieldData;
        
        // Industries
        if (fieldData['investor-sectors']) {
            fieldData['investor-sectors'].forEach(sector => {
                industries.add(sector);
            });
        }
        
        // Stages
        if (fieldData['best-suited-for-2']) {
            stages.add(fieldData['best-suited-for-2']);
        }
        
        // Types
        if (fieldData['angel-investor']) {
            types.add(fieldData['angel-investor']);
        }
    });
    
    // Populate filters
    [...industries].sort().forEach(industry => {
        const option = document.createElement('option');
        option.value = industry;
        option.textContent = industry;
        industryFilter.appendChild(option);
    });
    
    [...stages].sort().forEach(stage => {
        const option = document.createElement('option');
        option.value = stage;
        option.textContent = stage;
        stageFilter.appendChild(option);
    });
    
    [...types].sort().forEach(type => {
        const option = document.createElement('option');
        option.value = type;
        option.textContent = type;
        typeFilter.appendChild(option);
    });
}

// Handle search input
function handleSearch() {
    currentFilters.search = searchInput.value.toLowerCase().trim();
    applyFilters();
}

// Handle filter changes
function handleFilterChange() {
    currentFilters.industry = industryFilter.value;
    currentFilters.stage = stageFilter.value;
    currentFilters.type = typeFilter.value;
}

// Apply all filters
async function applyFilters() {
    try {
        const params = new URLSearchParams();
        
        if (currentFilters.search) params.append('search', currentFilters.search);
        if (currentFilters.industry) params.append('industry', currentFilters.industry);
        if (currentFilters.stage) params.append('stage', currentFilters.stage);
        if (currentFilters.type) params.append('type', currentFilters.type);
        
        const response = await fetch(`${API_BASE_URL}/investors?${params}`);
        const data = await response.json();
        
        if (data.success) {
            filteredInvestors = data.data;
            currentPage = 1; // Reset to first page
            displayResults();
        } else {
            throw new Error('Filter failed');
        }
    } catch (error) {
        console.error('Error applying filters:', error);
        // Fallback to client-side filtering
        applyClientSideFilters();
    }
}

// Fallback client-side filtering
function applyClientSideFilters() {
    filteredInvestors = investorsData.filter(investor => {
        const fieldData = investor.fieldData;
        
        // Search filter
        if (currentFilters.search) {
            const searchTerm = currentFilters.search.toLowerCase();
            const name = (fieldData['name'] || fieldData['investor-name'] || '').toLowerCase();
            const sectors = (fieldData['investor-sectors'] || []).join(' ').toLowerCase();
            const description = (fieldData['profile-bio'] || '').toLowerCase();
            
            if (!name.includes(searchTerm) && !sectors.includes(searchTerm) && !description.includes(searchTerm)) {
                return false;
            }
        }
        
        // Industry filter
        if (currentFilters.industry && fieldData['investor-sectors']) {
            if (!fieldData['investor-sectors'].includes(currentFilters.industry)) {
                return false;
            }
        }
        
        // Stage filter
        if (currentFilters.stage && fieldData['best-suited-for-2']) {
            if (fieldData['best-suited-for-2'] !== currentFilters.stage) {
                return false;
            }
        }
        
        // Type filter
        if (currentFilters.type && fieldData['angel-investor']) {
            if (fieldData['angel-investor'] !== currentFilters.type) {
                return false;
            }
        }
        
        return true;
    });
    
    currentPage = 1; // Reset to first page
    displayResults();
}

// Show random investor
function showRandomInvestor() {
    if (filteredInvestors.length === 0) {
        showToast('No investors to show', 'warning');
        return;
    }
    
    const randomIndex = Math.floor(Math.random() * filteredInvestors.length);
    const randomInvestor = filteredInvestors[randomIndex];
    
    showInvestorModal(randomInvestor);
    showToast('Showing random investor', 'success');
}

// Export function removed - no longer needed

// Generate CSV content
function generateCSV(investors) {
    const headers = ['Name', 'Type', 'Stage', 'Sectors', 'Portfolio', 'POC Name', 'Designation', 'Website', 'LinkedIn', 'Twitter'];
    const rows = investors.map(investor => {
        const fieldData = investor.fieldData;
        return [
            fieldData['name'] || fieldData['investor-name'] || '',
            fieldData['angel-investor'] || fieldData['type-tag'] || '',
            fieldData['best-suited-for-2'] || '',
            (fieldData['investor-sectors'] || []).join('; '),
            fieldData['pc-rt'] ? fieldData['pc-rt'].replace(/<[^>]*>/g, '') : (fieldData['portfolio-cos'] || ''),
            fieldData['poc-name'] || '',
            fieldData['designation'] || '',
            fieldData['web-link'] || '',
            fieldData['linkedin-id'] || '',
            fieldData['twitter'] || ''
        ];
    });
    
    return [headers, ...rows].map(row => 
        row.map(cell => `"${cell}"`).join(',')
    ).join('\n');
}

// Download CSV file
function downloadCSV(content, filename) {
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// View mode toggle function removed - no longer needed

// Reset search
function resetSearch() {
    searchInput.value = '';
    clearAllFilters();
    showToast('Search reset successfully', 'success');
}

// Load more investors (now replaced by pagination)
function loadMoreInvestors() {
    // This function is now replaced by pagination
    // Users can use the pagination controls to navigate through pages
    showToast('Use pagination controls to navigate through pages', 'info');
}

// Clear all filters
function clearAllFilters() {
    searchInput.value = '';
    industryFilter.value = '';
    stageFilter.value = '';
    typeFilter.value = '';
    
    currentFilters = {
        search: '',
        industry: '',
        stage: '',
        type: ''
    };
    
    filteredInvestors = [...investorsData];
    currentPage = 1; // Reset to first page
    displayResults();
}

// Display filtered results
function displayResults() {
    // Removed results count display
    
    if (filteredInvestors.length === 0) {
        resultsGrid.innerHTML = '';
        noResults.style.display = 'block';
        return;
    }
    
    noResults.style.display = 'none';
    
    // Calculate pagination
    totalPages = Math.ceil(filteredInvestors.length / investorsPerPage);
    currentPage = Math.min(currentPage, totalPages);
    if (currentPage < 1) currentPage = 1;
    
    // Get investors for current page
    const startIndex = (currentPage - 1) * investorsPerPage;
    const endIndex = startIndex + investorsPerPage;
    const currentPageInvestors = filteredInvestors.slice(startIndex, endIndex);
    
    const resultsHTML = currentPageInvestors.map((investor, index) => {
        return createInvestorCard(investor, startIndex + index);
    }).join('');
    
    resultsGrid.innerHTML = resultsHTML;
    
    // Add click event listeners to cards (only first 4)
    document.querySelectorAll('.investor-card').forEach((card, index) => {
        if (index < 4) {
            // Only first 4 cards are clickable
            card.addEventListener('click', () => {
                showInvestorModal(currentPageInvestors[index]);
            });
        }
    });
    
    // Update pagination controls
    updatePagination();
    
    // Add floating blur overlay for non-logged-in users after first 4 investors
    addFloatingBlurOverlay();
}

// Update pagination controls
function updatePagination() {
    const paginationContainer = document.getElementById('paginationContainer');
    const currentPageEl = document.getElementById('currentPage');
    const totalPagesEl = document.getElementById('totalPages');
    const prevPageBtn = document.getElementById('prevPage');
    const nextPageBtn = document.getElementById('nextPage');
    const pageNumbersEl = document.getElementById('pageNumbers');
    
    if (!paginationContainer || !currentPageEl || !totalPagesEl || !prevPageBtn || !nextPageBtn || !pageNumbersEl) {
        return;
    }
    
    // Show pagination if there are multiple pages
    if (totalPages > 1) {
        paginationContainer.style.display = 'flex';
        
        // Update page info
        currentPageEl.textContent = currentPage;
        totalPagesEl.textContent = totalPages;
        
        // Update button states
        prevPageBtn.disabled = currentPage === 1;
        nextPageBtn.disabled = currentPage === totalPages;
        
        // Generate page numbers
        generatePageNumbers(pageNumbersEl);
    } else {
        paginationContainer.style.display = 'none';
    }
}

// Generate page number buttons
function generatePageNumbers(container) {
    container.innerHTML = '';
    
    if (totalPages <= 7) {
        // Show all page numbers if 7 or fewer pages
        for (let i = 1; i <= totalPages; i++) {
            container.appendChild(createPageNumber(i, i === currentPage));
        }
    } else {
        // Show first page, last page, current page, and pages around current
        const pages = [];
        
        // Always show first page
        pages.push(1);
        
        if (currentPage > 3) {
            pages.push('...');
        }
        
        // Show pages around current page
        const start = Math.max(2, currentPage - 1);
        const end = Math.min(totalPages - 1, currentPage + 1);
        
        for (let i = start; i <= end; i++) {
            pages.push(i);
        }
        
        if (currentPage < totalPages - 2) {
            pages.push('...');
        }
        
        // Always show last page
        if (totalPages > 1) {
            pages.push(totalPages);
        }
        
        // Create page number elements
        pages.forEach(page => {
            if (page === '...') {
                container.appendChild(createPageNumber('...', false, true));
            } else {
                container.appendChild(createPageNumber(page, page === currentPage));
            }
        });
    }
}

// Create a page number button
function createPageNumber(number, isActive, isEllipsis = false) {
    const pageBtn = document.createElement('a');
    pageBtn.href = '#';
    pageBtn.className = `page-number ${isActive ? 'active' : ''} ${isEllipsis ? 'ellipsis' : ''}`;
    pageBtn.textContent = number;
    
    if (!isEllipsis) {
        pageBtn.addEventListener('click', (e) => {
            e.preventDefault();
            goToPage(number);
        });
    }
    
    return pageBtn;
}

// Go to specific page
function goToPage(page) {
    if (page < 1 || page > totalPages || page === currentPage) {
        return;
    }
    
    currentPage = page;
    displayResults();
    
    // Scroll to top of results
    const resultsSection = document.querySelector('.results-section');
    if (resultsSection) {
        resultsSection.scrollIntoView({ behavior: 'smooth' });
    }
}

// Go to next page
function goToNextPage() {
    if (currentPage < totalPages) {
        goToPage(currentPage + 1);
    }
}

// Go to previous page
function goToPrevPage() {
    if (currentPage > 1) {
        goToPage(currentPage - 1);
    }
}

// Create enhanced investor card HTML with all available data
function createInvestorCard(investor, index) {
    const fieldData = investor.fieldData;
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    
    // Check if this investor should be hidden (after first 4 for non-logged-in users)
    const shouldHide = !isLoggedIn && index >= 4;
    
    const name = fieldData['name'] || fieldData['investor-name'] || 'Unnamed Investor';
    const type = fieldData['angel-investor'] || fieldData['type-tag'] || 'Unknown Type';
    const sectors = fieldData['investor-sectors'] || [];
    const stage = fieldData['best-suited-for-2'] || 'Not specified';
    const portfolio = fieldData['pc-rt'] ? fieldData['pc-rt'].replace(/<[^>]*>/g, '') : (fieldData['portfolio-cos'] || 'Not specified');
    const pocName = fieldData['poc-name'] || 'Not specified';
    const designation = fieldData['designation'] || '';
    
    const sectorsHTML = sectors.map(sector => 
        `<span class="sector-tag">${sector}</span>`
    ).join('');
    
    if (shouldHide) {
        // Return hidden investor card (blurred and not clickable)
        return `
            <div class="investor-card hidden">
                <div class="investor-header">
                    <div class="investor-info">
                        <h3>${name}</h3>
                        <span class="investor-type">${type}</span>
                    </div>
                </div>
                
                <div class="investor-details">
                    <div class="detail-item">
                        <span class="detail-label">Investment Stage:</span>
                        <span class="detail-value">${stage}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Portfolio Companies:</span>
                        <span class="detail-value">${portfolio}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Point of Contact:</span>
                        <span class="detail-value">${pocName}</span>
                    </div>
                    ${designation ? `<div class="detail-item">
                        <span class="detail-label">Designation:</span>
                        <span class="detail-value">${designation}</span>
                    </div>` : ''}
                </div>
                
                ${sectorsHTML ? `<div class="investor-sectors">${sectorsHTML}</div>` : ''}
                
                <div class="investor-actions">
                    <button class="action-btn locked" disabled>
                        <i class="fas fa-lock"></i> Locked
                    </button>
                    <button class="action-btn locked" disabled>
                        <i class="fas fa-lock"></i> Locked
                    </button>
                </div>
            </div>
        `;
    }
    
    // Return normal investor card (first 4 - fully visible and clickable)
    return `
        <div class="investor-card">
            <div class="investor-header">
                <div class="investor-info">
                    <h3>${name}</h3>
                    <span class="investor-type">${type}</span>
                </div>
            </div>
            
            <div class="investor-details">
                <div class="detail-item">
                    <span class="detail-label">Investment Stage:</span>
                    <span class="detail-value">${stage}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Portfolio Companies:</span>
                    <span class="detail-value">${portfolio}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Point of Contact:</span>
                    <span class="detail-value">${pocName}</span>
                </div>
                ${designation ? `<div class="detail-item">
                    <span class="detail-label">Designation:</span>
                    <span class="detail-value">${designation}</span>
                </div>` : ''}
            </div>
            
            ${sectorsHTML ? `<div class="investor-sectors">${sectorsHTML}</div>` : ''}
            
            <div class="investor-actions">
                <button class="action-btn" onclick="event.stopPropagation(); showInvestorModal(${JSON.stringify(investor).replace(/"/g, '&quot;')})">
                    <i class="fas fa-eye"></i> View Details
                </button>
                ${fieldData['web-link'] ? `<a href="${fieldData['web-link']}" target="_blank" class="action-btn primary" onclick="event.stopPropagation();">
                    <i class="fas fa-external-link-alt"></i> Visit Website
                </a>` : ''}
            </div>
        </div>
    `;
}

// Show comprehensive investor modal with all available data
function showInvestorModal(investor) {
    const fieldData = investor.fieldData;
    
    modalTitle.textContent = fieldData['name'] || fieldData['investor-name'] || 'Investor Details';
    
    // Get all available images (separate company logos from investor photos)
    const companyLogo = fieldData['vc-img']?.url || 
                       fieldData['company-1']?.url || '';
    const pocImage = fieldData['poc-img']?.url || '';
    const companyImage2 = fieldData['company-2']?.url || '';
    const companyImage3 = fieldData['company-3']?.url || '';
    
    const modalContent = `
        <div class="modal-section">
            <h3><i class="fas fa-building"></i> Company Information</h3>
            <div class="modal-grid">
                <div class="modal-detail">
                    <div class="modal-detail-label">Company Name</div>
                    <div class="modal-detail-value">${fieldData['name'] || fieldData['investor-name'] || 'Not specified'}</div>
                </div>
                <div class="modal-detail">
                    <div class="modal-detail-label">Investor Type</div>
                    <div class="modal-detail-value">${fieldData['angel-investor'] || fieldData['type-tag'] || 'Not specified'}</div>
                </div>
                <div class="modal-detail">
                    <div class="modal-detail-label">Investment Stage</div>
                    <div class="modal-detail-value">${fieldData['best-suited-for-2'] || 'Not specified'}</div>
                </div>
            </div>
        </div>
        
        ${fieldData['profile-bio'] ? `
        <div class="modal-section">
            <h3><i class="fas fa-info-circle"></i> About</h3>
            <div class="modal-bio">
                ${fieldData['profile-bio'].replace(/<[^>]*>/g, '')}
            </div>
        </div>
        ` : ''}
        
        ${fieldData['angel-investor-img']?.url ? `
        <div class="modal-section">
            <h3><i class="fas fa-user-tie"></i> Investor Photo</h3>
            <div class="modal-poc-image">
                <img src="${fieldData['angel-investor-img'].url}" alt="Investor Photo" onerror="this.style.display='none';">
            </div>
        </div>
        ` : ''}
        
        ${fieldData['investor-sectors'] && fieldData['investor-sectors'].length > 0 ? `
        <div class="modal-section">
            <h3><i class="fas fa-industry"></i> Investment Sectors</h3>
            <div class="modal-sectors">
                ${fieldData['investor-sectors'].map(sector => 
                    `<span class="sector-tag">${sector}</span>`
                ).join('')}
            </div>
        </div>
        ` : ''}
        
        ${fieldData['pc-rt'] ? `
        <div class="modal-section">
            <h3><i class="fas fa-briefcase"></i> Portfolio Companies</h3>
            <div class="modal-portfolio">
                ${fieldData['pc-rt'].replace(/<[^>]*>/g, '')}
            </div>
        </div>
        ` : ''}
        
        <div class="modal-section">
            <h3><i class="fas fa-user"></i> Contact Information</h3>
            ${pocImage ? `
            <div class="modal-poc-image">
                <img src="${pocImage}" alt="POC Image" onerror="this.style.display='none';">
            </div>
            ` : ''}
            <div class="modal-grid">
                <div class="modal-detail">
                    <div class="modal-detail-label">Point of Contact</div>
                    <div class="modal-detail-value">${fieldData['poc-name'] || 'Not specified'}</div>
                </div>
                <div class="modal-detail">
                    <div class="modal-detail-label">Designation</div>
                    <div class="modal-detail-value">${fieldData['designation'] || 'Not specified'}</div>
                </div>
            </div>
        </div>
        
        <div class="modal-section">
            <h3><i class="fas fa-link"></i> Links & Social Media</h3>
            <div class="modal-grid">
                ${fieldData['web-link'] ? `
                <div class="modal-detail">
                    <div class="modal-detail-label">Website</div>
                    <div class="modal-detail-value">
                        <a href="${fieldData['web-link']}" target="_blank">
                            Visit Website <i class="fas fa-external-link-alt"></i>
                        </a>
                    </div>
                </div>
                ` : ''}
                ${fieldData['linkedin-id'] || fieldData['if-vc-linkedin-link'] ? `
                <div class="modal-detail">
                    <div class="modal-detail-label">LinkedIn</div>
                    <div class="modal-detail-value">
                        <a href="${fieldData['linkedin-id'] || fieldData['if-vc-linkedin-link']}" target="_blank">
                            View Profile <i class="fas fa-external-link-alt"></i>
                        </a>
                    </div>
                </div>
                ` : ''}
                ${fieldData['twitter'] || fieldData['if-vc-twitter-link'] ? `
                <div class="modal-detail">
                    <div class="modal-detail-label">Twitter</div>
                    <div class="modal-detail-value">
                        <a href="${fieldData['twitter'] || fieldData['if-vc-twitter-link']}" target="_blank">
                            Follow <i class="fas fa-external-link-alt"></i>
                        </a>
                    </div>
                </div>
                ` : ''}
            </div>
        </div>
        
        ${(companyLogo || companyImage2 || companyImage3) ? `
        <div class="modal-section">
            <h3><i class="fas fa-images"></i> Company Images</h3>
            <div class="modal-images">
                ${companyLogo ? `<img src="${companyLogo}" alt="Company Logo" class="modal-company-image">` : ''}
                ${companyImage2 ? `<img src="${companyImage2}" alt="Company Image 2" class="modal-company-image">` : ''}
                ${companyImage3 ? `<img src="${companyImage3}" alt="Company Image 3" class="modal-company-image">` : ''}
            </div>
        </div>
        ` : ''}
    `;
    
    modalBody.innerHTML = modalContent;
    investorModal.style.display = 'block';
    document.body.style.overflow = 'hidden';
}

// Close investor modal
function closeInvestorModal() {
    investorModal.style.display = 'none';
    document.body.style.overflow = 'auto';
}

// Show toast message
function showToast(message, type) {
    const toastContainer = document.getElementById('toastContainer');
    if (!toastContainer) {
        console.error('Toast container not found.');
        return;
    }

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    toastContainer.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// Show error message
function showError(message) {
    const toastContainer = document.getElementById('toastContainer');
    if (!toastContainer) {
        console.error('Toast container not found.');
        return;
    }

    const toast = document.createElement('div');
    toast.className = 'toast error';
    toast.textContent = message;
    toastContainer.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 5000);
}

// Debounce function
function debounce(func, wait) {
    let timeout;
    return function(...args) {
        const context = this;
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(context, args), wait);
    };
}

// Product demo image switching
function switchImage(imageSrc) {
    const mainImage = document.getElementById('mainProductImage');
    if (mainImage) {
        mainImage.src = imageSrc;
        
        // Update active thumbnail
        const thumbnails = document.querySelectorAll('.thumbnail');
        thumbnails.forEach(thumb => {
            thumb.classList.remove('active');
            if (thumb.src === imageSrc) {
                thumb.classList.add('active');
            }
        });
    }
}

// Authentication functions
function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'block';
        document.body.style.overflow = 'hidden';
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
        // Clear form data
        const form = modal.querySelector('form');
        if (form) {
            form.reset();
            clearErrors(form);
        }
    }
}

function switchAuthModal(closeModalId, openModalId) {
    closeModal(closeModalId);
    openModal(openModalId);
}

function clearErrors(form) {
    const errorElements = form.querySelectorAll('.error-message');
    const errorInputs = form.querySelectorAll('.error');
    
    errorElements.forEach(el => el.remove());
    errorInputs.forEach(input => input.classList.remove('error'));
}

function showError(input, message) {
    clearErrors(input.closest('form'));
    input.classList.add('error');
    
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.textContent = message;
    input.parentNode.appendChild(errorDiv);
}

function validatePassword(password) {
    const minLength = 8;
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumbers = /\d/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    
    let strength = 0;
    if (password.length >= minLength) strength++;
    if (hasUpperCase) strength++;
    if (hasLowerCase) strength++;
    if (hasNumbers) strength++;
    if (hasSpecialChar) strength++;
    
    if (strength < 2) return { valid: false, strength: 'weak' };
    if (strength < 3) return { valid: false, strength: 'fair' };
    if (strength < 4) return { valid: false, strength: 'good' };
    return { valid: true, strength: 'strong' };
}

function updatePasswordStrength(password) {
    const strengthBar = document.querySelector('.password-strength-bar');
    if (strengthBar) {
        const validation = validatePassword(password);
        strengthBar.className = `password-strength-bar ${validation.strength}`;
    }
}

// Sign up functionality
async function handleSignup(event) {
    event.preventDefault();
    
    const form = event.target;
    const formData = new FormData(form);
    
    // Get form values
    const name = formData.get('name').trim();
    const email = formData.get('email').trim();
    const password = formData.get('password');
    const confirmPassword = formData.get('confirmPassword');
    const userType = formData.get('userType');
    const terms = formData.get('terms');
    
    // Clear previous errors
    clearErrors(form);
    
    // Validation
    if (!name) {
        showError(document.getElementById('signupName'), 'Full name is required');
        return;
    }
    
    if (!email) {
        showError(document.getElementById('signupEmail'), 'Email is required');
        return;
    }
    
    if (!isValidEmail(email)) {
        showError(document.getElementById('signupEmail'), 'Please enter a valid email address');
        return;
    }
    
    if (!password) {
        showError(document.getElementById('signupPassword'), 'Password is required');
        return;
    }
    
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.valid) {
        showError(document.getElementById('signupPassword'), 'Password is too weak. Please use at least 8 characters with uppercase, lowercase, numbers, and special characters');
        return;
    }
    
    if (password !== confirmPassword) {
        showError(document.getElementById('signupConfirmPassword'), 'Passwords do not match');
        return;
    }
    
    if (!userType) {
        showError(document.getElementById('signupUserType'), 'Please select your role');
        return;
    }
    
    if (!terms) {
        showError(document.getElementById('signupTerms'), 'You must agree to the terms and conditions');
        return;
    }
    
    // Show payment modal instead of direct signup
    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Processing...';
    
    try {
        // Store form data for payment processing
        signupFormData = {
            name: name,
            email: email,
            password: password,
            userType: userType
        };
        // Show payment confirmation modal
        showSignupPaymentModal(name, email, userType);
    } catch (error) {
        console.error('Signup error:', error);
        showError(document.getElementById('signupEmail'), 'Something went wrong. Please try again.');
    } finally {
        // Reset form
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fas fa-credit-card"></i> Pay ₹399 & Create Account';
    }
}

// Sign in functionality
async function handleSignin(event) {
    event.preventDefault();
    
    const form = event.target;
    const formData = new FormData(form);
    
    const email = formData.get('email').trim();
    const password = formData.get('password');
    const remember = formData.get('remember');
    
    clearErrors(form);
    
    if (!email) {
        showError(document.getElementById('signinEmail'), 'Email is required');
        return;
    }
    
    if (!password) {
        showError(document.getElementById('signinPassword'), 'Password is required');
        return;
    }
    
    // Submit signin
    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Signing In...';
    
    try {
        const response = await fetch('/api/auth/signin', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                email,
                password
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            // Store token and user data
            localStorage.setItem('token', data.token);
            localStorage.setItem('currentUser', JSON.stringify(data.user));
            localStorage.setItem('isLoggedIn', 'true');
            
            if (remember) {
                localStorage.setItem('rememberMe', 'true');
            }
            
            showToast('Welcome back! You have successfully signed in.', 'success');
            closeModal('signinModal');
            
            // Update UI to show logged in state
            updateAuthUI();
        } else {
            showError(document.getElementById('signinEmail'), data.error || 'Invalid credentials');
        }
    } catch (error) {
        console.error('Signin error:', error);
        showError(document.getElementById('signinEmail'), 'Network error. Please try again.');
    } finally {
        // Reset form
        submitBtn.disabled = false;
        submitBtn.textContent = 'Sign In';
    }
}

// Utility functions
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// Update authentication UI with investor content visibility
function updateAuthUI() {
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    
    const guestMenu = document.getElementById('guestMenu');
    const userMenu = document.getElementById('userMenu');
    
    if (isLoggedIn && currentUser.name) {
        // User is logged in - show user menu
        guestMenu.style.display = 'none';
        userMenu.style.display = 'flex';
        
        // Update user information
        const firstName = currentUser.name.split(' ')[0];
        const firstLetter = currentUser.name.charAt(0).toUpperCase();
        
        document.getElementById('userName').textContent = firstName;
        document.getElementById('userFullName').textContent = currentUser.name;
        document.getElementById('userEmail').textContent = currentUser.email;
        document.getElementById('userType').textContent = currentUser.userType;
        
        // Update avatar with user's first letter
        const userAvatar = document.getElementById('userAvatar');
        const userAvatarLarge = document.getElementById('userAvatarLarge');
        
        if (userAvatar) {
            const avatarText = userAvatar.querySelector('.avatar-text');
            if (avatarText) {
                avatarText.textContent = firstLetter;
            }
        }
        
        if (userAvatarLarge) {
            const avatarTextLarge = userAvatarLarge.querySelector('.avatar-text');
            if (avatarTextLarge) {
                avatarTextLarge.textContent = firstLetter;
            }
        }
        
        // Remove floating overlay since user is now logged in
        removeFloatingOverlay();
        
        // Show search and filter containers for logged in users
        const searchContainer = document.querySelector('.search-container');
        const filterContainer = document.querySelector('.filter-container');
        if (searchContainer) searchContainer.style.display = 'block';
        if (filterContainer) filterContainer.style.display = 'block';
        
        // Reload investor data to show all investors unlocked
        if (investorsData.length > 0) {
            displayResults();
        }
    } else {
        // User is not logged in - show guest menu
        guestMenu.style.display = 'flex';
        userMenu.style.display = 'none';
        
        // Hide search and filter containers for non-logged in users
        const searchContainer = document.querySelector('.search-container');
        const filterContainer = document.querySelector('.filter-container');
        if (searchContainer) searchContainer.style.display = 'none';
        if (filterContainer) filterContainer.style.display = 'none';
        
        // Reload investor data to show locked investors
        if (investorsData.length > 0) {
            displayResults();
        }
    }
}

// Setup user dropdown functionality
function setupUserDropdown() {
    // Prevent multiple setups
    if (userDropdownSetup) {
        return;
    }
    
    const userProfileBtn = document.getElementById('userProfileBtn');
    const userDropdownMenu = document.getElementById('userDropdownMenu');
    
    if (userProfileBtn && userDropdownMenu) {
        userDropdownSetup = true;
        // Remove existing event listeners to prevent duplicates
        const newUserProfileBtn = userProfileBtn.cloneNode(true);
        userProfileBtn.parentNode.replaceChild(newUserProfileBtn, userProfileBtn);
        
        // Toggle dropdown on button click
        newUserProfileBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            e.preventDefault();
            newUserProfileBtn.classList.toggle('active');
            userDropdownMenu.classList.toggle('active');
        });
        
        // Close dropdown when clicking outside
        document.addEventListener('click', function(e) {
            if (!newUserProfileBtn.contains(e.target) && !userDropdownMenu.contains(e.target)) {
                newUserProfileBtn.classList.remove('active');
                userDropdownMenu.classList.remove('active');
            }
        });
        
        // Close dropdown on escape key
        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape') {
                newUserProfileBtn.classList.remove('active');
                userDropdownMenu.classList.remove('active');
            }
        });
        
        // Add click handlers for dropdown items
        const dropdownItems = userDropdownMenu.querySelectorAll('.dropdown-item');
        dropdownItems.forEach(item => {
            // Remove existing event listeners
            const newItem = item.cloneNode(true);
            item.parentNode.replaceChild(newItem, item);
            
            newItem.addEventListener('click', function(e) {
                e.stopPropagation();
                const action = this.getAttribute('data-action');
                
                switch(action) {
                    case 'profile':
                        showUserProfile();
                        break;
                    case 'settings':
                        showUserSettings();
                        break;
                    case 'dashboard':
                        showUserDashboard();
                        break;
                    case 'logout':
                        handleLogout();
                        break;
                }
                
                // Close dropdown after action
                newUserProfileBtn.classList.remove('active');
                userDropdownMenu.classList.remove('active');
            });
        });
    }
}



// User menu functions
function showUserMenu() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    showToast(`Welcome ${currentUser.name}! You are logged in as a ${currentUser.userType}.`, 'info');
}

function showUserProfile() {
    showToast('Profile page coming soon!', 'info');
    // Close dropdown
    document.getElementById('userProfileBtn').classList.remove('active');
    document.getElementById('userDropdownMenu').classList.remove('active');
}

function showUserSettings() {
    showToast('Settings page coming soon!', 'info');
    // Close dropdown
    document.getElementById('userProfileBtn').classList.remove('active');
    document.getElementById('userDropdownMenu').classList.remove('active');
}

function showUserDashboard() {
    showToast('Dashboard coming soon!', 'info');
    // Close dropdown
    document.getElementById('userProfileBtn').classList.remove('active');
    document.getElementById('userDropdownMenu').classList.remove('active');
}

async function handleLogout() {
    try {
        const token = localStorage.getItem('token');
        
        if (token) {
            await fetch('/api/auth/logout', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                }
            });
        }
    } catch (error) {
        console.error('Logout error:', error);
    } finally {
        // Clear all stored data
        localStorage.removeItem('token');
        localStorage.removeItem('currentUser');
        localStorage.removeItem('isLoggedIn');
        localStorage.removeItem('rememberMe');
        
        showToast('You have been successfully logged out.', 'info');
        updateAuthUI();
    }
}

// Close modal when clicking outside
window.onclick = function(event) {
    if (event.target.classList.contains('modal')) {
        event.target.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
}

// Add floating blur overlay for non-logged-in users
function addFloatingBlurOverlay() {
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    
    if (isLoggedIn) {
        // Remove any existing overlay and clear state
        const existingOverlay = document.querySelector('.floating-blur-overlay');
        if (existingOverlay) {
            existingOverlay.remove();
        }
        localStorage.removeItem('showInvestorOverlay');
        return;
    }
    
    // Remove any existing overlay first
    const existingOverlay = document.querySelector('.floating-blur-overlay');
    if (existingOverlay) {
        existingOverlay.remove();
    }
    
    // Only show overlay if there are more than 4 investor cards
    const investorCards = document.querySelectorAll('.investor-card');
    if (investorCards.length <= 4) {
        return;
    }
    
    // Get the results grid container
    const resultsGrid = document.getElementById('resultsGrid');
    if (!resultsGrid) {
        return;
    }
    
    // Create floating blur overlay
    const overlay = document.createElement('div');
    overlay.className = 'floating-blur-overlay';
    overlay.innerHTML = `
        <div class="overlay-content">
            <div class="lock-icon">
                <i class="fas fa-lock"></i>
            </div>
            <h3>Sign In to See More Investors</h3>
            <p>Unlock access to our complete database of investors and funds</p>
            <div class="overlay-buttons">
                <button class="btn btn-primary" onclick="openModal('signinModal');">
                    <i class="fas fa-sign-in-alt"></i> Sign In
                </button>
                <button class="btn btn-secondary" onclick="openModal('signupModal');">
                    <i class="fas fa-user-plus"></i> Create Account
                </button>
            </div>
        </div>
    `;
    
    // Add overlay to results grid
    resultsGrid.appendChild(overlay);
    
    // Save overlay state for persistence across page navigation
    localStorage.setItem('showInvestorOverlay', 'true');
}

// Function to remove floating overlay
function removeFloatingOverlay() {
    const overlay = document.querySelector('.floating-blur-overlay');
    if (overlay) {
        overlay.remove();
    }
    // Clear overlay state
    localStorage.removeItem('showInvestorOverlay');
}

// Function to restore overlay if it should be shown
function restoreOverlayIfNeeded() {
    const shouldShowOverlay = localStorage.getItem('showInvestorOverlay') === 'true';
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    
    // Only restore if user is not logged in and overlay should be shown
    if (shouldShowOverlay && !isLoggedIn) {
        // Wait for the page to fully load and investor cards to be rendered
        setTimeout(() => {
            const investorCards = document.querySelectorAll('.investor-card');
            if (investorCards.length > 4) {
                addFloatingBlurOverlay();
            }
        }, 500); // Small delay to ensure content is loaded
    }
}

// Razorpay Payment Integration for Signup Access
function initiateSignupPayment() {
    const productType = 'signup_access';
    const amount = 399; // Amount in rupees (₹399 for signup access)
    const productName = 'Premium Account Access';
    
    // First create order on backend
    createOrderOnBackend(productType, amount, productName)
        .then(orderData => {
            // Create order options with order_id
            const options = {
                key: RAZORPAY_KEY_ID,
                amount: amount * 100, // Convert to paise
                currency: 'INR',
                name: 'BuilderCrux',
                description: productName,
                order_id: orderData.id, // Use backend-generated order ID (same as template payment)
                handler: function(response) {
                    handleSignupPaymentSuccess(response, orderData);
                },
                prefill: {
                    name: signupFormData?.name || document.getElementById('signupName')?.value || '',
                    email: signupFormData?.email || document.getElementById('signupEmail')?.value || ''
                },
                theme: {
                    color: '#3B82F6'
                },
                modal: {
                    ondismiss: function() {
                        console.log('Payment cancelled by user');
                    }
                }
            };
            
            const rzp = new Razorpay(options);
            rzp.open();
        })
        .catch(error => {
            console.error('Order creation failed:', error);
            showPaymentError('Failed to initiate payment. Please try again.');
        });
}

// Razorpay Payment Integration for Template
function initiatePayment() {
    const productType = 'template';
    const amount = 249; 
    const productName = 'Professional Pitch Template';
    
    // First create order on backend
    createOrderOnBackend(productType, amount, productName)
        .then(orderData => {
            // Create order options with order_id
            const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
            const currentUser = isLoggedIn ? JSON.parse(localStorage.getItem('currentUser') || '{}') : {};
            
            const options = {
                key: RAZORPAY_KEY_ID,
                amount: amount * 100, // Razorpay expects amount in paise
                currency: 'INR',
                name: 'BuilderCrux',
                description: productName,
                image: 'images/logo.png',
                order_id: orderData.id, // Use backend-generated order ID
                handler: function(response) {
                    // Payment successful
                    handlePaymentSuccess(response, productType, amount, productName);
                },
                prefill: {
                    name: currentUser.name || '',
                    email: currentUser.email || '',
                    contact: ''
                },
                notes: {
                    product_type: productType,
                    product_name: productName
                },
                theme: {
                    color: '#3b82f6'
                },
                modal: {
                    ondismiss: function() {
                        console.log('Payment modal closed');
                        showToast('Payment cancelled', 'info');
                    }
                },
                onError: function(error) {
                    console.error('Payment failed:', error);
                    showPaymentError(error);
                }
            };

            // Create Razorpay instance and open
            try {
                if (typeof Razorpay === 'undefined') {
                    throw new Error('Razorpay SDK not loaded');
                }
                
                const rzp = new Razorpay(options);
                rzp.open();
            } catch (error) {
                console.error('Error creating Razorpay instance:', error);
                showPaymentError({ description: 'Failed to initialize payment gateway. Please try again later.' });
            }
        })
        .catch(error => {
            console.error('Error creating order:', error);
            showPaymentError({ description: 'Failed to create order. Please try again.' });
        });
}

// Function to create order on backend
function createOrderOnBackend(productType, amount, productName) {
    // Backend API endpoint
    const backendUrl = window.location.origin + '/api/create-order';
    
    return fetch(backendUrl, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            product_type: productType,
            amount: amount,
            product_name: productName,
            currency: 'INR'
        })
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Failed to create order');
        }
        return response.json();
    })
    .then(data => {
        console.log('Order created:', data);
        return data;
    });
}

// Handle successful signup payment
function handleSignupPaymentSuccess(response, orderData) {
    console.log('✅ Signup Payment successful:', response);
    
    // Store payment info for thank you page
    if (signupFormData) {
        signupFormData.paymentId = response.razorpay_payment_id;
        signupFormData.orderId = response.razorpay_order_id;
    }
    
    // Verify payment on backend and create account
    verifySignupPayment(response, orderData)
        .then(result => {
            if (result.success) {
                // Pass both user and payment response
                showSignupPaymentSuccess(result.user, response);
            } else {
                showPaymentError('Payment verification failed. Please contact support.');
            }
        })
        .catch(error => {
            console.error('Payment verification error:', error);
            showPaymentError('Payment verification failed. Please contact support.');
        });
}

// Handle successful payment
function handlePaymentSuccess(response, productType, amount, productName) {
    console.log('Payment successful:', response);
    
    // Show success message
    showPaymentSuccess(productType, amount, productName);
    
    // Here you would typically send the payment details to your backend
    // to verify the payment and process the order
    
    // For now, we'll just log the details
    const paymentDetails = {
        razorpay_payment_id: response.razorpay_payment_id,
        razorpay_order_id: response.razorpay_order_id,
        razorpay_signature: response.razorpay_signature,
        product_type: productType,
        product_name: productName,
        amount: amount,
        currency: 'INR',
        timestamp: new Date().toISOString()
    };
    
    console.log('Payment Details:', paymentDetails);
    
    // You can send this to your backend API
    // sendPaymentToBackend(paymentDetails);
}

// Show payment success message
function showPaymentSuccess(productType, amount, productName) {
    // Create success modal
    const successModal = document.createElement('div');
    successModal.className = 'payment-success-modal';
    successModal.innerHTML = `
        <div class="modal-content">
            <div class="success-icon">
                <i class="fas fa-check-circle"></i>
            </div>
            <h2>Payment Successful!</h2>
            <p>Thank you for purchasing <strong>${productName}</strong></p>
            <div class="payment-details">
                <p><strong>Amount:</strong> ₹${amount}</p>
                <p><strong>Product:</strong> ${productName}</p>
            </div>
            <p class="success-message">You will receive access details via email shortly.</p>
            <button class="btn btn-primary" onclick="closePaymentSuccess()">Continue</button>
        </div>
    `;
    
    document.body.appendChild(successModal);
    
    // Add CSS for the modal
    if (!document.getElementById('payment-success-styles')) {
        const styles = document.createElement('style');
        styles.id = 'payment-success-styles';
        styles.textContent = `
            .payment-success-modal {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.8);
                display: flex;
                align-items: center;
                justify-content: center;
                z-index: 10000;
                animation: fadeIn 0.3s ease;
            }
            
            .modal-content {
                background: white;
                padding: 40px;
                border-radius: 20px;
                text-align: center;
                max-width: 500px;
                width: 90%;
                box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
                animation: slideUp 0.3s ease;
            }
            
            .success-icon {
                font-size: 80px;
                color: #10b981;
                margin-bottom: 20px;
                animation: bounce 0.6s ease;
            }
            
            .modal-content h2 {
                color: #1f2937;
                margin-bottom: 16px;
                font-size: 28px;
            }
            
            .modal-content p {
                color: #6b7280;
                margin-bottom: 12px;
                font-size: 16px;
            }
            
            .payment-details {
                background: #f9fafb;
                padding: 20px;
                border-radius: 12px;
                margin: 20px 0;
                border: 1px solid #e5e7eb;
            }
            
            .payment-details p {
                margin: 8px 0;
                color: #374151;
            }
            
            .success-message {
                color: #059669;
                font-weight: 600;
                margin: 20px 0;
            }
            
            @keyframes fadeIn {
                from { opacity: 0; }
                to { opacity: 1; }
            }
            
            @keyframes slideUp {
                from { transform: translateY(50px); opacity: 0; }
                to { transform: translateY(0); opacity: 1; }
            }
            
            @keyframes bounce {
                0%, 20%, 50%, 80%, 100% { transform: translateY(0); }
                40% { transform: translateY(-20px); }
                60% { transform: translateY(-10px); }
            }
        `;
        document.head.appendChild(styles);
    }
}

// Close payment success modal
function closePaymentSuccess() {
    const modal = document.querySelector('.payment-success-modal');
    if (modal) {
        modal.remove();
    }
}

// Verify signup payment and create account
async function verifySignupPayment(response, orderData) {
    try {
        // Use stored form data if available, otherwise get from form fields
        const signupData = {
            name: signupFormData?.name || document.getElementById('signupName')?.value.trim() || '',
            email: signupFormData?.email || document.getElementById('signupEmail')?.value.trim() || '',
            password: signupFormData?.password || document.getElementById('signupPassword')?.value || '',
            userType: signupFormData?.userType || document.getElementById('signupUserType')?.value || '',
            paymentId: response.razorpay_payment_id,
            orderId: response.razorpay_order_id,
            signature: response.razorpay_signature
        };
        
        // Store payment info for thank you page
        signupFormData = signupFormData || {};
        signupFormData.paymentId = response.razorpay_payment_id;
        signupFormData.orderId = response.razorpay_order_id;
        
        // Validate required fields
        if (!signupData.name || !signupData.email || !signupData.password || !signupData.userType) {
            throw new Error('Missing required signup information');
        }

        const result = await fetch('/api/auth/paid-signup', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(signupData)
        });

        const data = await result.json();
        return data;
    } catch (error) {
        console.error('Signup payment verification error:', error);
        throw error;
    }
}

// Show payment confirmation modal for signup
function showSignupPaymentModal(name, email, userType) {
    const modalHTML = `
        <div id="signupPaymentModal" class="modal" style="display: block;">
            <div class="modal-content payment-modal">
                <div class="modal-header">
                    <h2><i class="fas fa-crown"></i> Premium Account Access</h2>
                    <button class="modal-close" onclick="closeSignupPaymentModal()">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="payment-plan">
                        <div class="plan-header">
                            <h3>Premium Investor Access</h3>
                            <div class="plan-price">₹399 <span>one-time</span></div>
                        </div>
                        <div class="plan-features">
                            <div class="feature-item">
                                <i class="fas fa-check"></i>
                                <span>Access to verified investors</span>
                            </div>
                            <div class="feature-item">
                                <i class="fas fa-check"></i>
                                <span>Direct contact information</span>
                            </div>
                            <div class="feature-item">
                                <i class="fas fa-check"></i>
                                <span>Advanced search and filters</span>
                            </div>
                            <div class="feature-item">
                                <i class="fas fa-check"></i>
                                <span>Investor preferences and portfolio</span>
                            </div>
                            <div class="feature-item">
                                <i class="fas fa-check"></i>
                                <span>Professional pitch templates</span>
                            </div>
                        </div>
                        <div class="account-details">
                            <h4>Account Details:</h4>
                            <p><strong>Name:</strong> ${name}</p>
                            <p><strong>Email:</strong> ${email}</p>
                            <p><strong>Role:</strong> ${userType}</p>
                        </div>
                        <div class="payment-actions">
                            <button class="btn btn-primary" onclick="initiateSignupPayment()">
                                <i class="fas fa-credit-card"></i> Pay ₹399 & Create Account
                            </button>
                            <button class="btn btn-secondary" onclick="closeSignupPaymentModal()">
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Remove existing modal if any
    const existingModal = document.getElementById('signupPaymentModal');
    if (existingModal) {
        existingModal.remove();
    }
    
    // Add to body
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    document.body.style.overflow = 'hidden';
}

// Close signup payment modal
function closeSignupPaymentModal() {
    // Clear stored form data when modal is closed
    signupFormData = null;
    const modal = document.getElementById('signupPaymentModal');
    if (modal) {
        modal.remove();
        document.body.style.overflow = 'auto';
    }
}

// Show thank you page with form
function showThankYouPage() {
    // Track Facebook Pixel event for signup completion
    if (typeof fbq !== 'undefined') {
        fbq('track', 'CompleteRegistration', {
            content_name: 'Premium Account Signup',
            currency: 'INR',
            value: 399
        });
        fbq('track', 'PageView');
    }
    
    const modalHTML = `
        <div id="thankYouModal" class="modal" style="display: block;">
            <div class="modal-content thank-you-modal">
                <div class="modal-header">
                    <h2><i class="fas fa-check-circle"></i> Payment Successful!</h2>
                </div>
                <div class="modal-body">
                    <div class="thank-you-content">
                        <div class="success-icon-large">
                            <i class="fas fa-check-circle"></i>
                        </div>
                        <h3>Thank You for Your Payment!</h3>
                        <p class="thank-you-message">Your premium account has been created successfully. Please fill in your details below to complete your registration.</p>
                        
                        <form id="thankYouForm" class="thank-you-form">
                            <div class="form-group">
                                <label for="thankYouName">
                                    <i class="fas fa-user"></i> Full Name <span class="required">*</span>
                                </label>
                                <input type="text" id="thankYouName" name="name" required placeholder="Enter your full name">
                            </div>
                            
                            <div class="form-group">
                                <label for="thankYouAge">
                                    <i class="fas fa-birthday-cake"></i> Age <span class="required">*</span>
                                </label>
                                <input type="number" id="thankYouAge" name="age" required min="1" max="120" placeholder="Enter your age">
                            </div>
                            
                            <div class="form-group">
                                <label for="thankYouEmail">
                                    <i class="fas fa-envelope"></i> Email Address <span class="required">*</span>
                                </label>
                                <input type="email" id="thankYouEmail" name="email" required placeholder="Enter your email address" value="${paymentInfo?.email || ''}">
                            </div>
                            
                            <div class="form-group">
                                <label for="thankYouWhatsApp">
                                    <i class="fab fa-whatsapp"></i> WhatsApp Number <span class="required">*</span>
                                </label>
                                <input type="tel" id="thankYouWhatsApp" name="whatsappNo" required pattern="[0-9]{10,15}" placeholder="Enter your WhatsApp number (10-15 digits)">
                                <small class="form-hint">Enter your WhatsApp number without country code</small>
                            </div>
                            
                            <div class="form-actions">
                                <button type="submit" class="btn btn-primary btn-large" id="submitThankYouBtn">
                                    <i class="fas fa-paper-plane"></i> Submit Details
                                </button>
                            </div>
                        </form>
                        
                        <div class="support-message">
                            <i class="fas fa-info-circle"></i>
                            <p>If you have any issues, please write to us at <a href="mailto:contact@buildercrux.com" class="support-link">contact@buildercrux.com</a></p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Remove existing modal if any
    const existingModal = document.getElementById('thankYouModal');
    if (existingModal) {
        existingModal.remove();
    }
    
    // Add to body
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    document.body.style.overflow = 'hidden';
    
    // Add form submit handler
    const form = document.getElementById('thankYouForm');
    if (form) {
        form.addEventListener('submit', handleThankYouFormSubmit);
    }
    
    // Add styles if not already added
    if (!document.getElementById('thank-you-styles')) {
        const styles = document.createElement('style');
        styles.id = 'thank-you-styles';
        styles.textContent = `
            .thank-you-modal {
                max-width: 600px;
                width: 90%;
            }
            
            .thank-you-content {
                text-align: center;
                padding: 20px 0;
            }
            
            .success-icon-large {
                font-size: 80px;
                color: #10b981;
                margin-bottom: 20px;
                animation: scaleIn 0.5s ease;
            }
            
            @keyframes scaleIn {
                from {
                    transform: scale(0);
                    opacity: 0;
                }
                to {
                    transform: scale(1);
                    opacity: 1;
                }
            }
            
            .thank-you-content h3 {
                color: #1f2937;
                margin-bottom: 10px;
                font-size: 24px;
            }
            
            .thank-you-message {
                color: #6b7280;
                margin-bottom: 30px;
                font-size: 16px;
            }
            
            .thank-you-form {
                text-align: left;
                margin-top: 30px;
            }
            
            .thank-you-form .form-group {
                margin-bottom: 20px;
            }
            
            .thank-you-form label {
                display: flex;
                align-items: center;
                gap: 8px;
                font-weight: 500;
                color: #374151;
                margin-bottom: 8px;
            }
            
            .thank-you-form label i {
                color: #3b82f6;
            }
            
            .thank-you-form .required {
                color: #ef4444;
            }
            
            .thank-you-form input {
                width: 100%;
                padding: 12px 16px;
                border: 2px solid #e5e7eb;
                border-radius: 8px;
                font-size: 16px;
                transition: all 0.3s ease;
            }
            
            .thank-you-form input:focus {
                outline: none;
                border-color: #3b82f6;
                box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
            }
            
            .thank-you-form .form-hint {
                display: block;
                margin-top: 5px;
                font-size: 12px;
                color: #6b7280;
            }
            
            .form-actions {
                margin-top: 30px;
                text-align: center;
            }
            
            .form-actions .btn {
                min-width: 200px;
            }
            
            .thank-you-form .form-group input:invalid {
                border-color: #ef4444;
            }
            
            .thank-you-form .form-group input:valid {
                border-color: #10b981;
            }
            
            .support-message {
                margin-top: 30px;
                padding: 15px;
                background-color: #f3f4f6;
                border-radius: 8px;
                border-left: 4px solid #3b82f6;
                text-align: center;
            }
            
            .support-message i {
                color: #3b82f6;
                margin-right: 8px;
                font-size: 18px;
            }
            
            .support-message p {
                margin: 0;
                color: #374151;
                font-size: 14px;
                line-height: 1.5;
            }
            
            .support-link {
                color: #3b82f6;
                text-decoration: none;
                font-weight: 600;
                transition: color 0.3s ease;
            }
            
            .support-link:hover {
                color: #2563eb;
                text-decoration: underline;
            }
        `;
        document.head.appendChild(styles);
    }
}

// Handle thank you form submission
async function handleThankYouFormSubmit(event) {
    event.preventDefault();
    
    const form = event.target;
    const formData = new FormData(form);
    
    const name = formData.get('name').trim();
    const age = parseInt(formData.get('age'));
    const email = formData.get('email').trim();
    const whatsappNo = formData.get('whatsappNo').trim();
    
    // Clear previous errors
    clearThankYouFormErrors();
    
    // Validation
    if (!name) {
        showThankYouFormError('thankYouName', 'Name is required');
        return;
    }
    
    if (!age || age < 1 || age > 120) {
        showThankYouFormError('thankYouAge', 'Please enter a valid age (1-120)');
        return;
    }
    
    if (!email || !isValidEmail(email)) {
        showThankYouFormError('thankYouEmail', 'Please enter a valid email address');
        return;
    }
    
    if (!whatsappNo || !/^[0-9]{10,15}$/.test(whatsappNo)) {
        showThankYouFormError('thankYouWhatsApp', 'Please enter a valid WhatsApp number (10-15 digits)');
        return;
    }
    
    // Disable submit button
    const submitBtn = document.getElementById('submitThankYouBtn');
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';
    
    try {
        // Prepare data
        const data = {
            name,
            age,
            email,
            whatsappNo,
            paymentId: paymentInfo?.paymentId || null,
            orderId: paymentInfo?.orderId || null,
            userType: paymentInfo?.userType || 'entrepreneur'
        };
        
        // Send to backend
        const response = await fetch('/api/auth/save-paid-user', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (result.success) {
            // Track Facebook Pixel event for form submission completion
            if (typeof fbq !== 'undefined') {
                fbq('track', 'Lead', {
                    content_name: 'Paid User Details Submitted',
                    currency: 'INR',
                    value: 399
                });
            }
            
            // Show success message
            showToast('Thank you! Your information has been saved successfully.', 'success');
            
            // Close thank you modal
            closeThankYouModal();
            
            // Clear payment info
            paymentInfo = null;
            
            // Redirect to login ONLY after form submission is successful
            setTimeout(() => {
                openModal('signinModal');
            }, 1000);
        } else {
            throw new Error(result.error || 'Failed to save information');
        }
    } catch (error) {
        console.error('Thank you form error:', error);
        showToast(error.message || 'Failed to save your information. Please try again.', 'error');
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
    }
}

// Clear thank you form errors
function clearThankYouFormErrors() {
    const inputs = document.querySelectorAll('#thankYouForm input');
    inputs.forEach(input => {
        input.style.borderColor = '#e5e7eb';
        const errorMsg = input.parentElement.querySelector('.error-message');
        if (errorMsg) {
            errorMsg.remove();
        }
    });
}

// Show error in thank you form
function showThankYouFormError(fieldId, message) {
    const field = document.getElementById(fieldId);
    if (field) {
        field.style.borderColor = '#ef4444';
        const errorMsg = document.createElement('div');
        errorMsg.className = 'error-message';
        errorMsg.style.color = '#ef4444';
        errorMsg.style.fontSize = '12px';
        errorMsg.style.marginTop = '5px';
        errorMsg.textContent = message;
        field.parentElement.appendChild(errorMsg);
    }
}

// Close thank you modal
function closeThankYouModal() {
    const modal = document.getElementById('thankYouModal');
    if (modal) {
        modal.remove();
        document.body.style.overflow = 'auto';
    }
    paymentInfo = null;
}

// Store payment info for thank you page
let paymentInfo = null;

// Show signup payment success
function showSignupPaymentSuccess(user, paymentResponse = null) {
    // Store payment info for thank you page
    paymentInfo = {
        paymentId: signupFormData?.paymentId || paymentResponse?.razorpay_payment_id || null,
        orderId: signupFormData?.orderId || paymentResponse?.razorpay_order_id || null,
        userType: signupFormData?.userType || user?.userType || 'entrepreneur',
        email: signupFormData?.email || user?.email || ''
    };
    
    // Clear stored form data
    signupFormData = null;
    
    // Close modals
    closeModal('signupModal');
    closeSignupPaymentModal();
    
    // Show thank you page with form (NO login redirect here - login only after form submission)
    showThankYouPage();
}

// Handle window resize for demo product
function handleDemoProductResize() {
    const header = document.querySelector('.demo-product-header');
    const content = document.getElementById('demoProductContent');
    
    if (window.innerWidth > 768) {
        // Desktop: Remove mobile classes and ensure content is visible
        if (content) {
            content.classList.remove('expanded');
        }
        if (header) {
            header.classList.remove('expanded');
        }
    }
}

// Toggle demo product dropdown (mobile only)
function toggleDemoProduct() {
    // Only work on mobile devices (≤768px)
    if (window.innerWidth <= 768) {
        const header = document.querySelector('.demo-product-header');
        const content = document.getElementById('demoProductContent');
        const icon = document.querySelector('.demo-toggle-icon');
        
        const isExpanded = content.classList.contains('expanded');
        
        if (isExpanded) {
            // Collapse
            content.classList.remove('expanded');
            header.classList.remove('expanded');
        } else {
            // Expand
            content.classList.add('expanded');
            header.classList.add('expanded');
        }
    }
}

// Scroll to template section
function scrollToTemplate(event) {
    event.preventDefault();
    
    const templateSection = document.getElementById('product-demo');
    if (templateSection) {
        // On mobile, check if demo content needs to be expanded
        if (window.innerWidth <= 768) {
            const demoContent = document.getElementById('demoProductContent');
            const demoHeader = document.querySelector('.demo-product-header');
            
            // If demo is not expanded, expand it first
            if (demoContent && !demoContent.classList.contains('expanded')) {
                demoContent.classList.add('expanded');
                if (demoHeader) {
                    demoHeader.classList.add('expanded');
                }
            }
        }
        
        // Scroll to the template section
        templateSection.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        });
    }
}

// Function to send payment details to backend (implement as needed)
function sendPaymentToBackend(paymentDetails) {
    // Example implementation - replace with your actual backend API
    fetch('/api/verify-payment', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(paymentDetails)
    })
    .then(response => response.json())
    .then(data => {
        console.log('Payment verified with backend:', data);
    })
    .catch(error => {
        console.error('Error sending payment to backend:', error);
    });
}

// Handle payment failure
function handlePaymentFailure(error) {
    console.error('Payment failed:', error);
    showToast('Payment failed. Please try again.', 'error');
}

// Create payment success modal (legacy - kept for compatibility)
function createPaymentSuccessModal(paymentId) {
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    const currentUser = isLoggedIn ? JSON.parse(localStorage.getItem('currentUser') || '{}') : {};
    
    const modal = document.createElement('div');
    modal.className = 'payment-success-modal';
    
    const guestEmailSection = !isLoggedIn ? `
        <div class="guest-email-section">
            <p><strong>⚠️ Important:</strong> Since you're purchasing as a guest, please confirm your email address to receive the template:</p>
            <div class="email-input-group">
                <input type="email" id="guestEmail" placeholder="Enter your email address" class="guest-email-input">
                <button onclick="sendTemplateToEmail()" class="btn btn-primary">Send Template</button>
            </div>
        </div>
    ` : '';

    modal.innerHTML = `
        <div class="payment-success-content">
            <div class="success-icon">
                <i class="fas fa-check-circle"></i>
            </div>
            <h2>Payment Successful!</h2>
            <p>Your Professional Pitch Template package has been purchased successfully.</p>
            <div class="payment-details">
                <p><strong>Transaction ID:</strong> ${paymentId}</p>
                <p><strong>Amount:</strong> ₹249</p>
            </div>
            ${guestEmailSection}
            <div class="next-steps">
                <h3>What's Included:</h3>
                <ul>
                    <li>3 Professional pitch templates</li>
                    <li>Financial model spreadsheets</li>
                    <li>Market research guidelines</li>
                    <li>Pitch deck examples from successful startups</li>
                    <li>Bonus: Investor contact database</li>
                </ul>
            </div>
            <div class="modal-actions">
                <button class="btn btn-primary" onclick="closePaymentModal()">Continue</button>
                ${isLoggedIn ? '<button class="btn btn-outline" onclick="downloadTemplate()">Download Now</button>' : ''}
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    document.body.style.overflow = 'hidden';
}

// Close payment success modal
function closePaymentModal() {
    const modal = document.querySelector('.payment-success-modal');
    if (modal) {
        modal.remove();
        document.body.style.overflow = 'auto';
    }
}

// Show payment error
function showPaymentError(error) {
    const errorModal = document.createElement('div');
    errorModal.className = 'payment-error-modal';
    errorModal.innerHTML = `
        <div class="modal-content">
            <div class="error-icon">
                <i class="fas fa-exclamation-triangle"></i>
            </div>
            <h2>Payment Failed</h2>
            <p>Sorry, something went wrong with your payment.</p>
            <div class="error-details">
                <p><strong>Error:</strong> ${error.description || 'Unknown error occurred'}</p>
            </div>
            <p class="error-message">Please try again or contact support if the problem persists.</p>
            <div class="error-actions">
                <button class="btn btn-primary" onclick="closePaymentError()">Try Again</button>
                <button class="btn btn-outline" onclick="closePaymentError()">Close</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(errorModal);
    
    // Add CSS for error modal
    if (!document.getElementById('payment-error-styles')) {
        const styles = document.createElement('style');
        styles.id = 'payment-error-styles';
        styles.textContent = `
            .payment-error-modal {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.8);
                display: flex;
                align-items: center;
                justify-content: center;
                z-index: 10000;
                animation: fadeIn 0.3s ease;
            }
            
            .error-icon {
                font-size: 80px;
                color: #ef4444;
                margin-bottom: 20px;
                animation: shake 0.6s ease;
            }
            
            .error-actions {
                display: flex;
                gap: 12px;
                justify-content: center;
                margin-top: 20px;
            }
            
            @keyframes shake {
                0%, 100% { transform: translateX(0); }
                25% { transform: translateX(-10px); }
                75% { transform: translateX(10px); }
            }
        `;
        document.head.appendChild(styles);
    }
}

// Close payment error modal
function closePaymentError() {
    const modal = document.querySelector('.payment-error-modal');
    if (modal) {
        modal.remove();
    }
}

// Send template to guest email
function sendTemplateToEmail() {
    const emailInput = document.getElementById('guestEmail');
    const email = emailInput?.value?.trim();
    
    if (!email) {
        showToast('Please enter your email address', 'error');
        return;
    }
    
    // Simple email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        showToast('Please enter a valid email address', 'error');
        return;
    }
    
    // Simulate sending email
    showToast('Template package sent to ' + email + '! Check your inbox.', 'success');
    
    // Update the modal to show confirmation
    const guestSection = document.querySelector('.guest-email-section');
    if (guestSection) {
        guestSection.innerHTML = `
            <div class="email-sent-confirmation">
                <i class="fas fa-check-circle" style="color: #10b981; margin-right: 8px;"></i>
                <span>Template sent to <strong>${email}</strong></span>
            </div>
        `;
    }
}

// Simulate template download
function downloadTemplate() {
    showToast('Template package sent to your email! Check your inbox.', 'success');
    closePaymentModal();
}