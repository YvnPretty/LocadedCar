import { requireStaff } from '@/lib/operacion/access';
import { Phone, Mail, MapPin } from "lucide-react";
import ContactoForm from "./ContactoForm";

export default async function Contacto() {
  await requireStaff();
  return (
    <main className="min-h-screen pt-10 pb-24">
      <div className="max-w-6xl mx-auto px-6">
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-6xl font-light tracking-tight text-ink mb-4">
            Agendar <span className="font-semibold">Cita</span>
          </h1>
          <p className="text-muted text-lg max-w-2xl mx-auto">
            Ponte en contacto con nuestro equipo de ventas para agendar una prueba de manejo o solicitar más información sobre tu próximo deportivo.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          {/* Formulario */}
          <div className="glass p-8 rounded-3xl">
            <h3 className="text-2xl font-medium text-ink mb-6">Déjanos tus datos</h3>
            <ContactoForm />
          </div>

          {/* Info de Contacto */}
          <div className="flex flex-col justify-center gap-8">
            <div className="glass-panel p-6 rounded-2xl flex items-start gap-4">
              <div className="bg-surface p-3 rounded-full">
                <Phone className="text-ink" />
              </div>
              <div>
                <h4 className="text-lg font-medium text-ink mb-1">Llámanos</h4>
                <p className="text-muted">Atención directa para ventas.</p>
                <a href="tel:5539703291" className="text-xl font-semibold text-ink mt-2 inline-block">55 3970 3291</a>
              </div>
            </div>

            <div className="glass-panel p-6 rounded-2xl flex items-start gap-4">
              <div className="bg-surface p-3 rounded-full">
                <Mail className="text-ink" />
              </div>
              <div>
                <h4 className="text-lg font-medium text-ink mb-1">Correo</h4>
                <p className="text-muted">Envíanos tus documentos o dudas.</p>
                <a href="mailto:ventas@locadedcar.com" className="text-lg font-medium text-ink mt-2 inline-block">ventas@locadedcar.com</a>
              </div>
            </div>

            <div className="glass-panel p-6 rounded-2xl flex items-start gap-4">
              <div className="bg-surface p-3 rounded-full">
                <MapPin className="text-ink" />
              </div>
              <div>
                <h4 className="text-lg font-medium text-ink mb-1">Showroom</h4>
                <p className="text-muted">Agenda tu cita para visitarnos físicamente.</p>
                <p className="text-lg font-medium text-ink mt-2">Ciudad de México, MX</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
