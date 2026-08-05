import logoJbr from '../assets/logo-jbr.jpg';

export default function Logo({ size = 46 }) {
  return (
    <img
      src={logoJbr}
      width={size}
      height={size}
      alt="JBR Internacional"
      className="flex-shrink-0 rounded-[7px] drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)] object-cover"
      style={{ width: size, height: size }}
    />
  );
}
