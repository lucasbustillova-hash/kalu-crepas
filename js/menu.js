/* Menú digital para clientes: carrito y envío del pedido por WhatsApp o Instagram. */
(() => {
  const $ = (s) => document.getElementById(s);
  const CLAVE_CLIENTE = 'kalu-cliente';

  let negocio = {};
  let productos = [];
  const carrito = {}; // clave (id o id|fruta) -> cantidad
  const frutaElegida = {}; // id -> fruta seleccionada en la tarjeta
  let ubicacion = null; // { lat, lng }

  init();

  async function init() {
    try {
      const datos = await Kalu.cargarMenu();
      negocio = datos.negocio || {};
      productos = datos.productos || [];
    } catch (e) {
      $('menu').innerHTML = '<p class="vacio">No pudimos cargar el menú. Intenta de nuevo en un momento.</p>';
      return;
    }
    Kalu.setMoneda(negocio.moneda);
    pintarEncabezado();
    pintarMenu();
    cargarCliente();
    eventos();
  }

  function pintarEncabezado() {
    document.title = `${negocio.nombre || 'Menú'} · Menú`;
    $('nombre-negocio').textContent = negocio.nombre || '';
    if (negocio.logo !== '') $('logo').src = negocio.logo || 'img/logo.jpg';
    $('eslogan').textContent = negocio.eslogan || '';
    $('horario').textContent = negocio.horario || '';
    const redes = [];
    if (negocio.whatsapp) redes.push(`<a href="https://wa.me/${encodeURIComponent(negocio.whatsapp)}" target="_blank" rel="noopener">WhatsApp</a>`);
    if (negocio.instagram) redes.push(`<a href="https://instagram.com/${encodeURIComponent(negocio.instagram)}" target="_blank" rel="noopener">@${Kalu.escapar(negocio.instagram)}</a>`);
    $('redes').innerHTML = redes.join(' · ');
  }

  function categorias() {
    return [...new Set(productos.map((p) => p.categoria || 'Menú'))];
  }

  function pintarMenu() {
    const cats = categorias();
    $('categorias').innerHTML = cats.map((c, i) =>
      `<button data-cat="${Kalu.escapar(c)}" class="${i === 0 ? 'activa' : ''}">${Kalu.escapar(c)}</button>`).join('');

    $('menu').innerHTML = cats.map((c) => `
      <section id="cat-${slug(c)}">
        <h2 class="seccion-titulo">${Kalu.escapar(c)}</h2>
        <div class="productos">
          ${productos.filter((p) => (p.categoria || 'Menú') === c).map(tarjeta).join('')}
        </div>
      </section>`).join('') || '<p class="vacio">Pronto tendremos el menú disponible.</p>';
  }

  function tarjeta(p) {
    const agotado = p.disponible === false;
    return `
      <article class="tarjeta ${agotado ? 'agotado' : ''}">
        ${p.imagen
    ? `<img class="foto" src="${Kalu.escapar(p.imagen)}" alt="${Kalu.escapar(p.nombre)}" loading="lazy">`
    : `<div class="emoji">${Kalu.escapar(p.emoji || '🥞')}</div>`}
        <div class="info">
          <h3>${Kalu.escapar(p.nombre)}</h3>
          ${p.descripcion ? `<p>${Kalu.escapar(p.descripcion)}</p>` : ''}
          ${p.eligeFruta && frutas().length && !agotado ? `
            <label class="elige-fruta">Fruta:
              <select data-fruta="${Kalu.escapar(p.id)}">
                ${frutas().map((f) => `<option ${f === fruta(p.id) ? 'selected' : ''}>${Kalu.escapar(f)}</option>`).join('')}
              </select>
            </label>` : ''}
          <div class="fila">
            <span class="precio">${Kalu.dinero(p.precio)}</span>
            ${agotado ? '<span class="nota">Agotado</span>' : `
            <div class="contador" data-id="${Kalu.escapar(clave(p))}" data-prod="${Kalu.escapar(p.id)}">
              <button class="menos" data-acc="-" aria-label="Quitar uno">−</button>
              <span>${carrito[clave(p)] || 0}</span>
              <button data-acc="+" aria-label="Agregar uno">+</button>
            </div>`}
          </div>
        </div>
      </article>`;
  }

  const frutas = () => (Array.isArray(negocio.frutas) ? negocio.frutas : []);
  const fruta = (idProd) => frutaElegida[idProd] || frutas()[0] || '';
  const clave = (p) => (p.eligeFruta && frutas().length ? `${p.id}|${fruta(p.id)}` : p.id);

  function slug(s) {
    return String(s).toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-');
  }

  function cambiar(k, delta) {
    carrito[k] = Math.max(0, (carrito[k] || 0) + delta);
    if (!carrito[k]) delete carrito[k];
    document.querySelectorAll(`.contador[data-id="${CSS.escape(k)}"] span`)
      .forEach((s) => { s.textContent = carrito[k] || 0; });
    actualizarBarra();
    if ($('modal').classList.contains('abierto')) pintarResumen();
  }

  function lineas() {
    return Object.entries(carrito).map(([k, cant]) => {
      const [idProd, frutaSel] = k.split('|');
      const p = productos.find((x) => x.id === idProd);
      return p ? { ...p, clave: k, fruta: frutaSel || '', cant, subtotal: p.precio * cant } : null;
    }).filter(Boolean);
  }

  function totales() {
    const items = lineas();
    const subtotal = items.reduce((a, l) => a + l.subtotal, 0);
    const envio = entrega() === 'domicilio' ? Number(negocio.costoEnvio) || 0 : 0;
    return { items, subtotal, envio, total: subtotal + envio, piezas: items.reduce((a, l) => a + l.cant, 0) };
  }

  function actualizarBarra() {
    const t = totales();
    $('barra-carrito').classList.toggle('visible', t.piezas > 0);
    document.body.classList.toggle('con-carrito', t.piezas > 0);
    $('barra-cant').textContent = `${t.piezas} ${t.piezas === 1 ? 'producto' : 'productos'}`;
    $('barra-total').textContent = Kalu.dinero(t.subtotal);
  }

  function pintarResumen() {
    const t = totales();
    if (!t.items.length) {
      $('resumen').innerHTML = '<p class="vacio">Tu pedido está vacío.</p>';
      return;
    }
    $('resumen').innerHTML = t.items.map((l) => `
      <div class="resumen-item">
        <span>${Kalu.escapar(l.nombre)}${l.fruta ? `<br><small class="nota">con ${Kalu.escapar(l.fruta)}</small>` : ''}</span>
        <span class="contador" data-id="${Kalu.escapar(l.clave)}">
          <button class="menos" data-acc="-" aria-label="Quitar uno">−</button>
          <span>${l.cant}</span>
          <button data-acc="+" aria-label="Agregar uno">+</button>
        </span>
        <span>${Kalu.dinero(l.subtotal)}</span>
      </div>`).join('') +
      (t.envio ? `<div class="resumen-item"><span>Envío</span><span>${Kalu.dinero(t.envio)}</span></div>` : '') +
      `<div class="total"><span>Total</span><span>${Kalu.dinero(t.total)}</span></div>`;
  }

  const entrega = () => document.querySelector('input[name="entrega"]:checked').value;

  function mostrarCamposEntrega() {
    $('bloque-domicilio').style.display = entrega() === 'domicilio' ? '' : 'none';
    pintarResumen();
  }

  function mostrarCambio() {
    $('bloque-cambio').style.display = $('f-pago').value === 'Efectivo' ? '' : 'none';
  }

  function pedirUbicacion() {
    if (!navigator.geolocation) {
      Kalu.aviso('Tu navegador no permite compartir ubicación');
      return;
    }
    $('ubicacion-estado').textContent = 'Buscando tu ubicación…';
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        ubicacion = { lat: pos.coords.latitude.toFixed(6), lng: pos.coords.longitude.toFixed(6) };
        $('ubicacion-estado').textContent = '✅ Ubicación lista, se enviará con tu pedido';
      },
      () => {
        ubicacion = null;
        $('ubicacion-estado').textContent = 'No pudimos obtener tu ubicación. Escribe tu dirección y referencias.';
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  function validar() {
    const t = totales();
    if (!t.items.length) return 'Agrega al menos un producto';
    if (!$('f-nombre').value.trim()) return 'Escribe tu nombre';
    if ($('f-telefono').value.replace(/\D/g, '').length < 8) return 'Escribe un teléfono válido';
    if (entrega() === 'domicilio' && !$('f-direccion').value.trim() && !ubicacion) {
      return 'Escribe tu dirección o comparte tu ubicación';
    }
    return null;
  }

  function armarMensaje() {
    const t = totales();
    const v = (id) => $(id).value.trim();
    const l = [];
    l.push(`🥞 *Nuevo pedido · ${negocio.nombre || ''}*`);
    l.push('');
    t.items.forEach((i) => l.push(`• ${i.cant} x ${i.nombre}${i.fruta ? ` (fruta: ${i.fruta})` : ''} — ${Kalu.dinero(i.subtotal)}`));
    if (t.envio) l.push(`• Envío — ${Kalu.dinero(t.envio)}`);
    l.push(`*Total: ${Kalu.dinero(t.total)}*`);
    l.push('');
    l.push(`👤 *Nombre:* ${v('f-nombre')}`);
    l.push(`📞 *Teléfono:* ${v('f-telefono')}`);
    if (entrega() === 'domicilio') {
      l.push('🛵 *Entrega:* A domicilio');
      if (v('f-direccion')) l.push(`🏠 *Dirección:* ${v('f-direccion')}`);
      if (v('f-referencias')) l.push(`🔎 *Referencias:* ${v('f-referencias')}`);
      if (ubicacion) l.push(`📍 *Ubicación:* https://maps.google.com/?q=${ubicacion.lat},${ubicacion.lng}`);
    } else {
      l.push('🏪 *Entrega:* Pasa a recoger');
    }
    l.push(`💳 *Pago:* ${$('f-pago').value}`);
    if ($('f-pago').value === 'Efectivo' && v('f-cambio')) l.push(`💵 *Paga con:* ${Kalu.dinero(v('f-cambio'))}`);
    if (v('f-notas')) l.push(`📝 *Notas:* ${v('f-notas')}`);
    return l.join('\n');
  }

  function guardarCliente() {
    const datos = {
      nombre: $('f-nombre').value, telefono: $('f-telefono').value,
      direccion: $('f-direccion').value, referencias: $('f-referencias').value,
    };
    try { localStorage.setItem(CLAVE_CLIENTE, JSON.stringify(datos)); } catch { /* sin almacenamiento */ }
  }

  function cargarCliente() {
    try {
      const d = JSON.parse(localStorage.getItem(CLAVE_CLIENTE) || '{}');
      $('f-nombre').value = d.nombre || '';
      $('f-telefono').value = d.telefono || '';
      $('f-direccion').value = d.direccion || '';
      $('f-referencias').value = d.referencias || '';
    } catch { /* ignorar */ }
  }

  function enviarWhatsApp() {
    const error = validar();
    if (error) return Kalu.aviso(error);
    if (!negocio.whatsapp) return Kalu.aviso('Este negocio aún no configura su WhatsApp');
    guardarCliente();
    const url = `https://wa.me/${negocio.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(armarMensaje())}`;
    window.open(url, '_blank') || (location.href = url);
  }

  async function enviarInstagram() {
    const error = validar();
    if (error) return Kalu.aviso(error);
    if (!negocio.instagram) return Kalu.aviso('Este negocio aún no configura su Instagram');
    guardarCliente();
    const url = `https://ig.me/m/${encodeURIComponent(negocio.instagram.replace(/^@/, ''))}`;
    const ok = await Kalu.copiar(armarMensaje());
    if (ok) {
      Kalu.aviso('Pedido copiado ✅ Pégalo en el chat de Instagram');
      setTimeout(() => { window.open(url, '_blank') || (location.href = url); }, 900);
    } else {
      Kalu.aviso('No se pudo copiar automáticamente; abre Instagram y escríbenos tu pedido');
      window.open(url, '_blank');
    }
  }

  function eventos() {
    document.addEventListener('click', (e) => {
      const b = e.target.closest('.contador button');
      if (!b) return;
      e.preventDefault();
      cambiar(b.parentElement.dataset.id, b.dataset.acc === '+' ? 1 : -1);
    });

    $('menu').addEventListener('change', (e) => {
      const sel = e.target.closest('select[data-fruta]');
      if (!sel) return;
      const p = productos.find((x) => x.id === sel.dataset.fruta);
      frutaElegida[p.id] = sel.value;
      const cont = sel.closest('.tarjeta').querySelector('.contador');
      cont.dataset.id = clave(p);
      cont.querySelector('span').textContent = carrito[clave(p)] || 0;
    });

    $('categorias').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      document.querySelectorAll('#categorias button').forEach((x) => x.classList.toggle('activa', x === b));
      const sec = $(`cat-${slug(b.dataset.cat)}`);
      if (sec) window.scrollTo({ top: sec.offsetTop - 60, behavior: 'smooth' });
    });

    $('btn-ver-pedido').addEventListener('click', () => {
      pintarResumen();
      $('modal').classList.add('abierto');
    });
    $('btn-cerrar').addEventListener('click', () => $('modal').classList.remove('abierto'));
    $('modal').addEventListener('click', (e) => { if (e.target.id === 'modal') $('modal').classList.remove('abierto'); });

    document.querySelectorAll('input[name="entrega"]').forEach((r) => r.addEventListener('change', mostrarCamposEntrega));
    $('f-pago').addEventListener('change', mostrarCambio);
    $('btn-ubicacion').addEventListener('click', pedirUbicacion);
    $('btn-whatsapp').addEventListener('click', enviarWhatsApp);
    $('btn-instagram').addEventListener('click', enviarInstagram);

    if (!negocio.instagram) $('btn-instagram').style.display = 'none';
    if (!negocio.whatsapp) $('btn-whatsapp').style.display = 'none';
    if (categorias().length < 2) $('categorias').style.display = 'none';
    mostrarCambio();
  }
})();
