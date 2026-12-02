
// ==============================
// API CONFIGURATION
// ==============================

const API_KEY = "963f7cbacbef1b8337c4c3e70ab729ad";

const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const locationBtn = document.getElementById("locationBtn");
const unitBtn = document.getElementById("unitBtn");

let isCelsius = true;
let currentWeather = null;


// ==============================
// SEARCH CITY
// ==============================

searchBtn.addEventListener("click", () => {

    const city = cityInput.value.trim();

    if (city === "") {
        showError("Please enter a city name.");
        return;
    }

    getWeather(city);
});


// ENTER KEY

cityInput.addEventListener("keydown", (event) => {

    if (event.key === "Enter") {
        searchBtn.click();
    }
});


// ==============================
// LOCATION BUTTON
// ==============================

locationBtn.addEventListener("click", () => {

    if (!navigator.geolocation) {
        showError("Geolocation is not supported.");
        return;
    }

    showError("Getting your location...");

    navigator.geolocation.getCurrentPosition(

        (position) => {

            const lat = position.coords.latitude;
            const lon = position.coords.longitude;

            getWeatherByLocation(lat, lon);
        },

        () => {
            showError("Unable to access your location. Allow location permission.");
        }
    );
});


// ==============================
// TEMPERATURE UNIT
// ==============================

unitBtn.addEventListener("click", () => {

    if (!currentWeather) return;

    isCelsius = !isCelsius;

    unitBtn.innerText = isCelsius ? "°C" : "°F";

    displayWeather(currentWeather);
});


// ==============================
// API ERROR HANDLER
// ==============================

async function checkResponse(response) {

    if (!response.ok) {

        const errorData = await response.json().catch(() => ({}));

        if (response.status === 401) {
            throw new Error("Invalid or inactive API key. Check your OpenWeatherMap account.");
        }

        if (response.status === 404) {
            throw new Error("City not found. Please check the city name.");
        }

        if (response.status === 429) {
            throw new Error("API request limit exceeded. Try again later.");
        }

        throw new Error(errorData.message || "Unable to fetch weather data.");
    }

    return response.json();
}


// ==============================
// GET WEATHER BY CITY
// ==============================

async function getWeather(city) {

    try {

        showError("Loading weather...");

        const url =
            `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`;

        const response = await fetch(url);

        const data = await checkResponse(response);

        await loadWeatherDetails(data);

    } catch (error) {

        showError(error.message);
    }
}


// ==============================
// GET WEATHER BY LOCATION
// ==============================

async function getWeatherByLocation(lat, lon) {

    try {

        showError("Loading weather...");

        const url =
            `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`;

        const response = await fetch(url);

        const data = await checkResponse(response);

        await loadWeatherDetails(data);

    } catch (error) {

        showError(error.message);
    }
}


// ==============================
// LOAD WEATHER DETAILS
// ==============================

async function loadWeatherDetails(data) {

    currentWeather = data;

    displayWeather(data);

    showError("");

    const lat = data.coord.lat;
    const lon = data.coord.lon;

    // Forecast and air quality are separate requests.
    const results = await Promise.allSettled([

        fetch(
            `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`
        ).then(checkResponse),

        fetch(
            `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${API_KEY}`
        ).then(checkResponse)

    ]);

    if (results[0].status === "fulfilled") {

        const forecastData = results[0].value;

        displayHourlyForecast(forecastData);

        displayExtraDetails(data, forecastData);

    } else {

        document.getElementById("hourlyContainer").innerHTML =
            "<p>Forecast unavailable.</p>";
    }

    if (results[1].status === "fulfilled") {

        displayAirQuality(results[1].value);

    } else {

        document.getElementById("aqi").innerText = "--";
        document.getElementById("pm25").innerText = "--";
        document.getElementById("pm10").innerText = "--";
    }
}


// ==============================
// TEMPERATURE CONVERTER
// ==============================

function convertTemperature(temp) {

    if (isCelsius) {
        return Math.round(temp) + "°C";
    }

    return Math.round((temp * 9 / 5) + 32) + "°F";
}


// ==============================
// DISPLAY CURRENT WEATHER
// ==============================

