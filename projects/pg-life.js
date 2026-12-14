const properties = [
  {
    name: "Navkar Paying Guest",
    address: "44, Juhu Scheme, Juhu, Mumbai, Maharashtra 400058",
    rent: 9500,
    rating: 4.5,
    interested: 3,
    gender: "male",
    image: "../assets/pg-life/1d4f0757fdb86d5f.jpg",
    amenities: "Furnished rooms · Wi-Fi · Meals · Housekeeping"
  },
  {
    name: "Ganpati Paying Guest",
    address: "Sainath Complex, Borivali East, Mumbai - 400066",
    rent: 8500,
    rating: 4.8,
    interested: 6,
    gender: "unisex",
    image: "../assets/pg-life/eace7b9114fd6046.jpg",
    amenities: "Furnished rooms · Wi-Fi · Power backup · Laundry"
  },
  {
    name: "PG for Girls Borivali West",
    address: "Gorai No. 2, Borivali West, Mumbai, Maharashtra 400092",
    rent: 8000,
    rating: 3.5,
    interested: 2,
    gender: "female",
    image: "../assets/pg-life/46ebbb537aa9fb0a.jpg",
    amenities: "Furnished rooms · Secure entry · Wi-Fi · Kitchen"
  }
];

const grid = document.querySelector("#property-grid");
const cityHeading = document.querySelector("#city-heading");
const resultCount = document.querySelector("#result-count");
const sortSelect = document.querySelector("#sort-select");
const dialog = document.querySelector("#property-dialog");
const dialogContent = document.querySelector("#dialog-content");
const toast = document.querySelector("#toast");
let selectedCity = "Mumbai";
let selectedGender = "all";
let searchQuery = "";
let toastTimeout;

const formatRent = (rent) => `₹${rent.toLocaleString("en-IN")}`;

const renderProperties = () => {
  let visible = properties.filter((property) => {
    const genderMatches = selectedGender === "all" || property.gender === selectedGender || property.gender === "unisex";
    const cityMatches = selectedCity.toLowerCase() === "mumbai" && `${property.name} ${property.address}`.toLowerCase().includes(searchQuery);
    return genderMatches && cityMatches;
  });

  if (sortSelect.value === "high") visible = [...visible].sort((a, b) => b.rent - a.rent);
  if (sortSelect.value === "low") visible = [...visible].sort((a, b) => a.rent - b.rent);
  if (sortSelect.value === "rating") visible = [...visible].sort((a, b) => b.rating - a.rating);

  resultCount.textContent = `${visible.length} ${visible.length === 1 ? "stay" : "stays"}`;
  if (!visible.length) {
    const message = selectedCity.toLowerCase() === "mumbai"
      ? "No stays match these filters."
      : `No sample listings for ${cityHeading.textContent} in this preview yet.`;
    grid.innerHTML = `<div class="empty-state"><strong>Nothing here just yet</strong>${message}</div>`;
    return;
  }

  grid.innerHTML = visible.map((property) => {
    const index = properties.indexOf(property);
    return `<article class="property-card">
      <div class="property-image">
        <img src="${property.image}" alt="${property.name} property" loading="lazy" />
        <span class="gender-badge">${property.gender === "male" ? "For men" : property.gender === "female" ? "For women" : "Unisex"}</span>
        <button class="save-button" type="button" aria-label="Save ${property.name}" aria-pressed="false" data-save="${index}">♡</button>
      </div>
      <div class="property-info">
        <div class="property-topline"><span class="rating">★ ${property.rating.toFixed(1)}</span><span class="interest">${property.interested} interested</span></div>
        <h3>${property.name}</h3>
        <p class="property-address">${property.address}</p>
        <div class="property-bottom"><span class="rent">${formatRent(property.rent)} <small>/ month</small></span><button class="view-button" type="button" data-view="${index}">View stay</button></div>
      </div>
    </article>`;
  }).join("");
};

const showToast = (message) => {
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove("visible"), 2600);
};

grid.addEventListener("click", (event) => {
  const saveButton = event.target.closest("[data-save]");
  if (saveButton) {
    const saved = saveButton.getAttribute("aria-pressed") !== "true";
    saveButton.setAttribute("aria-pressed", String(saved));
    saveButton.classList.toggle("saved", saved);
    saveButton.textContent = saved ? "♥" : "♡";
    return;
  }

  const viewButton = event.target.closest("[data-view]");
  if (viewButton) {
    const property = properties[Number(viewButton.dataset.view)];
    dialogContent.innerHTML = `<div class="dialog-details">
      <img class="dialog-image" src="${property.image}" alt="${property.name}" />
      <h2>${property.name}</h2>
      <p>${property.address}</p>
      <p>★ ${property.rating.toFixed(1)} · ${property.interested} people interested · ${formatRent(property.rent)} / month</p>
      <p class="amenities">${property.amenities}</p>
      <button class="book-button" type="button">Request a visit</button>
    </div>`;
    dialog.showModal();
  }
});

dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
  if (event.target.closest(".book-button")) {
    dialog.close();
    showToast("Demo preview: booking is not connected.");
  }
});
document.querySelector("#dialog-close").addEventListener("click", () => dialog.close());
sortSelect.addEventListener("change", renderProperties);

document.querySelectorAll(".filter-chip").forEach((button) => {
  button.addEventListener("click", () => {
    selectedGender = button.dataset.gender;
    document.querySelectorAll(".filter-chip").forEach((chip) => chip.classList.toggle("active", chip === button));
    renderProperties();
  });
});

document.querySelectorAll(".hero-cities button").forEach((button) => {
  button.addEventListener("click", () => {
    selectedCity = button.dataset.city;
    searchQuery = "";
    document.querySelector("#city-input").value = "";
    cityHeading.textContent = selectedCity;
    document.querySelector("#stays").scrollIntoView({ behavior: "smooth" });
    renderProperties();
  });
});

document.querySelector("#city-search").addEventListener("submit", (event) => {
  event.preventDefault();
  const value = document.querySelector("#city-input").value.trim();
  if (!value) {
    showToast("Enter a city to search.");
    return;
  }
  selectedCity = value.replace(/\b\w/g, (letter) => letter.toUpperCase());
  searchQuery = value.toLowerCase();
  cityHeading.textContent = selectedCity;
  renderProperties();
  document.querySelector("#stays").scrollIntoView({ behavior: "smooth" });
});

renderProperties();
