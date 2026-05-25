const PRESETS = [
  { id: "instagram-square", label: "Instagram Square", width: 1080, height: 1080 },
  { id: "instagram-portrait", label: "Instagram Portrait", width: 1080, height: 1350 },
  { id: "instagram-story", label: "Instagram Story/Reel", width: 1080, height: 1920 },
  { id: "facebook-post", label: "Facebook Post", width: 1200, height: 630 },
  { id: "facebook-square", label: "Facebook Square", width: 1080, height: 1080 },
  { id: "custom", label: "Custom size", width: 1080, height: 1080 },
];

const VIDEO_PRESETS = [
  { id: "instagram-reel", label: "Instagram Reel/Story", width: 1080, height: 1920 },
  { id: "instagram-square-video", label: "Instagram Square Video", width: 1080, height: 1080 },
  { id: "facebook-video", label: "Facebook Video Post", width: 1200, height: 630 },
  { id: "tiktok-vertical", label: "TikTok Vertical", width: 1080, height: 1920 },
  { id: "custom", label: "Custom size", width: 1080, height: 1920 },
];

const LAYOUTS = [
  { id: "curved-dark", name: "Curved Dark", note: "Image top, wave bottom" },
  { id: "white-badge", name: "White Badge", note: "Rounded image and badge" },
  { id: "circle-feature", name: "Circle Feature", note: "Circular photo frame" },
  { id: "angled-panel", name: "Angled Panel", note: "Print shop promo" },
  { id: "overlay-bold", name: "Overlay Bold", note: "Full photo with overlay" },
  { id: "arch-story", name: "Arch Story", note: "Mobile story style" },
  { id: "stacked-cards", name: "Stacked Cards", note: "Layered signage cards" },
  { id: "split-black-white", name: "Split Black White", note: "Clean split design" },
  { id: "shopfront-frame", name: "Shopfront Frame", note: "Rounded hero frame" },
];

const state = {
  imageFile: null,
  imageUrl: "",
  imageEl: null,
  logoFile: null,
  logoUrl: "",
  logoEl: null,
  selectedLayout: LAYOUTS[0].id,
  editorOffsets: {
    textX: 0,
    textY: 0,
    buttonX: 0,
    buttonY: 0,
    logoX: 0,
    logoY: 0,
  },
  dragEditor: {
    active: false,
    target: "",
    startX: 0,
    startY: 0,
    startOffsets: null,
  },
  selectedPreviewRegions: [],
  videoFile: null,
  videoUrl: "",
  videoAnimation: 0,
  settings: {},
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

document.addEventListener("DOMContentLoaded", () => {
  initNavigation();
  initPresetSelects();
  initSettings();
  initImageGenerator();
  initVideoGenerator();
  applySettingsToControls();
  renderEmptyLayouts();
});

function initNavigation() {
  $$(".tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      $$(".tab").forEach((item) => item.classList.remove("is-active"));
      $$(".page").forEach((page) => page.classList.remove("is-active"));
      tab.classList.add("is-active");
      $(`#${tab.dataset.page}`).classList.add("is-active");
      if (tab.dataset.page === "videoPage") drawVideoPreview();
    });
  });

  $("#themeToggle").addEventListener("click", () => {
    document.body.classList.toggle("dark-ui");
    localStorage.setItem("smpg-theme", document.body.classList.contains("dark-ui") ? "dark" : "light");
  });

  if (localStorage.getItem("smpg-theme") === "dark") document.body.classList.add("dark-ui");
}

function initPresetSelects() {
  fillSelect($("#imagePresetSelect"), PRESETS);
  fillSelect($("#defaultExportSize"), PRESETS);
  fillSelect($("#videoPresetSelect"), VIDEO_PRESETS);
  fillSelect($("#layoutSelect"), LAYOUTS.map((layout) => ({ id: layout.id, label: layout.name })));
  fillSelect($("#videoLayoutSelect"), LAYOUTS.map((layout) => ({ id: layout.id, label: layout.name })));

  $("#imagePresetSelect").value = "instagram-square";
  $("#defaultExportSize").value = "instagram-square";
  $("#videoPresetSelect").value = "instagram-reel";
  $("#videoLayoutSelect").value = "overlay-bold";

  $("#imagePresetSelect").addEventListener("change", () => {
    $("#imageCustomSize").classList.toggle("is-hidden", $("#imagePresetSelect").value !== "custom");
    renderLayouts();
  });
  $("#videoPresetSelect").addEventListener("change", () => {
    $("#videoCustomSize").classList.toggle("is-hidden", $("#videoPresetSelect").value !== "custom");
    drawVideoPreview();
  });
  $("#layoutSelect").addEventListener("change", () => {
    state.selectedLayout = $("#layoutSelect").value;
    markSelectedLayout();
    renderLayouts();
  });
  $("#videoLayoutSelect").addEventListener("change", drawVideoPreview);
  $("#imageCustomSize").classList.add("is-hidden");
  $("#videoCustomSize").classList.add("is-hidden");
}

function fillSelect(select, items) {
  select.innerHTML = "";
  items.forEach((item) => {
    const option = document.createElement("option");
    option.value = item.id;
    option.textContent = item.label;
    select.append(option);
  });
}

