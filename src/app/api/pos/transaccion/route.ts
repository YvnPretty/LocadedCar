import { resolveVehicleImage } from "@/lib/vehicle-media";
import { NextRequest, NextResponse } from "next/server";
import { requireApprovedContactlessSession, consumeContactlessSession } from "@/lib/contactless-sim";
import { prisma } from "@/lib/prisma";
import { calculatePayment, money, POSValidationError, validateRequest } from "@/lib/pos/payment";
import { getSellerSession, SELLER_COOKIE, posOriginGuard } from "@/lib/pos/session";

export async function POST(request: NextRequest) {
  const denied = posOriginGuard(request); if (denied) return denied;
  const token = request.cookies.get(SELLER_COOKIE)?.value;
  if (!await getSellerSession(token)) return NextResponse.json({error:"Vendedor no autorizado."},{status:401});
  try {
    let body: unknown;
    try { body = await request.json(); } catch { throw new POSValidationError("JSON inválido."); }
    const { contactlessSessionId, vehiculoId, colorVarianteId, cliente, modalidad, metodoPago, montoTotal, montoRecibido, descuento, plazoMeses, notasVenta } = validateRequest(body);
    const clienteCorreo = cliente.correo;

    // Ejecución Atómica con Prisma $transaction
    const result = await prisma.$transaction(async (tx) => {
      const vendedor = await getSellerSession(token, tx);
      if (!vendedor) throw new POSValidationError("Vendedor no autorizado.");
      const turno = await tx.turnoCaja.findUnique({where:{activoKey:vendedor.id}});
      if (!turno) throw new POSValidationError("Abre un turno antes de vender.");
      // Serializar el cobro frente al cierre de caja.
      const lock = await tx.turnoCaja.updateMany({where:{id:turno.id,activoKey:vendedor.id,cierre:null},data:{activoKey:vendedor.id}});
      if (lock.count!==1) throw new POSValidationError("El turno ya no está abierto.");
      // 1. Validar vehículo y bloqueo de concurrencia
      const vehiculo = await tx.vehiculo.findUnique({
        where: { id: vehiculoId },
        include: { colores: true }
      });

      if (!vehiculo) {
        throw new POSValidationError("El vehículo no existe en el catálogo.");
      }

      const payment = calculatePayment(vehiculo.precio, modalidad, descuento, montoTotal);
      if (money(montoTotal) !== payment.total) throw new POSValidationError("El precio cambió. Actualice el catálogo antes de cobrar.");
      if (colorVarianteId && !vehiculo.colores.some(c => c.id === colorVarianteId)) throw new POSValidationError("El color no pertenece al vehículo.");
      if (metodoPago === "efectivo" && montoRecibido < payment.total) throw new POSValidationError("El efectivo recibido es insuficiente.");
      if (metodoPago === "contactless") {
        requireApprovedContactlessSession(contactlessSessionId, vehiculoId, payment.total, turno.id);
      }
      const reservado = await tx.vehiculo.updateMany({
        where: { id: vehiculo.id, estado: "disponible" },
        data: { estado: payment.state }
      });

      if (reservado.count !== 1) {
        throw new Error("Esta unidad ya no está disponible; otro proceso la reservó primero.");
      }

      // 3. Upsert de Cliente
      const dbCliente = await tx.cliente.upsert({
        where: { correo: clienteCorreo },
        update: {
          nombre: cliente.nombre,
          telefono: cliente.telefono || undefined,
          direccion: cliente.direccion,
          rfc: cliente.rfc
        },
        create: {
          nombre: cliente.nombre,
          correo: clienteCorreo,
          telefono: cliente.telefono || undefined,
          direccion: cliente.direccion,
          rfc: cliente.rfc
        }
      });

      // 4. Determinar monto a registrar y estado de la unidad
      const precioFinal = payment.total;
      const nuevoEstado = payment.state;

      // 5. Crear Transacción oficial
      const transaccion = await tx.transaccion.create({
        data: {
          montoTotal: precioFinal,
          vehiculoId: vehiculo.id,
          clienteId: dbCliente.id,
          vendedorId: vendedor.id,
          turnoId: turno.id,
          modalidad, metodoPago,
          colorNombre: vehiculo.colores.find(c=>c.id===colorVarianteId)?.nombre,
          colorHex: vehiculo.colores.find(c=>c.id===colorVarianteId)?.hex
        },
        include: {
          vehiculo: true,
          cliente: true,
          vendedor: true
        }
      });

      // Buscar variante de color si fue seleccionada
      let colorSeleccionado = null;
      if (colorVarianteId) {
        colorSeleccionado = vehiculo.colores.find((c) => c.id === colorVarianteId) || null;
      }

      const folio = `LCD-POS-${transaccion.id}`;

      return {
        transaccionId: transaccion.id,
        folio,
        fecha: transaccion.fecha,
        modalidad,
        metodoPago,
        montoTotal: precioFinal,
        montoRecibido: metodoPago === "efectivo" ? money(montoRecibido) : precioFinal,
        cambio: metodoPago === "efectivo" ? money(montoRecibido - precioFinal) : 0,
        descuento: Number(descuento) || 0,
        plazoMeses: plazoMeses || null,
        notasVenta: notasVenta || null,
        estadoUnidad: nuevoEstado,
        vehiculo: {
          id: vehiculo.id,
          marca: vehiculo.marca,
          modelo: vehiculo.modelo,
          anio: vehiculo.anio,
          precioOriginal: vehiculo.precio,
          tipo: vehiculo.tipo,
          imagenUrl: resolveVehicleImage(vehiculo, colorSeleccionado?.imagenUrl),
          color: colorSeleccionado ? { nombre: colorSeleccionado.nombre, hex: colorSeleccionado.hex } : null,
          vinVirtual: `VIN-LOCADED-${vehiculo.anio}-${vehiculo.id.slice(0, 8).toUpperCase()}`
        },
        cliente: {
          id: dbCliente.id,
          nombre: dbCliente.nombre,
          correo: dbCliente.correo,
          telefono: dbCliente.telefono || cliente.telefono || "N/A",
          rfc: cliente.rfc || "XAXX010101000",
          direccion: cliente.direccion || "Mostrador Concesionaria VIP"
        },
        vendedor: {
          id: vendedor.id,
          nombre: vendedor.nombre
        }
      };
    });

    if (metodoPago === "contactless") consumeContactlessSession(contactlessSessionId);

    return NextResponse.json({
      success: true,
      data: result
    });
  } catch (error: unknown) {
    console.error("Error al procesar venta POS:", error);
    const message = error instanceof Error ? error.message : "";
    const status = error instanceof POSValidationError ? 422 : message.includes("ya no está disponible") ? 409 : 500;
    return NextResponse.json(
      { error: status === 500 ? "Error interno al procesar la venta en POS." : message },
      { status }
    );
  }
}
