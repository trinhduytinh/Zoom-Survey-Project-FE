import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.scss';

ReactDOM.createRoot(document.getElementById('root')).render(
  // Tắt StrictMode để tránh Zoom SDK bị duplicate join
  // <React.StrictMode>
    <App />
  // </React.StrictMode>
);

