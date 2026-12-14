const menuButton = document.querySelector(".menu-button");
const navLinks = document.querySelector(".nav-links");
const intro = document.querySelector(".intro");
const introNext = document.querySelector(".intro-next");
const story = document.querySelector(".story");
const storySlides = [...document.querySelectorAll(".story-slide")];
const storyProgress = [...document.querySelectorAll(".story-progress span")];
const storyCounter = document.querySelector(".story-top > span");
let storyIndex = 0;
let buildTimer = null;
let roadmapTimer = null;

const enterPortfolio = () => {
  intro?.classList.add("is-open");
  sessionStorage.setItem("portfolio-intro-seen", "true");
  story?.classList.add("active");
  showStorySlide(0);
};

const showStorySlide = (index) => {
  if (index < 0 || index >= storySlides.length) return;
  storyIndex = index;
  storySlides.forEach((slide, slideIndex) => slide.classList.toggle("active", slideIndex === index));
  storyProgress.forEach((bar, barIndex) => bar.classList.toggle("active", barIndex === index));
  if (storyCounter) storyCounter.textContent = `${String(index + 1).padStart(2, "0")} / 05`;

  if (index === 3) startBuildSequence();
  else if (buildTimer) {
    clearInterval(buildTimer);
    buildTimer = null;
  }

  if (index === 4) startRoadmapSequence();
  else if (roadmapTimer) {
    clearInterval(roadmapTimer);
    roadmapTimer = null;
  }
};

const closeStory = () => {
  if (buildTimer) clearInterval(buildTimer);
  if (roadmapTimer) clearInterval(roadmapTimer);
  roadmapTimer = null;
  buildTimer = null;
  story?.classList.remove("active");
  document.querySelector(".nav")?.scrollIntoView({ behavior: "smooth" });
};

document.querySelector(".profile-card")?.addEventListener("click", () => showStorySlide(1));
document.querySelector(".story-build .story-next")?.addEventListener("click", () => showStorySlide(3));
document.querySelector(".roadmap-next")?.addEventListener("click", () => showStorySlide(4));
document.querySelector(".story-open-home")?.addEventListener("click", closeStory);

document.querySelectorAll(".story-about .story-next").forEach((button) => {
  button.addEventListener("click", () => showStorySlide(2));
});

const buildNames = [...document.querySelectorAll(".build-name")];
const buildDetail = document.querySelector(".build-detail");
const buildDetails = [
  "AI resume analysis, skill discovery and intelligent job matching.",
  "A PG accommodation discovery and booking website.",
  "A lightweight clock project built with HTML, CSS and JavaScript."
];

const showBuild = (index) => {
  buildNames.forEach((name, nameIndex) => name.classList.toggle("active", nameIndex === index));
  if (buildDetail) {
    buildDetail.innerHTML = `<span>${String(index + 1).padStart(2, "0")} / 03</span><p>${buildDetails[index]}</p>`;
  }
};

buildNames.forEach((name) => {
  name.addEventListener("click", () => showBuild(Number(name.dataset.index)));
});

const startBuildSequence = () => {
  if (buildTimer) clearInterval(buildTimer);
  let index = 0;
  showBuild(index);
  buildTimer = setInterval(() => {
    index = (index + 1) % buildNames.length;
    showBuild(index);
  }, 2000);
};

const roadmapStages = [...document.querySelectorAll(".roadmap button")];
const showRoadmapStage = (index) => {
  roadmapStages.forEach((stage, stageIndex) => {
    const active = stageIndex === index;
    stage.classList.toggle("active", active);
    stage.setAttribute("aria-pressed", String(active));
  });
};

const startRoadmapSequence = () => {
  if (roadmapTimer) clearInterval(roadmapTimer);
  let index = 0;
  showRoadmapStage(index);
  roadmapTimer = setInterval(() => {
    index = (index + 1) % roadmapStages.length;
    showRoadmapStage(index);
  }, 1400);
};

roadmapStages.forEach((stage, index) => {
  stage.addEventListener("click", () => {
    if (roadmapTimer) clearInterval(roadmapTimer);
    roadmapTimer = null;
    showRoadmapStage(index);
  });
});

document.querySelector(".looks-button")?.addEventListener("click", (event) => {
  event.currentTarget.classList.add("active");
});

