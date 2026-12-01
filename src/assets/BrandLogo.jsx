import React from 'react';

export default function BrandLogo({ size = 34, light = false }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect
        x="2"
        y="2"
        width="36"
        height="36"
        rx="9"
        fill={light ? '#ffffff' : '#0F3D6E'}
      />
      <path
        d="M20 8L30 14V22.5C30 27.6 25.7 31.4 20 33C14.3 31.4 10 27.6 10 22.5V14L20 8Z"
        stroke={light ? '#0F3D6E' : '#FFFFFF'}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M15.5 20.5L18.7 23.7L24.8 17.5"
        stroke={light ? '#0D7377' : '#58D5D8'}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
