/* Utilidades compartidas entre el menú y el panel de administración. */
const Kalu = (() => {
  let moneda = '$';

  const dinero = (n, dec = 2) => {
    const v = Number(n) || 0;
    const signo = v < 0 ? '-' : '';
    return signo + moneda + Math.abs(v).toLocaleString('es-MX', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  };

  const escapar = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));

  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  const hoy = () => fechaLocal(new Date());

  function fechaLocal(d) {
    const p = (x) => String(x).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }

  async function cargarMenu() {
    const r = await fetch('data/menu.json', { cache: 'no-store' });
    if (!r.ok) throw new Error('No se pudo cargar el menú');
    return r.json();
  }

  let temporizador;
  function aviso(texto) {
    const el = document.getElementById('aviso');
    if (!el) return alert(texto);
    el.textContent = texto;
    el.classList.add('visible');
    clearTimeout(temporizador);
    temporizador = setTimeout(() => el.classList.remove('visible'), 2800);
  }

  async function copiar(texto) {
    try {
      await navigator.clipboard.writeText(texto);
      return true;
    } catch {
      const ta = document.createElement('textarea');
      ta.value = texto;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    }
  }

  function descargar(nombre, contenido, tipo = 'application/json') {
    const blob = new Blob([contenido], { type: tipo });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = nombre;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  return {
    dinero, escapar, id, hoy, fechaLocal, cargarMenu, aviso, copiar, descargar,
    setMoneda: (m) => { moneda = m || '$'; },
  };
})();