introNext?.addEventListener("click", enterPortfolio);
document.querySelector(".intro-title")?.addEventListener("click", enterPortfolio);
const conversationSlide = document.querySelector("#conversation-slide");
document.querySelector(".contact-button")?.addEventListener("click", () => conversationSlide?.showModal());
document.querySelector(".conversation-close")?.addEventListener("click", () => conversationSlide?.close());
window.addEventListener("keydown", (event) => {
  if (story?.classList.contains("active") && !event.repeat) {
    if (event.key === "ArrowRight") showStorySlide(Math.min(storyIndex + 1, storySlides.length - 1));
    if (event.key === "ArrowLeft") showStorySlide(Math.max(storyIndex - 1, 0));
  } else if (event.key === "Enter" || event.key === "ArrowRight") {
    enterPortfolio();
  }
});

menuButton?.addEventListener("click", () => {
  const open = navLinks.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(open));
});

document.querySelectorAll(".nav-links a").forEach((link) => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    menuButton?.setAttribute("aria-expanded", "false");
  });
});

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) entry.target.classList.add("visible");
    });
  },
  { threshold: 0.12 }
);

document.querySelectorAll(".project, .about-content, .contact").forEach((element) => {
  observer.observe(element);
});

const songForm = document.querySelector("#song-form");
const songList = document.querySelector("#song-list");
const songEmpty = document.querySelector("#song-empty");
const songStatus = document.querySelector("#song-status");
const songCount = document.querySelector("#song-count");
const offlineNote = document.querySelector("#offline-note");
const offlineFileInput = document.querySelector("#song-file");
const playlistKey = "abhishek-portfolio-songs";
const musicDatabaseName = "abhishek-portfolio-music";
const musicStoreName = "offline-tracks";
let songs = [];
let offlineTracks = [];
let musicDatabase = null;
let playlistReady = true;
const audioObjectUrls = new Map();

try {
  const savedSongs = JSON.parse(localStorage.getItem(playlistKey) || "[]");
  if (!Array.isArray(savedSongs)) throw new Error("Saved playlist has an invalid format.");
  songs = savedSongs
    .filter((song) =>
      song &&
      typeof song.title === "string" &&
      typeof song.artist === "string" &&
      typeof song.url === "string"
    )
    .map((song, index) => ({
      ...song,
      id: song.id || `saved-${index}-${Date.now()}`,
      createdAt: Number(song.createdAt) || index
    }));
} catch {
  playlistReady = false;
  songStatus.textContent = "Saved songs could not be loaded. Your existing playlist was left unchanged.";
}

const safeWebUrl = (value) => {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
};

const createTrackId = () => {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
};

const saveSongs = () => {
  if (!playlistReady) return false;
  try {
    localStorage.setItem(playlistKey, JSON.stringify(songs));
    return true;
  } catch {
    songStatus.textContent = "Could not save your playlist in this browser.";
    return false;
  }
};

const openMusicDatabase = () => new Promise((resolve, reject) => {
  const request = indexedDB.open(musicDatabaseName, 1);
  request.onupgradeneeded = () => {
    const database = request.result;
    if (!database.objectStoreNames.contains(musicStoreName)) {
      database.createObjectStore(musicStoreName, { keyPath: "id" });
    }
  };
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error || new Error("Unable to open offline music storage."));
});

const readOfflineTracks = (database) => new Promise((resolve, reject) => {
  const transaction = database.transaction(musicStoreName, "readonly");
  const request = transaction.objectStore(musicStoreName).getAll();
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error || new Error("Unable to read saved audio."));
});

const storeOfflineTrack = (track) => new Promise((resolve, reject) => {
  const transaction = musicDatabase.transaction(musicStoreName, "readwrite");
  transaction.objectStore(musicStoreName).put(track);
  transaction.oncomplete = () => resolve();
  transaction.onerror = () => reject(transaction.error || new Error("Unable to save audio."));
  transaction.onabort = () => reject(transaction.error || new Error("Saving audio was cancelled."));
});

const deleteOfflineTrack = (id) => new Promise((resolve, reject) => {
  const transaction = musicDatabase.transaction(musicStoreName, "readwrite");
  transaction.objectStore(musicStoreName).delete(id);
  transaction.oncomplete = () => resolve();
  transaction.onerror = () => reject(transaction.error || new Error("Unable to remove audio."));
  transaction.onabort = () => reject(transaction.error || new Error("Removing audio was cancelled."));
});

const getAudioObjectUrl = (track) => {
  if (!audioObjectUrls.has(track.id)) {
    audioObjectUrls.set(track.id, URL.createObjectURL(track.audio));
  }
  return audioObjectUrls.get(track.id);
};

