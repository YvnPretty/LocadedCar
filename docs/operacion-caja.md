# Operación de caja LocadedCar

- Inicio: seleccionar Administrador o Vendedor e iniciar sesión. El administrador registra y autoriza vendedores.
- El vendedor abre un turno con el efectivo físico inicial, incluso cero. El encabezado registra nombre, hora y fondo.
- Las ventas se registran en su turno. En Caja y gastos se registran egresos de efectivo, tarjeta o SPEI con concepto, categoría y referencia opcional.
- Efectivo esperado = fondo inicial + ventas en efectivo − gastos en efectivo. Los pagos electrónicos no se suman al efectivo físico.
- El vendedor puede cerrar su turno a cualquier hora, indicar el efectivo contado y obtener un ticket con detalle de ventas, gastos y diferencia de caja.
- Reportes diarios o semanales (lunes a domingo, hora CDMX): el administrador ve todos los movimientos; el vendedor, únicamente los propios. Los reportes agrupan movimientos por fecha de registro y arqueos por fecha de cierre. Permiten imprimir o guardar PDF desde el navegador.
- La pasarela de cobro sigue siendo una simulación. Los gastos no se pueden registrar después del cierre. La aprobación Tap to Pay usa un enlace temporal de demostración.
- Para producción se necesita almacenamiento persistente para SQLite, respaldo y control operativo del efectivo.