function initSettings() {
  state.settings = {
    business_name: "Jigsaw Signs + Print",
    website: "https://jigsawsigns.com.au",
    phone: "",
    email: "",
    logo_url: "",
    brand_colour_1: "#17b8e7",
    brand_colour_2: "#ffffff",
    dark_colour: "#201c1c",
    light_colour: "#ffffff",
    default_font: "Inter",
    default_cta: "Get noticed today!",
    default_export_size: "instagram-square",
    supabase_url: "",
    supabase_anon_key: "",
    supabase_bucket: "social-media-post-generator",
    supabase_folder: "social-media-post-generator",
    ...JSON.parse(localStorage.getItem("smpg-settings") || "{}"),
  };

  $("#settingsForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    readSettingsFromControls();
    localStorage.setItem("smpg-settings", JSON.stringify(state.settings));
    applySettingsToControls();
    await saveBusinessSettings();
    $("#settingsStatus").textContent = "Settings saved.";
    setTimeout(() => ($("#settingsStatus").textContent = "Settings are ready for new posts."), 2500);
  });

  $("#logoInput").addEventListener("change", async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    state.logoFile = file;
    const localUrl = URL.createObjectURL(file);
    await setLogo(localUrl);
    const uploadedUrl = await uploadAsset(file, "logos");
    if (uploadedUrl) {
      state.settings.logo_url = uploadedUrl;
      localStorage.setItem("smpg-settings", JSON.stringify(state.settings));
    }
    renderLayouts();
    drawVideoPreview();
  });
}

function applySettingsToControls() {
  const s = state.settings;
  $("#businessName").value = s.business_name || "";
  $("#website").value = s.website || "";
  $("#phone").value = s.phone || "";
  $("#email").value = s.email || "";
  $("#brandColour1").value = s.brand_colour_1 || "#17b8e7";
  $("#brandColour2").value = s.brand_colour_2 || "#ffffff";
  $("#darkColour").value = s.dark_colour || "#201c1c";
  $("#lightColour").value = s.light_colour || "#ffffff";
  $("#defaultFont").value = s.default_font || "Inter";
  $("#defaultCta").value = s.default_cta || "Get noticed today!";
  $("#defaultExportSize").value = s.default_export_size || "instagram-square";
  $("#supabaseUrl").value = s.supabase_url || "";
  $("#supabaseAnonKey").value = s.supabase_anon_key || "";
  $("#supabaseBucket").value = s.supabase_bucket || "social-media-post-generator";
  $("#supabaseFolder").value = s.supabase_folder || "social-media-post-generator";
  $("#ctaInput").value = s.default_cta || $("#ctaInput").value;
  $("#videoCtaInput").value = s.default_cta || $("#videoCtaInput").value;
  $("#backgroundColor").value = s.dark_colour || "#201c1c";
  $("#buttonColor").value = s.brand_colour_1 || "#17b8e7";
  $("#videoOverlayColor").value = s.dark_colour || "#201c1c";
  $("#videoAccentColor").value = s.brand_colour_1 || "#17b8e7";
  if (s.default_export_size) $("#imagePresetSelect").value = s.default_export_size;
  $("#imageCustomSize").classList.toggle("is-hidden", $("#imagePresetSelect").value !== "custom");
  if (s.logo_url) setLogo(s.logo_url);
}

function readSettingsFromControls() {
  state.settings = {
    ...state.settings,
    business_name: $("#businessName").value.trim(),
    website: $("#website").value.trim(),
    phone: $("#phone").value.trim(),
    email: $("#email").value.trim(),
    brand_colour_1: $("#brandColour1").value,
    brand_colour_2: $("#brandColour2").value,
    dark_colour: $("#darkColour").value,
    light_colour: $("#lightColour").value,
    default_font: $("#defaultFont").value,
    default_cta: $("#defaultCta").value.trim(),
    default_export_size: $("#defaultExportSize").value,
    supabase_url: $("#supabaseUrl").value.trim(),
    supabase_anon_key: $("#supabaseAnonKey").value.trim(),
    supabase_bucket: $("#supabaseBucket").value.trim() || "social-media-post-generator",
    supabase_folder: sanitizePathPart($("#supabaseFolder").value.trim() || "social-media-post-generator"),
  };
}

async function setLogo(url) {
  state.logoUrl = url;
  state.logoEl = await loadImage(url);
  $("#logoPreview").src = url;
  $("#logoPreviewWrap").classList.add("has-logo");
}

function initImageGenerator() {
  $("#imageInput").addEventListener("change", handleImageFile);
  $("#replaceImageBtn").addEventListener("click", () => $("#imageInput").click());
  $("#removeImageBtn").addEventListener("click", removeImage);
  $("#imageForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    await ensureImageUploaded();
    renderLayouts();
  });

  [
    "#titleInput",
    "#subjectInput",
    "#taglineInput",
    "#ctaInput",
    "#logoPlacement",
    "#imageZoom",
    "#imageOffsetX",
    "#imageOffsetY",
    "#textScale",
    "#textAlign",
    "#backgroundColor",
    "#buttonColor",
    "#textColor",
    "#showLogo",
    "#imageCustomWidth",
    "#imageCustomHeight",
  ].forEach((selector) => $(selector).addEventListener("input", renderLayouts));

  $("#exportPngBtn").addEventListener("click", () => exportImage("png"));
  $("#exportJpgBtn").addEventListener("click", () => exportImage("jpeg"));
  $("#resetDragBtn").addEventListener("click", () => {
    state.editorOffsets = { textX: 0, textY: 0, buttonX: 0, buttonY: 0, logoX: 0, logoY: 0 };
    $("#imageOffsetX").value = 0;
    $("#imageOffsetY").value = 0;
    renderLayouts();
  });
  initPreviewDragEditor();
}

async function handleImageFile(event) {
  const file = event.target.files[0];
  if (!file) return;
  state.imageFile = file;
  state.imageUrl = URL.createObjectURL(file);
  state.imageEl = await loadImage(state.imageUrl);
  $("#imagePreview").src = state.imageUrl;
  $("#imagePreviewWrap").classList.remove("is-hidden");
  await ensureImageUploaded();
  renderLayouts();
}

