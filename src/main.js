/**
 * Local entry for the Grids S03 public browser experience.
 * See THIRD_PARTY.md for provenance and reference-assets.json for media hashes.
 * The reference runtime is loaded after its initial DOM and CSS are ready.
 */
import './reference/style.css';
import './style.css';

import './features/features.css';
import './features/lab.css';
import { mountNavigation } from './features/navigation.js';

const compact = matchMedia('(max-width: 1199px), (pointer: coarse)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const galleryUrl = new URL(location.href);
const galleryRequested = galleryUrl.searchParams.get('view') === 'gallery';
galleryUrl.searchParams.set('view', 'gallery');
const startup = document.querySelector('.shift-startup');
const galleryLink = startup.querySelector('a');
galleryLink.href = galleryUrl.href;

// Reload cleanly when the experience changes so WebGL and scroll pins are disposed.
compact.addEventListener('change', () => location.reload());
reduced.addEventListener('change', () => location.reload());

if (galleryRequested || compact.matches || reduced.matches) {
  try {
    const { mountGallery } = await import('./features/gallery.js');
    const gallery = mountGallery();
    mountNavigation({
      ...gallery,
      scrollToChapter(index) {
        if (index < 0) { window.scrollTo(0, 0); document.querySelector('.gallery-header a').focus({ preventScroll: true }); }
        else gallery.scrollToChapter(index);
      },
    });
    startup.remove();
  } catch (error) {
    startup.querySelector('[role="status"]').textContent = 'The gallery couldn’t load.';
    galleryLink.textContent = 'Retry gallery';
    galleryLink.addEventListener('click', event => {
      event.preventDefault();
      location.reload();
    });
    console.error('SHIFT gallery startup failed.', error);
  }
} else {
  // Reload in gallery mode to dispose of any partially initialized animation runtime.
  const openGallery = () => location.replace(galleryUrl.href);
  const startupTimeout = setTimeout(openGallery, 12_000);
  try {
    const runtime = await import('./reference/runtime.js');
    const { prepareDesktop } = await import('./features/desktop.js');
    const navigation = await prepareDesktop(runtime);
    if (document.documentElement.classList.contains('no-gl')) {
      openGallery();
    } else {
      mountNavigation(navigation);
      startup.remove();
    }
  } catch (error) {
    console.warn('SHIFT animation startup failed. Opening the gallery.', error);
    openGallery();
  } finally {
    clearTimeout(startupTimeout);
  }
}
