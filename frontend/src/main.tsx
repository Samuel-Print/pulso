import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

// Fonts, bundled locally with Fontsource (no request to Google Fonts at runtime).
// Bricolage Grotesque (variable): the "font-display" font, used for the logo and headings
import '@fontsource-variable/bricolage-grotesque';
// Instrument Sans (variable): the "font-sans" font, used for the body text of the whole app
import '@fontsource-variable/instrument-sans';
// DM Mono (regular weight): the "font-mono" font, used for small uppercase labels
import '@fontsource/dm-mono';
// Italic styles. They are separate imports because a font only ships the styles you import:
// without them the browser would fake the italic by slanting the regular font
import '@fontsource/dm-mono/400-italic.css';
import '@fontsource-variable/instrument-sans/wght-italic.css';

// Global styles: Tailwind, design tokens and animations. Imported after the fonts
import './index.css';
import App from './App';

// Mounts the app inside the <div id="root"> of index.html.
// The "!" tells TypeScript that the element exists, because it is always present in index.html
createRoot(document.getElementById('root')!).render(
  // StrictMode runs extra checks in development (it does not affect production)
  <StrictMode>
    {/* BrowserRouter enables routing for the whole app: Link, NavLink, Routes and useNavigate
        only work inside it, so it must wrap <App /> */}
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);