function removeImage() {
  state.imageFile = null;
  state.imageUrl = "";
  state.imageEl = null;
  $("#imageInput").value = "";
  $("#imagePreviewWrap").classList.add("is-hidden");
  renderEmptyLayouts();
}

async function ensureImageUploaded() {
  if (!state.imageFile) return;
  const url = await uploadAsset(state.imageFile, "images");
  if (url) state.imageUrl = url;
}

function getImageContent() {
  return {
    title: $("#titleInput").value.trim() || "Elevate your brand",
    subject: $("#subjectInput").value.trim() || "Ready to make a statement?",
    tagline: $("#taglineInput").value.trim() || "",
    cta: $("#ctaInput").value.trim() || state.settings.default_cta || "Get noticed today!",
  };
}

function getImageControls() {
  return {
    layoutId: state.selectedLayout,
    logoPlacement: $("#showLogo").checked ? $("#logoPlacement").value : "none",
    zoom: Number($("#imageZoom").value),
    offsetX: Number($("#imageOffsetX").value),
    offsetY: Number($("#imageOffsetY").value),
    textScale: Number($("#textScale").value),
    textAlign: $("#textAlign").value,
    background: $("#backgroundColor").value,
    button: $("#buttonColor").value,
    text: $("#textColor").value,
    textDragX: state.editorOffsets.textX,
    textDragY: state.editorOffsets.textY,
    buttonDragX: state.editorOffsets.buttonX,
    buttonDragY: state.editorOffsets.buttonY,
    logoDragX: state.editorOffsets.logoX,
    logoDragY: state.editorOffsets.logoY,
  };
}

function getSelectedPreset(kind = "image") {
  const select = kind === "video" ? $("#videoPresetSelect") : $("#imagePresetSelect");
  if (select.value === "custom") {
    return {
      id: "custom",
      label: "Custom",
      width: Number($(`#${kind}CustomWidth`).value) || 1080,
      height: Number($(`#${kind}CustomHeight`).value) || 1080,
    };
  }
  const list = kind === "video" ? VIDEO_PRESETS : PRESETS;
  return list.find((preset) => preset.id === select.value) || list[0];
}

function renderEmptyLayouts() {
  $("#layoutGrid").innerHTML = "";
  $("#imageStatus").textContent = "Add an image and click Generate Posts.";
  drawSelectedPreviewPlaceholder();
}

function renderLayouts() {
  if (!state.imageEl) {
    renderEmptyLayouts();
    return;
  }

  const grid = $("#layoutGrid");
  grid.innerHTML = "";
  const preset = getSelectedPreset("image");
  const content = getImageContent();
  const controls = getImageControls();

  drawSelectedPreview(preset, content, controls);

  LAYOUTS.forEach((layout) => {
    const card = $("#layoutCardTemplate").content.firstElementChild.cloneNode(true);
    const canvas = card.querySelector("canvas");
    canvas.width = preset.width;
    canvas.height = preset.height;
    drawPost(canvas, layout.id, preset, content, { ...controls, layoutId: layout.id });
    card.querySelector("strong").textContent = layout.name;
    card.querySelector("span").textContent = layout.note;
    card.dataset.layout = layout.id;
    card.querySelector("button").addEventListener("click", () => {
      state.selectedLayout = layout.id;
      $("#layoutSelect").value = layout.id;
      markSelectedLayout();
      renderLayouts();
    });
    if (layout.id === state.selectedLayout) card.classList.add("is-selected");
    grid.append(card);
  });

  $("#imageStatus").textContent = `${LAYOUTS.length} options at ${preset.width} x ${preset.height}.`;
}

function markSelectedLayout() {
  $$(".layout-card").forEach((card) => card.classList.toggle("is-selected", card.dataset.layout === state.selectedLayout));
}

