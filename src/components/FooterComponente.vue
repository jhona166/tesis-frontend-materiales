<template>
  <footer class="app-footer" role="contentinfo">
    <div class="footer-inner">
      <p class="footer-text">
        © {{ year }} Librería Digital de Ingeniería en Materiales · UCE
      </p>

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
.app-footer{
  width: 100%;
  margin-top: 28px;
  padding: 16px 0;
  border-top: 1px solid rgba(148, 163, 184, 0.35);
  background: rgba(255, 255, 255, 0.75);
  backdrop-filter: blur(6px);
}

.footer-inner{
  max-width: var(--content-max, 1200px);
  margin: 0 auto;
  padding: 0 var(--gutter, 24px);

  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.footer-text{
  margin: 0;
  font-size: 0.9rem;
  color: #475569;
  font-weight: 600;
}

.footer-links{
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 0.9rem;
}

.footer-links a{
  color: #1d4ed8;
  text-decoration: none;
  font-weight: 700;
}

.footer-links a:hover{
  text-decoration: underline;
}

.sep{
  color: #94a3b8;
}

/* Responsive */
@media (max-width: 520px){
  .footer-inner{
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>