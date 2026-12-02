# Vendedores y caja POS

1. Admin → Vendedores y cortes → registrar nombre, usuario y contraseña. El alta autoriza la cuenta; las credenciales se almacenan con scrypt.
2. POS → iniciar sesión → abrir turno indicando fondo inicial MXN.
3. Seleccionar vehículo y cliente, modalidad y método. Cada transacción se atribuye en el servidor al vendedor y su turno abierto. La compra web tiene su propio canal y no se mezcla con caja.
4. Corte de caja → revisar operaciones, indicar efectivo contado → cerrar turno → imprimir corte. El esperado es fondo + efectivo neto de las ventas; no incluye SPEI, tarjeta, contactless o financiamiento. Los importes electrónicos/financiados son registros de la simulación, no liquidaciones bancarias reales.
5. Admin → Vendedores y cortes conserva los cortes y la autorización. No se puede desautorizar a un vendedor con turno abierto.

Los vendedores anteriores no reciben acceso automáticamente. La migración añade tablas y campos compatibles con los registros históricos. Antes de desplegar, respaldar SQLite y confirmar almacenamiento persistente del host. No se realizan pagos reales.