const renderSongs = () => {
  const playlist = [
    ...songs.map((song) => ({ ...song, sourceType: "link" })),
    ...offlineTracks.map((track) => ({ ...track, sourceType: "offline" }))
  ].sort((a, b) => a.createdAt - b.createdAt);

  songList.replaceChildren();
  songEmpty.hidden = playlist.length > 0;
  songCount.textContent = String(playlist.length).padStart(2, "0");

  playlist.forEach((song, index) => {
    const item = document.createElement("li");
    item.className = "song-item";
    item.dataset.sourceType = song.sourceType;
    item.dataset.trackId = song.id;

    const number = document.createElement("span");
    number.className = "song-index";
    number.textContent = String(index + 1).padStart(2, "0");

    const title = document.createElement("strong");
    title.className = "song-title-text";
    title.textContent = song.title;

    const artist = document.createElement("span");
    artist.className = "song-artist-text";
    artist.textContent = song.artist || "Artist not added";

    item.append(number, title, artist);
    const url = safeWebUrl(song.url);
    if (song.sourceType === "offline" || (url && /\.(mp3|m4a|wav|ogg|aac|flac|opus)$/i.test(url.pathname))) {
      const audio = document.createElement("audio");
      audio.className = "song-audio";
      audio.controls = true;
      audio.preload = "none";
      audio.src = song.sourceType === "offline" ? getAudioObjectUrl(song) : url.href;
      audio.setAttribute("aria-label", `Play ${song.title}`);
      item.append(audio);
    } else if (url) {
      const listenLink = document.createElement("a");
      listenLink.className = "song-open";
      listenLink.href = url.href;
      listenLink.target = "_blank";
      listenLink.rel = "noopener noreferrer";
      listenLink.textContent = "Open to listen ↗";
      item.append(listenLink);
    } else {
      const noLink = document.createElement("span");
      noLink.className = "song-no-link";
      noLink.textContent = "Listening link not added";
      item.append(noLink);
    }

    const removeButton = document.createElement("button");
    removeButton.className = "song-remove";
    removeButton.type = "button";
    removeButton.dataset.removeTrack = song.id;
    removeButton.dataset.sourceType = song.sourceType;
    removeButton.setAttribute("aria-label", `Remove ${song.title}`);
    removeButton.textContent = "×";
    item.append(removeButton);
    songList.append(item);
  });
};

songForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const titleInput = document.querySelector("#song-title");
  const title = titleInput.value.trim();
  const artist = document.querySelector("#song-artist").value.trim();
  const rawUrl = document.querySelector("#song-url").value.trim();
  const url = safeWebUrl(rawUrl);
  const file = offlineFileInput.files && offlineFileInput.files[0];

  if (!title && !file) {
    songStatus.textContent = "Add a song title or choose an audio file.";
    return;
  }
  if (rawUrl && !url) {
    songStatus.textContent = "Listening link must be a valid http or https URL.";
    return;
  }

  if (file) {
    const supportedAudio = file.type.startsWith("audio/") || /\.(mp3|m4a|wav|ogg|aac|flac|opus)$/i.test(file.name);
    if (!supportedAudio || file.size === 0) {
      songStatus.textContent = "Choose a valid, non-empty audio file.";
      return;
    }
    if (!musicDatabase) {
      songStatus.textContent = "Offline music storage is not ready in this browser yet.";
      return;
    }

    const fileTitle = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
    const track = {
      id: createTrackId(),
      title: title || fileTitle || "Untitled track",
      artist,
      url: url ? url.href : "",
      audio: file,
      createdAt: Date.now()
    };

    try {
      await storeOfflineTrack(track);
      offlineTracks.push(track);
      songForm.reset();
      songStatus.textContent = "Audio saved on this device for offline playback.";
      renderSongs();
    } catch (error) {
      songStatus.textContent = "Could not store this audio offline. Check available browser storage.";
      console.error("Offline audio save failed:", error);
    }
    return;
  }

  if (!playlistReady) {
    songStatus.textContent = "The saved playlist could not be updated; existing songs were left unchanged.";
    return;
  }

  const track = {
    id: createTrackId(),
    title,
    artist,
    url: url ? url.href : "",
    createdAt: Date.now()
  };
  songs.push(track);
  if (saveSongs()) {
    songForm.reset();
    songStatus.textContent = "Song added to your playlist.";
    renderSongs();
  } else {
    songs.pop();
  }
});

songList.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-remove-track]");
  if (!button) return;

  if (button.dataset.sourceType === "offline") {
    const track = offlineTracks.find((entry) => entry.id === button.dataset.removeTrack);
    if (!track) return;
    try {
      await deleteOfflineTrack(track.id);
      offlineTracks = offlineTracks.filter((entry) => entry.id !== track.id);
      if (audioObjectUrls.has(track.id)) {
        URL.revokeObjectURL(audioObjectUrls.get(track.id));
        audioObjectUrls.delete(track.id);
      }
      songStatus.textContent = `${track.title} removed from your playlist.`;
      renderSongs();
    } catch (error) {
      songStatus.textContent = "Could not remove the saved audio file.";
      console.error("Offline audio removal failed:", error);
    }
    return;
  }

  const index = songs.findIndex((entry) => entry.id === button.dataset.removeTrack);
  if (index < 0) return;
  const [removedSong] = songs.splice(index, 1);
  if (saveSongs()) {
    songStatus.textContent = `${removedSong.title} removed from your playlist.`;
    renderSongs();
  } else {
    songs.splice(index, 0, removedSong);
  }
});

