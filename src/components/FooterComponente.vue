<template>
  <footer class="app-footer" role="contentinfo">
    <div class="footer-top">
      <div class="footer-top-inner">
        <p class="footer-top-line">
          <strong>Proyecto de Tesis</strong> - Facultad de Ingeniería y Ciencias Aplicadas - Facultad de Ingeniería Química - Universidad Central del Ecuador
        </p>

        <p class="footer-top-line encuesta">
          Encuesta:
          <a
            href="https://docs.google.com/forms/d/e/1FAIpQLSe8hMkhmgnTweKoN8l9AzRnke0iQ1li81ZRXKxdJ2aV7tviSw/viewform?usp=publish-editor"
            target="_blank"
            rel="noopener noreferrer"
          >
            Completar formulario
          </a>
        </p>
      </div>
    </div>

    <div class="footer-bottom">
      <div class="footer-bottom-inner">
        <p class="footer-bottom-line">
          Desarrollado por Jhonatan Altamirano | Todos los Derechos Reservados {{ year }} ©
        </p>
        <p class="footer-bottom-line">
          Tutor: PhD. Giovanni Moncayo
        </p>
      </div>
    </div>
  </footer>
</template>

<script>
export default {
  name: "FooterComponente",
  computed: {
    year() {
      return new Date().getFullYear();
    },
  },
};
</script>

<style scoped>
.app-footer {
  width: 100%;
  margin-top: 28px;
}

/* Franja superior */
.footer-top {
  background: #f8fafc;
  border-top: 1px solid rgba(148, 163, 184, 0.25);
  border-bottom: 1px solid rgba(148, 163, 184, 0.18);
  padding: 14px 0 12px;
}

.footer-top-inner {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 24px;
  text-align: center;
}

.footer-top-line {
  margin: 4px 0;
  font-size: 0.95rem;
  line-height: 1.5;
  color: #64748b;
  font-weight: 500;
}

.footer-top-line strong {
  color: #475569;
  font-weight: 700;
}

/* Estilo link encuesta */
.encuesta a {
  color: #0284c7;
  font-weight: 700;
  text-decoration: none;
  margin-left: 6px;
}

.encuesta a:hover {
  text-decoration: underline;
  color: #0369a1;
}

/* Franja inferior */
.footer-bottom {
  background: #071a57;
  padding: 12px 0 10px;
}

.footer-bottom-inner {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 24px;
  text-align: center;
}

.footer-bottom-line {
  margin: 2px 0;
  font-size: 0.95rem;
  line-height: 1.35;
  color: #ffffff;
  font-weight: 500;
}

/* Responsive */
@media (max-width: 768px) {
  .footer-top-line,
  .footer-bottom-line {
    font-size: 0.88rem;
  }

  .footer-top,
  .footer-bottom {
    padding-left: 10px;
    padding-right: 10px;
  }
}

@media (max-width: 520px) {
  .footer-top-line,
  .footer-bottom-line {
    font-size: 0.82rem;
    line-height: 1.45;
  }
}
</style>