import { Link } from "react-router";

interface ManzilLogoProps {
  size?: "sm" | "md" | "lg";
  variant?: "light" | "dark";
  showText?: boolean;
  className?: string;
  linkTo?: string;
}

const sizes = {
  sm: { box: "w-8 h-8", text: "text-lg" },
  md: { box: "w-9 h-9", text: "text-xl" },
  lg: { box: "w-12 h-12", text: "text-2xl" },
};

export default function ManzilLogo({
  size = "md",
  variant = "dark",
  showText = true,
  className = "",
  linkTo = "/",
}: ManzilLogoProps) {
  const s = sizes[size];
  const textColor = variant === "light" ? "text-white" : "text-gray-900";

  return (
    <Link to={linkTo} className={`flex items-center gap-2.5 group ${className}`}>
      <div
        className={`${s.box} bg-gradient-to-br from-teal-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg shadow-teal-500/30 group-hover:shadow-teal-500/50 transition-shadow relative overflow-hidden`}
      >
        <span
          className="text-white font-black"
          style={{ fontSize: size === "lg" ? "1.5rem" : size === "md" ? "1.15rem" : "1rem" }}
        >
          M
        </span>
        <div className="absolute inset-0 bg-gradient-to-t from-white/10 to-transparent" />
      </div>
      {showText && (
        <span className={`font-bold ${s.text} tracking-tight ${textColor}`}>
          Manzil
        </span>
      )}
    </Link>
  );
}
