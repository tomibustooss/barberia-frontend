import React, { useEffect, useState } from 'react';
import BarberCard from '../components/BarberCard';
import { getBarbers } from '../services/barberiaApi';

function BarbersPage() {
  const [barbers, setBarbers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getBarbers()
      .then(setBarbers)
      .catch((loadError) => setError(loadError.message || 'No se pudieron cargar los barberos.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="container py-5">
      <div className="mb-4">
        <span className="section-tag">Equipo profesional</span>
        <h1 className="mb-0">Conoce a nuestros barberos</h1>
      </div>
      {loading && <p role="status">Cargando barberos…</p>}
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {!loading && !error && barbers.length === 0 && <p className="text-muted">No hay barberos disponibles en este momento.</p>}
      <div className="row g-4">
        {barbers.map((barber) => (
          <div className="col-md-6 col-xl-4" key={barber.id}>
            <BarberCard barber={barber} />
          </div>
        ))}
      </div>
    </div>
  );
}

export default BarbersPage;
