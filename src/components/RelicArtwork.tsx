import React, { useId } from 'react';
import { getShardBiomeMotif } from '../game/ancientRelics';
import type { AncientRelicKind } from '../game/types';

interface AncientRelicIconProps {
  kind: AncientRelicKind;
  primaryColor: string;
  gemColor: string;
  className?: string;
}

export const AncientRelicIcon: React.FC<AncientRelicIconProps> = ({
  kind,
  primaryColor,
  gemColor,
  className = 'h-9 w-9',
}) => {
  const uid = useId().replace(/:/g, '');
  const gGold = `rg-${uid}`;
  const gStone = `rs-${uid}`;
  const gGem = `rm-${uid}`;

  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gGold} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fff0b3" />
          <stop offset="45%" stopColor={primaryColor} />
          <stop offset="100%" stopColor="#8c5a18" />
        </linearGradient>
        <linearGradient id={gStone} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ebe0c7" />
          <stop offset="55%" stopColor="#b8a88a" />
          <stop offset="100%" stopColor="#6b5e4e" />
        </linearGradient>
        <radialGradient id={gGem} cx="35%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="45%" stopColor={gemColor} />
          <stop offset="100%" stopColor="#143252" />
        </radialGradient>
      </defs>

      {kind === 'akinakes' && (
        <g>
          {/* Carved Persepolis Limestone Stele & Rosette Backing */}
          <rect x="11" y="7" width="26" height="34" rx="2" fill={`url(#${gStone})`} stroke="#4c4034" strokeWidth="1.3" />
          <circle cx="24" cy="20" r="9.5" fill="none" stroke="#8b6930" strokeWidth="1.2" opacity="0.7" />
          {[0, 45, 90, 135].map((deg) => (
            <line
              key={deg}
              x1="24"
              y1="11.5"
              x2="24"
              y2="28.5"
              stroke="#c7933b"
              strokeWidth="1"
              opacity="0.55"
              transform={`rotate(${deg} 24 20)`}
            />
          ))}
          {/* Twin-Bull Stele Crest */}
          <path d="M12 7 L17 4 L21 7 M36 7 L31 4 L27 7" stroke="#f0d99f" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          {/* Ceremonial Akinakes Blade & Kidney Guard */}
          <path d="M24 18 L27.5 23 L24 41 L20.5 23 Z" fill="#e6effa" stroke="#624618" strokeWidth="1" />
          <line x1="24" y1="21" x2="24" y2="36" stroke="#d9a441" strokeWidth="1.2" />
          <path d="M16 21 Q20 18 24 21.5 Q28 18 32 21" stroke={`url(#${gGold})`} strokeWidth="2.8" fill="none" strokeLinecap="round" />
          <rect x="22.4" y="13" width="3.2" height="7" rx="1" fill={`url(#${gGold})`} />
          <path d="M18 12.5 L30 12.5" stroke={`url(#${gGold})`} strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="17.5" cy="12" r="2" fill={`url(#${gGem})`} />
          <circle cx="30.5" cy="12" r="2" fill={`url(#${gGem})`} />
          <circle cx="24" cy="21" r="2.2" fill={`url(#${gGem})`} />
        </g>
      )}

      {kind === 'simorgh_plaque' && (
        <g>
          {/* Twin-Tiered Sweeping Simorgh Wings */}
          <path d="M24 24 L5 12 L9 19 L4 22 L11 26 L7 29 L17 29 Z" fill={`url(#${gGold})`} stroke="#5a3912" strokeWidth="1" />
          <path d="M24 24 L43 12 L39 19 L44 22 L37 26 L41 29 L31 29 Z" fill={`url(#${gGold})`} stroke="#5a3912" strokeWidth="1" />
          {/* Tail Fan Feathers */}
          <path d="M18 31 L16 41 L21 34 L24 43 L27 34 L32 41 L30 31 Z" fill="#9c6230" stroke="#4a2b0d" strokeWidth="0.9" />
          {/* Central Embossed Bronze & Emerald Pectoral Disc */}
          <circle cx="24" cy="23" r="9.5" fill="#7c4e21" stroke={`url(#${gGold})`} strokeWidth="2.2" />
          <circle cx="24" cy="23" r="5" fill={`url(#${gGem})`} stroke="#fff2b8" strokeWidth="0.9" />
          <path d="M21 13 L24 8 L27 13" fill={`url(#${gGold})`} stroke="#5a3912" strokeWidth="0.9" />
        </g>
      )}

      {kind === 'shahdad_standard' && (
        <g>
          <line x1="12" y1="6" x2="12" y2="43" stroke="#b67d22" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M9.5 8 L12 3 L14.5 8 Z" fill={`url(#${gGold})`} />
          <rect x="13.5" y="12" width="23" height="21" rx="1.5" fill="#8f5324" stroke={`url(#${gGold})`} strokeWidth="2" />
          {/* 8-Rayed Sun Wheel & Carnelian Core */}
          <circle cx="25" cy="22.5" r="6.8" fill="none" stroke={`url(#${gGold})`} strokeWidth="1.6" />
          {[0, 45, 90, 135].map((deg) => (
            <line
              key={deg}
              x1="25"
              y1="14"
              x2="25"
              y2="31"
              stroke={primaryColor}
              strokeWidth="1.1"
              transform={`rotate(${deg} 25 22.5)`}
            />
          ))}
          <circle cx="25" cy="22.5" r="3.6" fill={`url(#${gGem})`} />
          {/* Falcon Finial */}
          <path d="M19 10 L25 5 L31 10 L25 9 Z" fill={`url(#${gGold})`} />
        </g>
      )}

      {kind === 'kiani_crown' && (
        <g>
          {/* Velvet Royal Cap */}
          <path d="M12 24 C12 14, 36 14, 36 24 Z" fill="#63152c" />
          {/* Stepped Kiani Crenellations */}
          <path
            d="M8 34 L8 21 L13 21 L13 16 L19 16 L19 21 L22 21 L22 14 L26 14 L26 21 L29 21 L29 16 L35 16 L35 21 L40 21 L40 34 Z"
            fill={`url(#${gGold})`}
            stroke="#583810"
            strokeWidth="1.2"
          />
          <rect x="8" y="30" width="32" height="5" rx="1" fill="#a8701d" stroke="#ffe599" strokeWidth="0.9" />
          {/* Quartz Finial & Turquoise Jewels */}
          <polygon points="24,6 27,11 24,14 21,11" fill={`url(#${gGem})`} stroke="#ffffff" strokeWidth="0.7" />
          <circle cx="15.5" cy="27" r="2.3" fill={`url(#${gGem})`} />
          <circle cx="24" cy="27" r="2.8" fill={`url(#${gGem})`} />
          <circle cx="32.5" cy="27" r="2.3" fill={`url(#${gGem})`} />
        </g>
      )}

      {kind === 'damavand_rhyton' && (
        <g>
          {/* Volcanic Obsidian Pedestal */}
          <polygon points="10,40 34,40 30,35 14,35" fill="#2b2135" stroke="#7d5e42" strokeWidth="1" />
          {/* Golden Fluted Horn Vessel */}
          <path
            d="M23 9 L37 11 L29 28 Q26 35 15 34 L12 27 Q20 26 22 18 Z"
            fill={`url(#${gGold})`}
            stroke="#5a380d"
            strokeWidth="1.2"
          />
          <ellipse cx="30" cy="10" rx="7.2" ry="2.2" fill="#ffe99c" stroke="#8a5a14" strokeWidth="1" />
          <line x1="21" y1="18" x2="33" y2="20" stroke="#8a5a14" strokeWidth="1.2" />
          <line x1="19" y1="23" x2="31" y2="25" stroke="#8a5a14" strokeWidth="1.2" />
          {/* Coiled Ram Horn & Ruby Eye */}
          <path d="M16 29 C9 25 10 16 17 19" stroke="#ffe17d" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <circle cx="15" cy="30.5" r="2.2" fill={`url(#${gGem})`} />
        </g>
      )}

      {kind === 'cyrus_cylinder' && (
        <g>
          {/* Winged Stone Cradle Legs */}
          <rect x="13" y="29" width="5" height="9" rx="1" fill={`url(#${gStone})`} stroke="#5a4e3f" strokeWidth="0.9" />
          <rect x="30" y="29" width="5" height="9" rx="1" fill={`url(#${gStone})`} stroke="#5a4e3f" strokeWidth="0.9" />
          {/* Lapis Lazuli Caps */}
          <ellipse cx="9" cy="22" rx="3.2" ry="8.5" fill="#1e4484" stroke={`url(#${gGold})`} strokeWidth="1.2" />
          <ellipse cx="39" cy="22" rx="3.2" ry="8.5" fill="#1e4484" stroke={`url(#${gGold})`} strokeWidth="1.2" />
          {/* Terracotta Cuneiform Barrel */}
          <rect x="10" y="13" width="28" height="18" rx="4" fill="#c79e6a" stroke="#6d4b24" strokeWidth="1.2" />
          <line x1="16" y1="13" x2="16" y2="31" stroke={`url(#${gGold})`} strokeWidth="1.6" />
          <line x1="24" y1="13" x2="24" y2="31" stroke={`url(#${gGold})`} strokeWidth="1.8" />
          <line x1="32" y1="13" x2="32" y2="31" stroke={`url(#${gGold})`} strokeWidth="1.6" />
          {/* Cuneiform Wedge Marks */}
          <path d="M18 18 L21 19 L18 20 M26 18 L29 19 L26 20 M18 24 L21 25 L18 26 M26 24 L29 25 L26 26" stroke="#5c3d1e" strokeWidth="1.1" fill="none" />
          <circle cx="8" cy="22" r="2.2" fill={`url(#${gGem})`} />
          <circle cx="40" cy="22" r="2.2" fill={`url(#${gGem})`} />
        </g>
      )}

      {kind === 'ecbatana_goblet' && (
        <g>
          {/* Back Chased Solar Metalwork Disc */}
          <circle cx="24" cy="19" r="14" fill="none" stroke="#b9c8e4" strokeWidth="1.3" opacity="0.65" />
          {/* Seven-Ringed Median Royal Chalice */}
          <path d="M13 13 L35 13 L29 27 L19 27 Z" fill={`url(#${gGold})`} stroke="#634212" strokeWidth="1.2" />
          <line x1="15" y1="16.5" x2="33" y2="16.5" stroke="#1e4484" strokeWidth="1.2" />
          <line x1="16.5" y1="20" x2="31.5" y2="20" stroke="#dce6f5" strokeWidth="1.2" />
          <line x1="18" y1="23.5" x2="30" y2="23.5" stroke="#1e4484" strokeWidth="1.2" />
          <rect x="21.5" y="27" width="5" height="9" fill="#cfdcf0" stroke="#634212" strokeWidth="0.9" />
          <path d="M15 39 L33 39 L30 35.5 L18 35.5 Z" fill={`url(#${gGold})`} stroke="#634212" strokeWidth="1" />
          <polygon points="24,4 28,8.5 24,12 20,8.5" fill={`url(#${gGem})`} stroke="#fff6d0" strokeWidth="0.8" />
        </g>
      )}
    </svg>
  );
};

