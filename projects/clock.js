const hourHand = document.querySelector("#hour-hand");
const minuteHand = document.querySelector("#minute-hand");
const secondHand = document.querySelector("#second-hand");
const digitalTime = document.querySelector("#digital-time");
const dateDisplay = document.querySelector("#date-display");
const formatToggle = document.querySelector("#format-toggle");
let use24Hour = false;

const updateClock = () => {
  const now = new Date();
  const hours = now.getHours();
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();
  const milliseconds = now.getMilliseconds();
  const smoothSeconds = seconds + milliseconds / 1000;
  const smoothMinutes = minutes + smoothSeconds / 60;

  hourHand.style.transform = `rotate(${(hours % 12) * 30 + smoothMinutes * 0.5}deg)`;
  minuteHand.style.transform = `rotate(${smoothMinutes * 6}deg)`;
  secondHand.style.transform = `rotate(${smoothSeconds * 6}deg)`;
  digitalTime.textContent = new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: !use24Hour
  }).format(now);
  dateDisplay.textContent = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(now);
};

formatToggle.addEventListener("click", () => {
  use24Hour = !use24Hour;
  formatToggle.textContent = use24Hour ? "12-hour" : "24-hour";
  formatToggle.setAttribute("aria-pressed", String(use24Hour));
  updateClock();
});

updateClock();
setInterval(updateClock, 100);
