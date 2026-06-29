/**
 * CoinFlipper — script.js
 * Handles all coin flip logic, animation orchestration, and UI state.
 */

(function () {
  'use strict';

  /* -------------------------------------------------------
     DOM references
  ------------------------------------------------------- */
  const coin        = document.getElementById('coin');
  const flipBtn     = document.getElementById('flipBtn');
  const resetBtn    = document.getElementById('resetBtn');
  const result      = document.getElementById('result');
  const resultWrap  = document.getElementById('resultWrapper');

  /* -------------------------------------------------------
     State
  ------------------------------------------------------- */
  const state = {
    isFlipping:   false,   // lock during animation
    currentAngle: 0,       // tracks cumulative Y rotation
    hasResult:    false,   // whether a result is showing
  };

  /* -------------------------------------------------------
     Constants
  ------------------------------------------------------- */
  const FLIP_DURATION_MS = 1000;   // matches CSS animation duration
  const RESULT_LABELS    = { heads: 'Heads', tails: 'Tails' };

  /* -------------------------------------------------------
     Utilities
  ------------------------------------------------------- */

  /**
   * Returns true (heads) or false (tails) with 50/50 probability.
   * Uses crypto.getRandomValues for true randomness when available.
   */
  function flipRandom() {
    if (window.crypto && window.crypto.getRandomValues) {
      const arr = new Uint8Array(1);
      crypto.getRandomValues(arr);
      return arr[0] < 128; // heads = true
    }
    return Math.random() < 0.5;
  }

  /**
   * Waits for a given number of milliseconds.
   * @param {number} ms
   * @returns {Promise<void>}
   */
  function wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /* -------------------------------------------------------
     UI helpers
  ------------------------------------------------------- */

  /** Disable interactive controls during a flip. */
  function lockUI() {
    flipBtn.disabled = true;
    resetBtn.disabled = true;
    state.isFlipping = true;
  }

  /** Re-enable controls after a flip completes. */
  function unlockUI() {
    flipBtn.disabled = false;
    resetBtn.disabled = false;
    state.isFlipping = false;
  }

  /** Show a result label with a fade-in transition. */
  function showResult(outcome) {
    // outcome: 'heads' | 'tails'
    result.textContent = RESULT_LABELS[outcome];
    result.className   = `result result--${outcome}`;

    // Force a reflow so the transition plays correctly.
    void result.offsetWidth;

    result.classList.add('visible');
    state.hasResult = true;
  }

  /** Hide the result label instantly (for reset). */
  function hideResult() {
    result.classList.remove('visible', 'result--heads', 'result--tails');
    state.hasResult = false;
    // Clear text after the CSS transition completes (400ms).
    setTimeout(() => { result.textContent = ''; }, 410);
  }

  /* -------------------------------------------------------
     Coin animation
  ------------------------------------------------------- */

  /**
   * Starts the idle floating animation once the coin is at rest.
   * Sets the CSS custom property so the idle animation knows
   * where to pivot around.
   */
  function startIdleAnimation() {
    coin.style.setProperty('--resting-angle', `${state.currentAngle}deg`);
    coin.classList.add('idle');
  }

  /** Stops the idle animation before a flip begins. */
  function stopIdleAnimation() {
    coin.classList.remove('idle');
  }

  /**
   * Performs the coin flip animation and resolves with the outcome.
   * @returns {Promise<'heads'|'tails'>}
   */
  async function animateCoinFlip() {
    const isHeads    = flipRandom();
    const outcome    = isHeads ? 'heads' : 'tails';

    // Full rotations (5 × 360° = 1800°) plus correction to land on the right face.
    // Heads = multiples of 360° (front face visible)
    // Tails = 180° offset (back face visible)
    const baseSpins     = 1800; // 5 full spins
    const faceOffset    = isHeads ? 0 : 180;
    const targetAngle   = state.currentAngle + baseSpins + faceOffset;

    // Pass the target angle to the CSS animation via a custom property.
    coin.style.setProperty('--flip-end-angle', `${targetAngle}deg`);

    // Remove then re-add the animation class to restart it cleanly.
    coin.classList.remove('flipping');
    void coin.offsetWidth; // reflow
    coin.classList.add('flipping');

    await wait(FLIP_DURATION_MS);

    // After animation, lock the coin in its final position via inline style.
    coin.classList.remove('flipping');
    coin.style.transform = `rotateY(${targetAngle}deg)`;
    state.currentAngle   = targetAngle;

    return outcome;
  }

  /* -------------------------------------------------------
     Main actions
  ------------------------------------------------------- */

  /** Flip action: triggered by the primary button. */
  async function handleFlip() {
    if (state.isFlipping) return;

    lockUI();
    stopIdleAnimation();
    hideResult();

    const outcome = await animateCoinFlip();

    // Brief pause so the coin settles before the result appears.
    await wait(80);

    showResult(outcome);
    unlockUI();
    startIdleAnimation();
  }

  /**
   * Reset action: triggered by the secondary button.
   * Brings the coin back to its initial state.
   */
  function handleReset() {
    if (state.isFlipping) return;

    stopIdleAnimation();
    hideResult();

    // Smoothly rotate back to 0° via CSS transition (one-shot).
    coin.style.transition = 'transform 500ms cubic-bezier(0.16, 1, 0.3, 1)';
    coin.style.transform  = 'rotateY(0deg)';
    state.currentAngle    = 0;

    // Clean up the inline transition so it doesn't interfere with future flips.
    setTimeout(() => {
      coin.style.transition = '';
      startIdleAnimation();
    }, 520);
  }

  /* -------------------------------------------------------
     Initialisation
  ------------------------------------------------------- */

  function init() {
    // Bind events.
    flipBtn.addEventListener('click', handleFlip);
    resetBtn.addEventListener('click', handleReset);

    // Keyboard: Space / Enter anywhere fires the flip button when focused.
    document.addEventListener('keydown', (e) => {
      if (e.key === ' ' && document.activeElement === flipBtn) {
        e.preventDefault();
        handleFlip();
      }
      if (e.key === ' ' && document.activeElement === resetBtn) {
        e.preventDefault();
        handleReset();
      }
    });

    // Start in idle state.
    startIdleAnimation();
  }

  // Run after the DOM is ready.
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
