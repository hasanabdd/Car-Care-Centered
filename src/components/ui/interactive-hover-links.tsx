import { motion } from "motion/react";
import React, { useRef } from "react";
import { ArrowRight } from "lucide-react";

export interface HoverLinkItem {
  key?: string;
  heading: string;
  imgSrc?: string;
  subheading: string;
  href?: string;
  onClick?: () => void;
  isActive?: boolean;
}

interface InteractiveHoverLinksProps {
  links: HoverLinkItem[];
}

export function InteractiveHoverLinks({ links }: InteractiveHoverLinksProps) {
  return (
    <div className="w-full">
      {links.map((link) => (
        <HoverLink 
          key={link.heading}
          heading={link.heading}
          imgSrc={link.imgSrc}
          subheading={link.subheading}
          isActive={link.isActive}
          onClick={link.onClick}
        />
      ))}
    </div>
  );
}

function HoverLink({ heading, imgSrc, subheading, href = "#", onClick, isActive }: HoverLinkItem) {
  const ref = useRef<HTMLAnchorElement | null>(null);

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (onClick) {
      e.preventDefault();
      onClick();
    }
  };

  return (
    <motion.a
      href={href}
      ref={ref}
      onClick={handleClick}
      initial="initial"
      whileHover="whileHover"
      className="group relative flex items-center justify-between py-4 transition-colors duration-300 cursor-pointer"
      style={{
        borderBottom: `1px solid ${isActive ? 'rgba(139,115,85,0.35)' : 'rgba(28,26,23,0.07)'}`,
      }}
    >
      <div>
        <motion.span
          variants={{ initial: { x: 0 }, whileHover: { x: -16 } }}
          transition={{ type: "spring", staggerChildren: 0.075, delayChildren: 0.25 }}
          className="relative z-10 block font-bold leading-tight"
          style={{
            fontSize: 'clamp(1.75rem, 6vw, 3rem)',
            fontFamily: 'Cormorant Garamond, Georgia, serif',
            color: isActive ? '#1C1A17' : 'rgba(28,26,23,0.28)',
            transition: 'color 0.3s ease',
          }}
        >
          {heading.split("").map((l, i) => (
            <motion.span
              variants={{ initial: { x: 0 }, whileHover: { x: 16 } }}
              transition={{ type: "spring" }}
              className="inline-block"
              key={i}
            >
              {l}
            </motion.span>
          ))}
        </motion.span>
        <span
          className="relative z-10 mt-1 block text-xs transition-colors duration-300"
          style={{ color: isActive ? '#8B7355' : 'rgba(28,26,23,0.28)' }}
        >
          {subheading}
        </span>
      </div>



      <div className="overflow-hidden flex-shrink-0 ml-2">
        <motion.div
          variants={{ initial: { x: "100%", opacity: 0 }, whileHover: { x: "0%", opacity: 1 } }}
          transition={{ type: "spring" }}
          className="relative z-10 p-2"
        >
          <ArrowRight
            className="size-6"
            style={{ color: isActive ? '#8B7355' : 'rgba(28,26,23,0.5)' }}
          />
        </motion.div>
      </div>
    </motion.a>
  );
}
