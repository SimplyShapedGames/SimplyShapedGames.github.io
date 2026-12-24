import type { ImageMetadata } from 'astro';
import shapedash from '../../assets/img/GameLogo_ShapeDash.png';
import shapedashBanner from '../assets/projects/shapedash-banner.png';
import pieceperfect from '../../assets/img/Sprite_GameFeature2.png';
import slide from '../../assets/img/GamePanel_Slide.png';
import pieceperfectIcon from '../../assets/img/Sprite_GameLogo2.png';
import slideIcon from '../../assets/img/GameLogo_Slide.png';
import copycat from '../assets/projects/copycat-expansion.png';
import witch from '../assets/projects/witch-who-laughs-approved.png';
import witchIcon from '../assets/projects/witch-who-laughs-icon.jpg';
import oneHitCover from '../assets/projects/one-hit-survivors-cover.jpg';
import oneHitIcon from '../assets/projects/one-hit-survivors-icon.jpg';
import copycatMaterials from '../assets/projects/gallery/copycat-materials.png';
import copycatSnow from '../assets/projects/gallery/copycat-snow.png';
import witchPlayback from '../assets/projects/gallery/witch-sitting-video.png';
import hallowCover from '../assets/projects/hallow-in-your-walls-cover.jpg';
import hallowIcon from '../assets/projects/hallow-in-your-walls-icon.jpg';
import hallowKitchenWindow from '../assets/projects/gallery/hallow-kitchen-window.jpg';
import hallowSplitScreen from '../assets/projects/gallery/hallow-split-screen.jpg';
import hallowDrunkHunter from '../assets/projects/gallery/hallow-drunk-hunter.jpg';
import hallowBearTrap from '../assets/projects/gallery/hallow-bear-trap.jpg';
// Games and mods only. Artwork of the website and design projects that moved to the parent
// portfolio stays out of this registry, so it is never copied into the public build.
export const artwork: Record<string, ImageMetadata> = { shapedash, shapedashBanner, pieceperfect, slide, pieceperfectIcon, slideIcon, copycat, witch, witchIcon, oneHitCover, oneHitIcon, copycatMaterials, copycatSnow, witchPlayback, hallowCover, hallowIcon, hallowKitchenWindow, hallowSplitScreen, hallowDrunkHunter, hallowBearTrap };

const legacyArtwork: Record<string, ImageMetadata> = {
  '/assets/img/GameLogo_ShapeDash.png': shapedash,
  '/assets/img/Sprite_GameLogo2.png': pieceperfectIcon,
  '/assets/img/Sprite_GameFeature2.png': pieceperfect,
  '/assets/img/GameLogo_Slide.png': slideIcon,
  '/assets/img/GamePanel_Slide.png': slide,
};

// Size of a post's share image, so the page can say whether it is wide or square.
export const legacyArtworkSize = (path?: string) => path ? legacyArtwork[path] : undefined;

// Prefer the real asset closest to the slot's proportions; never distort it.
export function closestArtwork(candidates: (ImageMetadata | undefined)[], ratio: number) {
  return candidates.filter((image): image is ImageMetadata => !!image)
    .sort((a, b) => Math.abs(Math.log(a.width / a.height / ratio)) - Math.abs(Math.log(b.width / b.height / ratio)))[0];
}
export function projectArtwork(data: { icon?: string; cover?: string }, ratio: number) {
  return closestArtwork([data.icon ? artwork[data.icon] : undefined, data.cover ? artwork[data.cover] : undefined], ratio);
}
export function journalArtwork(data: { image?: string; 'wide-image'?: string; 'thumbnail-img'?: string; 'cover-img'?: string }, ratio: number) {
  return closestArtwork([
    data.image ? artwork[data.image] : undefined,
    data['wide-image'] ? artwork[data['wide-image']] : undefined,
    data['thumbnail-img'] ? legacyArtwork[data['thumbnail-img']] : undefined,
    data['cover-img'] ? legacyArtwork[data['cover-img']] : undefined,
  ], ratio);
}
