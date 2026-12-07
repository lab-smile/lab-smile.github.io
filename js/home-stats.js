/**
 * Keeps the homepage headline stats in sync with the shared content data.
 */
(function () {
  'use strict';

  const PUBLICATIONS_DATA = 'data/publications.json';

  function animatePublicationCount(count) {
    const elements = document.querySelectorAll('[data-stat="publications"]');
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

  async function updateHomepageStats() {
    const publicationsStat = document.querySelector('[data-stat="publications"]');
    if (!publicationsStat) return;

    try {
      const publicationsResponse = await fetch(PUBLICATIONS_DATA, { cache: 'no-store' });
      if (!publicationsResponse.ok) throw new Error('Publication data could not be loaded');
      const publications = await publicationsResponse.json();

      if (Array.isArray(publications)) animatePublicationCount(publications.length);
    } catch (error) {
      // Keep the server-rendered fallback values if the data files are unavailable.
      console.warn('Could not update homepage stats:', error);
    }
  }

  updateHomepageStats();
})();
