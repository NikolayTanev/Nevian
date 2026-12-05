import React from 'react';
import ReactDOM from 'react-dom/client';
import AuditTrailPage from './components/AuditTrailPage.jsx';
import './index.css';
import './scratch.css';
import './device-context.css';
import './audit-trail.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuditTrailPage />
  </React.StrictMode>,
);