function initPreviewDragEditor() {
  const canvas = $("#selectedPreviewCanvas");
  canvas.addEventListener("pointerdown", (event) => {
    if (!state.imageEl) return;
    const point = canvasPoint(event, canvas);
    const target = pickDragTarget(point.x, point.y);
    state.dragEditor = {
      active: true,
      target,
      startX: point.x,
      startY: point.y,
      startOffsets: {
        ...state.editorOffsets,
        imageOffsetX: Number($("#imageOffsetX").value),
        imageOffsetY: Number($("#imageOffsetY").value),
      },
    };
    canvas.classList.add("is-dragging");
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener("pointermove", (event) => {
    if (!state.dragEditor.active) return;
    const point = canvasPoint(event, canvas);
    const dx = point.x - state.dragEditor.startX;
    const dy = point.y - state.dragEditor.startY;
    const start = state.dragEditor.startOffsets;

    if (state.dragEditor.target === "text") {
      state.editorOffsets.textX = start.textX + dx;
      state.editorOffsets.textY = start.textY + dy;
    } else if (state.dragEditor.target === "button") {
      state.editorOffsets.buttonX = start.buttonX + dx;
      state.editorOffsets.buttonY = start.buttonY + dy;
    } else if (state.dragEditor.target === "logo") {
      state.editorOffsets.logoX = start.logoX + dx;
      state.editorOffsets.logoY = start.logoY + dy;
    } else {
      $("#imageOffsetX").value = clamp(start.imageOffsetX + (dx / (canvas.width * 0.35)) * 100, -100, 100);
      $("#imageOffsetY").value = clamp(start.imageOffsetY + (dy / (canvas.height * 0.35)) * 100, -100, 100);
    }

    drawSelectedPreview(getSelectedPreset("image"), getImageContent(), getImageControls());
  });

  const finishDrag = (event) => {
    if (!state.dragEditor.active) return;
    state.dragEditor.active = false;
    canvas.classList.remove("is-dragging");
    if (event.pointerId !== undefined && canvas.hasPointerCapture?.(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    renderLayouts();
  };

  canvas.addEventListener("pointerup", finishDrag);
  canvas.addEventListener("pointercancel", finishDrag);
  canvas.addEventListener("pointerleave", finishDrag);
}

function canvasPoint(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}

function pickDragTarget(x, y) {
  const regions = [...state.selectedPreviewRegions].reverse();
  const hit = regions.find((region) => x >= region.x && x <= region.x + region.w && y >= region.y && y <= region.y + region.h);
  return hit?.type || "image";
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function drawSelectedPreview(preset, content, controls) {
  const canvas = $("#selectedPreviewCanvas");
  canvas.width = preset.width;
  canvas.height = preset.height;
  drawPost(canvas, state.selectedLayout, preset, content, controls);
  const layout = LAYOUTS.find((item) => item.id === state.selectedLayout);
  $("#selectedPreviewLabel").textContent = layout ? layout.name : "Selected layout";
}

function drawSelectedPreviewPlaceholder() {
  const canvas = $("#selectedPreviewCanvas");
  const ctx = canvas.getContext("2d");
  canvas.width = 1080;
  canvas.height = 1080;
  ctx.fillStyle = "#201c1c";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#17b8e7";
  ctx.beginPath();
  ctx.roundRect(280, 420, 520, 150, 28);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 48px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("Preview appears here", 540, 495);
  $("#selectedPreviewLabel").textContent = "No post yet";
}

function drawPost(canvas, layoutId, preset, content, controls) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  const accent = state.settings.brand_colour_1 || "#17b8e7";
  const light = state.settings.light_colour || "#ffffff";
  const dark = controls.background || state.settings.dark_colour || "#201c1c";

  ctx.clearRect(0, 0, w, h);
  ctx._postControls = controls;
  ctx._postRegions = [{ type: "image", x: 0, y: 0, w, h }];
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, w, h);

  const common = { ctx, w, h, accent, light, dark, content, controls };
  if (layoutId === "curved-dark") drawCurvedDark(common);
  if (layoutId === "white-badge") drawWhiteBadge(common);
  if (layoutId === "circle-feature") drawCircleFeature(common);
  if (layoutId === "angled-panel") drawAngledPanel(common);
  if (layoutId === "overlay-bold") drawOverlayBold(common);
  if (layoutId === "arch-story") drawArchStory(common);
  if (layoutId === "stacked-cards") drawStackedCards(common);
  if (layoutId === "split-black-white") drawSplitBlackWhite(common);
  if (layoutId === "shopfront-frame") drawShopfrontFrame(common);
  drawLogo(ctx, w, h, controls.logoPlacement, light, dark);
  if (canvas.id === "selectedPreviewCanvas") state.selectedPreviewRegions = ctx._postRegions || [];
  delete ctx._postControls;
  delete ctx._postRegions;
}

function drawCurvedDark({ ctx, w, h, accent, light, dark, content, controls }) {
  drawCoverImage(ctx, state.imageEl, 0, 0, w, h * 0.62, controls, 1);
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.52);
  ctx.quadraticCurveTo(w * 0.45, h * 0.68, w, h * 0.52);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();
  drawCurveLine(ctx, w, h * 0.54, accent, h * 0.08);
  drawTextBlock(ctx, content, w * 0.08, h * 0.71, w * 0.84, controls, "left", "#fff", h * 0.064);
  drawButton(ctx, content.cta, w * 0.08, h * 0.91, w * 0.36, h * 0.07, controls.button);
}

function drawWhiteBadge({ ctx, w, h, accent, light, dark, content, controls }) {
  drawRoundedImage(ctx, 0.04 * w, 0.04 * h, 0.92 * w, 0.56 * h, Math.min(w, h) * 0.055, controls);
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.roundRect(w * 0.34, h * 0.52, w * 0.32, h * 0.15, Math.min(w, h) * 0.06);
  ctx.fill();
  drawLogo(ctx, w, h, "badge", light, dark, w * 0.5, h * 0.58, Math.min(w, h) * 0.13);
  drawTextBlock(ctx, content, w * 0.1, h * 0.74, w * 0.8, controls, "center", dark, h * 0.06, accent);
  drawButton(ctx, content.cta, w * 0.34, h * 0.92, w * 0.32, h * 0.07, dark);
}

function drawCircleFeature({ ctx, w, h, accent, light, dark, content, controls }) {
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(0, 0, Math.min(w, h) * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = dark;
  ctx.fillRect(0, h * 0.52, w, h * 0.48);
  const r = Math.min(w, h) * 0.33;
  ctx.save();
  ctx.beginPath();
  ctx.arc(w * 0.39, h * 0.28, r, 0, Math.PI * 2);
  ctx.clip();
  drawCoverImage(ctx, state.imageEl, w * 0.39 - r, h * 0.28 - r, r * 2, r * 2, controls, 1.08);
  ctx.restore();
  ctx.strokeStyle = light;
  ctx.lineWidth = Math.max(8, w * 0.012);
  ctx.beginPath();
  ctx.arc(w * 0.39, h * 0.28, r + w * 0.012, 0, Math.PI * 2);
  ctx.stroke();
  drawButton(ctx, content.cta, w * 0.26, h * 0.58, w * 0.28, h * 0.065, controls.button);
  drawTextBlock(ctx, content, w * 0.1, h * 0.76, w * 0.8, controls, "center", "#fff", h * 0.062);
}

function drawAngledPanel({ ctx, w, h, accent, light, dark, content, controls }) {
  drawCoverImage(ctx, state.imageEl, 0, 0, w, h * 0.62, controls, 1);
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.62);
  ctx.lineTo(w * 0.5, h * 0.54);
  ctx.lineTo(w, h * 0.62);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = Math.max(4, w * 0.007);
  ctx.stroke();
  drawTextBlock(ctx, content, w * 0.08, h * 0.72, w * 0.84, controls, "center", dark, h * 0.055, accent);
  drawButton(ctx, content.cta, w * 0.35, h * 0.91, w * 0.3, h * 0.07, dark);
}

function drawOverlayBold({ ctx, w, h, accent, light, dark, content, controls }) {
  drawCoverImage(ctx, state.imageEl, 0, 0, w, h, controls, 1.05);
  ctx.fillStyle = "rgba(0,0,0,0.46)";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = Math.max(4, w * 0.006);
  ctx.beginPath();
  ctx.moveTo(w * 0.06, h * 0.94);
  ctx.lineTo(w * 0.94, h * 0.94);
  ctx.stroke();
  drawTextBlock(ctx, content, w * 0.08, h * 0.58, w * 0.78, { ...controls, textScale: controls.textScale * 1.15 }, "left", "#fff", h * 0.08);
  drawButton(ctx, content.cta, w * 0.08, h * 0.83, w * 0.36, h * 0.07, controls.button);
}

function drawArchStory({ ctx, w, h, accent, light, dark, content, controls }) {
  drawCoverImage(ctx, state.imageEl, 0, 0, w, h, controls, 1.1);
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.roundRect(w * 0.18, h * 0.56, w * 0.64, h * 0.48, w * 0.32);
  ctx.fill();
  drawTextBlock(ctx, content, w * 0.16, h * 0.68, w * 0.68, controls, "center", "#fff", h * 0.055);
  drawButton(ctx, content.cta, w * 0.28, h * 0.91, w * 0.44, h * 0.07, light, dark);
}

function drawStackedCards({ ctx, w, h, accent, light, dark, content, controls }) {
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, w, h);
  drawTextBlock(ctx, content, w * 0.12, h * 0.14, w * 0.76, { ...controls, textScale: controls.textScale * 1.05 }, "center", dark, h * 0.065);
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.roundRect(w * 0.18, h * 0.33, w * 0.64, h * 0.52, w * 0.045);
  ctx.fill();
  drawRoundedImage(ctx, w * 0.07, h * 0.43, w * 0.86, h * 0.32, w * 0.055, controls);
  drawButton(ctx, content.cta, w * 0.33, h * 0.8, w * 0.34, h * 0.07, dark);
  ctx.strokeStyle = accent;
  ctx.lineWidth = Math.max(8, w * 0.012);
  ctx.beginPath();
  ctx.moveTo(0, h * 0.07);
  ctx.lineTo(0, h * 0.93);
  ctx.moveTo(w, h * 0.07);
  ctx.lineTo(w, h * 0.93);
  ctx.stroke();
}

function drawSplitBlackWhite({ ctx, w, h, accent, light, dark, content, controls }) {
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, w, h * 0.48);
  ctx.fillStyle = dark;
  ctx.fillRect(0, h * 0.48, w, h * 0.52);
  drawRoundedImage(ctx, w * 0.1, h * 0.3, w * 0.8, h * 0.32, w * 0.045, controls);
  drawTextBlock(ctx, content, w * 0.08, h * 0.14, w * 0.84, controls, "center", dark, h * 0.06, accent);
  drawTextBlock(ctx, { ...content, subject: content.tagline, tagline: "", cta: content.cta }, w * 0.1, h * 0.73, w * 0.8, controls, "center", "#fff", h * 0.05);
  drawButton(ctx, content.cta, w * 0.34, h * 0.9, w * 0.32, h * 0.07, controls.button);
}

