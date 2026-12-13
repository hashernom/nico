// Fondo Frutiger Aero auténtico: wallpaper 2008 generado a medida para móvil (9:16)
// y desktop (16:9), con burbujas translúcidas flotando suavemente encima.

export function crearFondoAero() {
    const capa = document.createElement('div');
    capa.className = 'aero-fondo';
    capa.setAttribute('aria-hidden', 'true');

    capa.innerHTML = `
      <picture class="aero-wallpaper-pic">
        <source media="(max-width: 767px)" srcset="/img/aero-wallpaper-mobile.webp" type="image/webp">
        <img
          src="/img/aero-wallpaper-desktop.webp"
          alt=""
          class="aero-wallpaper-img"
          decoding="async"
          fetchpriority="high"
        >
      </picture>
      <div class="aero-luz-ambiental"></div>
      <div class="aero-burbujas">
        <span class="burbuja b1"></span>
        <span class="burbuja b2"></span>
        <span class="burbuja b3"></span>
        <span class="burbuja b4"></span>
      </div>
    `;

    return capa;
}
