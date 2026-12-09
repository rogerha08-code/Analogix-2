import logoDark from "@/assets/logo.png";
import logoLight from "@/assets/logo-light.png";

type BrandLogoProps = {
  className?: string;
  alt?: string;
  loading?: "lazy" | "eager";
};

// Shows the dark-mode logo normally and the light-mode logo when the page is
// in light mode (the swap itself happens in styles.css via html.light).
export function BrandLogo({ className, alt = "AnalogixTech", loading }: BrandLogoProps) {
  const base = className ? `${className} ` : "";
  return (
    <>
      <img src={logoDark} alt={alt} className={`${base}brand-logo-dark`} loading={loading} />
      <img src={logoLight} alt="" aria-hidden="true" className={`${base}brand-logo-light`} loading={loading} />
    </>
  );
}