function displayWeather(data) {

    document.getElementById("cityName").innerText =
        `${data.name}, ${data.sys.country}`;

    document.getElementById("date").innerText =
        new Date().toLocaleDateString("en-US", {
            weekday: "long",
            month: "short",
            day: "numeric"
        });

    document.getElementById("temperature").innerText =
        convertTemperature(data.main.temp);

    document.getElementById("feelsLike").innerText =
        "Feels like " + convertTemperature(data.main.feels_like);

    document.getElementById("weatherDescription").innerText =
        data.weather[0].description;

    // WEATHER ICON

    const icon = data.weather[0].icon;

    const weatherImage =
        document.getElementById("weatherIcon");

    weatherImage.alt = data.weather[0].description;

    weatherImage.style.display = "block";

    weatherImage.onerror = () => {
        weatherImage.style.display = "none";
    };

    weatherImage.src =
        `https://openweathermap.org/img/wn/${icon}@4x.png`;

    // HIGH AND LOW

    document.getElementById("highTemp").innerText =
        "H: " + convertTemperature(data.main.temp_max);

    document.getElementById("lowTemp").innerText =
        "L: " + convertTemperature(data.main.temp_min);

    // HUMIDITY

    document.getElementById("humidity").innerText =
        data.main.humidity + "%";

    // WIND

    document.getElementById("wind").innerText =
        (data.wind.speed * 3.6).toFixed(1) + " km/h";

    // CLOUDS

    document.getElementById("clouds").innerText =
        data.clouds.all + "%";

    // SUNRISE

    document.getElementById("sunrise").innerText =
        new Date(data.sys.sunrise * 1000)
        .toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
        });

    // SUNSET

    const sunset = new Date(data.sys.sunset * 1000)
        .toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
        });

    document.getElementById("sunset").innerText =
        "Sunset: " + sunset;

    // RAINFALL

    const rain = data.rain
        ? (data.rain["1h"] || data.rain["3h"] || 0)
        : 0;

    document.getElementById("rainfall").innerText =
        rain.toFixed(1) + " mm";

    // UV INDEX

    document.getElementById("uv").innerText = "--";

    document.getElementById("uvStatus").innerText =
        "UV data unavailable";
}


// ==============================
// HOURLY FORECAST
// ==============================

function displayHourlyForecast(data) {

    const container =
        document.getElementById("hourlyContainer");

    container.innerHTML = "";

    data.list.slice(0, 8).forEach((item, index) => {

        const time = new Date(item.dt * 1000)
            .toLocaleTimeString([], {
                hour: "numeric",
                hour12: true
            });

        const temp = convertTemperature(item.main.temp);

        const icon = item.weather[0].icon;

        const hourCard = document.createElement("div");

        hourCard.classList.add("hour");

        const timeText = document.createElement("p");
        timeText.innerText = index === 0 ? "Now" : time;

        const image = document.createElement("img");
        image.src =
            `https://openweathermap.org/img/wn/${icon}.png`;
        image.alt = item.weather[0].description;

        const temperatureText = document.createElement("p");
        temperatureText.innerText = temp;

        hourCard.append(
            timeText,
            image,
            temperatureText
        );

        container.appendChild(hourCard);
    });
}


// ==============================
// AIR QUALITY
// ==============================

function displayAirQuality(data) {

    if (!data.list || !data.list.length) return;

    const air = data.list[0];

    const aqi = air.main.aqi;

    const aqiLevels = [
        "Unknown",
        "Good",
        "Fair",
        "Moderate",
        "Poor",
        "Very Poor"
    ];

    document.getElementById("aqi").innerText =
        aqi + "/5";

    document.getElementById("pm25").innerText =
        air.components.pm2_5.toFixed(1);

    document.getElementById("pm10").innerText =
        air.components.pm10.toFixed(1);

    document.getElementById("aqi").title =
        aqiLevels[aqi];
}


// ==============================
// EXTRA WEATHER DETAILS
// ==============================

function displayExtraDetails(current, forecast) {

    const today = new Date().toDateString();

    const todayForecast = forecast.list.filter(item => {

        return new Date(item.dt * 1000).toDateString() === today;

    });

    if (todayForecast.length > 0) {

        const rainChance = Math.max(
            ...todayForecast.map(item => item.pop || 0)
        );

        document.getElementById("rainChance").innerText =
            "Rain chance: " +
            Math.round(rainChance * 100) + "%";
    }

    // SMART CLOTHING

    const temp = current.main.temp;

    let suggestion;

    if (temp >= 30) {

        suggestion =
            "Wear light cotton clothes, sunglasses and stay hydrated.";

    } else if (temp >= 20) {

        suggestion =
            "T-shirt and light pants. Comfortable outdoor weather.";

    } else if (temp >= 10) {

        suggestion =
            "Wear a light jacket or sweater.";

    } else {

        suggestion =
            "Wear warm clothes, jacket and proper winter layers.";
    }

    if (current.weather[0].main === "Rain") {

        suggestion += " Carry an umbrella or raincoat.";
    }

    document.getElementById("clothing").innerText =
        suggestion;
}


// ==============================
// ERROR MESSAGE
// ==============================

function showError(message) {

    document.getElementById("errorMessage").innerText =
        message;
}


// ==============================
// DEFAULT CITY
// ==============================

getWeather("Kolkata");
