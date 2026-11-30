import React from 'react';
import ReactDOM from 'react-dom/client';
import 'bootstrap/dist/css/bootstrap.min.css';
// JS de Bootstrap: lo necesita el boton del menu (navbar-toggler) en celular
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import './styles.css';
import App from './App';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
