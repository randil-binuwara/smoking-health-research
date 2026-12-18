/**
 * hero_lungs_clinical.js — Interactive Clinical Lung Exposure & Split Compare Viewer
 * Modes:
 *   - progression: crossfades pixel-aligned smoker pathology layer across 0–30 years smoked
 *   - split: interactive vertical hairline curtain comparing healthy baseline vs. chronic pathology
 */

(function () {
  const viewer = document.getElementById("clinicalLungViewer");
  const stage = document.getElementById("clinicalStage");
  const smokerLayer = document.getElementById("clinicalSmokerLayer");
  const divider = document.getElementById("clinicalSplitDivider");
  const slider = document.getElementById("smokingYearsSlider");
  const sliderVal = document.getElementById("smokingYearsVal");
  const exposureLabel = document.getElementById("clinicalExposureLabel");
  const pathologyStatus = document.getElementById("clinicalPathologyStatus");
  const modeBtns = document.querySelectorAll(".hero-3d-mode-btn[data-clinical-mode]");

  if (!viewer || !stage || !smokerLayer) return;

  let mode = "progression";
  let years = slider ? parseInt(slider.value, 10) || 0 : 20;
  let splitPct = 50;
  let isDragging = false;

  function getClinicalStatus(yrs) {
    if (yrs === 0) return "Baseline healthy tissue";
    if (yrs < 10) return "Early carbon deposition";
    if (yrs < 20) return "Moderate anthracosis & airway narrowing";
    return "Severe anthracotic tar deposition & reduced compliance";
  }

  function render() {
    if (sliderVal) sliderVal.textContent = `${years} yrs`;
    if (exposureLabel) {
      exposureLabel.textContent = years === 0 ? "0 yrs Exposure (Baseline)" : `${years} yrs Exposure`;
    }
    if (pathologyStatus) {
      pathologyStatus.textContent = getClinicalStatus(years);
    }

    if (mode === "split") {
      stage.classList.add("is-split");
      if (divider) {
        divider.hidden = false;
        divider.style.left = `${splitPct}%`;
      }
      smokerLayer.style.opacity = "1";
      smokerLayer.style.clipPath = `inset(0 0 0 ${splitPct}%)`;
    } else {
      stage.classList.remove("is-split");
      if (divider) divider.hidden = true;
      smokerLayer.style.clipPath = "none";
      smokerLayer.style.opacity = (years / 30).toFixed(3);
    }
  }

  modeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      mode = btn.getAttribute("data-clinical-mode") || "progression";
      modeBtns.forEach((b) => b.classList.toggle("active", b === btn));
      if (slider) {
        slider.closest(".hero-3d-slider-wrap").classList.toggle("is-muted", mode === "split");
      }
      render();
    });
  });

  if (slider) {
    slider.addEventListener("input", () => {
      years = parseInt(slider.value, 10) || 0;
      if (mode !== "progression") {
        mode = "progression";
        modeBtns.forEach((b) => b.classList.toggle("active", b.getAttribute("data-clinical-mode") === "progression"));
        slider.closest(".hero-3d-slider-wrap").classList.remove("is-muted");
      }
      render();
    });
  }

  function updateSplitFromClientX(clientX) {
    const rect = stage.getBoundingClientRect();
    const raw = ((clientX - rect.left) / Math.max(1, rect.width)) * 100;
    splitPct = Math.max(8, Math.min(92, raw));
    render();
  }

  stage.addEventListener("pointerdown", (e) => {
    if (mode !== "split") return;
    isDragging = true;
    stage.classList.add("dragging");
    if (stage.setPointerCapture) stage.setPointerCapture(e.pointerId);
    updateSplitFromClientX(e.clientX);
  });

  stage.addEventListener("pointermove", (e) => {
    if (!isDragging || mode !== "split") return;
    updateSplitFromClientX(e.clientX);
  });

  function endDrag(e) {
    if (!isDragging) return;
    isDragging = false;
    stage.classList.remove("dragging");
    if (e && stage.releasePointerCapture && stage.hasPointerCapture(e.pointerId)) {
      stage.releasePointerCapture(e.pointerId);
    }
  }

  stage.addEventListener("pointerup", endDrag);
  stage.addEventListener("pointercancel", endDrag);

  render();
})();
