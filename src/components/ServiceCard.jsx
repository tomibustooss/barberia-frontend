import React from 'react';
import { useNavigate } from 'react-router-dom';

function ServiceCard({ service, onSelect }) {
  const navigate = useNavigate();

  const handleSelect = () => {
    if (onSelect) {
      onSelect(service);
      return;
    }
    navigate(`/agendamiento?servicioId=${encodeURIComponent(service.id)}`);
  };

  return (
    <article className="card h-100 border-0 shadow-sm service-card">
      {service.imagen
        ? <img src={service.imagen} alt={service.nombre} className="card-img-top service-card__image" />
        : <div className="service-card__image service-card__placeholder" role="img" aria-label={service.nombre} />}
      <div className="card-body d-flex flex-column">
        <div className="d-flex justify-content-between align-items-center mb-2">
          {service.categoria && <span className="badge text-bg-warning rounded-pill">{service.categoria}</span>}
          {service.popular && <span className="small text-success fw-semibold">Popular</span>}
        </div>
        <h3 className="h5 mb-2">{service.nombre}</h3>
        <p className="text-muted flex-grow-1">{service.descripcion}</p>
        <div className="d-flex justify-content-between align-items-center">
          <strong className="text-dark">${Number(service.precio || 0).toLocaleString('es-CL')}</strong>
          <span className="small text-secondary">{service.duracionMinutos} min</span>
        </div>
        <button className="btn btn-dark mt-3" type="button" onClick={handleSelect}>
          Agendar
        </button>
      </div>
    </article>
  );
}

export default ServiceCard;