function drawShopfrontFrame({ ctx, w, h, accent, light, dark, content, controls }) {
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.roundRect(w * 0.08, h * 0.38, w * 0.84, h * 0.46, w * 0.16);
  ctx.fill();
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.roundRect(w * 0.12, h * 0.34, w * 0.76, h * 0.52, w * 0.12);
  ctx.fill();
  drawRoundedImage(ctx, w * 0.16, h * 0.08, w * 0.68, h * 0.46, w * 0.045, controls, "#fff", w * 0.018);
  drawTextBlock(ctx, content, w * 0.13, h * 0.68, w * 0.74, controls, "center", "#fff", h * 0.055);
  drawButton(ctx, content.cta, w * 0.34, h * 0.03, w * 0.32, h * 0.07, dark);
}

function drawCoverImage(ctx, img, x, y, w, h, controls = {}, extraZoom = 1) {
  if (!img) return;
  const zoom = (controls.zoom || 1) * extraZoom;
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight) * zoom;
  const dw = img.naturalWidth * scale;
  const dh = img.naturalHeight * scale;
  const dx = x + (w - dw) / 2 + ((controls.offsetX || 0) / 100) * w * 0.35;
  const dy = y + (h - dh) / 2 + ((controls.offsetY || 0) / 100) * h * 0.35;
  ctx.drawImage(img, dx, dy, dw, dh);
}

function drawRoundedImage(ctx, x, y, w, h, radius, controls, strokeColor, strokeWidth = 0) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.clip();
  drawCoverImage(ctx, state.imageEl, x, y, w, h, controls, 1);
  ctx.restore();
  if (strokeWidth) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = strokeWidth;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.stroke();
  }
}

function drawCurveLine(ctx, w, y, color, depth) {
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(5, w * 0.008);
  ctx.beginPath();
  ctx.moveTo(0, y);
  ctx.quadraticCurveTo(w * 0.45, y + depth, w, y);
  ctx.stroke();
}

