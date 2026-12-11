# 🥞 Kalu Crepas

Sistema sencillo para la crepería, sin servidores ni mensualidades:

| Página | Para quién | Qué hace |
|---|---|---|
| `index.html` | Clientes | Menú digital, **crepas personalizables** (cambiar relleno o toppings, quitar, pedir porción extra), carrito y envío del pedido por **WhatsApp** o **Instagram** con nombre, teléfono, dirección, referencias, ubicación de Google Maps, forma de pago y notas. |
| `admin.html` | Ustedes | **Costo por crepa** según sus ingredientes, **registro de ventas del día**, gastos extra y **reportes de ganancia** por día, semana o mes. |

## Cómo publicarlo gratis (Netlify)

1. Entra a https://app.netlify.com/signup y elige **Sign up with GitHub**.
2. **Add new project** → **Import an existing project** → **GitHub** → elige el repositorio `kalu-crepas` (puede seguir privado).
3. Deja vacíos *Build command* y *Publish directory* (ya los define `netlify.toml`) y presiona **Deploy**.
4. En **Project configuration → Change project name** pon `kalucrepes` → queda en `https://kalucrepes.netlify.app/`.
   - Menú para clientes: esa dirección (ponla en la bio de Instagram, estado de WhatsApp o en un código QR).
   - Panel: la misma dirección + `admin.html` (no la compartas; no aparece en Google).
5. Cada cambio que se una a `main` se publica solo en un minuto.

## Primeros pasos

1. Abre `admin.html` → **⚙️ Ajustes**: pon el número de WhatsApp con código de país (El Salvador: `503` + 8 dígitos, ej. `50360775107`), el usuario de Instagram, horario, costo de envío y moneda.
2. **🛒 Ingredientes**: ya vienen con precios de superselectos.com (diciembre 2026); los marcados en amarillo como ESTIMADO no estaban en la tienda en línea y hay que ponerlos a mano. Actualícenlos cuando cambien (ej. *Nutella, 750 g, $7.50*). El sistema calcula el costo por gramo/ml/pieza.
3. **🧮 Costo por crepa**: abre cada crepa y ajusta su receta (cuántos gramos lleva de cada cosa). Verás costo, ganancia, margen y un precio sugerido. Usa “Copiar receta de…” para no repetir la masa base.
   - En **Ajustes** está la lista de frutas que el cliente puede elegir (Fresa, Banano); en cada crepa se marca si “El cliente elige la fruta”.
4. **⚙️ Ajustes → Descargar menu.json** y súbelo a la carpeta `data/` del repositorio (reemplazando el anterior) para que los clientes vean los cambios.

## Personalizar crepas

- En el menú cada crepa tiene **✏️ Personalizar**: el cliente cambia el relleno o los toppings, quita lo que no quiere o pide porciones extra, y deja una nota.
- **Cambiar** un ingrediente por otro es gratis. Cada **porción extra** se cobra con el precio de la tabla **Rellenos y toppings para personalizar** (pestaña Costo por crepa), donde también se ve cuánto les cuesta cada extra.
- En cada crepa del panel se marca qué relleno y toppings trae.
- En **Ventas del día**, cuando vendan un extra, toquen también el botón del extra para que se cuente su costo y ganancia.

## Día a día

- En **💰 Ventas del día** toquen la crepa cada vez que la vendan (sean pedidos de WhatsApp, Instagram o en el local). Si se equivocan, usen **−1**.
- Anoten **gastos extra** (gas, gasolina, hielo…). Los ingredientes no, porque ya van dentro del costo de cada crepa.
- La tarjeta **Ganancia** muestra: vendido − costo de ingredientes − gastos extra.
- En **📊 Reportes** ven la ganancia por día, productos más vendidos y pueden descargar un CSV para Excel.

## Importante sobre los datos

- Ventas, ingredientes y recetas se guardan **en el navegador del dispositivo** donde usan `admin.html` (no se suben a internet, así nadie ve sus costos). Usen siempre el mismo celular/computadora para registrar ventas.
- Descarguen un **respaldo** cada semana (Ajustes → Descargar respaldo). Con él pueden pasar todo a otro dispositivo (Restaurar respaldo). Si borran los datos del navegador sin respaldo, se pierde el historial.
- Al vender, se guarda el costo de ese momento, así el historial no cambia si después suben los precios de los ingredientes.

## Sobre Instagram

Instagram no permite mandar un mensaje ya escrito desde una página web, así que el menú **copia el pedido** y abre el chat de la cuenta: el cliente solo tiene que **pegarlo** y enviarlo. En WhatsApp el mensaje llega ya escrito.

## Estructura

```
index.html        menú para clientes
admin.html        panel de administración
img/              fotos de las crepas y logo
data/menu.json    productos y datos del negocio que ve el cliente (sin costos)
css/styles.css    estilos
js/comun.js       utilidades compartidas
js/menu.js        lógica del menú y pedidos
js/admin.js       costos, ventas y reportes
```

Para probarlo en tu computadora: `python3 -m http.server` dentro de la carpeta y abre `http://localhost:8000`.
