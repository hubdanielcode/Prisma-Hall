"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { getVisiblePaginationItems } from "@/shared/utils/functions/pagination";
import { motion } from "motion/react";

type ProductsTablePaginationProps = {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
};

const ProductsTablePagination = ({ currentPage, totalPages, onPageChange }: ProductsTablePaginationProps) => {
  /* - Definições - */

  const paginationItems = getVisiblePaginationItems(currentPage, totalPages);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="text-sm text-white/60 whitespace-nowrap">
        Mostrando página <span className="font-semibold">{currentPage}</span> de <span className="font-semibold">{totalPages}</span>
      </span>

      {/* - Botões - */}

      <div className="flex w-fit items-center space-x-1.5">
        {/* - Página anterior - */}

        <motion.button
          className="flex justify-center items-center border border-[#B8860B] bg-black hover:bg-[#0A0A0A] rounded-lg w-8 h-8 cursor-pointer disabled:cursor-not-allowed disabled:opacity-30"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          disabled={currentPage === 1}
          onClick={() => onPageChange(currentPage - 1)}
        >
          <ChevronLeft className="text-[#B8860B] h-5 w-5" />
        </motion.button>

        {/* - Páginas numeradas com reticências - */}

        {paginationItems.map((item) =>
          typeof item === "number" ? (
            <motion.button
              className={`flex justify-center items-center w-8 h-8 text-sm font-semibold border rounded-lg transition-colors cursor-pointer ${
                currentPage === item ? "border-black text-black bg-[#B8860B]" : "border-[#B8860B] text-[#B8860B] bg-black"
              }`}
              key={item}
              onClick={() => onPageChange(item)}
            >
              {item}
            </motion.button>
          ) : (
            <span
              className="flex justify-center items-center w-8 h-8 text-sm font-semibold text-[#B8860B]/70 select-none"
              key={item}
              aria-hidden="true"
            >
              …
            </span>
          ),
        )}

        {/* - Próxima página - */}

        <motion.button
          className="flex justify-center items-center border border-[#B8860B] bg-black hover:bg-[#0A0A0A] rounded-lg w-8 h-8 cursor-pointer disabled:cursor-not-allowed disabled:opacity-30"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          disabled={currentPage === totalPages || totalPages === 0}
          onClick={() => onPageChange(currentPage + 1)}
        >
          <ChevronRight className="text-[#B8860B] h-5 w-5" />
        </motion.button>
      </div>
    </div>
  );
};

export { ProductsTablePagination };