function drawTextBlock(ctx, content, x, y, width, controls, align, color, baseSize, accentColor) {
  const scale = controls.textScale || 1;
  x += controls.textDragX || 0;
  y += controls.textDragY || 0;
  const font = fontStack(state.settings.default_font || "Inter");
  const textAlign = controls.textAlign || align;
  ctx.textAlign = textAlign;
  ctx.textBaseline = "top";
  const tx = textAlign === "left" ? x : textAlign === "right" ? x + width : x + width / 2;
  ctx.save();
  ctx.shadowColor = needsTextShadow(color) ? "rgba(0,0,0,0.35)" : "rgba(255,255,255,0.45)";
  ctx.shadowBlur = Math.max(2, baseSize * 0.06);
  ctx.shadowOffsetY = Math.max(1, baseSize * 0.025);
  ctx.lineJoin = "round";
  ctx.fillStyle = accentColor || color;
  ctx.font = `700 ${baseSize * 0.5 * scale}px ${font}`;
  wrapText(ctx, content.subject, tx, y, width, baseSize * 0.56 * scale);
  ctx.fillStyle = color;
  ctx.strokeStyle = textStrokeFor(color);
  ctx.lineWidth = Math.max(2, baseSize * 0.035 * scale);
  ctx.font = `900 ${baseSize * scale}px ${font}`;
  const subjectLines = measureLines(ctx, content.subject, width).length || 1;
  wrapText(
    ctx,
    content.title,
    tx,
    y + subjectLines * baseSize * 0.58 * scale + baseSize * 0.1,
    width,
    baseSize * 1.02 * scale,
    true,
  );
  if (content.tagline) {
    ctx.lineWidth = Math.max(1, baseSize * 0.018 * scale);
    ctx.font = `600 ${baseSize * 0.38 * scale}px ${font}`;
    wrapText(ctx, content.tagline, tx, y + baseSize * 2.6 * scale, width, baseSize * 0.46 * scale);
  }
  addRegion(ctx, "text", x - width * 0.04, y - baseSize * 0.16, width * 1.08, baseSize * 3.25 * scale);
  ctx.restore();
}

function drawButton(ctx, label, x, y, w, h, fill, color = "#fff") {
  x += ctx._postControls?.buttonDragX || 0;
  y += ctx._postControls?.buttonDragY || 0;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h * 0.22);
  ctx.fill();
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.22)";
  ctx.shadowBlur = Math.max(2, h * 0.04);
  ctx.fillStyle = color;
  ctx.strokeStyle = textStrokeFor(color);
  ctx.lineWidth = Math.max(1.5, h * 0.035);
  ctx.font = `900 ${h * 0.38}px ${fontStack("Inter")}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.strokeText(label, x + w / 2, y + h / 2, w * 0.86);
  ctx.fillText(label, x + w / 2, y + h / 2, w * 0.86);
  ctx.restore();
  addRegion(ctx, "button", x, y, w, h);
}

function drawLogo(ctx, w, h, placement, light, dark, forcedX, forcedY, forcedSize) {
  if (placement === "none") return;
  const size = forcedSize || Math.min(w, h) * (placement === "badge" ? 0.14 : 0.12);
  let x = forcedX || w * 0.08 + size / 2;
  let y = forcedY || h * 0.08 + size / 2;
  if (placement === "top-center") x = w / 2;
  if (placement === "top-right") x = w - w * 0.08 - size / 2;
  if (placement === "bottom-center") {
    x = w / 2;
    y = h - h * 0.08 - size / 2;
  }
  x += ctx._postControls?.logoDragX || 0;
  y += ctx._postControls?.logoDragY || 0;
  drawLogoBacker(ctx, x, y, size, placement, light);

  if (state.logoEl) {
    const ratio = Math.min(size / state.logoEl.naturalWidth, size / state.logoEl.naturalHeight);
    const lw = state.logoEl.naturalWidth * ratio;
    const lh = state.logoEl.naturalHeight * ratio;
    ctx.drawImage(state.logoEl, x - lw / 2, y - lh / 2, lw, lh);
    addRegion(ctx, "logo", x - size * 0.7, y - size * 0.7, size * 1.4, size * 1.4);
    return;
  }

  ctx.fillStyle = dark || "#111";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 ${size * 0.22}px ${fontStack("Barlow Condensed")}`;
  const name = state.settings.business_name || "Jigsaw";
  ctx.fillText(name.split(" ")[0], x, y, size * 1.2);
  addRegion(ctx, "logo", x - size * 0.7, y - size * 0.7, size * 1.4, size * 1.4);
}

