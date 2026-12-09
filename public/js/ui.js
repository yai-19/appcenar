// Comportamientos puramente visuales del cliente (no altera validaciones ni lógica del servidor)
document.addEventListener('DOMContentLoaded', () => {
  // 1. Resaltar enlace activo en la barra de navegación
  const currentPath = window.location.pathname;
  document.querySelectorAll('.navbar-firmament .nav-link').forEach((link) => {
    const href = link.getAttribute('href');
    if (!href) return;
    if (currentPath === href || (href !== '/' && currentPath.startsWith(href + '/'))) {
      link.classList.add('active');
    }
  });

  // 2. Habilitar/deshabilitar visualmente el botón "Pedir" según selección de dirección en checkout
  const confirmForm = document.getElementById('confirm-form');
  const orderBtn = document.getElementById('checkout-submit-btn');
  if (confirmForm && orderBtn) {
    const syncOrderButton = () => {
      const checked = confirmForm.querySelector('input[name="addressId"]:checked');
      orderBtn.disabled = !checked;
    };
    syncOrderButton();
    confirmForm.addEventListener('change', syncOrderButton);
  }

  // 3. Vista previa visual para inputs de imagen (foto de perfil, logo, producto, icono)
  document.querySelectorAll('input[type="file"][accept*="image"]').forEach((input) => {
    input.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      const previewId = input.getAttribute('data-preview-target');
      if (!file || !previewId) return;
      const img = document.getElementById(previewId);
      if (!img) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        img.src = ev.target.result;
        img.classList.remove('d-none');
      };
      reader.readAsDataURL(file);
    });
  });
});
