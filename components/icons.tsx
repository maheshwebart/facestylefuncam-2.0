import React from 'react';

type IconProps = React.SVGProps<SVGSVGElement>;

const Icon: React.FC<IconProps> = ({
  children,
  stroke = 'currentColor',
  fill = 'none',
  strokeWidth = 1.5,
  ...props
}) => (
  <svg
    viewBox="0 0 24 24"
    stroke={stroke}
    fill={fill}
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
    {...props}
  >
    {children}
  </svg>
);

export const GoogleIcon: React.FC<IconProps> = (props) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" {...props}>
    <path fill="#EA4335" d="M12 5.16c1.44 0 2.73.5 3.75 1.48l2.8-2.8C16.7 1.82 14.53 1 12 1 7.73 1 4.11 3.6 2.48 7.28l3.27 2.54C6.5 7.02 8.99 5.16 12 5.16z" />
    <path fill="#34A853" d="M21.61 12.23c0-.72-.07-1.41-.21-2.07H12v3.92h5.39c-.23 1.26-.93 2.33-1.99 3.06l3.06 2.37c1.79-1.66 2.95-4.12 2.95-7.28z" />
    <path fill="#FBBC05" d="M5.75 13.11A6.85 6.85 0 0 1 5.39 11c0-.75.13-1.48.37-2.11L2.49 6.35A10.996 10.996 0 0 0 1 11c0 1.79.43 3.49 1.2 4.99l3.55-2.88z" />
    <path fill="#4285F4" d="M12 22c2.99 0 5.5-.99 7.33-2.7l-3.06-2.37c-.85.58-1.94.92-3.27.92-3 0-5.54-2-6.44-4.79l-3.55 2.88C4.11 20.4 7.73 23 12 23z" />
  </svg>
);

export const FacebookIcon: React.FC<IconProps> = (props) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" {...props}>
    <path
      fill="#1877F2"
      d="M22 12.07C22 6.52 17.52 2 12 2S2 6.52 2 12.07C2 17.08 5.66 21.2 10.44 22v-6.99H7.9v-2.94h2.54V9.83c0-2.5 1.48-3.89 3.75-3.89 1.09 0 2.24.2 2.24.2v2.5h-1.26c-1.24 0-1.63.77-1.63 1.55v1.86h2.77l-.44 2.94h-2.33V22C18.34 21.2 22 17.08 22 12.07Z"
    />
    <path
      fill="#fff"
      d="M15.47 17.07 15.92 14.13h-2.77v-1.86c0-.78.39-1.55 1.63-1.55h1.26v-2.5s-1.15-.2-2.24-.2c-2.27 0-3.75 1.39-3.75 3.89v2.24H7.87v2.94h2.54V22c.8.13 1.63.13 2.43 0v-4.93h2.63Z"
    />
  </svg>
);

export const CrownIcon: React.FC<IconProps> = (props) => (
  <Icon stroke="none" fill="currentColor" {...props}>
    <path d="M4 9.5 7 6l3 3 2.5-4 2.5 4 3-3 3 3.5-2 6.5H6z" opacity={0.6} />
    <path d="M6 17h12v1.25A1.75 1.75 0 0 1 16.25 20h-8.5A1.75 1.75 0 0 1 6 18.25z" />
  </Icon>
);

export const ShoppingSparkIcon: React.FC<IconProps> = (props) => (
  <Icon {...props}>
    <path d="M6 8h12l-1.2 11H7.2z" />
    <path d="M9 8V6a3 3 0 0 1 6 0v2" />
    <path d="M15.5 4 16 2.5 16.5 4 18 4.5 16.5 5 16 6.5 15.5 5 14 4.5z" />
  </Icon>
);

export const ArrowNortheastIcon: React.FC<IconProps> = (props) => (
  <Icon {...props}>
    <path d="M7 17 17 7" />
    <path d="M9 7h8v8" />
  </Icon>
);

// Generic placeholder for style icons
const StylePlaceholderIcon: React.FC<IconProps> = (props) => (
  <Icon {...props}>
    <path d="M12 3v4.5" />
    <path d="M9.75 18.75a8.25 8.25 0 1 0 4.5 0" />
    <path d="M5.25 10.5a6.75 6.75 0 0 0 13.5 0" />
  </Icon>
);

export const StarIcon: React.FC<IconProps> = (props) => (
  <Icon {...props}>
    <path d="M12 3.5 14.2 9l5.3.2-4.2 3.3 1.5 5.2L12 15.6 7.2 17.7l1.5-5.2-4.2-3.3 5.3-.2z" />
  </Icon>
);

