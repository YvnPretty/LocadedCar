import { requireStaff } from '@/lib/operacion/access';
export default async function Nosotros() {
  await requireStaff();
  return (
    <main className="min-h-screen pt-10 pb-24 flex items-center justify-center">
      <div className="max-w-4xl mx-auto px-6 text-center">
        <h1 className="text-4xl md:text-6xl font-light tracking-tight text-ink mb-6">
          Sobre <span className="font-semibold">LocadedCar</span>
        </h1>
        <div className="glass p-12 rounded-3xl">
          <p className="text-muted text-lg md:text-xl leading-relaxed mb-6 font-light">
            En LocadedCar, no solo vendemos autos; entregamos experiencias de adrenalina pura y diseño excepcional. Somos especialistas en vehículos deportivos y semideportivos de alta gama, seleccionando cada modelo bajo los más estrictos estándares de calidad.
          </p>
          <p className="text-muted text-lg md:text-xl leading-relaxed font-light">
            Nuestro compromiso es ofrecerte un servicio premium, desde el momento en que exploras nuestro catálogo hasta que pones las manos en el volante. Innovación, elegancia y potencia son los pilares que definen nuestro inventario.
          </p>
        </div>
      </div>
    </main>
  );
}
