/**
 * Keeps the homepage headline stats in sync with the shared content data.
 */
(function () {
  'use strict';

  const PUBLICATIONS_DATA = 'data/publications.json';
  const STUDENTS_DATA = 'data/students.json';

  function animateCount(stat, count) {
    const elements = document.querySelectorAll(`[data-stat="${stat}"]`);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    elements.forEach(element => {
      const startValue = Number.parseInt(element.textContent, 10) || 0;
      if (reducedMotion || startValue === count) {
        element.textContent = `${count}+`;
        return;
      }

      // Start from the server-rendered fallback so the number feels immediate
      // while the JSON request completes, then smoothly update to the live count.
      const duration = 700;
      const startTime = performance.now();
      function frame(now) {
        const progress = Math.min((now - startTime) / duration, 1);
        const easedProgress = 1 - Math.pow(1 - progress, 3);
        const value = Math.round(startValue + (count - startValue) * easedProgress);
        element.textContent = `${value}+`;
        if (progress < 1) window.requestAnimationFrame(frame);
      }
      window.requestAnimationFrame(frame);
    });
  }

  async function updateStat(stat, url, countEntries) {
    if (!document.querySelector(`[data-stat="${stat}"]`)) return;

    try {
      const response = await fetch(url, { cache: 'no-store' });
      if (!response.ok) throw new Error(`${url} could not be loaded`);
      const count = countEntries(await response.json());

      if (count > 0) animateCount(stat, count);
    } catch (error) {
      // Keep the server-rendered fallback values if the data files are unavailable.
      console.warn('Could not update homepage stats:', error);
    }
  }

  updateStat('publications', PUBLICATIONS_DATA, publications => publications.length);
  // A student listed at more than one level is counted once.
  updateStat('students', STUDENTS_DATA, levels => new Set(Object.values(levels).flat()).size);
})();