interface AncientShardIconProps {
  levelIndex: number;
  collected?: boolean;
  className?: string;
}

export const AncientShardIcon: React.FC<AncientShardIconProps> = ({
  levelIndex,
  collected = true,
  className = 'h-5 w-5',
}) => {
  const uid = useId().replace(/:/g, '');
  const motif = getShardBiomeMotif(levelIndex);
  const gMain = `sm-${uid}`;
  const gCore = `sc-${uid}`;

  return (
    <svg
      viewBox="0 0 32 32"
      className={`${className} ${collected ? '' : 'opacity-45 grayscale-[40%]'}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gMain} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={motif.primaryColor} />
          <stop offset="100%" stopColor={motif.secondaryColor} />
        </linearGradient>
        <radialGradient id={gCore} cx="35%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor={motif.gemColor} />
          <stop offset="100%" stopColor="#142236" />
        </radialGradient>
      </defs>

      {levelIndex === 0 && (
        /* Persepolis Carved Limestone Lotus Rosette */
        <g>
          <polygon points="16,3 25,7 29,16 25,25 16,29 7,25 3,16 7,7" fill={`url(#${gMain})`} stroke="#8e6c32" strokeWidth="1.4" />
          {[0, 45, 90, 135].map((deg) => (
            <ellipse
              key={deg}
              cx="16"
              cy="16"
              rx="8.5"
              ry="2.2"
              fill="none"
              stroke="#a87c32"
              strokeWidth="1.1"
              transform={`rotate(${deg} 16 16)`}
            />
          ))}
          <circle cx="16" cy="16" r="4" fill={`url(#${gCore})`} stroke="#f6d98a" strokeWidth="1" />
        </g>
      )}

      {levelIndex === 1 && (
        /* Hyrcania Bronze & Emerald Simorgh Feather */
        <g>
          <path d="M23 4 C14 7, 8 15, 7 27 C16 25, 23 19, 25 8 Z" fill={`url(#${gMain})`} stroke="#4f3314" strokeWidth="1.3" />
          <line x1="8" y1="26" x2="23" y2="6" stroke="#fff0b8" strokeWidth="1.2" />
          <circle cx="16.5" cy="15.5" r="3.6" fill={`url(#${gCore})`} stroke="#ffe28a" strokeWidth="1" />
        </g>
      )}

      {levelIndex === 2 && (
        /* Lut / Shahdad Solar Wheel & Carnelian */
        <g>
          <circle cx="16" cy="16" r="9" fill={`url(#${gMain})`} stroke="#5a2b0d" strokeWidth="1.4" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <polygon
              key={deg}
              points="16,2 17.6,6.2 14.4,6.2"
              fill={motif.primaryColor}
              transform={`rotate(${deg} 16 16)`}
            />
          ))}
          <circle cx="16" cy="16" r="4.3" fill={`url(#${gCore})`} stroke="#ffe090" strokeWidth="1" />
        </g>
      )}

      {levelIndex === 3 && (
        /* Alborz Kiani Crenellated Silver & Turquoise Sigil */
        <g>
          <path d="M6 25 L6 14 L10 14 L10 9 L14 9 L14 5 L18 5 L18 9 L22 9 L22 14 L26 14 L26 25 Z" fill={`url(#${gMain})`} stroke="#8d6d28" strokeWidth="1.3" />
          <polygon points="16,12 20,18 16,23 12,18" fill={`url(#${gCore})`} stroke="#ffffff" strokeWidth="0.9" />
        </g>
      )}

      {levelIndex === 4 && (
        /* Damavand Obsidian & Molten Gold Ram-Horn Crest */
        <g>
          <polygon points="16,4 27,13 23,27 9,27 5,13" fill={`url(#${gMain})`} stroke="#f09436" strokeWidth="1.5" />
          <path d="M10 16 C8 11, 13 9, 15 13 M22 16 C24 11, 19 9, 17 13" stroke="#ffd27a" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <polygon points="16,13 19.5,18.5 16,24 12.5,18.5" fill={`url(#${gCore})`} />
        </g>
      )}

      {levelIndex === 5 && (
        /* Pasargadae Lapis Lazuli Cuneiform Cylinder Seal */
        <g>
          <rect x="6" y="10" width="20" height="12" rx="2.5" fill={`url(#${gMain})`} stroke="#e2b96d" strokeWidth="1.5" />
          <line x1="11" y1="10" x2="11" y2="22" stroke="#e2b96d" strokeWidth="1.2" />
          <line x1="21" y1="10" x2="21" y2="22" stroke="#e2b96d" strokeWidth="1.2" />
          <path d="M13 14 L18 15 L13 16 M13 18 L18 19 L13 20" stroke="#9ec6ff" strokeWidth="1.1" fill="none" />
          <circle cx="5" cy="16" r="2" fill={`url(#${gCore})`} />
          <circle cx="27" cy="16" r="2" fill={`url(#${gCore})`} />
        </g>
      )}

      {levelIndex >= 6 && (
        /* Ecbatana 7-Ringed Chased Gold/Silver Solar Disc */
        <g>
          <circle cx="16" cy="16" r="12" fill={`url(#${gMain})`} stroke="#fff2b8" strokeWidth="1.3" />
          <circle cx="16" cy="16" r="8.6" fill="none" stroke="#244d8f" strokeWidth="1.4" />
          <circle cx="16" cy="16" r="5.6" fill="none" stroke="#b93232" strokeWidth="1.2" />
          <circle cx="16" cy="16" r="3.4" fill={`url(#${gCore})`} />
        </g>
      )}
    </svg>
  );
};
