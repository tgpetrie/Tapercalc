import React from 'react'
import ReactDOM from 'react-dom/client'
import CompassApp from './compass/CompassApp.jsx'

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}compass-sw.js`).catch(error => {
    console.warn('Compass could not install its offline app shell.', error);
  });
}

ReactDOM.createRoot(document.getElementById('app')).render(
  <React.StrictMode>
    <CompassApp />
  </React.StrictMode>,
)
