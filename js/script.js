$(document).ready(function () {

    // =================================================================
    // 1. COOKIE FUNCTIONS (Used for Login)
    // =================================================================
    function setCookie(name, value, days) {
        let expires = "";
        if (days) {
            const date = new Date();
            date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
            expires = "; expires=" + date.toUTCString();
        }
        document.cookie = name + "=" + (value || "") + expires + "; path=/";
    }

    function getCookie(name) {
        const nameEQ = name + "=";
        const ca = document.cookie.split(';');
        for (let i = 0; i < ca.length; i++) {
            let c = ca[i];
            while (c.charAt(0) == ' ') c = c.substring(1, c.length);
            if (c.indexOf(nameEQ) == 0) return c.substring(nameEQ.length, c.length);
        }
        return null;
    }

    // FIXED: Added 'path=/' to ensure the correct cookie is erased.
    function eraseCookie(name) {
        document.cookie = name + '=; Max-Age=-99999999; path=/;';
    }

// =================================================================
// 2. WELCOME MESSAGE & LOGIN/SIGN UP PAGE LOGIC
// =================================================================

// Show welcome modal on first visit (using a different cookie)
if (window.location.pathname.endsWith('index.html') || window.location.pathname.endsWith('/')) {
    if (!getCookie('visited')) {
        const welcomeModal = new bootstrap.Modal(document.getElementById('welcomeModal'));
        welcomeModal.show();
        setCookie('visited', 'true', 365);
    }
}

// --- Main Authentication Logic ---
if ($('#login-container').length) {
    const loginContainer = $('#login-container');
    const signupContainer = $('#signup-container');
    const logoutContainer = $('#logout-container');

    // Check if user is already logged in
    const loggedInUser = getCookie('username');
    if (loggedInUser) {
        loginContainer.addClass('d-none');
        signupContainer.addClass('d-none');
        logoutContainer.removeClass('d-none');
        $('#login-status').addClass('alert-success').html(`Welcome back, <strong>${loggedInUser}</strong>! You are logged in.`);
    }

    // Toggle to Sign Up form
    $('#show-signup').on('click', function(e) {
        e.preventDefault();
        loginContainer.addClass('d-none');
        signupContainer.removeClass('d-none');
    });

    // Toggle to Login form
    $('#show-login').on('click', function(e) {
        e.preventDefault();
        signupContainer.addClass('d-none');
        loginContainer.removeClass('d-none');
    });

    // Handle Sign Up form submission
    $('#signup-form').on('submit', function(e) {
        e.preventDefault();
        const username = $('#signup-username').val();
        const password = $('#signup-password').val();
        const confirmPassword = $('#confirm-password').val();
        const feedbackDiv = $('#signup-feedback');

        if (password !== confirmPassword) {
            feedbackDiv.html('<div class="alert alert-danger">Passwords do not match.</div>');
            return;
        }

        let users = JSON.parse(localStorage.getItem('users')) || [];
        const userExists = users.some(user => user.username === username);

        if (userExists) {
            feedbackDiv.html('<div class="alert alert-danger">Username already exists. Please choose another.</div>');
        } else {
            users.push({ username, password });
            localStorage.setItem('users', JSON.stringify(users));
            feedbackDiv.html('<div class="alert alert-success">Account created successfully! Please log in.</div>');
            $(this)[0].reset(); // Clear the form
            // Switch to login form after a short delay
            setTimeout(() => $('#show-login').click(), 2000);
        }
    });

    // Handle Login form submission
    $('#login-form').on('submit', function(e) {
        e.preventDefault();
        const username = $('#login-username').val();
        const password = $('#login-password').val();
        const feedbackDiv = $('#login-feedback');
        
        const users = JSON.parse(localStorage.getItem('users')) || [];
        const validUser = users.find(user => user.username === username && user.password === password);

        if (validUser) {
            setCookie('username', username, 1); // Set cookie for session
            feedbackDiv.html('<div class="alert alert-success">Login successful! Redirecting...</div>');
            setTimeout(() => window.location.href = 'index.html', 1500);
        } else {
            feedbackDiv.html('<div class="alert alert-danger">Invalid username or password.</div>');
        }
    });

    // Handle Logout
    $('#logout-button').on('click', function() {
        const username = getCookie('username');
        eraseCookie('username');
        alert(`You have been successfully logged out, ${username}.`);
        window.location.reload(); // Refresh the page to show the login form
    });
}

   // =================================================================
// 3. RESTful API with JQUERY (For index.html & recipes.html)
// =================================================================
if ($('#meal-container').length) {
    $.ajax({
        url: 'https://www.themealdb.com/api/json/v1/1/random.php',
        method: 'GET',
        success: function (data) {
            const meal = data.meals[0];
            const mealHTML = `
                <img src="${meal.strMealThumb}" class="card-img-top" alt="${meal.strMeal}">
                <div class="card-body">
                    <h5 class="card-title">${meal.strMeal}</h5>
                    <p class="card-text"><strong>Category:</strong> ${meal.strCategory}</p>
                    <a href="recipes.html?search=${meal.strMeal}" class="btn btn-primary">Get Recipe</a>
                </div>
            `;
            $('#meal-container').html(mealHTML);
        },
        error: function () {
            $('#meal-container').html('<p class="text-danger">Sorry, we could not fetch the dish of the day.</p>');
        }
    });
}

// Function to handle recipe search and display results
function searchRecipes(query) {
    const resultsContainer = $('#recipe-results');
    resultsContainer.html('<p>Searching for recipes...</p>');
    $.ajax({
        url: `https://www.themealdb.com/api/json/v1/1/search.php?s=${query}`,
        method: 'GET',
        success: function (data) {
            resultsContainer.empty();
            if (!data.meals) {
                resultsContainer.html('<p>No recipes found for your search.</p>');
                return;
            }
            data.meals.forEach(meal => {
                const recipeHTML = `
                    <div class="col-md-4 mb-4">
                        <div class="card h-100">
                            <img src="${meal.strMealThumb}" class="card-img-top" alt="${meal.strMeal}">
                            <div class="card-body d-flex flex-column">
                                <h5 class="card-title">${meal.strMeal}</h5>
                                <p class="card-text">Category: ${meal.strCategory}</p>
                                <button class="btn btn-primary mt-auto view-recipe-btn" data-meal-id="${meal.idMeal}">View Recipe</button>
                            </div>
                        </div>
                    </div>
                `;
                resultsContainer.append(recipeHTML);
            });
        },
        error: function () {
            resultsContainer.html('<p class="text-danger">An error occurred while searching.</p>');
        }
    });
}

// Function to fetch and display details for a single recipe
function getRecipeDetails(mealId) {
    $.ajax({
        url: `https://www.themealdb.com/api/json/v1/1/lookup.php?i=${mealId}`,
        method: 'GET',
        success: function (data) {
            const meal = data.meals[0];

            // Build the ingredients list
            let ingredientsList = '<ul class="list-group list-group-flush">';
            for (let i = 1; i <= 20; i++) {
                const ingredient = meal[`strIngredient${i}`];
                const measure = meal[`strMeasure${i}`];
                if (ingredient) {
                    ingredientsList += `<li class="list-group-item">${measure} ${ingredient}</li>`;
                } else {
                    break;
                }
            }
            ingredientsList += '</ul>';

            const detailsHTML = `
                <div class="row">
                    <div class="col-12 text-center">
                        <h2 class="mb-3">${meal.strMeal}</h2>
                        <button class="btn btn-favourite mb-3" data-dish-name="${meal.strMeal}">💛 Add to Favourites</button>
                        <p class="text-muted">Category: ${meal.strCategory} | Origin: ${meal.strArea}</p>
                    </div>
                </div>
                <div class="row mt-4">
                    <div class="col-md-6">
                        <img src="${meal.strMealThumb}" class="img-fluid rounded" alt="${meal.strMeal}">
                        <div id="video-placeholder" class="mt-4"></div>
                    </div>
                    <div class="col-md-6">
                        <h4>Ingredients</h4>
                        ${ingredientsList}
                        <h4 class="mt-4">Instructions</h4>
                        <p style="white-space: pre-wrap;">${meal.strInstructions}</p>
                    </div>
                </div>
                <button class="btn btn-secondary mt-4" id="back-to-results-btn">← Back to Results</button>
            `;

            // Hide search results and show the details view
            $('#recipe-results').addClass('d-none');
            $('#search-container').addClass('d-none');
            const detailsView = $('#recipe-details-view');
            detailsView.html(detailsHTML).removeClass('d-none');

            // NEW: Check if the YouTube video is valid before embedding
            if (meal.strYoutube) {
                // We use a public proxy (noembed.com) to check the video link to avoid browser errors
                $.ajax({
                    url: `https://noembed.com/embed?url=${meal.strYoutube}`,
                    method: 'GET',
                    dataType: 'json',
                    success: function(videoData) {
                        // The proxy returns an error field if the video is invalid
                        if (videoData.error) {
                            const fallbackHTML = `
                                <h4>Video Tutorial</h4>
                                <div class="alert alert-warning">Sorry, the video tutorial for this recipe is unavailable.</div>
                            `;
                            $('#video-placeholder').html(fallbackHTML);
                        } else {
                            // Video is valid, so we embed it
                            const videoId = meal.strYoutube.split('v=')[1];
                            const embedUrl = `https://www.youtube.com/embed/${videoId}`;
                            const videoHTML = `
                                <h4>Video Tutorial</h4>
                                <div class="ratio ratio-16x9">
                                    <iframe src="${embedUrl}" title="YouTube video player" allowfullscreen></iframe>
                                </div>
                            `;
                            $('#video-placeholder').html(videoHTML);
                        }
                    },
                    error: function() {
                        // This fallback is for if the check itself fails
                        const fallbackHTML = `
                            <h4>Video Tutorial</h4>
                            <div class="alert alert-warning">Sorry, the video tutorial for this recipe is unavailable.</div>
                        `;
                        $('#video-placeholder').html(fallbackHTML);
                    }
                });
            }
        },
        error: function() {
            alert('Could not fetch recipe details.');
        }
    });
}

// === EVENT LISTENERS ===

// Handle search form submission
$('#search-form').on('submit', function (e) {
    e.preventDefault();
    const query = $('#search-input').val();
    searchRecipes(query);
});

// Check for search query in URL on page load
const urlParams = new URLSearchParams(window.location.search);
const searchQuery = urlParams.get('search');
if (searchQuery) {
    $('#search-input').val(searchQuery);
    searchRecipes(searchQuery);
}

// Handle clicks on "View Recipe" buttons
$('#recipe-results').on('click', '.view-recipe-btn', function() {
    const mealId = $(this).data('meal-id');
    getRecipeDetails(mealId);
});

// Handle clicks on the "Back to Results" button
$('#recipe-details-view').on('click', '#back-to-results-btn', function() {
    $('#recipe-details-view').addClass('d-none').empty();
    $('#recipe-results').removeClass('d-none');
    $('#search-container').removeClass('d-none');
});

// =================================================================
// 4. LOCAL STORAGE IMPLEMENTATION (For favourites)
// =================================================================

$(document).on('click', '.btn-favourite', function () {
    const dishName = $(this).data('dish-name');
    let favourites = JSON.parse(localStorage.getItem('favourites')) || [];
    if (!favourites.includes(dishName)) {
        favourites.push(dishName);
        localStorage.setItem('favourites', JSON.stringify(favourites));
        alert(`${dishName} has been added to your favourites!`);
    } else {
        alert(`${dishName} is already in your favourites.`);
    }
});

if ($('#favourites-list').length) {
    loadFavourites();
}

function loadFavourites() {
    const favouritesList = $('#favourites-list');
    const favourites = JSON.parse(localStorage.getItem('favourites')) || [];
    favouritesList.empty();
    if (favourites.length === 0) {
        favouritesList.html('<p>You have not added any favourites yet. Go explore and add some!</p>');
        return;
    }
    favourites.forEach(function (item) {
        const itemHTML = `
            <div class="col-md-4">
                <div class="card mb-4">
                    <div class="card-body">
                        <h5 class="card-title">${item}</h5>
                        <p class="card-text">A delicious dish you saved.</p>
                    </div>
                </div>
            </div>
        `;
        favouritesList.append(itemHTML);
    });
}

$('#clear-favourites').on('click', function () {
    if (confirm("Are you sure you want to clear all your favourites?")) {
        localStorage.removeItem('favourites');
        loadFavourites();
    }
});

    // =================================================================
    // 5. SESSION STORAGE IMPLEMENTATION (For contact.html)
    // =================================================================
    const contactName = $('#contact-name');
    const contactEmail = $('#contact-email');
    const contactMessage = $('#contact-message');

    if (contactName.length) {
        contactName.val(sessionStorage.getItem('contactName'));
        contactEmail.val(sessionStorage.getItem('contactEmail'));
        contactMessage.val(sessionStorage.getItem('contactMessage'));
    }

    $('#contact-form input, #contact-form textarea').on('keyup', function () {
        sessionStorage.setItem('contactName', contactName.val());
        sessionStorage.setItem('contactEmail', contactEmail.val());
        sessionStorage.setItem('contactMessage', contactMessage.val());
    });

    // =================================================================
    // 6. GLOSSARY PAGE FILTER (For glossary.html)
    // =================================================================
    $('#glossary-search').on('keyup', function () {
        const searchTerm = $(this).val().toLowerCase();
        $('.accordion-item').each(function () {
            const term = $(this).find('strong').text().toLowerCase();
            if (term.includes(searchTerm)) {
                $(this).show();
            } else {
                $(this).hide();
            }
        });
    });

    // =================================================================
    // 7. FESTIVALS PAGE MODAL (For festivals.html)
    // =================================================================
    const festivalModal = document.getElementById('festivalModal');
    if (festivalModal) {
        festivalModal.addEventListener('show.bs.modal', function (event) {
            const button = event.relatedTarget;
            const title = button.getAttribute('data-title');
            const body = button.getAttribute('data-body');
            const imgSrc = button.getAttribute('data-img');

            const modalTitle = festivalModal.querySelector('.modal-title');
            const modalBody = festivalModal.querySelector('#festivalModalBody');
            const modalImage = festivalModal.querySelector('#festivalModalImage');

            modalTitle.textContent = title;
            modalBody.textContent = body;
            modalImage.src = imgSrc;
        });
    }

// =================================================================
// 8. FORM VALIDATION (For suggest.html)
// =================================================================
$('#suggestion-form').on('submit', function (e) {
    // Prevent the form from submitting via the browser
    e.preventDefault();

    const form = $(this);
    let isValid = true;

    // Remove any previous validation styling
    form.find('.form-control').removeClass('is-invalid');

    // --- Input Fields ---
    const stallNameInput = $('#stall-name');
    const locationInput = $('#location');
    const emailInput = $('#user-email');

    // --- Validation Checks ---

    // 1. Check if Stall Name is empty
    if (stallNameInput.val().trim() === '') {
        stallNameInput.addClass('is-invalid');
        isValid = false;
    }

    // 2. Check if Location is empty
    if (locationInput.val().trim() === '') {
        locationInput.addClass('is-invalid');
        isValid = false;
    }

    // 3. Check if Email is empty or invalid
    const emailValue = emailInput.val().trim();
    // A simple regex to check for a valid email format
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (emailValue === '' || !emailPattern.test(emailValue)) {
        emailInput.addClass('is-invalid');
        isValid = false;
    }

    // If all checks pass, show success message and reset the form
    if (isValid) {
        alert('Thank you for your suggestion!');
        this.reset();
        form.find('.form-control').removeClass('is-invalid');
    }
});

});