export const StickerIcon: React.FC<IconProps> = (props) => (
  <Icon {...props}>
    <rect x="5" y="5" width="12" height="12" rx="2.5" />
    <path d="M15 5v4a2 2 0 0 0 2 2h4" />
    <path d="M8.5 10.5h3.75" />
    <path d="M8.5 13.5H11" />
  </Icon>
);

// Hairstyle
export const BobCutIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const PonytailIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const LongStraightIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const PixieCutIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const ShagCutIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const BraidsIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const UpdoIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const CrewCutIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const FadeIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const QuiffIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const DiamondHaloUpdoIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const RunwayGlassBobIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const ArchitecturalSculptPixieIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const ImperialBraidCrownIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const VelvetRibbonPonyIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;

// Hats & Headwear
export const WideBrimHatIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const BucketHatIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const BaseballCapIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const BeretHatIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const FedoraHatIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const FloppyStrawHatIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const BaseballCapMaleIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const FlatCapMaleIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const FedoraHatMaleIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const BucketHatMaleIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const BeanieHatMaleIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const CowboyHatMaleIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const CoutureFascinatorIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const VelvetHaloHeadpieceIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const CrystalVeilFedoraIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const PearlTurbanIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const GoldLeafCrownIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;

// Earrings
export const GoldStudsIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const PearlStudsIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const SilverHoopsIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const JhumkaBellsIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const EmeraldDropIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const FloralStudsIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const PlatinumCascadeEarringIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const HeritageKundanPolkiIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const SculpturalEarCuffIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const EmeraldFringeDusterIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const AuroraOpalHoopIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;

// Necklaces
export const GoldBarIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const DiamondPendantIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const PearlStrandIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const GoldChokerIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const KundanChokerIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const LayeredChainIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const DiamondRiviereCollarIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const EmeraldMaharaniIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const SculptedTorqueIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const PearlWaterfallBibIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const GalaxyOpalPendantIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;

// Dresses
export const BodyconDressIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const WrapDressIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const FloralSummerDressIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const BlazerDressIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const DenimDressIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const CrystalColumnGownIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const FeatheredBallgownIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const SilkCapeGownIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const VelvetMermaidGownIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const MetallicSculptedDressIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const PearlColumnDressIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const EmbroideredLehengaIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const ArchitecturalMiniDressIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const SwarovskiBallgownIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const HighLowCoutureGownIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;

// Sunglasses
export const AviatorsIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const WayfarersIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const RoundIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const SportyIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const ClubmastersIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const CrystalWingShieldIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const IridescentVisorIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const PearlRimCatEyeIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const MatteGoldHexIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const NoirFeatherMaskIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;

// Background
export const ProfessionalIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const BeachIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const CityNightIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const CafeIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const HitechGlassBuildingIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const AuroraSkySuiteIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const LuxeDesertResortIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const GalaHallSpotlightIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const NeonTunnelIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const BotanicalAtriumIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;

// Advanced Filters
export const AgeRewindIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const SkinToneBalanceIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const CinematicAuraIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const EditorialMatteIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const HolographicGlowIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;

// Corrections
export const BrightenFaceIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const RemoveBlemishesIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const WhitenTeethIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const ReduceWrinklesIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;


