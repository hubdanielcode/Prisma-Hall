"use client";

import { CartDrawer, useCartContext } from "@/features/cart";
import { EventCard } from "./EventCard";
import { motion } from "motion/react";
import { Ticket } from "lucide-react";
import { useAuthenticationContext } from "@/features/authentication/hooks/useAuthenticationContext";
import { useEvents } from "../hooks/useEvents";
import { useRouter } from "next/navigation";
import { useState } from "react";

const EventsSection = () => {
  /* - Puxando do context - */

  const { events } = useEvents();
  const { handleAddToCart, isCartOpen, setIsCartOpen } = useCartContext();
  const { isAuthenticated } = useAuthenticationContext();

  /* - Estados de eventos - */

  const [showAll, setShowAll] = useState<boolean>(false);

  /* - Definições - */

  const router = useRouter();

  return (
    <>
      {/* - Carrinho - */}

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
      />

      <div
        className="flex flex-col w-full h-fit items-center justify-center bg-black border-t border-[#B8860B60] p-12"
        id="events"
      >
        {/* - Tag de próximos eventos - */}

        <motion.div
          className="inline-block px-4 py-2 mb-10 bg-[#3D2B0A] backdrop-blur-sm border border-[#B8860B] rounded-full"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <span className="text-xs font-bold text-[#B8860B] uppercase tracking-wider">Próximos Eventos</span>
        </motion.div>

        {/* - Título - */}

        <motion.span
          className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-6"
          initial={{ y: 20, opacity: 0 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 }}
        >
          Agenda da Semana
        </motion.span>

        {/* - Descrição - */}

        <motion.span
          className="my-2 text-white/60 text-center text-sm sm:text-base md:text-lg mb-6"
          initial={{ y: 20, opacity: 0 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
        >
          Não perca os melhores eventos da semana. Garanta o seu ingresso agora mesmo!
        </motion.span>

        {/* - Cards dos eventos - */}

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {(() => {
            const upcomingEvents = [...(events ?? [])]
              .filter((event) => event.status === "soon")
              .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());

            const displayEvents =
              upcomingEvents.length > 0
                ? upcomingEvents
                : [...(events ?? [])].sort((a, b) => new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime());

            return displayEvents.slice(0, showAll ? displayEvents.length : 6);
          })()
            .map((event, index) => (
              <EventCard
                key={event.id}
                event={event}
                index={index}
                footer={
                  <div className="flex w-full items-center justify-between pt-4">
                    <div className="flex flex-col w-full">
                      <span className="text-white/60 text-sm font-semibold">A partir de</span>

                      <span className="text-xl text-[#B8860B] font-bold">R$ {event.price.toFixed(2).replace(".", ",")}</span>
                    </div>

                    <motion.button
                      className="flex px-4 py-2 text-[#B8860B] font-semibold bg-[#3D2B0A] backdrop-blur-sm border border-[#B8860B] rounded-lg gap-2 cursor-pointer hover:shadow-sm shadow-[#DDAE56]"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => {
                        if (isAuthenticated) {
                          handleAddToCart({
                            eventId: event.id,
                            type: "tickets",
                            quantity: 1,
                          });
                          setIsCartOpen(true);
                        } else {
                          router.replace("/login");
                        }
                      }}
                    >
                      <Ticket className="w-6 h-6" />
                      Comprar
                    </motion.button>
                  </div>
                }
              />
            ))}
        </div>

        {/* - Ver todos os eventos - */}

        <div className="flex justify-center w-full py-10">
          <motion.button
            className="w-fit px-4 py-2 text-white font-semibold bg-[#1A1A1A] hover:bg-[#333] border border-[#B8860B] rounded-lg cursor-pointer"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              setShowAll(!showAll);
              if (showAll) {
                document.getElementById("events")?.scrollIntoView({ behavior: "auto" });
              }
            }}
          >
            <span>{showAll ? "Mostrar Menos" : "Ver Todos os Eventos"}</span>
          </motion.button>
        </div>
      </div>
    </>
  );
};

export { EventsSection };
