import { TOOTH } from './helpers';

export function LogoWhite() {
  return (
    <svg viewBox="0 0 350 150" role="img" aria-label="Your Dentist">
      <g transform="translate(14 2) scale(2.3)">
        <path d={TOOTH} fill="#fff" />
      </g>
      <text
        x="20"
        y="140"
        fontFamily="Georgia,serif"
        fontWeight="700"
        fontSize="150"
        fill="#b7bde6"
        opacity=".85"
      >
        Y
      </text>
      <text
        x="118"
        y="62"
        fontFamily="Georgia,serif"
        fontWeight="800"
        fontSize="38"
        fill="#fff"
        letterSpacing="2"
      >
        YOUR
      </text>
      <text
        x="118"
        y="104"
        fontFamily="Georgia,serif"
        fontWeight="800"
        fontSize="38"
        fill="#fff"
        letterSpacing="1"
      >
        DENTIST
      </text>
      <text x="118" y="124" fontFamily="Arial" fontSize="8.5" fill="#d8dbf6" letterSpacing=".8">
        CREATING BEAUTIFUL SMILES EVERYDAY
      </text>
    </svg>
  );
}
