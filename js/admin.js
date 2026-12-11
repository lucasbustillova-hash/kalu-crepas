/* Panel de administración: costos por crepa, ventas diarias y reportes de ganancia.
 * Todo se guarda en localStorage de este dispositivo. */
(() => {
  const $ = (s) => document.getElementById(s);
  const esc = Kalu.escapar;
  const din = Kalu.dinero;
  const CLAVE = 'kalu-admin-v7';
  const CLAVES_ANTERIORES = ['kalu-admin-v6', 'kalu-admin-v5', 'kalu-admin-v4', 'kalu-admin-v3', 'kalu-admin-v2', 'kalu-admin-v1'];
  const UNIDADES = { g: 'g', ml: 'ml', pz: 'pz' };

  let estado;

  /* ---------------- Datos ---------------- */

  function guardar() {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(estado));
    } catch (e) {
      Kalu.aviso('⚠️ No se pudo guardar: ' + e.message);
    }
  }

  function leer() {
    try { return JSON.parse(localStorage.getItem(CLAVE)); } catch { return null; }
  }

  async function estadoInicial() {
    let menu = { negocio: {}, productos: [] };
    try { menu = await Kalu.cargarMenu(); } catch { /* sin menú publicado */ }
    const ingredientes = ingredientesEjemplo();
    const porNombre = Object.fromEntries(ingredientes.map((i) => [i.nombre, i.id]));
    const r = (pares) => pares.map(([n, cant]) => ({ ing: porNombre[n], cant })).filter((x) => x.ing);
    // Cantidades aproximadas por 1 crepa: ajústalas a como las preparan.
    const vainilla = [['Harina multiuso', 35], ['Leche', 70], ['Huevo', 0.4], ['Azúcar', 5], ['Margarina Mazola', 5], ['Vainilla clara', 1]];
    const chocolate = [['Harina multiuso', 32], ['Leche', 65], ['Huevo', 0.4], ['Azúcar', 3], ['Margarina Mazola', 5], ['Chocolate en polvo Choco Panda', 8]];
    const empaque = [['Bandeja', 1], ['Tenedor', 1]];
    const frutaElegida = [['Fresa', 50]];
    const frutaMixta = [['Fresa', 30], ['Banano', 40]];
    const recetas = {
      chelita: [...vainilla, ['Leche condensada', 30], ...frutaElegida, ['Leche condensada', 15], ['Mini marshmallows', 10], ...empaque],
      morenita: [...chocolate, ['Nutella', 30], ...frutaElegida, ["Hershey's syrup", 15], ['Leche condensada', 15], ['Mini marshmallows', 10], ...empaque],
      caramelito: [...vainilla, ['Nutella', 30], ...frutaElegida, ['Leche condensada', 15], ['Dulce de leche (caramelo)', 15], ...empaque],
      ohlala: [...vainilla, ['Nutella', 30], ...frutaElegida, ["Hershey's syrup", 15], ['Oreo', 15], ["M&M's", 15], ...empaque],
      blackwhite: [...chocolate, ['Leche condensada', 30], ['Oreo', 15], ['Leche condensada', 15], ['Oreo', 10], ...empaque],
      almendrita: [...vainilla, ['Nutella', 30], ...frutaMixta, ['Dulce de leche (caramelo)', 15], ['Leche condensada', 15], ['Almendras fileteadas', 8], ...empaque],
      laloca: [...vainilla, ['Nutella', 30], ...frutaMixta, ['Leche condensada', 15], ["Hershey's syrup", 15], ['Oreo', 10], ['Mini marshmallows', 8], ["M&M's", 10], ...empaque],
      tradicional: [...vainilla, ['Nutella', 30], ...frutaMixta, ["Hershey's syrup", 15], ['Mini marshmallows', 10], ...empaque],
    };
    return {
      version: 2,
      negocio: { margenObjetivo: 65, ...menu.negocio },
      ingredientes,
      productos: (menu.productos || []).map((p) => ({ ...p, receta: r(recetas[p.id] || []) })),
      ventas: {},
      ultimoRespaldo: null,
    };
  }

  function ingredientesEjemplo() {
    // Precios de superselectos.com (consultados el 11 de diciembre de 2026). Los "ESTIMADO" no aparecieron en la tienda en línea.
    const SS = 'Súper Selectos: ';
    return [
      ['Harina multiuso', 2000, 'g', 5.95, SS + 'Harina Flora Todo Uso 2000 g'],
      ['Leche', 1000, 'ml', 1.80, SS + 'Leche UHT Salud Entera 1000 mL'],
      ['Huevo', 30, 'pz', 6.05, SS + 'Huevo Selectos Grande Rojo 30 un'],
      ['Vainilla clara', 200, 'ml', 1.00, SS + 'Esencia De La Familia Vainilla Blanca 200 g'],
      ['Chocolate en polvo Choco Panda', 400, 'g', 2.45, SS + 'Chocolate Bote 400 g Choco Panda, en polvo (para la tortilla de chocolate)'],
      ['Margarina Mazola', 400, 'g', 1.70, SS + 'Margarina Mazola En Barra 400 g'],
      ['Azúcar', 1000, 'g', 1.05, SS + 'Azúcar Blanca Del Cañal 1000 g'],
      ['Nutella', 650, 'g', 12.45, SS + 'Nutella 650 g (también 350 g a $7.15)'],
      ['Leche condensada', 395, 'g', 2.15, SS + 'La Lechera lata 395 g (oferta, precio normal $2.55)'],
      ['Dulce de leche (caramelo)', 325, 'g', 3.15, SS + 'Dulce de Leche La Lechera Squeeze 325 g (es el "caramelo" del menú)'],
      ['Oreo', 432, 'g', 3.85, SS + 'Galleta Oreo Original 432 g'],
      ['Almendras fileteadas', 454, 'g', 10.30, SS + 'Almendra Rodaja Cashita 1 lb'],
      ['Mini marshmallows', 100, 'g', 0.70, SS + 'Marshmallow Guandy Mini 100 g (oferta, precio normal $0.85)'],
      ["M&M's", 89, 'g', 2.60, SS + "M&M's Milk Chocolate Sharing Size 89 g (oferta, precio normal $3.15)"],
      ["Hershey's syrup", 680, 'g', 6.50, SS + "Syrup Hershey's Chocolate 680 g"],
      ['Fresa', 454, 'g', 4.55, SS + 'Fresas lb/454 g en tienda (etiqueta del 7/12/2026: 0.64 lb por $2.91)'],
      ['Banano', 454, 'g', 0.38, SS + 'Banano lb/454 g'],
      ['Bandeja', 50, 'pz', 4.65, 'Comprada aparte: 50 bandejas por $4.65'],
      ['Tenedor', 50, 'pz', 1.50, 'Aprox. 50 por $1.50 (en Súper Selectos: Tenedor Grande Selectos 25 un a $0.60)'],
    ].map(([nombre, cantidad, unidad, precio, nota]) => ({ id: Kalu.id(), nombre, cantidad, unidad, precio, nota }));
  }

  /* ---------------- Cálculos ---------------- */

  const ingPorId = (id) => estado.ingredientes.find((i) => i.id === id);
  const prodPorId = (id) => estado.productos.find((p) => p.id === id);

  const costoUnidad = (ing) => (ing && ing.cantidad > 0 ? ing.precio / ing.cantidad : 0);

  const costoProducto = (p) => (p.receta || []).reduce((a, r) => a + costoUnidad(ingPorId(r.ing)) * (Number(r.cant) || 0), 0);

  const margen = (precio, costo) => (precio > 0 ? ((precio - costo) / precio) * 100 : 0);

  function precioSugerido(costo) {
    const m = Math.min(95, Math.max(1, Number(estado.negocio.margenObjetivo) || 65)) / 100;
    const paso = Number(estado.negocio.redondeo) || 0.25;
    return Math.ceil(costo / (1 - m) / paso) * paso; // redondeado hacia arriba (por defecto a 25 centavos)
  }

  function etiquetaMargen(pct) {
    const r = Math.round(pct);
    const clase = r >= 60 ? 'buena' : r >= 40 ? 'media' : 'mala';
    return `<span class="etiqueta ${clase}">${r}%</span>`;
  }

  function dia(fecha) {
    if (!estado.ventas[fecha]) estado.ventas[fecha] = { items: [], gastos: [] };
    return estado.ventas[fecha];
  }

  function resumenDia(fecha) {
    const d = estado.ventas[fecha] || { items: [], gastos: [] };
    const ventas = d.items.reduce((a, i) => a + i.precio, 0);
    const costo = d.items.reduce((a, i) => a + i.costo, 0);
    const gastos = d.gastos.reduce((a, g) => a + g.monto, 0);
    return { piezas: d.items.length, ventas, costo, gastos, ganancia: ventas - costo - gastos };
  }

  /* ---------------- Pestañas ---------------- */

  function cambiarPestana(nombre) {
    document.querySelectorAll('#pestanas button').forEach((b) => b.classList.toggle('activa', b.dataset.p === nombre));
    document.querySelectorAll('.panel').forEach((p) => p.classList.toggle('activo', p.id === `p-${nombre}`));
    ({ ventas: pintarVentas, costos: pintarCostos, ingredientes: pintarIngredientes, reportes: pintarReportes, ajustes: pintarAjustes })[nombre]();
  }

  /* ---------------- Ventas del día ---------------- */

  const fechaVentas = () => $('v-fecha').value || Kalu.hoy();

  function kpis(r) {
    return `
      <div class="kpi"><div class="etq">Vendido</div><div class="val">${din(r.ventas)}</div></div>
      <div class="kpi"><div class="etq">Costo ingredientes</div><div class="val">${din(r.costo)}</div></div>
      <div class="kpi"><div class="etq">Gastos extra</div><div class="val">${din(r.gastos)}</div></div>
      <div class="kpi ${r.ganancia >= 0 ? 'ganancia' : 'negativo'}"><div class="etq">Ganancia</div><div class="val">${din(r.ganancia)}</div></div>
      <div class="kpi"><div class="etq">Productos vendidos</div><div class="val">${r.piezas}</div></div>`;
  }

  function pintarVentas() {
    const fecha = fechaVentas();
    $('v-kpis').innerHTML = kpis(resumenDia(fecha));

    $('v-pos').innerHTML = estado.productos.length
      ? estado.productos.map((p) => `
        <button data-vender="${esc(p.id)}">
          ${p.imagen ? `<img class="foto" src="${esc(p.imagen)}" alt="">` : `<span class="emoji">${esc(p.emoji || '🥞')}</span>`}
          <span class="nom">${esc(p.nombre)}</span>
          <span class="pre">${din(p.precio)}</span>
        </button>`).join('')
      : '<p class="vacio">Agrega productos en la pestaña “Costo por crepa”.</p>';

    const d = estado.ventas[fecha] || { items: [], gastos: [] };

    const grupos = {};
    d.items.forEach((i) => {
      const k = `${i.prod}|${i.precio}|${i.costo.toFixed(4)}`;
      grupos[k] = grupos[k] || { ...i, cant: 0 };
      grupos[k].cant += 1;
    });
    const filas = Object.entries(grupos);
    $('v-tabla').innerHTML = filas.length ? `
      <tr><th>Producto</th><th class="num">Cant.</th><th class="num">Venta</th><th class="num">Costo</th><th class="num">Ganancia</th><th></th></tr>
      ${filas.map(([k, g]) => `
        <tr>
          <td>${esc(g.nombre)}</td>
          <td class="num">${g.cant}</td>
          <td class="num">${din(g.precio * g.cant)}</td>
          <td class="num">${din(g.costo * g.cant)}</td>
          <td class="num">${din((g.precio - g.costo) * g.cant)}</td>
          <td class="num"><button class="btn sec mini" data-quitar-venta="${esc(k)}" title="Quitar una">−1</button></td>
        </tr>`).join('')}` : '<tr><td class="vacio">Aún no hay ventas este día.</td></tr>';

    $('g-tabla').innerHTML = d.gastos.length ? d.gastos.map((g) => `
      <tr><td>${esc(g.concepto)}</td><td class="num">${din(g.monto)}</td>
      <td class="num"><button class="btn sec mini" data-quitar-gasto="${esc(g.id)}">Quitar</button></td></tr>`).join('') : '';
  }

  function vender(idProd) {
    const p = prodPorId(idProd);
    if (!p) return;
    const ahora = new Date();
    dia(fechaVentas()).items.push({
      id: Kalu.id(), prod: p.id, nombre: p.nombre, precio: Number(p.precio) || 0,
      costo: costoProducto(p), hora: ahora.toTimeString().slice(0, 5),
    });
    guardar();
    pintarVentas();
    Kalu.aviso(`+1 ${p.nombre}`);
  }

  function quitarVenta(clave) {
    const d = dia(fechaVentas());
    for (let i = d.items.length - 1; i >= 0; i--) {
      const it = d.items[i];
      if (`${it.prod}|${it.precio}|${it.costo.toFixed(4)}` === clave) {
        d.items.splice(i, 1);
        break;
      }
    }
    guardar();
    pintarVentas();
  }

  function agregarGasto() {
    const concepto = $('g-concepto').value.trim();
    const monto = parseFloat($('g-monto').value);
    if (!concepto || !(monto > 0)) return Kalu.aviso('Escribe el concepto y el monto');
    dia(fechaVentas()).gastos.push({ id: Kalu.id(), concepto, monto });
    $('g-concepto').value = '';
    $('g-monto').value = '';
    guardar();
    pintarVentas();
  }

  /* ---------------- Costo por crepa ---------------- */

  function pintarCostos() {
    const abiertos = new Set([...document.querySelectorAll('#c-lista details[open]')].map((d) => d.dataset.id));

    $('c-resumen').innerHTML = estado.productos.length ? `
      <tr><th>Producto</th><th class="num">Costo</th><th class="num">Precio</th><th class="num">Ganas</th><th class="num">Margen</th><th class="num">Sugerido*</th></tr>
      ${estado.productos.map((p) => {
        const c = costoProducto(p);
        return `<tr>
          <td>${esc(p.emoji || '')} ${esc(p.nombre)}</td>
          <td class="num">${din(c)}</td>
          <td class="num">${din(p.precio)}</td>
          <td class="num">${din(p.precio - c)}</td>
          <td class="num">${etiquetaMargen(margen(p.precio, c))}</td>
          <td class="num">${din(precioSugerido(c))}</td>
        </tr>`;
      }).join('')}
      <tr><td colspan="6" class="nota">* Precio para ganar ${esc(estado.negocio.margenObjetivo || 65)}% (cámbialo en Ajustes). Verde: 60% o más · Amarillo: 40–59% · Rojo: menos de 40%.</td></tr>`
      : '<tr><td class="vacio">No hay productos.</td></tr>';

    const opcionesIng = (sel) => estado.ingredientes
      .slice().sort((a, b) => a.nombre.localeCompare(b.nombre))
      .map((i) => `<option value="${esc(i.id)}" ${i.id === sel ? 'selected' : ''}>${esc(i.nombre)} (${UNIDADES[i.unidad]})</option>`).join('');

    $('c-lista').innerHTML = estado.productos.map((p) => {
      const c = costoProducto(p);
      return `
      <details class="producto-costo caja" style="padding:0" data-id="${esc(p.id)}" ${abiertos.has(p.id) ? 'open' : ''}>
        <summary>
          <strong>${esc(p.emoji || '🥞')} ${esc(p.nombre)} ${p.disponible === false ? '<span class="etiqueta mala">Agotado</span>' : ''}</strong>
          <span class="mini-datos">
            <span>Costo <b>${din(c)}</b></span><span>Precio <b>${din(p.precio)}</b></span>
            <span>Ganas <b>${din(p.precio - c)}</b></span>${etiquetaMargen(margen(p.precio, c))}
          </span>
        </summary>
        <div class="cuerpo">
          <div class="fila-form">
            <div class="campo"><label>Nombre</label><input class="entrada" data-campo="nombre" value="${esc(p.nombre)}"></div>
            <div class="campo"><label>Emoji</label><input class="entrada" data-campo="emoji" value="${esc(p.emoji || '')}" maxlength="4"></div>
            <div class="campo"><label>Categoría</label><input class="entrada" data-campo="categoria" list="lista-cats" value="${esc(p.categoria || '')}"></div>
            <div class="campo"><label>Precio de venta</label><input class="entrada" type="number" min="0" step="0.5" data-campo="precio" value="${esc(p.precio)}"></div>
          </div>
          <div class="campo"><label>Descripción (se ve en el menú)</label><input class="entrada" data-campo="descripcion" value="${esc(p.descripcion || '')}"></div>
          <div class="campo"><label><input type="checkbox" data-campo="disponible" ${p.disponible === false ? '' : 'checked'}> Disponible en el menú</label></div>
          <div class="campo"><label><input type="checkbox" data-campo="eligeFruta" ${p.eligeFruta ? 'checked' : ''}> El cliente elige la fruta</label></div>

          <h3>Receta (por 1 pieza)</h3>
          <div class="tabla-scroll">
            <table>
              <tr><th>Ingrediente</th><th class="num">Cantidad</th><th class="num">Costo</th><th></th></tr>
              ${(p.receta || []).map((r, idx) => {
                const ing = ingPorId(r.ing);
                return `<tr>
                  <td><select class="entrada" data-receta="${idx}" data-rcampo="ing">${ing ? '' : '<option value="">— elegir —</option>'}${opcionesIng(r.ing)}</select></td>
                  <td class="num"><input class="entrada" style="width:90px" type="number" min="0" step="any" data-receta="${idx}" data-rcampo="cant" value="${esc(r.cant)}"> ${ing ? UNIDADES[ing.unidad] : ''}</td>
                  <td class="num">${din(costoUnidad(ing) * (Number(r.cant) || 0))}</td>
                  <td class="num"><button class="btn sec mini" data-quitar-receta="${idx}" aria-label="Quitar">✕</button></td>
                </tr>`;
              }).join('')}
              <tr><td><strong>Total</strong></td><td></td><td class="num"><strong>${din(c)}</strong></td><td></td></tr>
            </table>
          </div>
          <div class="acciones">
            <button class="btn sec mini" data-agregar-receta>+ Ingrediente</button>
            <select class="entrada" style="width:auto" data-copiar-receta>
              <option value="">Copiar receta de…</option>
              ${estado.productos.filter((x) => x.id !== p.id).map((x) => `<option value="${esc(x.id)}">${esc(x.nombre)}</option>`).join('')}
            </select>
            <button class="btn sec mini" data-aplicar-sugerido>Usar precio sugerido (${din(precioSugerido(c))})</button>
            <button class="btn peligro mini" data-borrar-producto>Eliminar producto</button>
          </div>
        </div>
      </details>`;
    }).join('');

    $('lista-cats').innerHTML = [...new Set(estado.productos.map((p) => p.categoria).filter(Boolean))]
      .map((c) => `<option value="${esc(c)}">`).join('');
  }

  function productoDe(el) {
    const det = el.closest('details[data-id]');
    return det ? prodPorId(det.dataset.id) : null;
  }

  function cambioCostos(e) {
    const el = e.target;
    const p = productoDe(el);
    if (!p) return;
    if (el.dataset.campo) {
      const campo = el.dataset.campo;
      if (campo === 'disponible' || campo === 'eligeFruta') p[campo] = el.checked;
      else if (campo === 'precio') p.precio = parseFloat(el.value) || 0;
      else p[campo] = el.value.trim();
    } else if (el.dataset.receta !== undefined) {
      const r = p.receta[Number(el.dataset.receta)];
      if (el.dataset.rcampo === 'cant') r.cant = parseFloat(el.value) || 0;
      else r.ing = el.value;
    } else if (el.matches('[data-copiar-receta]')) {
      const origen = prodPorId(el.value);
      if (origen && confirm(`¿Reemplazar la receta de “${p.nombre}” con la de “${origen.nombre}”?`)) {
        p.receta = origen.receta.map((r) => ({ ...r }));
      }
    } else return;
    guardar();
    pintarCostos();
  }

  function clicCostos(e) {
    const b = e.target.closest('button');
    if (!b) return;
    const p = productoDe(b);
    if (!p) return;
    if (b.matches('[data-agregar-receta]')) {
      p.receta = p.receta || [];
      p.receta.push({ ing: estado.ingredientes[0]?.id || '', cant: 0 });
    } else if (b.dataset.quitarReceta !== undefined) {
      p.receta.splice(Number(b.dataset.quitarReceta), 1);
    } else if (b.matches('[data-aplicar-sugerido]')) {
      p.precio = precioSugerido(costoProducto(p));
    } else if (b.matches('[data-borrar-producto]')) {
      if (!confirm(`¿Eliminar “${p.nombre}”? Las ventas pasadas se conservan.`)) return;
      estado.productos = estado.productos.filter((x) => x !== p);
    } else return;
    guardar();
    pintarCostos();
  }

  function agregarProducto() {
    const nombre = $('np-nombre').value.trim();
    if (!nombre) return Kalu.aviso('Escribe el nombre del producto');
    const nuevo = {
      id: Kalu.id(), nombre, descripcion: '', categoria: $('np-cat').value.trim() || 'Crepas',
      precio: parseFloat($('np-precio').value) || 0, emoji: '🥞', disponible: true, eligeFruta: false, receta: [],
    };
    estado.productos.push(nuevo);
    ['np-nombre', 'np-cat', 'np-precio'].forEach((i) => { $(i).value = ''; });
    guardar();
    pintarCostos();
    const det = document.querySelector(`#c-lista details[data-id="${CSS.escape(nuevo.id)}"]`);
    if (det) { det.open = true; det.scrollIntoView({ behavior: 'smooth' }); }
  }

  /* ---------------- Ingredientes ---------------- */

  function pintarIngredientes() {
    const usos = (id) => estado.productos.filter((p) => (p.receta || []).some((r) => r.ing === id)).length;
    const lista = estado.ingredientes.slice().sort((a, b) => a.nombre.localeCompare(b.nombre));
    $('i-tabla').innerHTML = lista.length ? `
      <tr><th>Ingrediente</th><th class="num">Paquete</th><th>Unidad</th><th class="num">Precio</th><th class="num">Costo por unidad</th><th class="num">Usado en</th><th>Dónde se compra / nota</th><th></th></tr>
      ${lista.map((i) => `
        <tr data-ing="${esc(i.id)}">
          <td><input class="entrada" style="min-width:170px" data-icampo="nombre" value="${esc(i.nombre)}"></td>
          <td class="num"><input class="entrada" style="width:90px" type="number" min="0" step="any" data-icampo="cantidad" value="${esc(i.cantidad)}"></td>
          <td><select class="entrada" data-icampo="unidad">${Object.keys(UNIDADES).map((u) => `<option ${u === i.unidad ? 'selected' : ''}>${u}</option>`).join('')}</select></td>
          <td class="num"><input class="entrada" style="width:90px" type="number" min="0" step="0.01" data-icampo="precio" value="${esc(i.precio)}"></td>
          <td class="num">${din(costoUnidad(i), costoUnidad(i) < 0.1 ? 4 : 2)} / ${UNIDADES[i.unidad]}</td>
          <td class="num">${usos(i.id)}</td>
          <td><input class="entrada ${/^ESTIMADO/.test(i.nota || '') ? 'estimado' : ''}" style="min-width:220px" data-icampo="nota" value="${esc(i.nota || '')}"></td>
          <td class="num"><button class="btn sec mini" data-borrar-ing aria-label="Eliminar">✕</button></td>
        </tr>`).join('')}` : '<tr><td class="vacio">No hay ingredientes.</td></tr>';
  }

  function cambioIngrediente(e) {
    const tr = e.target.closest('tr[data-ing]');
    const campo = e.target.dataset.icampo;
    if (!tr || !campo) return;
    const ing = ingPorId(tr.dataset.ing);
    ing[campo] = (campo === 'cantidad' || campo === 'precio') ? (parseFloat(e.target.value) || 0) : e.target.value.trim();
    guardar();
    pintarIngredientes();
  }

  function clicIngrediente(e) {
    const b = e.target.closest('[data-borrar-ing]');
    if (!b) return;
    const id = b.closest('tr').dataset.ing;
    const ing = ingPorId(id);
    const usado = estado.productos.filter((p) => (p.receta || []).some((r) => r.ing === id));
    const msg = usado.length
      ? `“${ing.nombre}” se usa en: ${usado.map((p) => p.nombre).join(', ')}. Se quitará de esas recetas. ¿Continuar?`
      : `¿Eliminar “${ing.nombre}”?`;
    if (!confirm(msg)) return;
    estado.ingredientes = estado.ingredientes.filter((i) => i.id !== id);
    estado.productos.forEach((p) => { p.receta = (p.receta || []).filter((r) => r.ing !== id); });
    guardar();
    pintarIngredientes();
  }

  function agregarIngrediente() {
    const nombre = $('ni-nombre').value.trim();
    const cantidad = parseFloat($('ni-cant').value);
    const precio = parseFloat($('ni-precio').value);
    if (!nombre || !(cantidad > 0) || !(precio >= 0) || Number.isNaN(precio)) {
      return Kalu.aviso('Completa nombre, cantidad y precio');
    }
    estado.ingredientes.push({ id: Kalu.id(), nombre, cantidad, unidad: $('ni-unidad').value, precio });
    ['ni-nombre', 'ni-cant', 'ni-precio'].forEach((i) => { $(i).value = ''; });
    guardar();
    pintarIngredientes();
    Kalu.aviso(`Ingrediente “${nombre}” agregado`);
  }

  /* ---------------- Reportes ---------------- */

  function rangoFechas(desde, hasta) {
    const res = [];
    const d = new Date(`${desde}T12:00:00`);
    const fin = new Date(`${hasta}T12:00:00`);
    while (d <= fin && res.length < 400) {
      res.push(Kalu.fechaLocal(d));
      d.setDate(d.getDate() + 1);
    }
    return res;
  }

  function ponerRango(tipo) {
    const hoy = new Date();
    const desde = new Date(hoy);
    if (tipo === 'mes') desde.setDate(1);
    else desde.setDate(hoy.getDate() - (Number(tipo) - 1));
    $('r-desde').value = Kalu.fechaLocal(desde);
    $('r-hasta').value = Kalu.fechaLocal(hoy);
    pintarReportes();
  }

  function datosReporte() {
    const fechas = rangoFechas($('r-desde').value, $('r-hasta').value);
    const dias = fechas.map((f) => ({ fecha: f, ...resumenDia(f) }));
    const total = dias.reduce((a, d) => ({
      piezas: a.piezas + d.piezas, ventas: a.ventas + d.ventas, costo: a.costo + d.costo,
      gastos: a.gastos + d.gastos, ganancia: a.ganancia + d.ganancia,
    }), { piezas: 0, ventas: 0, costo: 0, gastos: 0, ganancia: 0 });
    const top = {};
    fechas.forEach((f) => (estado.ventas[f]?.items || []).forEach((i) => {
      top[i.nombre] = top[i.nombre] || { nombre: i.nombre, cant: 0, ventas: 0, ganancia: 0 };
      top[i.nombre].cant += 1;
      top[i.nombre].ventas += i.precio;
      top[i.nombre].ganancia += i.precio - i.costo;
    }));
    return { dias, total, top: Object.values(top).sort((a, b) => b.cant - a.cant) };
  }

  const nombreDia = (f) => new Date(`${f}T12:00:00`).toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short' });

  function pintarReportes() {
    if (!$('r-desde').value) return ponerRango('7');
    const { dias, total, top } = datosReporte();
    const conVenta = dias.filter((d) => d.piezas || d.gastos).length;

    $('r-kpis').innerHTML = kpis(total) +
      `<div class="kpi"><div class="etq">Ganancia promedio por día trabajado</div><div class="val">${din(conVenta ? total.ganancia / conVenta : 0)}</div></div>`;

    const max = Math.max(1, ...dias.map((d) => Math.abs(d.ganancia)));
    const mostrarEtq = dias.length <= 14;
    $('r-grafica').innerHTML = dias.length ? `
      <div class="barras">${dias.map((d) => `<div class="b ${d.ganancia < 0 ? 'neg' : ''}" style="height:${(Math.abs(d.ganancia) / max) * 100}%" title="${nombreDia(d.fecha)}: ${din(d.ganancia)}"></div>`).join('')}</div>
      ${mostrarEtq ? `<div class="barras-etq">${dias.map((d) => `<span>${d.fecha.slice(8)}</span>`).join('')}</div>` : ''}` : '';

    $('r-dias').innerHTML = `
      <tr><th>Día</th><th class="num">Piezas</th><th class="num">Vendido</th><th class="num">Costo</th><th class="num">Gastos</th><th class="num">Ganancia</th></tr>
      ${dias.slice().reverse().filter((d) => d.piezas || d.gastos).map((d) => `
        <tr>
          <td><a href="#" data-ir-dia="${d.fecha}">${nombreDia(d.fecha)}</a></td>
          <td class="num">${d.piezas}</td><td class="num">${din(d.ventas)}</td><td class="num">${din(d.costo)}</td>
          <td class="num">${din(d.gastos)}</td><td class="num"><strong>${din(d.ganancia)}</strong></td>
        </tr>`).join('') || '<tr><td colspan="6" class="vacio">Sin ventas en este periodo.</td></tr>'}`;

    $('r-top').innerHTML = top.length ? `
      <tr><th>Producto</th><th class="num">Vendidos</th><th class="num">Vendido</th><th class="num">Ganancia</th></tr>
      ${top.map((t) => `<tr><td>${esc(t.nombre)}</td><td class="num">${t.cant}</td><td class="num">${din(t.ventas)}</td><td class="num">${din(t.ganancia)}</td></tr>`).join('')}`
      : '<tr><td class="vacio">Sin ventas en este periodo.</td></tr>';
  }

  function exportarCSV() {
    const { dias } = datosReporte();
    const f = (n) => n.toFixed(2);
    const filas = [['Fecha', 'Piezas', 'Vendido', 'Costo ingredientes', 'Gastos extra', 'Ganancia']]
      .concat(dias.map((d) => [d.fecha, d.piezas, f(d.ventas), f(d.costo), f(d.gastos), f(d.ganancia)]));
    const csv = '﻿' + filas.map((r) => r.join(',')).join('\r\n');
    Kalu.descargar(`reporte-${$('r-desde').value}-a-${$('r-hasta').value}.csv`, csv, 'text/csv;charset=utf-8');
  }

  /* ---------------- Ajustes ---------------- */

  const CAMPOS_NEGOCIO = { nombre: 'a-nombre', eslogan: 'a-eslogan', horario: 'a-horario', whatsapp: 'a-whatsapp', instagram: 'a-instagram', moneda: 'a-moneda', costoEnvio: 'a-envio', margenObjetivo: 'a-margen', frutas: 'a-frutas' };

  function pintarAjustes() {
    Object.entries(CAMPOS_NEGOCIO).forEach(([k, id]) => {
      const v = estado.negocio[k];
      $(id).value = Array.isArray(v) ? v.join(', ') : (v ?? '');
    });
    $('a-ultimo-respaldo').textContent = estado.ultimoRespaldo
      ? `Último respaldo: ${new Date(estado.ultimoRespaldo).toLocaleString('es-MX')}`
      : 'Aún no has descargado ningún respaldo.';
  }

  function guardarAjustes() {
    const n = estado.negocio;
    n.nombre = $('a-nombre').value.trim();
    n.eslogan = $('a-eslogan').value.trim();
    n.horario = $('a-horario').value.trim();
    n.whatsapp = $('a-whatsapp').value.replace(/\D/g, '');
    n.instagram = $('a-instagram').value.trim().replace(/^@/, '');
    n.moneda = $('a-moneda').value.trim() || '$';
    n.costoEnvio = parseFloat($('a-envio').value) || 0;
    n.margenObjetivo = Math.min(95, Math.max(1, parseFloat($('a-margen').value) || 65));
    n.frutas = $('a-frutas').value.split(',').map((f) => f.trim()).filter(Boolean);
    guardar();
    aplicarNegocio();
    pintarAjustes();
    Kalu.aviso('Guardado. Recuerda descargar y publicar menu.json');
  }

  function aplicarNegocio() {
    Kalu.setMoneda(estado.negocio.moneda);
    $('adm-nombre').textContent = estado.negocio.nombre || 'Mi negocio';
  }

  function exportarMenu() {
    const { margenObjetivo, ...negocio } = estado.negocio;
    const menu = {
      negocio,
      productos: estado.productos.map(({ receta, ...p }) => p),
    };
    Kalu.descargar('menu.json', JSON.stringify(menu, null, 2));
  }

  async function recargarMenu() {
    let menu;
    try { menu = await Kalu.cargarMenu(); } catch { return Kalu.aviso('No se pudo leer el menú publicado'); }
    let nuevos = 0;
    (menu.productos || []).forEach((mp) => {
      const p = prodPorId(mp.id);
      if (p) Object.assign(p, { ...mp, receta: p.receta });
      else { estado.productos.push({ ...mp, receta: [] }); nuevos += 1; }
    });
    guardar();
    Kalu.aviso(`Menú actualizado (${nuevos} productos nuevos). Recetas conservadas.`);
  }

  function respaldo() {
    estado.ultimoRespaldo = new Date().toISOString();
    guardar();
    Kalu.descargar(`kalu-respaldo-${Kalu.hoy()}.json`, JSON.stringify(estado, null, 2));
    pintarAjustes();
  }

  function restaurar(e) {
    const archivo = e.target.files[0];
    if (!archivo) return;
    const lector = new FileReader();
    lector.onload = () => {
      try {
        const datos = JSON.parse(lector.result);
        if (!datos || !Array.isArray(datos.productos) || !Array.isArray(datos.ingredientes) || typeof datos.ventas !== 'object') {
          throw new Error('formato');
        }
        if (!confirm('Esto reemplazará TODOS los datos de este dispositivo con los del respaldo. ¿Continuar?')) return;
        estado = datos;
        guardar();
        aplicarNegocio();
        pintarAjustes();
        Kalu.aviso('Respaldo restaurado ✅');
      } catch {
        Kalu.aviso('Ese archivo no es un respaldo válido');
      } finally {
        e.target.value = '';
      }
    };
    lector.readAsText(archivo);
  }

  /* ---------------- Arranque ---------------- */

  async function init() {
    estado = leer();
    if (!estado) {
      estado = await estadoInicial();
      // Conservar ventas registradas en versiones anteriores del sistema.
      for (const k of CLAVES_ANTERIORES) {
        try {
          const viejo = JSON.parse(localStorage.getItem(k));
          if (viejo && viejo.ventas && Object.keys(viejo.ventas).length) {
            estado.ventas = viejo.ventas;
            break;
          }
        } catch { /* ignorar */ }
      }
    }
    guardar();
    aplicarNegocio();
    $('v-fecha').value = Kalu.hoy();

    $('pestanas').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-p]');
      if (b) cambiarPestana(b.dataset.p);
    });

    // Ventas
    $('v-fecha').addEventListener('change', pintarVentas);
    $('v-hoy').addEventListener('click', () => { $('v-fecha').value = Kalu.hoy(); pintarVentas(); });
    $('v-pos').addEventListener('click', (e) => {
      const b = e.target.closest('[data-vender]');
      if (b) vender(b.dataset.vender);
    });
    $('v-tabla').addEventListener('click', (e) => {
      const b = e.target.closest('[data-quitar-venta]');
      if (b) quitarVenta(b.dataset.quitarVenta);
    });
    $('g-tabla').addEventListener('click', (e) => {
      const b = e.target.closest('[data-quitar-gasto]');
      if (!b) return;
      const d = dia(fechaVentas());
      d.gastos = d.gastos.filter((g) => g.id !== b.dataset.quitarGasto);
      guardar();
      pintarVentas();
    });
    $('g-agregar').addEventListener('click', agregarGasto);

    // Costos
    $('c-lista').addEventListener('change', cambioCostos);
    $('c-lista').addEventListener('click', clicCostos);
    $('np-agregar').addEventListener('click', agregarProducto);

    // Ingredientes
    $('i-tabla').addEventListener('change', cambioIngrediente);
    $('i-tabla').addEventListener('click', clicIngrediente);
    $('ni-agregar').addEventListener('click', agregarIngrediente);

    // Reportes
    ['r-desde', 'r-hasta'].forEach((i) => $(i).addEventListener('change', pintarReportes));
    document.querySelectorAll('[data-rango]').forEach((b) => b.addEventListener('click', () => ponerRango(b.dataset.rango)));
    $('r-csv').addEventListener('click', exportarCSV);
    $('r-dias').addEventListener('click', (e) => {
      const a = e.target.closest('[data-ir-dia]');
      if (!a) return;
      e.preventDefault();
      $('v-fecha').value = a.dataset.irDia;
      cambiarPestana('ventas');
    });

    // Ajustes
    $('a-guardar').addEventListener('click', guardarAjustes);
    $('a-exportar-menu').addEventListener('click', exportarMenu);
    $('a-recargar-menu').addEventListener('click', recargarMenu);
    $('a-respaldo').addEventListener('click', respaldo);
    $('a-restaurar').addEventListener('change', restaurar);

    pintarVentas();
  }

  init();
})();
