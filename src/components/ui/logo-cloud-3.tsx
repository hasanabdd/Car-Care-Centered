import { InfiniteSlider } from "./infinite-slider";
import { ShieldCheck, Star, Award, CheckCircle2, MapPin } from "lucide-react";

const trustItems = [
  { icon: ShieldCheck, text: "Verified Centers" },
  { icon: Star, text: "Top Rated Service" },
  { icon: Award, text: "Certified Experts" },
  { icon: CheckCircle2, text: "Guaranteed Quality" },
  { icon: MapPin, text: "Serving Amman" },
];

export function LogoCloud3() {
  return (
    <div className="py-12 bg-white/50 backdrop-blur-sm border-y border-primary/5">
      <div className="container mx-auto px-6 mb-8 text-center">
        <p className="text-[10px] uppercase font-bold text-primary/40 tracking-[0.2em]">
          Trusted by Amman's Finest Car Care Providers
        </p>
      </div>
      <InfiniteSlider duration={30} gap={60}>
        {trustItems.map((item, i) => (
          <div key={i} className="flex items-center gap-3 grayscale opacity-40 hover:grayscale-0 hover:opacity-100 transition-all cursor-default">
            <item.icon className="w-6 h-6 text-primary" />
            <span className="text-lg font-bold text-primary whitespace-nowrap">{item.text}</span>
          </div>
        ))}
      </InfiniteSlider>
    </div>
  );
}
