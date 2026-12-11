/* Menú digital para clientes: carrito con crepas personalizables y envío del pedido por WhatsApp o Instagram. */
(() => {
  const $ = (s) => document.getElementById(s);
  const esc = Kalu.escapar;
  const din = Kalu.dinero;
  const CLAVE_CLIENTE = 'kalu-cliente';
  const MAX_PORCIONES = 3;

  let negocio = {};
  let productos = [];
  let opciones = []; // catálogo de rellenos y toppings
  let carrito = []; // [{ clave, prod, fruta, relleno:{id:n}, toppings:{id:n}, nota, cant }]
  let ubicacion = null; // { lat, lng }
  let editando = null; // configuración abierta en la ventana de personalizar

  init();

  async function init() {
    try {
      const datos = await Kalu.cargarMenu();
      negocio = datos.negocio || {};
      productos = datos.productos || [];
      opciones = datos.personalizacion || [];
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

  /* ---------------- Utilidades de datos ---------------- */

  const prod = (id) => productos.find((p) => p.id === id);
  const opcion = (id) => opciones.find((o) => o.id === id);
  const frutas = () => (Array.isArray(negocio.frutas) ? negocio.frutas : []);
  const usaFruta = (p) => p.eligeFruta && frutas().length > 0;
  const personalizable = (p) => opciones.length > 0 && ((p.relleno || []).length || (p.toppings || []).length);

  const SECCIONES = [
    { clave: 'relleno', titulo: 'Relleno', filtro: (o) => o.relleno },
    { clave: 'toppings', titulo: 'Toppings', filtro: (o) => o.topping },
  ];

  function base(p, seccion) {
    const r = {};
    (p[seccion] || []).forEach((id) => { if (opcion(id)) r[id] = 1; });
    return r;
  }

  function configInicial(p) {
    return {
      prod: p.id,
      fruta: usaFruta(p) ? frutas()[0] : '',
      relleno: base(p, 'relleno'),
      toppings: base(p, 'toppings'),
      nota: '',
      cant: 1,
    };
  }

  function claveDe(c) {
    const orden = (o) => Object.keys(o).sort().filter((k) => o[k] > 0).map((k) => `${k}:${o[k]}`).join(',');
    return [c.prod, c.fruta, orden(c.relleno), orden(c.toppings), c.nota.trim()].join('|');
  }

  /* Cambiar un ingrediente por otro es gratis; las porciones adicionales se cobran.
   * Si se quita algo y se agrega otra cosa, las porciones más baratas que agregó salen gratis. */
  function cambiosSeccion(p, c, seccion) {
    const def = base(p, seccion);
    const sel = c[seccion];
    const ids = [...new Set([...Object.keys(def), ...Object.keys(sel)])];
    const quitados = [];
    const agregados = []; // ingredientes que no venían
    const extras = []; // más porciones de algo que ya venía
    const unidades = []; // precio de cada porción adicional
    let removidas = 0;
    ids.forEach((id) => {
      const o = opcion(id);
      if (!o) return;
      const d = def[id] || 0;
      const q = sel[id] || 0;
      if (q < d) { removidas += d - q; if (q === 0) quitados.push(o.nombre); }
      if (q > d) {
        for (let i = 0; i < q - d; i++) unidades.push(Number(o.precio) || 0);
        if (d === 0) agregados.push(q > 1 ? `${o.nombre} x${q}` : o.nombre);
        else extras.push(q - d > 1 ? `${o.nombre} x${q - d}` : o.nombre);
      }
    });
    unidades.sort((a, b) => a - b);
    const cargo = unidades.slice(Math.min(removidas, unidades.length)).reduce((a, b) => a + b, 0);
    return { quitados, agregados, extras, cargo };
  }

  function detalle(c) {
    const p = prod(c.prod);
    const res = { lineas: [], cargo: 0 };
    if (!p) return res;
    if (c.fruta) res.lineas.push(`Fruta: ${c.fruta}`);
    SECCIONES.forEach((s) => {
      const r = cambiosSeccion(p, c, s.clave);
      res.cargo += r.cargo;
      const partes = [
        ...r.quitados.map((n) => `sin ${n}`),
        ...r.agregados.map((n) => `con ${n}`),
        ...r.extras.map((n) => `extra ${n}`),
      ];
      if (partes.length) res.lineas.push(`${s.titulo}: ${partes.join(', ')}`);
    });
    if (c.nota.trim()) res.lineas.push(`Nota: ${c.nota.trim()}`);
    return res;
  }

  const precioUnitario = (c) => (Number(prod(c.prod)?.precio) || 0) + detalle(c).cargo;

  /* ---------------- Menú ---------------- */

  function pintarEncabezado() {
    document.title = `${negocio.nombre || 'Menú'} · Menú`;
    $('nombre-negocio').textContent = negocio.nombre || '';
    if (negocio.logo !== '') $('logo').src = negocio.logo || 'img/logo.jpg';
    $('eslogan').textContent = negocio.eslogan || '';
    $('horario').textContent = negocio.horario || '';
    const redes = [];
    if (negocio.whatsapp) redes.push(`<a href="https://wa.me/${encodeURIComponent(negocio.whatsapp)}" target="_blank" rel="noopener">WhatsApp</a>`);
    if (negocio.instagram) redes.push(`<a href="https://instagram.com/${encodeURIComponent(negocio.instagram)}" target="_blank" rel="noopener">@${esc(negocio.instagram)}</a>`);
    $('redes').innerHTML = redes.join(' · ');
  }

  const categorias = () => [...new Set(productos.map((p) => p.categoria || 'Menú'))];

  function slug(s) {
    return String(s).toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-');
  }

  function pintarMenu() {
    const cats = categorias();
    $('categorias').innerHTML = cats.map((c, i) =>
      `<button data-cat="${esc(c)}" class="${i === 0 ? 'activa' : ''}">${esc(c)}</button>`).join('');

    $('menu').innerHTML = cats.map((c) => `
      <section id="cat-${slug(c)}">
        <h2 class="seccion-titulo">${esc(c)}</h2>
        <div class="productos">
          ${productos.filter((p) => (p.categoria || 'Menú') === c).map(tarjeta).join('')}
        </div>
      </section>`).join('') || '<p class="vacio">Pronto tendremos el menú disponible.</p>';
  }

  function enPedido(idProd) {
    return carrito.filter((l) => l.prod === idProd).reduce((a, l) => a + l.cant, 0);
  }

  function tarjeta(p) {
    const agotado = p.disponible === false;
    const n = enPedido(p.id);
    return `
      <article class="tarjeta ${agotado ? 'agotado' : ''}" data-prod="${esc(p.id)}">
        ${p.imagen
    ? `<img class="foto" src="${esc(p.imagen)}" alt="${esc(p.nombre)}" loading="lazy">`
    : `<div class="emoji">${esc(p.emoji || '🥞')}</div>`}
        <div class="info">
          <h3>${esc(p.nombre)}</h3>
          ${p.descripcion ? `<p>${esc(p.descripcion)}</p>` : ''}
          <div class="fila">
            <span class="precio">${din(p.precio)}</span>
            ${agotado ? '<span class="nota">Agotado</span>' : `<span class="en-pedido" ${n ? '' : 'hidden'}>${n} en tu pedido</span>`}
          </div>
          ${agotado ? '' : `
          <div class="acciones-tarjeta">
            ${personalizable(p) || usaFruta(p) ? `<button class="btn sec mini" data-personalizar="${esc(p.id)}">✏️ ${personalizable(p) ? 'Personalizar' : 'Elegir fruta'}</button>` : ''}
            <button class="btn mini" data-agregar="${esc(p.id)}">+ Agregar</button>
          </div>`}
        </div>
      </article>`;
  }

  function refrescarTarjeta(idProd) {
    const el = document.querySelector(`.tarjeta[data-prod="${CSS.escape(idProd)}"] .en-pedido`);
    if (!el) return;
    const n = enPedido(idProd);
    el.textContent = `${n} en tu pedido`;
    el.hidden = !n;
  }

  /* ---------------- Carrito ---------------- */

  function agregar(c) {
    const limpio = { ...c, relleno: { ...c.relleno }, toppings: { ...c.toppings }, nota: c.nota || '' };
    limpio.clave = claveDe(limpio);
    const existente = carrito.find((l) => l.clave === limpio.clave);
    if (existente) existente.cant += limpio.cant;
    else carrito.push(limpio);
    refrescarTarjeta(c.prod);
    actualizarBarra();
    Kalu.aviso(`Agregado: ${prod(c.prod).nombre}`);
  }

  function cambiarCantidad(clave, delta) {
    const l = carrito.find((x) => x.clave === clave);
    if (!l) return;
    l.cant += delta;
    if (l.cant <= 0) carrito = carrito.filter((x) => x !== l);
    refrescarTarjeta(l.prod);
    actualizarBarra();
    pintarResumen();
  }

  function totales() {
    const items = carrito.map((l) => {
      const unit = precioUnitario(l);
      return { ...l, p: prod(l.prod), unit, subtotal: unit * l.cant, det: detalle(l) };
    }).filter((l) => l.p);
    const subtotal = items.reduce((a, l) => a + l.subtotal, 0);
    const envio = entrega() === 'domicilio' ? Number(negocio.costoEnvio) || 0 : 0;
    return { items, subtotal, envio, total: subtotal + envio, piezas: items.reduce((a, l) => a + l.cant, 0) };
  }

  function actualizarBarra() {
    const t = totales();
    $('barra-carrito').classList.toggle('visible', t.piezas > 0);
    document.body.classList.toggle('con-carrito', t.piezas > 0);
    $('barra-cant').textContent = `${t.piezas} ${t.piezas === 1 ? 'producto' : 'productos'}`;
    $('barra-total').textContent = din(t.subtotal);
  }

  function pintarResumen() {
    const t = totales();
    if (!t.items.length) {
      $('resumen').innerHTML = '<p class="vacio">Tu pedido está vacío.</p>';
      return;
    }
    $('resumen').innerHTML = t.items.map((l) => `
      <div class="resumen-item">
        <span>
          <b>${esc(l.p.nombre)}</b>
          ${l.det.lineas.map((x) => `<br><small class="nota">${esc(x)}</small>`).join('')}
          ${l.det.cargo ? `<br><small class="nota">Extras: +${din(l.det.cargo)} c/u</small>` : ''}
        </span>
        <span class="contador" data-clave="${esc(l.clave)}">
          <button class="menos" data-acc="-" aria-label="Quitar uno">−</button>
          <span>${l.cant}</span>
          <button data-acc="+" aria-label="Agregar uno">+</button>
        </span>
        <span>${din(l.subtotal)}</span>
      </div>`).join('') +
      (t.envio ? `<div class="resumen-item"><span>Envío</span><span>${din(t.envio)}</span></div>` : '') +
      `<div class="total"><span>Total</span><span>${din(t.total)}</span></div>`;
  }

  /* ---------------- Personalizar ---------------- */

  function abrirPersonalizar(idProd) {
    const p = prod(idProd);
    editando = configInicial(p);
    $('pers-titulo').textContent = p.nombre;
    $('pers-desc').textContent = p.descripcion || '';
    $('pers-foto').src = p.imagen || '';
    $('pers-foto').hidden = !p.imagen;
    $('pers-nota').value = '';
    pintarPersonalizar();
    $('modal-pers').classList.add('abierto');
  }

  function pintarPersonalizar() {
    const p = prod(editando.prod);
    const c = editando;
    let html = '';
    if (usaFruta(p)) {
      html += `
        <h3 class="pers-seccion">Fruta</h3>
        <div class="opciones">
          ${frutas().map((f) => `<label><input type="radio" name="pers-fruta" value="${esc(f)}" ${f === c.fruta ? 'checked' : ''}><span>${esc(f)}</span></label>`).join('')}
        </div>`;
    }
    SECCIONES.forEach((s) => {
      const lista = opciones.filter(s.filtro);
      if (!lista.length) return;
      const def = base(p, s.clave);
      const incluidos = lista.filter((o) => def[o.id]);
      const otros = lista.filter((o) => !def[o.id]);
      html += `<h3 class="pers-seccion">${s.titulo}</h3>
        <p class="nota">${incluidos.length ? `Incluye: ${incluidos.map((o) => esc(o.nombre)).join(', ')}. ` : ''}Puedes cambiarlos por otros sin costo o pedir porción extra.</p>
        <div class="pers-lista">
          ${[...incluidos, ...otros].map((o) => {
            const q = c[s.clave][o.id] || 0;
            const d = def[o.id] || 0;
            const estado = q > d ? (d ? `+${q - d} extra` : 'agregado') : q < d ? 'sin' : (d ? 'incluido' : '');
            return `
            <div class="pers-op ${q ? 'activo' : ''}">
              <span class="pers-nombre">${esc(o.nombre)}
                <small>${estado ? `<span class="etq-${estado === 'sin' ? 'sin' : estado === 'incluido' ? 'inc' : 'mas'}">${estado}</span>` : ''} extra +${din(o.precio)}</small>
              </span>
              <span class="contador" data-pers="${esc(s.clave)}" data-op="${esc(o.id)}">
                <button class="menos" data-acc="-" aria-label="Menos ${esc(o.nombre)}" ${q ? '' : 'disabled'}>−</button>
                <span>${q}</span>
                <button data-acc="+" aria-label="Más ${esc(o.nombre)}" ${q >= MAX_PORCIONES ? 'disabled' : ''}>+</button>
              </span>
            </div>`;
          }).join('')}
        </div>`;
    });
    $('pers-cuerpo').innerHTML = html;
    $('pers-cant').textContent = c.cant;
    const d = detalle(c);
    $('pers-resumen').innerHTML = d.lineas.filter((x) => !x.startsWith('Nota:')).map((x) => `<div>• ${esc(x)}</div>`).join('') || '<div class="nota">Tal como viene en el menú.</div>';
    $('pers-agregar').textContent = `Agregar al pedido · ${din(precioUnitario(c) * c.cant)}`;
  }

  /* ---------------- Datos del cliente y envío ---------------- */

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
    t.items.forEach((i) => {
      l.push(`• ${i.cant} x *${i.p.nombre}* — ${din(i.subtotal)}`);
      i.det.lineas.forEach((x) => l.push(`   ↳ ${x}`));
      if (i.det.cargo) l.push(`   ↳ Extras: +${din(i.det.cargo)} c/u`);
    });
    if (t.envio) l.push(`• Envío — ${din(t.envio)}`);
    l.push(`*Total: ${din(t.total)}*`);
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
    if ($('f-pago').value === 'Efectivo' && v('f-cambio')) l.push(`💵 *Paga con:* ${din(v('f-cambio'))}`);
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

  /* ---------------- Eventos ---------------- */

  function cerrar(id) { $(id).classList.remove('abierto'); }

  function eventos() {
    $('menu').addEventListener('click', (e) => {
      const ag = e.target.closest('[data-agregar]');
      if (ag) return agregar(configInicial(prod(ag.dataset.agregar)));
      const pe = e.target.closest('[data-personalizar]');
      if (pe) abrirPersonalizar(pe.dataset.personalizar);
    });

    $('resumen').addEventListener('click', (e) => {
      const b = e.target.closest('.contador button');
      if (b) cambiarCantidad(b.parentElement.dataset.clave, b.dataset.acc === '+' ? 1 : -1);
    });

    $('pers-cuerpo').addEventListener('click', (e) => {
      const b = e.target.closest('.contador button');
      if (!b) return;
      const { pers, op } = b.parentElement.dataset;
      const sel = editando[pers];
      sel[op] = Math.min(MAX_PORCIONES, Math.max(0, (sel[op] || 0) + (b.dataset.acc === '+' ? 1 : -1)));
      if (!sel[op]) delete sel[op];
      pintarPersonalizar();
    });
    $('pers-cuerpo').addEventListener('change', (e) => {
      if (e.target.name === 'pers-fruta') { editando.fruta = e.target.value; pintarPersonalizar(); }
    });
    $('pers-menos').addEventListener('click', () => { editando.cant = Math.max(1, editando.cant - 1); pintarPersonalizar(); });
    $('pers-mas').addEventListener('click', () => { editando.cant = Math.min(20, editando.cant + 1); pintarPersonalizar(); });
    $('pers-nota').addEventListener('input', (e) => { editando.nota = e.target.value; });
    $('pers-restablecer').addEventListener('click', () => {
      const cant = editando.cant;
      editando = { ...configInicial(prod(editando.prod)), cant, nota: $('pers-nota').value };
      pintarPersonalizar();
    });
    $('pers-agregar').addEventListener('click', () => {
      agregar(editando);
      cerrar('modal-pers');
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
    document.querySelectorAll('[data-cerrar]').forEach((b) => b.addEventListener('click', () => cerrar(b.dataset.cerrar)));
    ['modal', 'modal-pers'].forEach((id) => $(id).addEventListener('click', (e) => { if (e.target.id === id) cerrar(id); }));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { cerrar('modal-pers'); cerrar('modal'); } });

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
