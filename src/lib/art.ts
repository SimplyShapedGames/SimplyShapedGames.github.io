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
import sticker from '../assets/projects/geneva-window-sticker.png';
import copycatMaterials from '../assets/projects/gallery/copycat-materials.png';
import copycatSnow from '../assets/projects/gallery/copycat-snow.png';
import gymboreeReopening from '../assets/projects/gallery/gymboree-reopening.png';
import gymboreeReopeningFlyer from '../assets/projects/gallery/gymboree-reopening-flyer.png';
import gymboreeReopeningFlyerBanner from '../assets/projects/gymboree-reopening-flyer-banner.png';
import gymboreeReopeningFlyerSquare from '../assets/projects/gymboree-reopening-flyer-square.png';
import witchPlayback from '../assets/projects/gallery/witch-sitting-video.png';
import gymboreeWebsite from '../assets/projects/gymboree-website.png';
import ssgWebsite from '../assets/projects/ssg-website.png';
import gymboreeWebsiteSquare from '../assets/projects/gymboree-website-square.png';
import ssgWebsiteSquare from '../assets/projects/ssg-website-square.png';
import hallowCover from '../assets/projects/hallow-in-your-walls-cover.jpg';
import hallowIcon from '../assets/projects/hallow-in-your-walls-icon.jpg';
import hallowHunterPorch from '../assets/projects/gallery/hallow-hunter-porch.jpg';
import hallowHunterWindow from '../assets/projects/gallery/hallow-hunter-window.jpg';
import hallowKitchen from '../assets/projects/gallery/hallow-kitchen.jpg';
import hallowBedroom from '../assets/projects/gallery/hallow-bedroom.jpg';
import hallowShopTraps from '../assets/projects/gallery/hallow-shop-traps.jpg';
import hallowFridge from '../assets/projects/gallery/hallow-fridge.jpg';
import hallowCoopFour from '../assets/projects/gallery/hallow-coop-four.jpg';
import hallowShopCounter from '../assets/projects/gallery/hallow-shop-counter.jpg';
import hallowLivingRoom from '../assets/projects/gallery/hallow-living-room.jpg';
import hallowBathroom from '../assets/projects/gallery/hallow-bathroom.jpg';
import hallowParentsBedroom from '../assets/projects/gallery/hallow-parents-bedroom.jpg';
import hallowHunterNight from '../assets/projects/gallery/hallow-hunter-night.jpg';
export const artwork: Record<string, ImageMetadata> = { shapedash, shapedashBanner, pieceperfect, slide, pieceperfectIcon, slideIcon, copycat, witch, witchIcon, oneHitCover, oneHitIcon, sticker, copycatMaterials, copycatSnow, gymboreeReopening, gymboreeReopeningFlyer, gymboreeReopeningFlyerBanner, gymboreeReopeningFlyerSquare, witchPlayback, gymboreeWebsite, ssgWebsite, gymboreeWebsiteSquare, ssgWebsiteSquare, hallowCover, hallowIcon, hallowHunterPorch, hallowHunterWindow, hallowKitchen, hallowBedroom, hallowShopTraps, hallowFridge, hallowCoopFour, hallowShopCounter, hallowLivingRoom, hallowBathroom, hallowParentsBedroom, hallowHunterNight };

const legacyArtwork: Record<string, ImageMetadata> = {
  '/assets/img/GameLogo_ShapeDash.png': shapedash,
  '/assets/img/Sprite_GameLogo2.png': pieceperfectIcon,
  '/assets/img/Sprite_GameFeature2.png': pieceperfect,
  '/assets/img/GameLogo_Slide.png': slideIcon,
  '/assets/img/GamePanel_Slide.png': slide,
};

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