// UI Icons
export const UploadIcon: React.FC<IconProps> = (props) => <Icon {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" /></Icon>;
export const CameraIcon: React.FC<IconProps> = (props) => <Icon {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.776 48.776 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" /><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" /></Icon>;
export const DownloadIcon: React.FC<IconProps> = (props) => <Icon {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" /></Icon>;
export const TrashIcon: React.FC<IconProps> = (props) => <Icon {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.134-2.033-2.134h-3.868c-1.123 0-2.033.954-2.033 2.134v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></Icon>;
export const LogoIcon: React.FC<IconProps> = ({ className, ...props }) => (
  <img src="../og/facestylefun-logo.png" alt="Facestyle Logo" className={className} {...props} />
);
export const CreditIcon: React.FC<IconProps> = (props) => <Icon {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.75A.75.75 0 013 4.5h.75m0 0a9 9 0 0118 0m-9 7.5h1.5m-1.5 0a1.5 1.5 0 01-1.5-1.5v-1.5m1.5 1.5v1.5m0-1.5a1.5 1.5 0 011.5-1.5h-1.5m-6-3a9 9 0 0118 0c0 1.453-.342 2.826-.952 4.043C17.442 15.68 14.25 18.75 9.75 18.75c-4.5 0-7.692-3.07-9.25-5.207C.342 12.326 0 10.953 0 9.5a9 9 0 019-9z" /></Icon>;
export const SettingsIcon: React.FC<IconProps> = (props) => <Icon {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M10.343 3.94c.09-.542.56-.94 1.11-.94h1.093c.55 0 1.02.398 1.11.94l.149.894c.07.424.384.764.78.93.398.164.855.142 1.205-.108l.737-.527c.447-.32.99-.32 1.437 0l.775.775c.447.447.447 1.156 0 1.603l-.527.737c-.25.35-.272.806-.108 1.204.165.397.505.71.93.78l.893.15c.543.09.94.56.94 1.11v1.093c0 .55-.397 1.02-.94 1.11l-.893.149c-.425.07-.765.383-.93.78-.165.398-.143.854.108 1.204l.527.738c.32.447.32.99 0 1.437l-.775.775c-.447.447-1.156.447-1.603 0l-.737-.527c-.35-.25-.806-.272-1.204-.108-.397.165-.71.505-.78.93l-.15.893c-.09.543-.56.94-1.11.94h-1.093c-.55 0-1.02-.397-1.11-.94l-.149-.893c-.07-.425-.383-.765-.78-.93-.398-.165-.854-.143-1.204.108l-.738.527c-.447.32-.99.32-1.437 0l-.775-.775c-.447-.447-.447-1.156 0-1.603l.527-.737c.25-.35.273-.806.108-1.204-.165-.397-.505-.71-.93-.78l-.894-.15c-.542-.09-.94-.56-.94-1.11v-1.093c0-.55.398-1.02.94-1.11l.894-.149c.424-.07.764-.383.93-.78.165-.398.143-.854-.108-1.204l-.527-.738c-.32-.447-.32-.99 0-1.437l.775-.775c.447-.447 1.156-.447 1.603 0l.737.527c.35.25.806.272 1.204.108.397-.165.71-.505.78-.93l.15-.893z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></Icon>;
export const PayPalIcon: React.FC<IconProps> = (props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M7.069 5.333H12.11c2.522 0 4.225.94 4.1 3.15-.08 1.43-.99 2.23-2.35 2.58-.1.02-.18.06-.24.11-.05.05-.08.13-.07.21.02.13.04.28.05.43.1 1.25.86 1.94 2.24 1.94.46 0 .86-.07 1.22-.21.03-.01.06-.02.08-.02.1 0 .19.04.25.12l.23.29c.04.05.07.12.06.19-.01.07-.05.13-.11.16-.5.2-1.12.31-1.8.31-2.75 0-4.38-1.16-4.54-3.62-.02-.3-.02-.59-.01-.88-.06.01-.1.01-.13.01h-2.1c-.11 0-.2-.04-.26-.12l-.7-1.12c-.04-.06-.05-.14-.02-.21.03-.07.09-.12.16-.12h.54c.48 0 .85-.05.9-.62.06-.52-.27-.71-.85-.71h-.4c-.11 0-.2-.04-.26-.12l-.7-1.12c-.04-.06-.05-.14-.02-.21.03-.07.09-.12.16-.12zm3.225 3.32c.02-.13.03-.25.04-.37.1-.98.7-1.55 1.83-1.55 1.13 0 1.7.53 1.63 1.45-.06.84-.6 1.34-1.73 1.34h-1.77z" />
    <path d="M5.333 11.233l.69 1.1c.06.1.05.23-.03.31-.08.08-.21.09-.31.03l-1.3-1.02c-.05-.04-.09-.1-.11-.16-.02-.06-.02-.13.01-.18.17-.4.36-.8.56-1.2.08-.14.24-.21.39-.17.15.04.26.17.23.32l-.63 1.03z" />
    <path d="M6.383 6.443l-.7 1.12c-.04.06-.05.14-.02.21.03.07.09.12.16.12h.4c.58 0 .91.19.85.71-.05.57-.42.62-.9.62h-.54c-.07 0-.13.05-.16.12l-.7 1.12c-.06.1-.05.23.03.31.08.08.21.09.31.03l.85-.67c.33-.26.73-.41 1.15-.41.04 0 .09 0 .13-.01.1-.02.18-.08.23-.16l.4-1.03c.04-.1.03-.22-.04-.29-.07-.08-.19-.1-.29-.06l-.42.16c-.22.09-.45.13-.69.13-.48 0-.62-.16-.59-.49.03-.33.2-.5.67-.5h.2c.13 0 .25-.06.33-.16l.7-1.12c.06-.1.05-.23-.03-.31-.08-.08-.21-.09-.31-.03l-.85.67c-.36.29-.8.45-1.25.45-.48 0-.87-.1-1.15-.31z" />
  </svg>
);
export const RazorpayIcon: React.FC<IconProps> = (props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M19.103 4.26H3.32l5.723 11.23-2.48 4.25h11.19l2.76-4.25-6.19-11.23h-1.54l4.32 7.7-1.87 3.53h-5.22L6.1 4.26h13.003z" />
  </svg>
);
export const UpiIcon: React.FC<IconProps> = (props) => (
  <Icon {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 8v4a4 4 0 004 4h1a4 4 0 004-4V8" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 8h3a2 2 0 010 4h-3z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 8v8" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 12h2.5L21 16h2.5" />
  </Icon>
);
export const CardIcon: React.FC<IconProps> = (props) => (
  <Icon {...props}>
    <rect x="2.75" y="5.25" width="18.5" height="13.5" rx="2.25" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.75 9.5h18.5" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M6.5 14.5h3" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M12.5 14.5h5" />
  </Icon>
);
export const WalletIcon: React.FC<IconProps> = (props) => (
  <Icon {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 6.75h12.5a2.25 2.25 0 012.25 2.25v8.25a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 17.25V9a2.25 2.25 0 011.5-2.121l8.25-3" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M17 12.75h3v3h-3a1.5 1.5 0 110-3z" />
  </Icon>
);
export const LockIcon: React.FC<IconProps> = (props) => (
  <Icon {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V8.25a4.5 4.5 0 10-9 0V10.5" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 10.5h10.5A2.25 2.25 0 0119.5 12.75v6A2.25 2.25 0 0117.25 21H6.75A2.25 2.25 0 014.5 18.75v-6A2.25 2.25 0 016.75 10.5z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 15.75v1.5" />
  </Icon>
);
export const HeartSmileIcon: React.FC<IconProps> = ({ className, ...props }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="none"
    className={className}
    aria-hidden="true"
    focusable="false"
    {...props}
  >
    <path
      d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 6 4 4 6.5 4c1.74 0 3.41 1.01 4.5 2.09C12.09 5.01 13.76 4 15.5 4 18 4 20 6 20 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
      fill="currentColor"
    />
    <circle cx="9.5" cy="11" r="1.15" fill="#0F172A" />
    <circle cx="14.5" cy="11" r="1.15" fill="#0F172A" />
    <path d="M9.25 14.2c.8 1.1 2.7 1.1 3.5 0" stroke="#0F172A" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

export const WhatsAppIcon: React.FC<IconProps> = ({ className, ...props }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.5}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
    className={className}
    {...props}
  >
    <path d="M12 3.5a8.5 8.5 0 00-7.3 12.9L4 20l3.7-1.6a8.5 8.5 0 101.4-14.7 8.6 8.6 0 00-1.1.8z" />
    <path d="M9.2 9.5c-.1-.4-.4-.6-.7-.6-.5-.1-.8 0-1.1.4-.8 1.1-.2 2.7.7 3.9.9 1.2 2.1 2.1 3.5 2.5.6.2 1.3.2 1.8-.2.3-.2.4-.6.4-.9v-.1l-.8-.4c-.2-.1-.4-.1-.6 0l-.6.3c-.1.1-.2.1-.4 0-.8-.4-1.4-.9-1.9-1.6-.1-.1-.1-.2 0-.3l.4-.4c.1-.1.1-.3.1-.4l-.2-.8c0-.1-.1-.3-.3-.4l-.3-.3z" />
  </svg>
);

// Global fashion & fantasy placeholders
export const SareeStyleIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const LehengaStyleIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const KurtiChicIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const MensKurtaIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const SherwaniIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const KimonoStyleIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const YukataStyleIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const HanbokStyleIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const ParisStreetChicIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const MilanoRunwayIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const VarsityUrbanIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const FolkDressIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const AbayaSetIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const ChutThaiIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const AnkaraPrintIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const KentePrintIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const MagicalSketchIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const NeoAnimeIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const DreamyCartoonIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const CelShadedIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const SoftMangaIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const TechGuardianIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const QuantumSuitIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const NeonArmorIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;
export const GalacticTravelerIcon: React.FC<IconProps> = (props) => <StylePlaceholderIcon {...props} />;

export const DiscordIcon: React.FC<IconProps> = ({ className, ...props }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.5}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
    className={className}
    {...props}
  >
    <path d="M7.5 6.5C5.6 7 4.4 8.5 3.8 10.4a37 37 0 00-.8 4.3 16 16 0 014.7 1.6c.4-.5.8-1 .9-1.2a8.3 8.3 0 015.8 0l.9 1.2a16 16 0 014.7-1.6 37 37 0 00-.8-4.3c-.6-1.9-1.8-3.4-3.7-3.9l-.4 1.4a11 11 0 00-7.7 0l-.4-1.4z" />
    <path d="M9.75 12a.75.75 0 11-1.5 0 .75.75 0 011.5 0zM15.75 12a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" />
  </svg>
);

export const SwordsIcon: React.FC<IconProps> = (props) => (
  <Icon {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.134-2.033-2.134h-3.868c-1.123 0-2.033.954-2.033 2.134v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
  </Icon>
);
