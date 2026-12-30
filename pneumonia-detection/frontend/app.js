const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

const dropzone = document.getElementById("dropzone");
const fileInput = document.getElementById("file-input");
const previewImage = document.getElementById("preview-image");
const dropCopy = document.getElementById("drop-copy");
const fileRow = document.getElementById("file-row");
const fileNameEl = document.getElementById("file-name");
const resetBtn = document.getElementById("reset-btn");
const errorEl = document.getElementById("error-message");
const analyzeBtn = document.getElementById("analyze-btn");
const btnText = analyzeBtn.querySelector(".btn-text");

const resultCard = document.getElementById("result-card");
const emptyResult = document.getElementById("empty-result");
const resultContent = document.getElementById("result-content");
const resultBadge = document.getElementById("result-badge");
const resultLabel = document.getElementById("result-label");
const confidenceValue = document.getElementById("confidence-value");
const confidenceBar = document.getElementById("confidence-bar");
const probNormal = document.getElementById("prob-normal");
const probPneumonia = document.getElementById("prob-pneumonia");

let selectedFile = null;
let previewUrl = null;

function showError(message) {
  errorEl.textContent = message;
  errorEl.hidden = !message;
}

function clearPreviewUrl() {
  if (previewUrl) {
    URL.revokeObjectURL(previewUrl);
    previewUrl = null;
  }
}

function resetResult() {
  resultCard.classList.remove("complete");
  emptyResult.hidden = false;
  resultContent.hidden = true;
}

function selectFile(file) {
  if (!file) return;
  if (!ALLOWED_TYPES.includes(file.type)) {
    showError("Choose a JPEG, PNG, or WebP image.");
    return;
  }
  if (file.size > MAX_IMAGE_BYTES) {
    showError("Images must be smaller than 10 MB.");
    return;
  }

  clearPreviewUrl();
  selectedFile = file;
  previewUrl = URL.createObjectURL(file);

  previewImage.src = previewUrl;
  previewImage.hidden = false;
  dropCopy.hidden = true;
  dropzone.classList.add("has-preview");

  fileNameEl.textContent = file.name;
  fileRow.hidden = false;
  analyzeBtn.disabled = false;
  showError("");
  resetResult();
}

function resetAll() {
  clearPreviewUrl();
  selectedFile = null;
  fileInput.value = "";
  previewImage.removeAttribute("src");
  previewImage.hidden = true;
  dropCopy.hidden = false;
  dropzone.classList.remove("has-preview");
  fileRow.hidden = true;
  analyzeBtn.disabled = true;
  showError("");
  resetResult();
}

function renderPrediction(data) {
  const isPneumonia = data.label === "PNEUMONIA";
  resultBadge.className = `result-badge ${data.label.toLowerCase()}`;
  resultLabel.textContent = isPneumonia ? "Pneumonia detected" : "No pneumonia detected";
  confidenceValue.textContent = `${data.confidence}%`;
  confidenceBar.style.width = `${data.confidence}%`;
  probNormal.textContent = `${data.probabilities.normal}%`;
  probPneumonia.textContent = `${data.probabilities.pneumonia}%`;

  emptyResult.hidden = true;
  resultContent.hidden = false;
  resultCard.classList.add("complete");
}

fileInput.addEventListener("change", (event) => selectFile(event.target.files[0]));
dropzone.addEventListener("dragover", (event) => event.preventDefault());
dropzone.addEventListener("drop", (event) => {
  event.preventDefault();
  selectFile(event.dataTransfer.files[0]);
});
resetBtn.addEventListener("click", resetAll);

analyzeBtn.addEventListener("click", async () => {
  if (!selectedFile) return;

  analyzeBtn.disabled = true;
  btnText.textContent = "Analyzing...";
  showError("");

  const body = new FormData();
  body.append("file", selectedFile);

  try {
    const response = await fetch("/api/predict", { method: "POST", body });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.detail || "Analysis failed.");
    }
    renderPrediction(data);
  } catch (err) {
    showError(err.message || "Could not connect to the API.");
  } finally {
    analyzeBtn.disabled = !selectedFile;
    btnText.textContent = "Analyze image";
  }
});
