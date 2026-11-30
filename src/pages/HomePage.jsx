import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ServiceCard from '../components/ServiceCard';
import BarberCard from '../components/BarberCard';
import { getBarbers, getBranches, getServices } from '../services/barberiaApi';

function HomePage() {
  const [services, setServices] = useState([]);
  const [barbers, setBarbers] = useState([]);
  const [branches, setBranches] = useState([]);
  const [serviceCount, setServiceCount] = useState(null);
  const [barberCount, setBarberCount] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getServices(), getBarbers(), getBranches()])
      .then(([serviceList, barberList, branchList]) => {
        setServiceCount(serviceList.length);
        setBarberCount(barberList.length);
        setServices(serviceList.slice(0, 3));
        setBarbers(barberList.slice(0, 3));
        setBranches(branchList);
      })
      .catch((loadError) => setError(loadError.message || 'No se pudo cargar la información de la barbería.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <section className="hero-section">
        <div className="container py-5">
          <div className="row align-items-center g-5">
            <div className="col-lg-6">
              <span className="badge text-bg-light text-dark fw-semibold mb-3">Barbería & estilo</span>
              <h1 className="display-4 fw-bold mb-3">Tu mejor look empieza con un corte pensado para ti.</h1>
              <p className="lead text-light-emphasis mb-4">
                Servicios premium, barberos expertos y una experiencia de agendamiento moderna para cada cliente.
              </p>
              <div className="d-flex flex-wrap gap-3">
                <Link to="/agendamiento" className="btn btn-warning btn-lg">Reservar cita</Link>
                <Link to="/servicios" className="btn btn-outline-dark btn-lg">Ver servicios</Link>
              </div>
            </div>
            <div className="col-lg-6">
              <div className="hero-visual shadow-lg">
                <img src="https://images.unsplash.com/photo-1517832606299-7ae9b720a186?auto=format&fit=crop&w=1200&q=80" alt="Barbero trabajando" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container py-5">
        <div className="row g-4 text-center">
          <div className="col-md-4">
            <div className="stat-box">
              <div className="stat-box__number">{loading || error ? '—' : serviceCount}</div>
              <div className="stat-box__label">Servicios disponibles</div>
            </div>
          </div>
          <div className="col-md-4">
            <div className="stat-box">
              <div className="stat-box__number">{loading || error ? '—' : barberCount}</div>
              <div className="stat-box__label">Barberos disponibles</div>
            </div>
          </div>
          <div className="col-md-4">
            <div className="stat-box">
              <div className="stat-box__number">{loading || error ? '—' : branches.length}</div>
              <div className="stat-box__label">Sucursales disponibles</div>
            </div>
          </div>
        </div>
      </section>

      <section className="container py-4">
        <div className="section-heading d-flex justify-content-between align-items-center mb-4">
          <div>
            <span className="section-tag">Servicios destacados</span>
            <h2 className="mb-0">Atención con estilo</h2>
          </div>
          <Link to="/servicios" className="btn btn-link text-dark fw-semibold">Ver todo</Link>
        </div>
        {error && <div className="alert alert-danger" role="alert">{error}</div>}
        {!loading && !error && services.length === 0 && <p className="text-muted">No hay servicios disponibles en este momento.</p>}
        <div className="row g-4">
          {services.map((service) => (
            <div className="col-md-6 col-xl-4" key={service.id}>
              <ServiceCard service={service} />
            </div>
          ))}
        </div>
      </section>

      <section className="container py-4">
        <div className="section-heading d-flex justify-content-between align-items-center mb-4">
          <div>
            <span className="section-tag">Equipo</span>
            <h2 className="mb-0">Nuestros barberos</h2>
          </div>
          <Link to="/barberos" className="btn btn-link text-dark fw-semibold">Conocer más</Link>
        </div>
        {!loading && !error && barbers.length === 0 && <p className="text-muted">No hay barberos disponibles en este momento.</p>}
        <div className="row g-4">
          {barbers.map((barber) => (
            <div className="col-md-6 col-xl-4" key={barber.id}>
              <BarberCard barber={barber} />
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

export default HomePage;
