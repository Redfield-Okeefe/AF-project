// Source artwork is retained in public/logo.png; WebP derivative is used for display.
export const LOGO_URL = `${import.meta.env.BASE_URL}logo.webp`

export default function BrandLogo({ className = 'logo-img', ...props }) {
  return <img className={className} src={LOGO_URL} alt="Logo B.N.R Academy" width={297} height={320} decoding="async" draggable={false} {...props} />
}