renderSongs();

offlineFileInput.disabled = true;
offlineNote.textContent = "Preparing on-device audio storage…";
if ("indexedDB" in window) {
  openMusicDatabase()
    .then((database) => {
      musicDatabase = database;
      return readOfflineTracks(database);
    })
    .then((tracks) => {
      offlineTracks = tracks;
      offlineFileInput.disabled = false;
      offlineNote.textContent = "Uploaded audio stays in this browser and can play offline on this device.";
      renderSongs();
    })
    .catch((error) => {
      offlineNote.textContent = "On-device audio storage is unavailable in this browser; online song links still work.";
      console.error("Offline music storage could not be initialized:", error);
    });
} else {
  offlineNote.textContent = "This browser does not support on-device audio storage; online song links still work.";
}

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./service-worker.js").catch((error) => {
    offlineNote.textContent = "Audio stays on this device, but offline page caching could not be enabled here.";
    console.error("Offline page caching could not be enabled:", error);
  });
} else {
  offlineNote.textContent = "This browser cannot cache the portfolio page for offline access.";
}

window.addEventListener("pagehide", () => {
  audioObjectUrls.forEach((url) => URL.revokeObjectURL(url));
  audioObjectUrls.clear();
});

const aiChatToggle = document.querySelector("#ai-chat-toggle");
const aiChatPanel = document.querySelector("#ai-chat-panel");
const aiChatClose = document.querySelector("#ai-chat-close");
const aiChatMessages = document.querySelector("#ai-chat-messages");
const aiChatSuggestions = document.querySelector("#ai-chat-suggestions");
const aiChatForm = document.querySelector("#ai-chat-form");
const aiChatInput = document.querySelector("#ai-chat-input");
const aiChatSend = document.querySelector("#ai-chat-send");
const aiChatHistory = [];

const addChatMessage = (message, type) => {
  const element = document.createElement("p");
  element.className = `ai-chat-message ${type}`;
  element.textContent = message;
  aiChatMessages.append(element);
  aiChatMessages.scrollTop = aiChatMessages.scrollHeight;
  return element;
};

const sendChatQuestion = async (value) => {
  const question = value.trim();
  if (!question || aiChatSend.disabled) return;

  addChatMessage(question, "user");
  aiChatInput.value = "";
  aiChatSuggestions.hidden = true;
  aiChatSend.disabled = true;
  const thinking = addChatMessage("Thinking…", "thinking");

  try {
    const response = await fetch("./api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: question, history: aiChatHistory.slice(-10) })
    });
    const result = await response.json().catch(() => ({}));
    if (response.status === 404 || response.status === 405) {
      throw new Error("AI chat needs a Node backend, which GitHub Pages doesn't run. The assistant will be available after the backend and API key are hosted.");
    }
    if (!response.ok) throw new Error(result.error || "The assistant couldn't reply. Please try again.");
    if (typeof result.reply !== "string" || !result.reply.trim()) {
      throw new Error("The assistant returned an empty reply. Please try again.");
    }

    aiChatHistory.push({ role: "user", text: question }, { role: "model", text: result.reply });
    aiChatHistory.splice(0, Math.max(0, aiChatHistory.length - 12));
    addChatMessage(result.reply, "assistant");
  } catch (error) {
    addChatMessage(error.message || "Couldn't connect to the assistant. Please try again.", "error");
  } finally {
    thinking.remove();
    aiChatSend.disabled = false;
    aiChatInput.focus();
  }
};

aiChatToggle?.addEventListener("click", () => {
  const open = aiChatPanel.hidden;
  aiChatPanel.hidden = !open;
  aiChatToggle.setAttribute("aria-expanded", String(open));
  if (open) aiChatInput.focus();
});

aiChatClose?.addEventListener("click", () => {
  aiChatPanel.hidden = true;
  aiChatToggle.setAttribute("aria-expanded", "false");
  aiChatToggle.focus();
});

aiChatForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  sendChatQuestion(aiChatInput.value);
});

aiChatSuggestions?.addEventListener("click", (event) => {
  const suggestion = event.target.closest("[data-chat-question]");
  if (suggestion) sendChatQuestion(suggestion.dataset.chatQuestion);
});
