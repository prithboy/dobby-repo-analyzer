import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import '../index.css'; // important: root css with Tailwind directives

createRoot(document.getElementById('root')).render(<App />);
