export function BrandLogo({ inverted = false, size = 32 }) {
  return (
    <div className={`brand ${inverted ? 'brand-inverted' : ''}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect
          width="36"
          height="36"
          rx="9"
          fill={inverted ? '#C84B31' : '#181615'}
        />
        <path
          d="M8.5 14.5C8.5 11.4624 10.9624 9 14 9H22C25.0376 9 27.5 11.4624 27.5 14.5V15.2C27.5 16.4703 26.4703 17.5 25.2 17.5H10.8C9.52974 17.5 8.5 16.4703 8.5 15.2V14.5Z"
          stroke="#FAF7F2"
          strokeWidth="1.75"
        />
        <path
          d="M18 19.8L19.65 23.14L23.34 23.68L20.67 26.28L21.3 29.95L18 28.21L14.7 29.95L15.33 26.28L12.66 23.68L16.35 23.14L18 19.8Z"
          fill="#E5A024"
        />
      </svg>
      <span className="brand-wordmark">StoreRate</span>
    </div>
  );
}
