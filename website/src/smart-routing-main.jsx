import React from 'react';
import ReactDOM from 'react-dom/client';
import SmartRoutingPage from './components/SmartRoutingPage.jsx';
import './index.css';
import './scratch.css';
import './device-context.css';
import './audit-trail.css';
import './routing.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <SmartRoutingPage />
  </React.StrictMode>,
);