function drawLogoBacker(ctx, x, y, size, placement, light) {
  const pad = size * 0.22;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.18)";
  ctx.shadowBlur = Math.max(8, size * 0.08);
  ctx.shadowOffsetY = Math.max(3, size * 0.04);
  ctx.fillStyle = "#ffffff";
  if (placement === "badge" || placement === "top-center" || placement === "bottom-center") {
    ctx.beginPath();
    ctx.arc(x, y, size * 0.72, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.roundRect(x - size * 0.72, y - size * 0.48, size * 1.44, size * 0.96, size * 0.16);
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = light || "#ffffff";
  ctx.lineWidth = Math.max(2, size * 0.025);
  if (placement === "badge" || placement === "top-center" || placement === "bottom-center") {
    ctx.beginPath();
    ctx.arc(x, y, size * 0.72 + pad * 0.12, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function addRegion(ctx, type, x, y, w, h) {
  if (!ctx._postRegions) return;
  ctx._postRegions.push({ type, x, y, w, h });
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, stroke = false) {
  const lines = measureLines(ctx, text, maxWidth);
  lines.forEach((line, index) => {
    if (stroke) ctx.strokeText(line, x, y + index * lineHeight, maxWidth);
    ctx.fillText(line, x, y + index * lineHeight, maxWidth);
  });
}

function measureLines(ctx, text, maxWidth) {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  words.forEach((word) => {
    const testLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = testLine;
    }
  });
  if (line) lines.push(line);
  return lines;
}

function exportImage(type) {
  if (!state.imageEl) {
    $("#imageStatus").textContent = "Upload an image before exporting.";
    return;
  }
  const preset = getSelectedPreset("image");
  const canvas = document.createElement("canvas");
  canvas.width = preset.width;
  canvas.height = preset.height;
  drawPost(canvas, state.selectedLayout, preset, getImageContent(), getImageControls());
  const extension = type === "png" ? "png" : "jpg";
  const mime = type === "png" ? "image/png" : "image/jpeg";
  downloadBlob(dataUrlToBlob(canvas.toDataURL(mime, 0.92)), makeFilename("SocialPost", getImageContent().title, preset.label, extension));
  saveGeneratedPost();
}

async function saveGeneratedPost() {
  const client = getSupabaseClient();
  if (!client) return;
  const content = getImageContent();
  const preset = getSelectedPreset("image");
  await client.from("smpg_saved_posts").insert({
    title: content.title,
    subject_line: content.subject,
    tagline: content.tagline,
    cta_text: content.cta,
    image_url: state.imageUrl,
    selected_layout: state.selectedLayout,
    platform_size: `${preset.width}x${preset.height}`,
  });
}

function initVideoGenerator() {
  $("#videoInput").addEventListener("change", handleVideoFile);
  $("#replaceVideoBtn").addEventListener("click", () => $("#videoInput").click());
  $("#removeVideoBtn").addEventListener("click", removeVideo);
  $("#videoForm").addEventListener("submit", (event) => {
    event.preventDefault();
    drawVideoPreview();
  });
  [
    "#videoTitleInput",
    "#videoSubjectInput",
    "#videoTaglineInput",
    "#videoCtaInput",
    "#trimStart",
    "#trimEnd",
    "#videoLogoPlacement",
    "#videoOverlayColor",
    "#videoAccentColor",
    "#videoMuted",
    "#videoCustomWidth",
    "#videoCustomHeight",
  ].forEach((selector) => $(selector).addEventListener("input", drawVideoPreview));
  $("#exportMp4Btn").addEventListener("click", () => exportVideo("mp4"));
  $("#exportWebmBtn").addEventListener("click", () => exportVideo("webm"));
}

async function handleVideoFile(event) {
  const file = event.target.files[0];
  if (!file) return;
  state.videoFile = file;
  state.videoUrl = URL.createObjectURL(file);
  $("#videoPreview").src = state.videoUrl;
  $("#videoPreviewWrap").classList.remove("is-hidden");
  const uploadedUrl = await uploadAsset(file, "videos");
  if (uploadedUrl) state.videoUrl = uploadedUrl;
  $("#videoPreview").onloadedmetadata = () => {
    $("#trimEnd").value = Math.min(15, $("#videoPreview").duration).toFixed(1);
    drawVideoPreview();
  };
}

function removeVideo() {
  state.videoFile = null;
  state.videoUrl = "";
  $("#videoInput").value = "";
  $("#videoPreviewWrap").classList.add("is-hidden");
  cancelAnimationFrame(state.videoAnimation);
  const ctx = $("#videoCanvas").getContext("2d");
  ctx.clearRect(0, 0, $("#videoCanvas").width, $("#videoCanvas").height);
}

function getVideoContent() {
  return {
    title: $("#videoTitleInput").value.trim() || "Boost shopfront visibility",
    subject: $("#videoSubjectInput").value.trim() || "Ready to make a statement?",
    tagline: $("#videoTaglineInput").value.trim() || "",
    cta: $("#videoCtaInput").value.trim() || state.settings.default_cta || "Get noticed today!",
  };
}

function drawVideoPreview() {
  const preset = getSelectedPreset("video");
  const canvas = $("#videoCanvas");
  canvas.width = preset.width;
  canvas.height = preset.height;
  const ctx = canvas.getContext("2d");
  const video = $("#videoPreview");
  cancelAnimationFrame(state.videoAnimation);

  const draw = () => {
    ctx.fillStyle = "#111";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (state.videoFile && video.readyState >= 2) {
      drawVideoCover(ctx, video, 0, 0, canvas.width, canvas.height);
    } else {
      ctx.fillStyle = "#2c333a";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#fff";
      ctx.font = `800 ${canvas.height * 0.035}px Inter`;
      ctx.textAlign = "center";
      ctx.fillText("Upload a video to preview", canvas.width / 2, canvas.height / 2);
    }
    drawVideoOverlay(ctx, canvas.width, canvas.height);
    state.videoAnimation = requestAnimationFrame(draw);
  };
  draw();
}

function drawVideoOverlay(ctx, w, h) {
  const content = getVideoContent();
  const layoutId = $("#videoLayoutSelect").value;
  const dark = $("#videoOverlayColor").value;
  const accent = $("#videoAccentColor").value;
  const light = state.settings.light_colour || "#fff";
  const controls = {
    textScale: 1,
    textAlign: "center",
    button: accent,
    background: dark,
    logoPlacement: $("#videoLogoPlacement").value,
  };

  if (layoutId === "overlay-bold") {
    ctx.fillStyle = "rgba(0,0,0,0.48)";
    ctx.fillRect(0, 0, w, h);
    drawTextBlock(ctx, content, w * 0.08, h * 0.56, w * 0.84, controls, "left", "#fff", h * 0.075);
    drawButton(ctx, content.cta, w * 0.08, h * 0.84, w * 0.46, h * 0.065, accent);
  } else if (layoutId === "curved-dark") {
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.64);
    ctx.quadraticCurveTo(w * 0.5, h * 0.54, w, h * 0.64);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    drawCurveLine(ctx, w, h * 0.62, accent, h * -0.05);
    drawTextBlock(ctx, content, w * 0.08, h * 0.73, w * 0.84, controls, "center", "#fff", h * 0.06);
  } else {
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.beginPath();
    ctx.roundRect(w * 0.08, h * 0.66, w * 0.84, h * 0.27, w * 0.04);
    ctx.fill();
    drawTextBlock(ctx, content, w * 0.12, h * 0.71, w * 0.76, controls, "center", "#201c1c", h * 0.052, accent);
    drawButton(ctx, content.cta, w * 0.32, h * 0.88, w * 0.36, h * 0.055, dark);
  }
  drawLogo(ctx, w, h, controls.logoPlacement, light, dark);
}

function drawVideoCover(ctx, video, x, y, w, h) {
  const scale = Math.max(w / video.videoWidth, h / video.videoHeight);
  const dw = video.videoWidth * scale;
  const dh = video.videoHeight * scale;
  ctx.drawImage(video, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

async function exportVideo(requested) {
  if (!state.videoFile) {
    $("#videoStatus").textContent = "Upload a video before exporting.";
    return;
  }

  const canvas = $("#videoCanvas");
  const video = $("#videoPreview");
  const start = Number($("#trimStart").value) || 0;
  const endInput = Number($("#trimEnd").value) || video.duration || start + 8;
  const end = Math.min(endInput, video.duration || endInput);
  const stream = canvas.captureStream(30);
  const mp4Supported = MediaRecorder.isTypeSupported("video/mp4;codecs=h264");
  const mime = requested === "mp4" && mp4Supported ? "video/mp4;codecs=h264" : "video/webm;codecs=vp9";
  const extension = mime.startsWith("video/mp4") ? "mp4" : "webm";
  const chunks = [];
  const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6000000 });
  recorder.ondataavailable = (event) => {
    if (event.data.size) chunks.push(event.data);
  };
  recorder.onstop = async () => {
    const blob = new Blob(chunks, { type: mime });
    const preset = getSelectedPreset("video");
    downloadBlob(blob, makeFilename("VideoPost", getVideoContent().title, preset.label, extension));
    await saveVideoPost();
    $("#videoStatus").textContent =
      requested === "mp4" && extension !== "mp4"
        ? "Your browser exported WEBM because MP4 canvas recording is not supported here."
        : `Exported ${extension.toUpperCase()}.`;
  };

  $("#videoStatus").textContent = "Recording video overlay...";
  video.muted = $("#videoMuted").checked;
  video.currentTime = start;
  await video.play();
  if (!$("#videoMuted").checked && video.captureStream) {
    video.captureStream().getAudioTracks().forEach((track) => stream.addTrack(track));
  }
  recorder.start();
  const stopAtEnd = () => {
    if (video.currentTime >= end || video.ended) {
      video.pause();
      recorder.stop();
      return;
    }
    requestAnimationFrame(stopAtEnd);
  };
  stopAtEnd();
}

async function saveVideoPost() {
  const client = getSupabaseClient();
  if (!client) return;
  const content = getVideoContent();
  const preset = getSelectedPreset("video");
  await client.from("smpg_saved_video_posts").insert({
    title: content.title,
    subject_line: content.subject,
    tagline: content.tagline,
    cta_text: content.cta,
    video_url: state.videoUrl,
    selected_layout: $("#videoLayoutSelect").value,
    platform_size: `${preset.width}x${preset.height}`,
    trim_start: Number($("#trimStart").value) || 0,
    trim_end: Number($("#trimEnd").value) || 0,
    muted: $("#videoMuted").checked,
  });
}

async function saveBusinessSettings() {
  const client = getSupabaseClient();
  if (!client) return;
  const { supabase_url, supabase_anon_key, supabase_bucket, supabase_folder, ...payload } = state.settings;
  await client.from("smpg_business_settings").upsert({ id: "00000000-0000-0000-0000-000000000001", ...payload });
}

async function uploadAsset(file, folder) {
  const client = getSupabaseClient();
  if (!client || !file) return "";
  const bucket = state.settings.supabase_bucket || "social-media-post-generator";
  const appFolder = sanitizePathPart(state.settings.supabase_folder || "social-media-post-generator");
  const safeName = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-");
  const path = `${appFolder}/${folder}/${Date.now()}-${safeName}`;
  const { error } = await client.storage.from(bucket).upload(path, file, { upsert: false });
  if (error) {
    console.warn(error);
    return "";
  }
  const { data } = client.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}

function getSupabaseClient() {
  readSettingsFromControls();
  if (!state.settings.supabase_url || !state.settings.supabase_anon_key || !window.supabase) return null;
  return window.supabase.createClient(state.settings.supabase_url, state.settings.supabase_anon_key);
}

function sanitizePathPart(value) {
  return String(value || "social-media-post-generator")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9/_-]+/g, "-")
    .replace(/^\/+|\/+$/g, "")
    .replace(/\/{2,}/g, "/") || "social-media-post-generator";
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function dataUrlToBlob(dataUrl) {
  const [meta, data] = dataUrl.split(",");
  const mime = meta.match(/:(.*?);/)[1];
  const binary = atob(data);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function makeFilename(prefix, title, platform, extension) {
  const safeTitle = String(title || "Untitled")
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
  const safePlatform = String(platform || "Custom").replace(/[^a-z0-9]+/gi, "-");
  const date = new Date().toISOString().slice(0, 10);
  return `${prefix}_${safeTitle}_${safePlatform}_${date}.${extension}`;
}

function fontStack(name) {
  const safe = String(name || "Inter").replace(/["\\]/g, "");
  return `"${safe}", Arial, Helvetica, sans-serif`;
}

function textStrokeFor(color) {
  return needsTextShadow(color) ? "rgba(0,0,0,0.5)" : "rgba(255,255,255,0.7)";
}

function needsTextShadow(color) {
  const hex = String(color || "#ffffff").replace("#", "");
  if (hex.length !== 6) return true;
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 150;
}
